import { sx } from "./SharedReading.stylex";
import { cell, onMount } from "../state";

import "./SharedReading.css";
export default function SharedReading(incoming: any = {}) {
  const props = incoming;
  const content = cell("正在打开解读…");
  onMount(async () => {
    try {
      const res = await fetch("/api/share", {
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
        headers: {
          "X-Guanyi-Share": props.token,
        },
      });
      const data = await res.json();
      if (!res.ok || !data.text) throw Error();
      content.value = data.text;
    } catch {
      content.value = "无法打开这份解读。链接可能已过期或已被撤销。";
    }
  });

  return (
    <>
      <main data-s-sharedreading="" class={"shared " + sx.shared}>
        <header data-s-sharedreading="">{"观 易　 /　只读分享"}</header>
        <h1 data-s-sharedreading="">{"紫微解读"}</h1>
        <p data-s-sharedreading="" aria-live="polite">
          {content.value}
        </p>
        <footer data-s-sharedreading="">
          {"由分享者选编，内容可能包含 AI 解读，仅供参考。"}
        </footer>
      </main>
    </>
  );
}
