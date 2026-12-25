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
}
export default function QimenLifeReport(props: LifeReportProps) {
  const life = createMemo(() => props.report.life);
  const r = createMemo(() => life().reading);
  const info = createMemo(() => props.report.caseInfo);

  return (
    <>
      <article
        data-s-qimenlifereport=""
        aria-label="生活解读"
        class={["life-report", sx.lifeReport]}
      >
        <header data-s-qimenlifereport="">
          <span data-s-qimenlifereport="" class="origin-eyebrow">
            {life().title}
            {" / "}
            {life().stage}
          </span>
          <button
            data-s-qimenlifereport=""
            type="button"
            class="origin-link"
            onClick={() => {
              props.onExport?.();
            }}
          >
            {"导出报告 ↗"}
          </button>
        </header>
        <h2 data-s-qimenlifereport="">{info().questions}</h2>
        <p data-s-qimenlifereport="" class="context">
          {info().subject}
          {" · "}
          {props.report.chart.input.replace("T", " ")}
          {" 北京时间 · "}
          {props.report.chart.dun}
          {"遁"}
          {props.report.chart.ju}
          {"局"}
        </p>
        <Show
          when={r().paused}
          fallback={
            <p data-s-qimenlifereport="" class={["lead", sx.lead]}>
              {life().checkpoint}
            </p>
          }
        >
          <p data-s-qimenlifereport="" role="status" class={["lead", sx.lead]}>
            {r().paused}
          </p>
        </Show>
        <p data-s-qimenlifereport="" class="boundary">
          {life().boundary}
        </p>
        <div data-s-qimenlifereport="" class={["columns", sx.columns]}>
          <Show when={!r().paused}>
            <section data-s-qimenlifereport="">
              <h3 data-s-qimenlifereport="">{"从盘面看"}</h3>
              <h4 data-s-qimenlifereport="">{r().theme}</h4>
              <p data-s-qimenlifereport="">{r().lens}</p>
              <h4 data-s-qimenlifereport="">{"人和事的关系"}</h4>
              <p data-s-qimenlifereport="">
                {r().day}
                {r().hour}
                {r().relation}
              </p>
              <p data-s-qimenlifereport="">{r().meaning}</p>
              <div
                data-s-qimenlifereport=""
                class={["positions", sx.positions]}
              >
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
              <Show when={r().notes.length}>
                <Group>
                  <h4 data-s-qimenlifereport="">{"还要留意"}</h4>
                  <For each={r().notes}>
                    {(note) => <p data-s-qimenlifereport="">{note}</p>}
                  </For>
                </Group>
              </Show>
            </section>
          </Show>
          <section data-s-qimenlifereport="">
            <h3 data-s-qimenlifereport="">{"回到现实"}</h3>
            <h4 data-s-qimenlifereport="">{"根据你的记录"}</h4>
            <p data-s-qimenlifereport="">{info().situation}</p>
            <p data-s-qimenlifereport="">{life().evidenceNote}</p>
            <For each={life().actions}>
              {(item) => (
                <div data-s-qimenlifereport="">
                  <h4 data-s-qimenlifereport="">
                    {item.label}{" "}
                    <Show when={item.id === r().first}>
                      <small data-s-qimenlifereport="">
                        {"· 本局优先关注"}
                      </small>
                    </Show>
                  </h4>
                  <p data-s-qimenlifereport="">{item.text}</p>
                </div>
              )}
            </For>
          </section>
        </div>
        <footer data-s-qimenlifereport="">
          <h4 data-s-qimenlifereport="">
            {info().deadline}
            {" · 回看标准"}
          </h4>
          <p data-s-qimenlifereport="">
            {info().success}
            {"。这是你选的核对日期，盘面没有推算发生时间。"}
          </p>
          <button
            data-s-qimenlifereport=""
            type="button"
            class="origin-link"
            onClick={() => {
              props.onAgain?.();
            }}
          >
            {"返回提问 ↗"}
          </button>
        </footer>
      </article>
    </>
  );
}
