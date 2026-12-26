import { For, Show, createMemo, createSignal } from "solid-js";
import { ArrowRight, ExternalLink } from "../icons";
import {
  yiCommentaries,
  transcriptionURL,
  benyiRevision,
} from "../data/yiCommentaries.ts";
import {
  lineChange,
  relatedHexagrams,
  elementStudy,
  type StudyHex,
} from "../yiStudy.ts";
import Hexagram from "./HexagramCanvas.tsx";
import { sx } from "./YiReading.stylex";

export function Commentaries(props: { hex: StudyHex }) {
  const record = () => yiCommentaries[props.hex.name];
  return (
    <details>
      <summary>注疏对读 · 孔颖达与朱熹</summary>
      <div class={["yi-pair", sx.pair]}>
        <div>
          <a
            class={sx.source}
            href={transcriptionURL(record().revision)}
            target="_blank"
            rel="noreferrer"
          >
            孔颖达疏《周易正义》
            <ExternalLink size={14} />
          </a>
          <blockquote lang="zh-Hant">{record().kong}</blockquote>
        </div>
        <div>
          <a
            class={sx.source}
            href={transcriptionURL(benyiRevision(props.hex.number))}
            target="_blank"
            rel="noreferrer"
          >
            朱熹《原本周易本义》卷{props.hex.number <= 30 ? "一" : "二"}
            <ExternalLink size={14} />
          </a>
          <blockquote lang="zh-Hant">{record().zhuxi}</blockquote>
        </div>
      </div>
      <p>
        试着圈出两段中解释字义或卦象的词，再回看卦辞。用这些词解释生活例子时，你补进了哪些古人没有说的条件？
      </p>
      <small class={sx.caption}>
        节录自中文维基文库贡献者的繁体转录（
        <a
          class={sx.source}
          href="https://creativecommons.org/licenses/by-sa/4.0/deed.zh-hans"
          target="_blank"
          rel="noreferrer"
        >
          CC BY-SA 4.0
        </a>
        ），保留异体字。《本义》据四库全书本。点书名查上下文，本页未逐字校勘影印本。
      </small>
    </details>
  );
}

export function YiStudy(props: {
  hex: StudyHex;
  onOpen: (hex: StudyHex) => void;
  mask: number;
  onToggleLine: (i: number) => void;
  onClear: () => void;
  onLine: (line: number) => void;
}) {
  const elements = createMemo(() => elementStudy(props.hex));
  const related = createMemo(() => relatedHexagrams(props.hex));
  const [visible, setVisible] = createSignal(!!props.mask);
  const result = createMemo(() => lineChange(props.hex, props.mask));
  const target = () => result().changed;
  return (
    <>
      <details>
        <summary>五行生克 · {elements().name}</summary>
        <p>{elements().explanation}</p>
        <small class={sx.caption}>
          这里按八卦配五行比较上下两卦，取生活类比，不定体用或吉凶。相生依次为木、火、土、金、水，相克依次为木、土、水、火、金，两者都首尾相接。
        </small>
      </details>
      <details
        id="yi-move"
        open={visible()}
        onToggle={(e) => setVisible(e.currentTarget.open)}
      >
        <summary>动手试变 · 本卦与之卦</summary>
        <p>
          六爻从下往上数。点一下把阳爻变阴、阴爻变阳，再点还原。可以同时变几爻，看看上卦和下卦如何变化。
        </p>
        <div class={sx.controls} role="group" aria-label="试变爻位">
          <For each={props.hex.yaoci.slice(0, 6)}>
            {(y, i) => (
              <button
                aria-pressed={props.mask & (1 << i()) ? "true" : "false"}
                onClick={() => props.onToggleLine(i())}
              >
                <span
                  class={
                    result().moving.includes(i()) ? sx.marked : sx.unmarked
                  }
                >
                  {y.position}
                </span>
              </button>
            )}
          </For>
        </div>
        <div class={sx.diagram} aria-live="polite" aria-atomic="true">
          <div class={sx.stack}>
            <Hexagram
              bits={props.hex.bits}
              moving={visible() ? result().moving : []}
              size="small"
            />
            <span>本卦 · {props.hex.fullName}</span>
          </div>
          <ArrowRight size={18} />
          <div class={sx.stack}>
            <Hexagram bits={target().bits} size="small" />
            <span>
              {props.mask ? "之卦" : "未变"} · {target().fullName}
            </span>
          </div>
        </div>
        <Show when={props.mask !== 0}>
          <p>
            {target().guide.theme}。对照“{props.hex.guide.theme}
            ”，哪些条件改变了，哪些可以保持？
          </p>
          <div class={sx.links}>
            <For each={result().moving}>
              {(i) => (
                <button onClick={() => props.onLine(i + 1)}>
                  读{props.hex.yaoci[i].position}
                </button>
              )}
            </For>
            <button class={sx.action} onClick={() => props.onOpen(target())}>
              读{target().fullName} <ArrowRight size={14} />
            </button>
            <button onClick={props.onClear}>还原</button>
          </div>
        </Show>
        <small class={sx.caption}>
          只演示卦画的变化。选中的爻由你指定，之卦可供比较，不代表事情必然的结局。
        </small>
      </details>
      <details>
        <summary>换个角度 · 互卦、错卦与综卦</summary>
        <p>
          三种方法都从{props.hex.fullName}
          本卦出发。先看爻是怎么取的，再借下面的问题联系自己的处境。
        </p>
        <For each={related()}>
          {(item) => (
            <div class={sx.related}>
              <Hexagram size="tiny" bits={item.hex.bits} />
              <div>
                <Show
                  when={item.hex.number !== props.hex.number}
                  fallback={
                    <b>
                      {item.kind} · {item.hex.fullName}（仍为本卦）
                    </b>
                  }
                >
                  <button
                    class={sx.action}
                    onClick={() => props.onOpen(item.hex)}
                  >
                    {item.kind} · {item.hex.fullName} <ArrowRight size={14} />
                  </button>
                </Show>
                <div class={sx.caption}>
                  {item.method}
                  {item.ask}
                </div>
              </div>
            </div>
          )}
        </For>
      </details>
    </>
  );
}
