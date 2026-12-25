import { sx } from "./ZiweiLifeOverview.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived, makeEmitter } from "../state";
import ZiweiPatternFrame from "./ZiweiPatternFrame.tsx";
import {
  buildZiweiLifeReading,
  buildNatalOutline,
} from "../ziweiLifeReading.js";
import { reviewReadingChart } from "../ziweiReadingLens.js";
import "./ZiweiLifeOverview.css";
export default function ZiweiLifeOverview(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const verified = derived(() =>
    props.candidate
      ? reviewReadingChart(props.candidate)
      : {
          status: "ready",
        },
  );
  const outline = derived(
    () => verified.value.status === "ready" && buildNatalOutline(props.chart),
  );
  const areas = derived(() =>
    outline.value ? buildZiweiLifeReading(props.chart) : [],
  );

  return (
    <>
      <section
        data-s-ziweilifeoverview=""
        aria-label="本命盘解读"
        class={"zlife " + sx.zlife}
      >
        <Show
          when={!outline.value}
          fallback={
            <Group>
              <header data-s-ziweilifeoverview="">
                <p
                  data-s-ziweilifeoverview=""
                  class={"zlife-kicker " + sx.zlifeKicker}
                >
                  {"本命盘解读 · 命身与三方四正"}
                </p>
                <h3 data-s-ziweilifeoverview="">
                  {"命宫 · "}
                  {outline.value.positions[0].stars}
                  <small data-s-ziweilifeoverview="">
                    {"身宫在"}
                    {outline.value.body}
                  </small>
                </h3>
                <p data-s-ziweilifeoverview="">{outline.value.focus}</p>
                <Show when={props.candidateCount > 1}>
                  <p data-s-ziweilifeoverview="" class="zlife-note">
                    {
                      "当前只解读所选的一份候选盘。若出生时间未确定，切换候选后请先比较命身和四化落点。"
                    }
                  </p>
                </Show>
              </header>
              <div data-s-ziweilifeoverview="" class="zlife-axis">
                <For each={outline.value.positions}>
                  {(p, i) => (
                    <button
                      data-s-ziweilifeoverview=""
                      type="button"
                      onClick={() => {
                        emit("read-palace", p.branchIndex);
                      }}
                    >
                      <small data-s-ziweilifeoverview="">
                        {["本宫", "三合", "三合", "对宫"][i()]}
                        {" · "}
                        {p.name}
                        {"在"}
                        {p.branch}
                      </small>
                      <strong data-s-ziweilifeoverview="">{p.stars}</strong>
                      <span data-s-ziweilifeoverview="">{p.anchor}</span>
                    </button>
                  )}
                </For>
              </div>
              <p data-s-ziweilifeoverview="" class="zlife-note">
                {
                  "命宫看选择，官禄看执行，财帛看资源，迁移看外部环境。点宫位可查看主辅星、庙旺和出处。"
                }
              </p>
              <h4 data-s-ziweilifeoverview="" class="zlife-title">
                {"生年四化"}
              </h4>
              <p data-s-ziweilifeoverview="" class="zlife-note">
                {
                  "禄看资源，权看主导，科看呈现与认可，忌看牵挂与反复。每条问题只对应这颗星所在的本命宫位。"
                }
              </p>
              <div
                data-s-ziweilifeoverview=""
                class={"zlife-line " + sx.zlifeLine}
              >
                <For each={outline.value.changes}>
                  {(c) => (
                    <button
                      data-s-ziweilifeoverview=""
                      type="button"
                      onClick={() => {
                        emit("read-palace", c.branchIndex);
                      }}
                    >
                      <b data-s-ziweilifeoverview="">
                        {c.star}
                        {"化"}
                        {c.kind}
                        {" · "}
                        {c.palace}
                      </b>
                      <span data-s-ziweilifeoverview="">{c.question}</span>
                      <small data-s-ziweilifeoverview="">
                        {c.subject}
                        {" ↗"}
                      </small>
                    </button>
                  )}
                </For>
              </div>
              <Show when={outline.value.tension}>
                <p data-s-ziweilifeoverview="">{outline.value.tension}</p>
              </Show>
              <ZiweiPatternFrame
                chart={props.chart}
                branchIndex={outline.value.positions[0].branchIndex}
                choose={true}
              />
              <h4 data-s-ziweilifeoverview="" class="zlife-title">
                {"把盘面放回生活"}
              </h4>
              <p data-s-ziweilifeoverview="" class="zlife-note">
                {
                  "以下是从传统象意提出的核对问题。用具体经历检验，反例也要保留。单凭盘面无法认定个人特质或未来结果。"
                }
              </p>
              <div
                data-s-ziweilifeoverview=""
                class={"zlife-grid " + sx.zlifeGrid}
              >
                <For each={areas.value}>
                  {(area) => (
                    <article data-s-ziweilifeoverview="">
                      <h4 data-s-ziweilifeoverview="">{area.title}</h4>
                      <p data-s-ziweilifeoverview="" class="zlife-fact">
                        {area.headline}
                      </p>
                      <p data-s-ziweilifeoverview="">
                        {area.example || area.intro}
                      </p>
                      <p data-s-ziweilifeoverview="" class="zlife-check">
                        <b data-s-ziweilifeoverview="">{"可以核对"}</b>
                        {area.check.observe}
                      </p>
                      <p data-s-ziweilifeoverview="" class="zlife-note">
                        {area.check.alternative}
                      </p>
                      <details data-s-ziweilifeoverview="">
                        <summary data-s-ziweilifeoverview="">
                          {"宫位依据与其他解释"}
                        </summary>
                        <Show when={area.example}>
                          <p data-s-ziweilifeoverview="">{area.intro}</p>
                        </Show>
                        <For each={area.changes}>
                          {(change) => (
                            <p data-s-ziweilifeoverview="">{change}</p>
                          )}
                        </For>
                        <For each={area.tensions}>
                          {(tension) => (
                            <p data-s-ziweilifeoverview="">{tension}</p>
                          )}
                        </For>
                        <ul data-s-ziweilifeoverview="">
                          <For each={area.related}>
                            {(palace) => (
                              <li data-s-ziweilifeoverview="">{palace}</li>
                            )}
                          </For>
                        </ul>
                        <Show when={area.limit}>
                          <p data-s-ziweilifeoverview="">{area.limit}</p>
                        </Show>
                      </details>
                      <button
                        data-s-ziweilifeoverview=""
                        type="button"
                        onClick={() => {
                          emit("read-palace", area.branchIndex);
                        }}
                      >
                        {"细读"}
                        {area.name}{" "}
                        <span data-s-ziweilifeoverview="" aria-hidden="true">
                          {"↗"}
                        </span>
                      </button>
                    </article>
                  )}
                </For>
              </div>
            </Group>
          }
        >
          <p data-s-ziweilifeoverview="" role="status">
            {verified.value.reason || "命身资料不完整，请重新核对排盘。"}
          </p>
        </Show>
      </section>
    </>
  );
}
