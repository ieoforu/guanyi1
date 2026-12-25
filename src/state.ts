import {
  $PROXY,
  createSignal,
  createMemo,
  createEffect,
  onCleanup,
  untrack,
  getObserver,
  getOwner,
  runWithOwner,
  flush,
  createUniqueId,
  markRaw,
} from "solid-js";

export { onCleanup, createUniqueId, markRaw };
export interface Cell<T = any> {
  value: T;
}

// A form field may be read again inside the same DOM handler, before Solid's
// batched render. Keep that draft synchronous and let signals track subscribers.
const proxies = new WeakMap<object, any>();
const shallowProxies = new WeakMap<object, any>();
// Solid batches renders. Form invalidation also has synchronous consumers:
// a new selection must cancel the previous job before the next handler runs.
type Subscriber = () => void;
class Subscribers extends Set<Subscriber> {
  revision = 0;
}
let revision = 0;
let collecting: Set<Subscribers> | undefined;
function dependency() {
  const [version, bump] = createSignal(0, { ownedWrite: true });
  const subs = new Subscribers();
  return {
    read() {
      collecting?.add(subs);
      if (getObserver()) version();
    },
    changed() {
      subs.revision = ++revision;
      bump((n) => n + 1);
      for (const run of [...subs]) run();
    },
  };
}
export function mutable<T>(obj: T, shallow = false): T {
  const cache = shallow ? shallowProxies : proxies;
  if (
    !obj ||
    typeof obj !== "object" ||
    Object.isFrozen(obj) ||
    !(Array.isArray(obj) || Object.getPrototypeOf(obj) === Object.prototype)
  )
    return obj;
  if (cache.has(obj)) return cache.get(obj);
  const keys = new Map<PropertyKey, ReturnType<typeof dependency>>();
  function track(key: PropertyKey) {
    if (!collecting && !getObserver()) return;
    if (!keys.has(key)) keys.set(key, dependency());
    keys.get(key).read();
  }
  function notify(key: PropertyKey) {
    keys.get(key)?.changed();
  }
  const proxy = new Proxy(obj, {
    get(target, key, receiver) {
      if (key === $PROXY) return receiver;
      track(key);
      const value = Reflect.get(target, key, receiver);
      return shallow ? value : mutable(value);
    },
    has(target, key) {
      if (key === $PROXY) return true;
      track(key);
      return Reflect.has(target, key);
    },
    ownKeys(target) {
      track(Symbol.iterator);
      return Reflect.ownKeys(target);
    },
    set(target, key, next) {
      const previous = Reflect.get(target, key);
      const added = !Object.hasOwn(target, key);
      if (!Reflect.set(target, key, next)) return false;
      if (previous !== next || added) {
        notify(key);
        if (added) notify(Symbol.iterator);
        if (Array.isArray(target) && key !== "length") notify("length");
      }
      return true;
    },
    deleteProperty(target, key) {
      const removed = Reflect.deleteProperty(target, key);
      notify(key);
      notify(Symbol.iterator);
      return removed;
    },
  });
  cache.set(obj, proxy);
  cache.set(proxy, proxy);
  return proxy;
}
export function cell<T = any>(initial?: T, deep = false): Cell<any> {
  let current = deep ? mutable(initial) : initial;
  const dep = dependency();
  return {
    get value() {
      dep.read();
      return current;
    },
    set value(next) {
      next = deep ? mutable(next) : next;
      if (current !== next) {
        current = next;
        dep.changed();
      }
    },
  };
}
export function draft<T = any>(value?: T) {
  return cell(value, true);
}
// JS reports return different fields for ready, held and incomplete results.
// Components guard the branch with <Show>, outside TypeScript's narrowing scope.
type KeysOfUnion<T> = T extends unknown ? keyof T : never;
type ViewResult<T, K extends PropertyKey = KeysOfUnion<T>> = T extends object
  ? T & Partial<Record<Exclude<K, keyof T>, never>>
  : T;
export function derived<T>(read: () => T): Readonly<Cell<ViewResult<T>>> {
  // Keep model identity stable across click handlers. The navigation engines
  // explicitly reject rows copied from another selection or an older chart.
  let value: T,
    computed = -1;
  const sources = new Set<Subscribers>();
  function calculate() {
    const parent = collecting;
    collecting = sources;
    sources.clear();
    try {
      value = read();
      computed = revision;
      return value;
    } finally {
      collecting = parent;
    }
  }
  let sampled = false;
  // Some reports take seconds to compute. Don't start them until a view
  // actually reads them, and keep their lifetime tied to the component.
  const owner = getOwner();
  let memo: (() => T) | undefined;
  function refresh() {
    // Subscribe Solid to the latest dependencies without replacing a model
    // that was already handed to an event during this batch.
    const reuse =
      sampled &&
      sources.size > 0 &&
      Array.from(sources).every((s) => s.revision <= computed);
    const previous = value;
    sampled = false;
    calculate();
    if (reuse) value = previous;
    return value;
  }
  return {
    get value() {
      if (getObserver()) {
        memo ??= runWithOwner(owner, () => createMemo(refresh));
        memo();
      } else if (
        computed < 0 ||
        Array.from(sources).some((s) => s.revision > computed)
      ) {
        calculate();
        sampled = true;
      }
      if (collecting) for (const set of sources) collecting.add(set);
      return value as ViewResult<T>;
    },
  };
}
export function onMount(fn: () => unknown) {
  createEffect(
    () => true,
    () => {
      fn();
    },
  );
}
export function afterRender(fn?: () => any) {
  return Promise.resolve().then(() => {
    flush();
    return fn?.();
  });
}
function visit(value: any, seen = new Set()) {
  if (!value || typeof value !== "object" || seen.has(value)) return;
  seen.add(value);
  for (const item of Object.values(value)) visit(item, seen);
}
export function observe(
  source: any,
  callback: (value: any, previous?: any) => unknown,
  options: { deep?: boolean; immediate?: boolean; flush?: string } = {},
) {
  const read = (s: any) => (typeof s === "function" ? s() : s.value);
  const sample = () =>
    Array.isArray(source) ? source.map(read) : read(source);
  const take = () => {
    const value = sample();
    if (options.deep) visit(value);
    return value;
  };
  const same = (a: any, b: any) =>
    Array.isArray(a) && Array.isArray(b)
      ? a.length === b.length &&
        a.every((v: any, i: number) => Object.is(v, b[i]))
      : Object.is(a, b);
  let previous,
    first = true;
  if (options.flush === "sync") {
    let sources = new Set<Subscribers>();
    const reset = () => {
      for (const set of sources) set.delete(run);
      sources.clear();
    };
    function run() {
      reset();
      const parent = collecting;
      const old = previous;
      try {
        collecting = sources;
        previous = untrack(take);
      } finally {
        collecting = parent;
      }
      for (const set of sources) set.add(run);
      if (first ? options.immediate : options.deep || !same(previous, old)) {
        first = false;
        untrack(() => callback(previous, old));
      }
      first = false;
    }
    onCleanup(reset);
    run();
    // Native Solid props also update at the parent's render boundary.
    let applied = 0,
      revision = 0;
    createEffect(
      () => {
        take();
        return ++revision;
      },
      () => {
        if (!sources.size || (applied && !same(untrack(sample), previous)))
          run();
        applied = revision;
      },
    );
    return;
  }
  previous = untrack(take);
  if (options.immediate) untrack(() => callback(previous));
  createEffect(
    () => ({ value: take() }),
    ({ value }) => {
      const old = previous;
      const run = !same(value, old) || (!first && options.deep);
      first = false;
      previous = value;
      if (run) callback(value, old);
    },
  );
}
export const classes = (...items: any[]): string =>
  items
    .map((item) =>
      !item
        ? ""
        : Array.isArray(item)
          ? classes(...item)
          : typeof item === "object"
            ? Object.keys(item)
                .filter((k) => item[k])
                .join(" ")
            : String(item),
    )
    .filter(Boolean)
    .join(" ");
export function nodeRef(target: Cell) {
  let current;
  onCleanup(() => {
    if (target.value === current) target.value = null;
  });
  return (node: Element) => {
    current = node;
    target.value = node;
  };
}
export function bindNode(target: Cell, node: any) {
  target.value = node;
  return () => {
    if (target.value === node) target.value = null;
  };
}
export function makeEmitter(props: any) {
  return (event: string, ...args: any[]) =>
    props["on" + event.replace(/(^|-|:)(\w)/g, (_, p, c) => c.toUpperCase())]?.(
      ...args,
    );
}
export function cssValues(style: any) {
  if (!style || typeof style !== "object") return style;
  return Object.fromEntries(
    Object.entries(style).map(([k, v]) => [
      k.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase()),
      v,
    ]),
  );
}
export function toNumber(value: string) {
  return value.trim() !== "" && Number.isFinite(+value) ? +value : value;
}
export function toggleChoice(items: any[], value: any, checked: boolean) {
  return checked ? [...items, value] : items.filter((v) => v !== value);
}

// Dynamic <For> children can arrive after a native select's initial value.
// Apply it after insertion and when the list of available choices changes.
export function selectValue(read: () => unknown) {
  let element: HTMLSelectElement;
  const apply = () => {
    const next = String(read() ?? "");
    if (element && element.value !== next) element.value = next;
  };
  createEffect(read, apply);
  const observer = new MutationObserver(apply);
  onCleanup(() => observer.disconnect());
  return (node: HTMLSelectElement) => {
    element = node;
    observer.observe(element, { childList: true, subtree: true });
  };
}
