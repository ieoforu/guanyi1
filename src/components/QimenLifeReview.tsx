import { For, Show, createMemo } from "solid-js";
import { changeQuestionOutcome } from "../qimenQuestionResults.js";
import { sx } from "./QimenLifeForm.stylex";
import { reviewLabel, hasQimenFeedback } from "./QimenReviewModel.ts";
import type { QuestionResults } from "./QimenQuestionFeedback";

type Answer = QuestionResults["answers"][number];
interface ReviewProps {
  record: Parameters<typeof reviewLabel>[0] & {
    report: {
      caseInfo: {
        subject: string;
        deadline: string;
        situation: string;
        success: string;
        life?: { stepId: string; originalQuestion?: string };
      };
      chart: { input: string };
      life?: {
        decision?: {
          revisit: string;
          review?: { question: string; labels: string[] };
        };
        actions?: { id: string; text: string }[];
      };
    };
  };
  answer: Answer;
  busy: boolean;
  now: () => string;
  onChange: (change: (answer: Answer) => void) => void;
  onSave: () => void;
  onRead: () => void;
  onArchive: () => void;
  status: string;
}

const outcomes = ["达成", "尚未发生", "部分达成", "不达成", "无法核实"];
const reviewPrompts: Record<string, { question: string; labels: string[] }> = {
  offer: {
    question: "后来，收到书面通知了吗？",
    labels: [
      "收到了，岗位和待遇都写清了",
      "还在等正式通知",
      "收到了，部分条件还没写清",
      "对方已明确取消录用",
      "目前无法核实",
    ],
  },
  deposit: {
    question: "后来，押金退回来了吗？",
    labels: [
      "已全额到账",
      "还在等退款",
      "只退回了一部分",
      "已明确不退还",
      "目前无法核实",
    ],
  },
  contract: {
    question: "后来，双方签下合同了吗？",
    labels: [
      "双方已签署同一份合同",
      "还在等双方确认",
      "只有一方完成签署",
      "已确定不签约",
      "目前无法核实",
    ],
  },
};
const defaultLabels = [
  "已按标准达成",
  "还在等进展",
  "只达成了一部分",
  "已确定无法达成",
  "目前无法核实",
];

export default function QimenLifeReview(props: ReviewProps) {
  const info = createMemo(() => props.record.report.caseInfo);
  const prompts = () =>
    props.record.report.life?.decision?.review ??
    reviewPrompts[info().life?.stepId];
  const today = () => props.now().slice(0, 10);
  const chartDay = () => props.record.report.chart.input.slice(0, 10);
  const happened = () => ["达成", "部分达成"].includes(props.answer.outcome);
  const previous = () => props.record.feedback;
  return (
    <form
      class={["qm-page", "qm-review", sx.layout]}
      aria-label="记录进展"
      onSubmit={(e) => {
        e.preventDefault();
        props.onSave();
      }}
    >
      <div>
        <div class="qm-caption">
          {info().deadline} 回看　/　{info().subject || "本次问事"}
        </div>
        <h2>{prompts()?.question ?? props.answer.question}</h2>
        <Show when={info().life?.originalQuestion}>
          <p>原问题 · {info().life.originalQuestion}</p>
        </Show>
        <Show when={info().situation}>
          <p>当时的情况是「{info().situation}」。</p>
        </Show>
        <p>回看标准是「{info().success}」。</p>
        <Show when={props.record.report.life?.decision}>
          <aside aria-label="当时的建议">
            <h3>再看当时的建议</h3>
            <p>
              {
                props.record.report.life.actions?.find((a) => a.id === "action")
                  ?.text
              }
            </p>
            <p>{props.record.report.life.decision.revisit}</p>
            <small>可以记录与原先想法不符的情况。原报告会保留。</small>
          </aside>
        </Show>
        <Show when={hasQimenFeedback(props.record)}>
          <aside aria-label="已保存的进展">
            <h3>最近一次记录 · {reviewLabel(props.record)}</h3>
            <p>
              {previous().actual ||
                previous().questionResults?.answers[0]?.evidence}
            </p>
            <Show when={previous().actualDate}>
              <p>发生于 {previous().actualDate}</p>
            </Show>
          </aside>
        </Show>
      </div>
      <div class={sx.options}>
        <fieldset>
          <legend>现在的进展</legend>
          <For each={outcomes}>
            {(value, index) => (
              <label>
                <input
                  type="radio"
                  name="outcome"
                  required
                  value={value}
                  checked={props.answer.outcome === value}
                  onChange={() =>
                    props.onChange((answer) =>
                      changeQuestionOutcome(answer, value),
                    )
                  }
                />
                {(prompts()?.labels ?? defaultLabels)[index()]}
              </label>
            )}
          </For>
        </fieldset>
        <Show when={happened()}>
          <label>
            实际发生日期
            <input
              type="date"
              required
              min={chartDay()}
              max={today()}
              value={props.answer.occurredOn}
              onInput={(event) => {
                const value = event.currentTarget.value;
                props.onChange((answer) => {
                  answer.occurredOn = value;
                  if (answer.observedOn && value > answer.observedOn)
                    answer.observedOn = today();
                });
              }}
            />
          </label>
          <Show when={props.answer.occurredOn}>
            <p aria-live="polite">
              {props.answer.occurredOn > info().deadline
                ? "晚于原定回看日，按逾期记录。"
                : "在原定期限内。"}
            </p>
          </Show>
        </Show>
        <label>
          核实日期
          <input
            type="date"
            required
            min={chartDay()}
            max={today()}
            value={props.answer.observedOn || today()}
            onInput={(event) => {
              const value = event.currentTarget.value;
              props.onChange((answer) => {
                answer.observedOn = value;
              });
            }}
          />
        </label>
        <label>
          有什么可以核实的事实？
          <textarea
            required
            rows={3}
            maxlength={5000}
            value={props.answer.evidence}
            placeholder="写下实际收到的回复、凭证或仍在等待的事项。"
            onInput={(event) => {
              const value = event.currentTarget.value;
              props.onChange((answer) => {
                answer.evidence = value;
              });
            }}
          />
        </label>
        <button
          type="submit"
          class={["qm-primary", sx.primary]}
          disabled={props.busy}
        >
          {props.busy
            ? "正在保存…"
            : hasQimenFeedback(props.record)
              ? "追加回访"
              : "保存回访"}
          <span aria-hidden="true">→</span>
        </button>
        <p role="status" aria-live="polite">
          {props.status || "保存在当前浏览器，原问题与解读保持不变。"}
        </p>
        <div class="qm-inline-actions">
          <button type="button" onClick={() => props.onRead()}>
            返回解读
          </button>
          <button type="button" onClick={() => props.onArchive()}>
            查看研习档案 ↗
          </button>
        </div>
      </div>
    </form>
  );
}
