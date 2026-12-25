import { sx } from "./AccessMark.stylex";
import { cell, onMount, onCleanup, classes, makeEmitter } from "../state";
import NavSigil from "./NavSigil.tsx";
import { openPanel, restoreSession, account, panel } from "../privateAccess.js";
import "./AccessMark.css";
export default function AccessMark(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const pressed = cell(false);
  let timer,
    point,
    skip = false;
  function cancel() {
    clearTimeout(timer);
    pressed.value = false;
    point = null;
  }
  function down(e) {
    if (!e.isPrimary || e.button !== 0) return;
    skip = false;
    cancel();
    point = {
      x: e.clientX,
      y: e.clientY,
      tolerance: e.pointerType === "touch" ? 24 : 12,
    };
    pressed.value = true;
    // Touch already uses implicit capture. Explicit capture can fail in mobile WebViews.
    if (e.pointerType === "mouse")
      e.currentTarget.setPointerCapture?.(e.pointerId);
    timer = setTimeout(() => {
      cancel();
      skip = true;
      openPanel();
    }, 2000);
  }
  function move(e) {
    if (
      point &&
      Math.hypot(e.clientX - point.x, e.clientY - point.y) > point.tolerance
    ) {
      skip = true;
      cancel();
    }
  }
  function tap(e) {
    if (e.detail && skip) {
      skip = false;
      return;
    }
    emit("home");
  }
  function clearOtherTab(e) {
    if (e.key === "guanyi.account-change") {
      panel.value = null;
      account.value = null;
      restoreSession();
    }
  }
  onMount(() => {
    window.addEventListener("storage", clearOtherTab);
    window.addEventListener("blur", cancel);
  });
  onCleanup(() => {
    window.removeEventListener("storage", clearOtherTab);
    cancel();
    window.removeEventListener("blur", cancel);
  });

  return (
    <>
      <a
        data-s-accessmark=""
        href="#/home"
        aria-label="观易首页，长按两秒或按空格打开私人工作台"
        class={classes("wordmark", sx.wordmark, {
          "access-hold": pressed.value,
          "access-ready": account.value,
        })}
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
          {
            openPanel();
          }
        }}
        onClick={($event) => {
          $event.preventDefault();
          tap($event);
        }}
      >
        <NavSigil kind="home" />
        <strong data-s-accessmark="">{"观易"}</strong>
        <span data-s-accessmark="" class="wordmark-en">
          {"GUAN YI"}
        </span>
      </a>
    </>
  );
}
