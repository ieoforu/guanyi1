import { For, Show, createSignal } from "solid-js";
import { lessons } from "../data/practiceCases.ts";
import { perspectives, type Visit, type Viewpoint } from "../perspectives.ts";
import { hexagrams } from "../engine.js";
import { type ReviewSeed } from "../practice.ts";
import { ArrowUpRight } from "../icons";
import { sx as s } from "./Practice.stylex";
import { sx } from "./Casebook.stylex";
export default function Casebook(props: {
  selected?: string;
  onSelect: (key: string) => void;
  onFollow: (view: Viewpoint, visit: Visit) => void;
  onReview: (entry: ReviewSeed) => void;
}) {
  const current = () =>
    lessons.find((x) => x.id === props.selected) ?? lessons[0];
  return (
    <section class={sx.root} data-page-shell="" aria-label="生活案例馆">
      <div class={s.eyebrow}>观易　 /　 生活练习</div>
      <h1 class={sx.name}>生活案例馆</h1>
      <p class={s.body}>
        先看一件事，再换个条件试试。以下均为教学设定，后续进展用于练习复盘，不代表真实访客经历。
      </p>
      <nav class={sx.choices} aria-label="选择案例">
        <For each={lessons}>
          {(lesson) => (
            <button
              class={sx.chip}
              type="button"
              aria-pressed={current() === lesson ? "true" : "false"}
              onClick={() => props.onSelect(lesson.id)}
            >
              {lesson.name}
            </button>
          )}
        </For>
      </nav>
      <Show when={current()} keyed>
        {(lesson) => {
          const [pick, setPick] = createSignal<number | null>(null);
          const subject = lesson.practice.topicId;
          const topic = perspectives[subject];
          const routes = [
            {
              view: "ziwei" as const,
              title: "紫微 · 长期习惯",
              body: lesson.ziwei,
              cta: "带着问题看命盘",
            },
            {
              view: "qimen" as const,
              title: "奇门 · 眼前局势",
              body: lesson.qimen,
              cta: "核对实际条件再起局",
            },
            {
              view: "library" as const,
              title: "易经 · 进退与变化",
              body: topic.practice,
              cta: "读" + hexagrams[topic.hex - 1].fullName,
            },
          ];
          const action = () => lesson.choices[pick()]?.[1] ?? lesson.check;
          return (
            <article class={s.stack}>
              <header class={s.block}>
                <span class={s.eyebrow}>
                  第 {String(lessons.indexOf(lesson) + 1).padStart(2, "0")}{" "}
                  例　/　{lesson.name}
                </span>
                <h2 class={s.title}>{lesson.question}</h2>
                <p class={s.body}>{lesson.fact}</p>
              </header>
              <h3 class={sx.nameplate}>{lesson.ask}</h3>
              <div class={sx.options}>
                <For each={lesson.choices}>
                  {(option, i) => (
                    <button
                      type="button"
                      class={sx.chip}
                      aria-pressed={pick() === i() ? "true" : "false"}
                      onClick={() => setPick(pick() === i() ? null : i())}
                    >
                      {option[0]}
                    </button>
                  )}
                </For>
              </div>
              <p aria-live="polite" class={sx.answer}>
                {action()}
              </p>
              <div class={s.block}>
                <h3 class={sx.nameplate}>同一件事，分三步看</h3>
                <p class={s.body}>
                  先分清习惯、眼前的条件和下一步行动。三个角度不互相计票。下方入口保留原问题，示例里的假设需要重新确认。
                </p>
                <div class={sx.options}>
                  <For each={routes}>
                    {(route) => (
                      <div class={s.stack}>
                        <span class={s.eyebrow}>{route.title}</span>
                        <p class={s.body}>{route.body}</p>
                        <button
                          class={sx.link}
                          type="button"
                          onClick={() =>
                            props.onFollow(route.view, {
                              subject,
                              question: lesson.question,
                              practice: lesson.practice,
                              ziTopic: lesson.topic,
                              caseKey: lesson.id,
                            })
                          }
                        >
                          {route.cta}
                          <ArrowUpRight size={15} />
                        </button>
                      </div>
                    )}
                  </For>
                </div>
              </div>
              <Show when={["mentor", "acting", "rent"].includes(lesson.id)}>
                <details>
                  <summary class={s.eyebrow}>
                    核对示例盘 · 北京 1990 年 6 月 15 日午间
                  </summary>
                  <p class={s.body}>
                    进入紫微后点「查看示例」。北京原始钟表 12
                    点，夏令时，真太阳时约
                    10:45。以下两条读法各自使用自己的依据。
                  </p>
                  <p class={s.body}>
                    {lesson.id === "rent"
                      ? "星系观察看辰位田宅的紫微、天相与地劫，酉位财帛无主星。查房屋交接和结算时，分开看交接责任、费用与凭据。"
                      : "星系观察从巳位官禄宫的天梁、文昌出发。可问指导、审核各占多少时间。若实际工作以轮值为主，优先核对排班。"}
                  </p>
                  <p class={s.body}>
                    飞星参考另取张世贤教学表。
                    {lesson.id === "rent"
                      ? "财帛宫干使紫微化科入田宅。可把付款凭证与房屋交接记录放在一起比对。实际退多少、何时到账，还得看约定和账单。"
                      : "官禄宫干使太阳化权入命宫，命宫干使天梁化科入官禄。可以问谁有决定权、谁的工作成果被看见。用授权文件和反馈记录分别核实。"}
                  </p>
                </details>
              </Show>
              <details class={s.block}>
                <summary class={s.eyebrow}>
                  翻到后来　·　用一种可能的进展检验判断
                </summary>
                <p class={s.body}>{lesson.after}</p>
              </details>
              <p class={s.body}>
                现在换成自己的经历。删除不适用的背景，只留一件能回头核对的事。
              </p>
              <div class={s.row}>
                <button
                  type="button"
                  class={s.primary}
                  onClick={() =>
                    props.onReview({
                      title: lesson.name,
                      question: lesson.question,
                      action: action(),
                      basis:
                        "课堂练习 · " +
                        lesson.ask +
                        (pick() === null
                          ? ""
                          : "　假设" + lesson.choices[pick()][0]),
                    })
                  }
                >
                  用我的情况做复盘
                </button>
                <a href="#/notebook" class={s.inline}>
                  我的观易 ↗
                </a>
              </div>
            </article>
          );
        }}
      </Show>
    </section>
  );
}
