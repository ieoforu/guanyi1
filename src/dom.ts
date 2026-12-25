import { createEffect, onCleanup } from "solid-js";

export function toNumber(value: string) {
  return value.trim() !== "" && Number.isFinite(+value) ? +value : value;
}

// Replacing <For> options can reset a native select to its first item
// while the selected signal is unchanged. Reapply only for dynamic lists.
export function selectValue(read: () => unknown) {
  let element: HTMLSelectElement;
  let next: string;
  const apply = () => {
    if (element && element.value !== next) element.value = next;
  };
  createEffect(read, (value) => {
    next = String(value ?? "");
    apply();
  });
  const observer = new MutationObserver(apply);
  onCleanup(() => observer.disconnect());
  return (node: HTMLSelectElement) => {
    element = node;
    observer.observe(element, { childList: true, subtree: true });
  };
}
