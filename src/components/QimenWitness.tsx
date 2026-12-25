import type witnesses from "../data/qimenWitnesses.json";
import { sx } from "./QimenWitness.stylex";
import { For, Show, merge } from "solid-js";

import "./QimenWitness.css";

type Witnesses = typeof witnesses;
export default function QimenWitness(incoming: {
  items?: Witnesses["witnesses"];
  sources?: Witnesses["sources"];
}) {
  const props = merge({ items: [], sources: [] }, incoming);
  const source = (id: string) => props.sources.find((s) => s.id === id);
  const preview = (w: Witnesses["witnesses"][number]) =>
    /^\/qimen-sources\/SSID-\d+-p\d{3}(?:-[0-9a-f]{16})?\.webp$/.test(
      w.preview || "",
    )
      ? w.preview
      : null;
  function safeLink(value?: string) {
    try {
      const u = new URL(value);
      return u.protocol === "https:" &&
        [
          "commons.wikimedia.org",
          "upload.wikimedia.org",
          "zh.wikisource.org",
        ].includes(u.hostname)
        ? u.href
        : null;
    } catch {
      return null;
    }
  }

  return (
    <>
      <Show when={props.items.length}>
        <div data-s-qimenwitness="" class="qm-witnesses">
          <For each={props.items}>
            {(w) => (
              <details
                data-s-qimenwitness=""
                class={["qm-witness", sx.qmWitness]}
              >
                <summary data-s-qimenwitness="">
                  {"核对书影 · "}
                  {w.section}{" "}
                  <span data-s-qimenwitness="">
                    {"PDF第"}
                    {w.page}
                    {"页"}
                  </span>
                </summary>
                <div data-s-qimenwitness="" class="qm-witness-body">
                  <p data-s-qimenwitness="">
                    {source(w.sourceId)?.title || w.sourceId}
                    {" · "}
                    {w.status}
                    {" · "}
                    {w.checkedAt}
                  </p>
                  <For each={w.transcripts}>
                    {(text, i) => (
                      <blockquote data-s-qimenwitness="">{text}</blockquote>
                    )}
                  </For>
                  <p data-s-qimenwitness="">{w.note}</p>
                  <Show when={preview(w)}>
                    <figure data-s-qimenwitness="">
                      <a
                        data-s-qimenwitness=""
                        href={preview(w)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <img
                          data-s-qimenwitness=""
                          src={preview(w)}
                          width={w.width}
                          height={w.height}
                          loading="lazy"
                          decoding="async"
                          alt={`${w.section}，原PDF第${w.page}页书影；点击可放大`}
                        />
                      </a>
                      <figcaption data-s-qimenwitness="">
                        {"整页缩览 · 点击放大；摘记按原页转录，标点整理。"}
                      </figcaption>
                    </figure>
                  </Show>
                  <div
                    data-s-qimenwitness=""
                    class={["qm-witness-links", sx.qmWitnessLinks]}
                  >
                    <Show when={safeLink(source(w.sourceId)?.pdfUrl)}>
                      <a
                        data-s-qimenwitness=""
                        href={
                          safeLink(source(w.sourceId).pdfUrl) +
                          "#page=" +
                          w.page
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {"原PDF · 第"}
                        {w.page}
                        {"页 ↗"}
                      </a>
                    </Show>
                    <Show when={safeLink(source(w.sourceId)?.filePage)}>
                      <a
                        data-s-qimenwitness=""
                        href={safeLink(source(w.sourceId).filePage)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {"文件来源与许可 ↗"}
                      </a>
                    </Show>
                  </div>
                  <p data-s-qimenwitness="">{source(w.sourceId)?.edition}</p>
                  <p data-s-qimenwitness="" class="qm-witness-digest">
                    {"原PDF SHA-256 "}
                    {source(w.sourceId)?.sha256 || "本历史报告未保存来源摘要"}
                  </p>
                  <p data-s-qimenwitness="">{w.reviewer}</p>
                </div>
              </details>
            )}
          </For>
        </div>
      </Show>
    </>
  );
}
