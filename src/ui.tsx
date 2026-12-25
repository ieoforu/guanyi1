import {
  createEffect,
  createSignal,
  onCleanup,
  lazy,
  Loading,
  Errored,
  Show,
  type Component,
  type ParentComponent,
} from "solid-js";
import { Dynamic, type JSX } from "@solidjs/web";
import type { IconNode } from "lucide";

type Status = Component<{ error?: unknown }>;

function Pending(props: { status: Status }) {
  const [waiting, setWaiting] = createSignal(false);
  const [error, setError] = createSignal<Error>();
  const delay = setTimeout(() => setWaiting(true), 200);
  const timeout = setTimeout(() => setError(new Error("加载超时")), 30000);
  onCleanup(() => {
    clearTimeout(delay);
    clearTimeout(timeout);
  });
  return (
    <Show when={waiting()}>
      <props.status error={error()} />
    </Show>
  );
}

// Solid owns loading, cancellation on disposal and rejected import retries.
// The two workbenches additionally show their existing delayed loading page.
export function asyncPage<P extends object>(
  load: () => Promise<{ default: Component<P> }>,
  status?: Status,
): Component<P> {
  const Page = lazy(load);
  return (props) => (
    <Errored
      fallback={(error, reset) =>
        status ? (
          <Dynamic component={status} error={error()} />
        ) : (
          <div role="alert">
            内容载入失败。
            <button type="button" onClick={reset}>
              重新加载
            </button>
          </div>
        )
      }
    >
      <Loading fallback={status && <Pending status={status} />}>
        <Page {...props} />
      </Loading>
    </Errored>
  );
}

interface IconProps {
  scope?: Record<string, string>;
  size?: string | number;
  strokeWidth?: string | number;
  fill?: string;
  class?: JSX.ClassValue;
}
export function icon([, attrs, paths = []]: IconNode) {
  return (props: IconProps) => (
    <svg
      {...attrs}
      {...props.scope}
      width={props.size || 24}
      height={props.size || 24}
      fill={props.fill ?? String(attrs.fill ?? "none")}
      stroke-width={props.strokeWidth ?? 2}
      class={["lucide", props.class]}
      aria-hidden="true"
    >
      {paths.map(([tag, attr]) => (
        <Dynamic component={tag} {...attr} />
      ))}
    </svg>
  );
}
export const Group: ParentComponent = (props) => props.children;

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
