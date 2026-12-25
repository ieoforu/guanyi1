import { createEffect, createSignal, onCleanup, Show } from "solid-js";
import { Dynamic } from "@solidjs/web";
import { classes } from "./state";
export function asyncPage(options: any) {
  const load = options.loader || options;
  let pending;
  return (props: any) => {
    const [page, setPage] = createSignal<any>(null),
      [error, setError] = createSignal<any>(null);
    let alive = true;
    const [waiting, showWaiting] = createSignal(!options.delay);
    const delay =
      options.delay && setTimeout(() => showWaiting(true), options.delay);
    const timer =
      options.timeout &&
      setTimeout(() => setError(new Error("加载超时")), options.timeout);
    function stopTimers() {
      clearTimeout(timer);
      clearTimeout(delay);
    }
    (pending ||= load()).then(
      (m) => {
        if (alive) {
          stopTimers();
          setPage(() => m.default);
        }
      },
      (e) => {
        pending = null;
        if (alive) {
          stopTimers();
          setError(e);
        }
      },
    );
    onCleanup(() => {
      alive = false;
      stopTimers();
    });
    return (
      <Show
        when={page()}
        fallback={
          <Show when={error() || waiting()}>
            <Dynamic
              component={
                error() ? options.errorComponent : options.loadingComponent
              }
              name={props.name}
              error={error()}
            />
          </Show>
        }
      >
        {(C) => <Dynamic component={C()} {...props} />}
      </Show>
    );
  };
}
export function icon([, attrs, paths]: any) {
  return (props: any) => (
    <svg
      {...attrs}
      {...props.scope}
      width={props.size || 24}
      height={props.size || 24}
      stroke-width={props.strokeWidth ?? 2}
      class={classes("lucide", props.class)}
      aria-hidden="true"
    >
      {paths.map(([tag, attr]) => (
        <Dynamic component={tag} {...attr} />
      ))}
    </svg>
  );
}
export const Group = (props: any) => props.children;

// Keep the outgoing text visually present for the CSS transition without
// retaining its reactive subtree or announcing it twice to screen readers.
export function transitionText(
  name: "chapter" | "toast",
  key: () => string,
  skip = () => false,
) {
  let element: HTMLElement, previous: HTMLElement;
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  function leave(node: HTMLElement) {
    node.setAttribute("aria-hidden", "true");
    node.classList.add(name + "-leave-active");
    element.parentElement?.append(node);
    void node.offsetHeight;
    node.classList.add(name + "-leave-to");
    setTimeout(() => node.remove(), 700);
  }
  createEffect(key, () => {
    if (!element) return;
    const next = element.cloneNode(true) as HTMLElement;
    if (!reduced() && !skip() && (previous || name === "toast")) {
      if (previous) leave(previous);
      element.classList.add(name + "-enter-active", name + "-enter-from");
      void element.offsetHeight;
      element.classList.remove(name + "-enter-from");
      const timer = setTimeout(
        () => element.classList.remove(name + "-enter-active"),
        950,
      );
      previous = next;
      return () => {
        clearTimeout(timer);
        element.classList.remove(name + "-enter-active");
      };
    }
    previous = next;
  });
  onCleanup(() => {
    if (name === "toast" && previous && !reduced()) leave(previous);
  });
  return (node: HTMLElement) => {
    element = node;
  };
}
