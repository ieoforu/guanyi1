import { sx as controls } from "./QimenLifeForm.stylex";
import { sx } from "./QimenLifeReport.stylex";
import { Group } from "../ui";
import { For, Show, createMemo } from "solid-js";

import "./QimenLifeReport.css";
interface LifeReading {
  theme: string;
  lens: string;
  day: string;
  hour: string;
  dayPalace: number;
  hourPalace: number;
  relation: string;
  meaning: string;
  prompts: string[];
  notes: string[];
  first: string;
}
interface LifeReportProps {
  report: {
    chart: { input: string; dun: string; ju: number };
    caseInfo: {
      questions: string;
      subject: string;
      situation: string;
      deadline: string;
      success: string;
    };
    life: {
      title: string;
      stage: string;
      checkpoint: string;
      boundary: string;
      evidenceNote: string;
      actions: { id: string; label: string; text: string }[];
      reading:
        | (LifeReading & { paused?: never })
        | ({ paused: string } & Partial<LifeReading>);
    };
  };
  onLocate?: (palace: number) => void;
  onExport?: () => void;
  onAgain?: () => void;
  onReview: () => void;
  reviewLabel?: string;
  perspectives?: import("@solidjs/web").JSX.Element;
}
export default function QimenLifeReport(props: LifeReportProps) {
  const life = createMemo(() => props.report.life);
  const r = createMemo(() => life().reading);
  const info = createMemo(() => props.report.caseInfo);

  const action = createMemo(() =>
    life().actions.find((item) => item.id === "action"),
  );
  const followUps = createMemo(() =>
    life().actions.filter((item) => item.id !== "action"),
  );
  return (
    <article
      aria-label="生活解读"
      class={["life-report", "qm-page", sx.lifeReport]}
    >
      <header>
        <span class="qm-caption">
          {info().subject}　/　{life().stage}
        </span>
        <button
          type="button"
          class="origin-link"
          onClick={() => props.onExport?.()}
        >
          导出报告 ↗
        </button>
      </header>
      <div class={sx.columns}>
        <section class="qm-next-step">
          <h2>{action()?.text || life().checkpoint}</h2>
          <Show when={r().paused}>
            <p role="status">{r().paused}</p>
          </Show>
          <p>{life().checkpoint}</p>
          <p>{life().evidenceNote}</p>
          <Show when={r().first === "action"}>
            <small>本局优先关注 · 核实进展</small>
          </Show>
          <details>
            <summary>当时的问题与进展</summary>
            <p>{info().questions}</p>
            <p>{info().situation}</p>
            <small>
              {life().title} · {props.report.chart.input.replace("T", " ")}{" "}
              北京时间 · {props.report.chart.dun}遁{props.report.chart.ju}局
            </small>
          </details>
        </section>
        <section>
          <For each={followUps()}>
            {(item) => (
              <div class="qm-follow-up">
                <h3>
                  {item.label}
                  <Show when={item.id === r().first}>
                    <small> · 本局优先关注</small>
                  </Show>
                </h3>
                <Show
                  when={item.id === "message"}
                  fallback={<p>{item.text}</p>}
                >
                  <blockquote>{item.text}</blockquote>
                </Show>
              </div>
            )}
          </For>
          <div class="qm-checkpoint">
            <h3>{info().deadline} · 回看标准</h3>
            <p>{info().success}。</p>
            <small>这是你选的核对日期，盘面没有推算发生时间。</small>
            <button
              type="button"
              class={["qm-primary", controls.primary]}
              onClick={() => props.onReview()}
            >
              {props.reviewLabel || "记录进展"}{" "}
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </section>
      </div>
      {props.perspectives}
      <Show when={!r().paused}>
        <details class="qm-symbols">
          <summary>从盘面看 · {r().theme}</summary>
          <p data-s-qimenlifereport="">{r().lens}</p>
          <h4 data-s-qimenlifereport="">{"人和事的关系"}</h4>
          <p data-s-qimenlifereport="">
            {r().day}
            {r().hour}
            {r().relation}
          </p>
          <p data-s-qimenlifereport="">{r().meaning}</p>
          <div data-s-qimenlifereport="" class={["positions", sx.positions]}>
            <button
              data-s-qimenlifereport=""
              type="button"
              class="origin-link"
              onClick={() => {
                props.onLocate?.(r().dayPalace);
              }}
            >
              {"在九宫看日干 ↗"}
            </button>
            <button
              data-s-qimenlifereport=""
              type="button"
              class="origin-link"
              onClick={() => {
                props.onLocate?.(r().hourPalace);
              }}
            >
              {"在九宫看时干 ↗"}
            </button>
          </div>
          <h4 data-s-qimenlifereport="">{"借星与神问自己"}</h4>
          <For each={r().prompts}>
            {(prompt) => <p data-s-qimenlifereport="">{prompt}</p>}
          </For>
          <Show when={r().notes?.length}>
            <Group>
              <h4 data-s-qimenlifereport="">{"还要留意"}</h4>
              <For each={r().notes}>
                {(note) => <p data-s-qimenlifereport="">{note}</p>}
              </For>
            </Group>
          </Show>
        </details>
      </Show>
      <footer>
        <small>{life().boundary}</small>
        <button
          type="button"
          class="origin-link"
          onClick={() => props.onAgain?.()}
        >
          返回提问 ↗
        </button>
      </footer>
    </article>
  );
}
