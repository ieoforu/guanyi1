import { sx } from "./AccessMark.stylex";
import { createSignal, onSettled } from "solid-js";
import type { JSX } from "@solidjs/web";
import NavSigil from "./NavSigil.tsx";
import { openPanel, syncAccountChange, account } from "../privateAccess.js";
import "./AccessMark.css";
export default function AccessMark(incoming: {
  onHome: () => void;
  class?: string;
  children?: JSX.Element;
}) {
  const [pressed, setPressed] = createSignal(false);
  let timer: ReturnType<typeof setTimeout>,
    point: { x: number; y: number; tolerance: number; id: number } | null =
      null,
    skip = false;
  function cancel() {
    clearTimeout(timer);
    setPressed(false);
    point = null;
  }
  const down: JSX.EventHandler<HTMLAnchorElement, PointerEvent> = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    skip = false;
    cancel();
    point = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      tolerance: e.pointerType === "touch" ? 24 : 12,
    };
    setPressed(true);
    // Touch already uses implicit capture. Explicit capture can fail in mobile WebViews.
    if (e.pointerType === "mouse")
      e.currentTarget.setPointerCapture?.(e.pointerId);
    timer = setTimeout(() => {
      cancel();
      skip = true;
      openPanel();
    }, 2000);
  };
  function move(e: PointerEvent) {
    if (
      point?.id === e.pointerId &&
      Math.hypot(e.clientX - point.x, e.clientY - point.y) > point.tolerance
    ) {
      skip = true;
      cancel();
    }
  }
  function tap(e: MouseEvent) {
    if (e.detail && skip) {
      skip = false;
      return;
    }
    incoming.onHome();
  }
  function clearOtherTab(e: StorageEvent) {
    if (e.key === "guanyi.account-change") void syncAccountChange();
  }
  onSettled(() => {
    window.addEventListener("storage", clearOtherTab);
    window.addEventListener("blur", cancel);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", clearOtherTab);
      window.removeEventListener("blur", cancel);
    };
  });

  return (
    <>
      <a
        data-s-accessmark=""
        href="#/home"
        aria-label="观易首页，长按两秒或按空格打开私人工作台"
        class={[
          "wordmark",
          incoming.class,
          sx.wordmark,
          {
            "access-hold": pressed(),
            "access-ready": !!account(),
          },
        ]}
        onContextMenu={($event) => {
          $event.preventDefault();
        }}
        onDragStart={($event) => {
          $event.preventDefault();
        }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={cancel}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onKeyDown={($event) => {
          if ($event.key !== " ") return;
          $event.preventDefault();
          if (!$event.repeat) openPanel();
        }}
        onClick={($event) => {
          $event.preventDefault();
          tap($event);
        }}
      >
        {incoming.children ?? (
          <>
            <NavSigil kind="home" />
            <strong data-s-accessmark="">{"观易"}</strong>
            <span data-s-accessmark="" class="wordmark-en">
              {"GUAN YI"}
            </span>
          </>
        )}
      </a>
    </>
  );
}
