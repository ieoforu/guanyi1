import { createEffect, createSignal } from "solid-js";
import { sx } from "./SharedReading.stylex";
import "./SharedReading.css";

const loading = "正在打开解读…";
const unavailable = "无法打开这份解读。链接可能已过期或已被撤销。";

export default function SharedReading(incoming: { token: string }) {
  const [content, setContent] = createSignal<string>(loading);
  async function load(token: string, signal: AbortSignal) {
    try {
      const res = await fetch("/api/share", {
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
        signal,
        headers: { "X-Guanyi-Share": token },
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      if (typeof data.text !== "string" || !data.text) throw new Error();
      if (!signal.aborted) setContent(data.text);
    } catch {
      if (!signal.aborted) setContent(unavailable);
    }
  }
  createEffect(
    () => incoming.token,
    (token) => {
      const controller = new AbortController();
      setContent(loading);
      void load(token, controller.signal);
      return () => controller.abort();
    },
  );
  return (
    <main data-s-sharedreading="" class={["shared", sx.shared]}>
      <header data-s-sharedreading="">观 易　 /　只读分享</header>
      <h1 data-s-sharedreading="">紫微解读</h1>
      <p data-s-sharedreading="" aria-live="polite">
        {content()}
      </p>
      <footer data-s-sharedreading="">
        由分享者选编，内容可能包含 AI 解读，仅供参考。
      </footer>
    </main>
  );
}
