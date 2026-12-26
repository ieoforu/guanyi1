import { sx as controls } from "./QimenLifeForm.stylex";
import { sx } from "./QimenLifeReport.stylex";
import { Group } from "../ui";
import { For, Show, createMemo } from "solid-js";

import "./QimenLifeReport.css";
interface LifeReading {
  theme: string;
  lens: string;
  bridge?: string;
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
    chart: {
      input: string;
      dun: string;
      ju: number;
      steps?: { id: string; text: string }[];
    };
    sourcesSnapshot?: { id: string; title: string }[];
    caseInfo: {
      questions: string;
      life?: { originalQuestion?: string };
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
      decision?: {
        question: string;
        answer: string;
        revisit: string;
        alternatives: { condition: string; action: string }[];
      };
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
  onPractice?: (entry: import("../practice").ReviewSeed) => void;
  perspectives?: import("@solidjs/web").JSX.Element;
}
export default function QimenLifeReport(props: LifeReportProps) {
  const life = createMemo(() => props.report.life);
  const r = createMemo(() => life().reading);
  const info = createMemo(() => props.report.caseInfo);
  const decision = () => life().decision;
  function recordPractice() {
    const d = decision();
    props.onPractice?.({
      due: info().deadline,
      title: life().title + " · " + life().stage,
      question: info().life?.originalQuestion || info().questions,
      action: action()?.text || life().checkpoint,
      basis: [
        d && d.question + d.answer,
        life().checkpoint,
        r().paused || r().bridge,
        d?.revisit,
        "核对标准 · " + info().success,
      ]
        .filter(Boolean)
        .join("\n"),
    });
  }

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
          <Show when={info().life?.originalQuestion}>
            <p class={sx.original}>{info().life.originalQuestion}</p>
          </Show>
          <h2>{action()?.text || life().checkpoint}</h2>
          <Show when={r().paused}>
            <p role="status">{r().paused}</p>
          </Show>
          <Show when={decision()}>
            <p>
              <small>
                {decision().question} {decision().answer}
              </small>
            </p>
          </Show>
          <p>{life().checkpoint}</p>
          <p>{life().evidenceNote}</p>
          <Show when={r().bridge}>
            <aside aria-label="本局与现实核对" class={sx.bridge}>
              <small>盘上提示 · 现代类比</small>
              <p>{r().bridge}</p>
            </aside>
          </Show>
          <Show when={r().first === "action"}>
            <small>本局优先关注 · 核实进展</small>
          </Show>
          <Show when={decision()}>
            <div class={sx.revisit}>
              <small>什么情况会改变这个建议？</small>
              <p>{decision().revisit}</p>
              <Show when={decision().alternatives.length}>
                <details>
                  <summary>对照其他情况</summary>
                  <For each={decision().alternatives}>
                    {(alt) => (
                      <p>
                        <small>{alt.condition}　</small>
                        {alt.action}
                      </p>
                    )}
                  </For>
                </details>
              </Show>
            </div>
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
            <Show when={props.onPractice}>
              <button
                type="button"
                class="origin-link"
                onClick={recordPractice}
              >
                把这一步记入我的复盘 ↗
              </button>
            </Show>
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
          <Show when={props.report.chart.steps?.length}>
            <details class={sx.lesson}>
              <summary>这张盘怎样排出来？</summary>
              <For each={props.report.chart.steps}>
                {(step) => (
                  <p>
                    {step.text}
                    <small> 〔{step.id}〕</small>
                  </p>
                )}
              </For>
              <For
                each={props.report.sourcesSnapshot?.filter((source) =>
                  props.report.chart.steps.some((s) => s.id === source.id),
                )}
              >
                {(source) => (
                  <p>
                    <small>
                      〔{source.id}〕{source.title}
                    </small>
                  </p>
                )}
              </For>
              <p>
                这些来源用于核对盘面。生活建议由观易整理，不能当成原书的判断。
              </p>
            </details>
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
