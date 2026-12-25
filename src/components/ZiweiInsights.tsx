import { For, Show, createMemo } from "solid-js";
import { PROFESSIONAL_TOPICS } from "../ziweiTopicCatalog.js";
import {
  natalReading,
  palaceReading,
  palaceTitle,
} from "../ziweiPlainReading.js";
import { ZIWEI_BRANCH_POSITIONS } from "../ziweiBase.js";
import type { ReadingProps } from "./ZiweiPlainReading.tsx";
import { sx } from "./ZiweiInsights.stylex";
import "./ZiweiInsights.css";

type InsightProps = {
  chart: ReadingProps["candidate"]["chart"];
  mode: string;
  topicId: string;
  onTopic: (id: string) => void;
  onEvidence: (branchIndex: number, source: HTMLButtonElement) => void;
  onExplore: () => void;
};

const subjects = PROFESSIONAL_TOPICS.filter(
  ({ id }) => id !== "self" && id !== "review",
);
const prompts: Record<string, [string, string]> = {
  career: [
    "我适合怎样的工作？",
    "翻出一份心动的职位描述，把每天要做的事圈出来。哪些让你想试，哪些需要在面试时问清？",
  ],
  business: [
    "一个人做，还是找人一起？",
    "先合做一件两周内能交付的小事。开始前约定分工、收款和退出方式，结束后再谈长期合作。",
  ],
  money: [
    "怎样安排收入，更有余地？",
    "把上月实际到账的收入和固定支出列在一起。下个月若有一笔收入延期，哪些计划需要调整？",
  ],
  romance: [
    "怎样的相处让我自在？",
    "回想一次愉快的见面，你喜欢的是共同的兴趣、交流的节奏，还是彼此留出的空间？",
  ],
  marriage: [
    "两个人怎样安排共同生活？",
    "选一件反复讨论的家务或开支，分别说出希望怎么分，再约一个双方都能试行的办法。",
  ],
  relationship: [
    "我在一段关系里期待什么？",
    "这份盘只描述你的视角。把猜测换成一个对方能直接回答的问题，听听真实意愿。",
  ],
  study: [
    "什么样的学习节奏适合我？",
    "拿最近一次练习的错题做对照。是还没理解、时间不够，还是临场容易分心？选一种原因再练一周。",
  ],
  move: [
    "换个地方生活，要先想清什么？",
    "选一个普通工作日走一遍新通勤路线，把路上的时间、实际花费和可用的支持记下来。",
  ],
  home: [
    "怎样的住所让我安定？",
    "把通勤、每月总支出和安静程度排个序。再去看房时，带着最重要的两项逐一核对。",
  ],
  family: [
    "怎样照顾家人，也留出自己的时间？",
    "选一项最费力的照护任务，和家人商量谁能固定接手一次。",
  ],
  health: [
    "忙起来，我如何照顾自己？",
    "记录一周的睡眠和精力起伏，看看哪种安排让你恢复得更好。身体不适请及时就医，命盘无法判断疾病。",
  ],
  dispute: [
    "合作里的分歧从哪里来？",
    "把约定、已交付的内容和仍有争议的部分分开写。涉及权益时，请依据合同与专业意见处理。",
  ],
};
const selfTitles = {
  命宫: "你擅长的事",
  迁移: "走进新环境时",
  福德: "让自己恢复精力",
};

export default function ZiweiInsights(props: InsightProps) {
  const self = createMemo(() => props.mode === "self");
  const topic = createMemo(() =>
    self()
      ? PROFESSIONAL_TOPICS.find((item) => item.id === "self")
      : (subjects.find((item) => item.id === props.topicId) ?? subjects[0]),
  );
  const portrait = createMemo(() =>
    self() ? natalReading(props.chart) : null,
  );
  const rows = createMemo(() =>
    topic().palaces.map((name) => {
      const palace = props.chart.palaces.find((p) => p.name === name);
      const detail = palaceReading(props.chart, palace);
      const [row, col] = ZIWEI_BRANCH_POSITIONS[palace.branchIndex];
      return {
        branch: palace.branchIndex,
        row,
        col,
        palace: palaceTitle(name),
        source: detail.source,
        heading: self() ? selfTitles[name] : detail.headline,
        text:
          self() && name === "命宫"
            ? portrait().strength
            : detail.lines.join("。") + "。",
      };
    }),
  );
  return (
    <section
      class={["zi-insights", sx.section]}
      aria-label={self() ? "认识自己的解读" : "人生主题解读"}
    >
      <Show when={!self()}>
        <label class={["zi-topic", sx.topic]}>
          <span>想了解什么</span>
          <select
            value={topic().id}
            onChange={(event) => props.onTopic(event.currentTarget.value)}
          >
            <For each={subjects}>
              {(item) => <option value={item.id}>{item.name}</option>}
            </For>
          </select>
        </label>
      </Show>
      <header aria-live="polite">
        <h2>{self() ? portrait().title : prompts[topic().id][0]}</h2>
        <p>
          {self()
            ? "想想最近的一次选择，哪些描述和你的经历相符？"
            : "从几个侧面看这个问题，再和现实处境对照。"}
        </p>
      </header>
      <div class={sx.rows}>
        <For each={rows()}>
          {(row) => (
            <button
              type="button"
              class={["zi-insight", sx.insight]}
              data-palace={row.palace}
              onClick={(event) =>
                props.onEvidence(row.branch, event.currentTarget)
              }
            >
              <span class="zi-heading">{row.heading}</span>
              <span class="zi-copy">{row.text}</span>
              <span class={["zi-link", sx.link]}>
                <svg
                  viewBox="0 0 24 24"
                  width="21"
                  height="21"
                  aria-hidden="true"
                >
                  <path
                    d="M1 1h22v22H1zM6.5 1v22M17.5 1v22M1 6.5h22M1 17.5h22M12 1v5.5m0 11V23M1 12h5.5m11 0H23"
                    stroke="currentColor"
                    fill="none"
                    stroke-width=".9"
                    opacity=".68"
                  />
                  <rect
                    x={1 + 5.5 * (row.col - 1)}
                    y={1 + 5.5 * (row.row - 1)}
                    width="5.5"
                    height="5.5"
                    fill="currentColor"
                  />
                </svg>
                <span>
                  查看{row.palace}依据{" "}
                  <span class="zi-source">· {row.source}</span>
                </span>
                <span aria-hidden="true">↗</span>
              </span>
            </button>
          )}
        </For>
      </div>
      <aside class="zi-action">
        <h3>{self() ? "也给自己提个醒" : "可以试一试"}</h3>
        <p>{self() ? portrait().watch : prompts[topic().id][1]}</p>
      </aside>
      <Show when={self()}>
        <button type="button" class="zi-next" onClick={props.onExplore}>
          探索人生　<span>工作、关系与生活</span>　→
        </button>
      </Show>
    </section>
  );
}
