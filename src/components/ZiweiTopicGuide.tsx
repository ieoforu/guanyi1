import { sx } from "./ZiweiTopicGuide.stylex";
import { Group } from "../ui";
import { For, Show, merge } from "solid-js";
import { derived, makeEmitter } from "../state";
import ZiweiEventPath from "./ZiweiEventPath.tsx";
import ZiweiObservationWindow from "./ZiweiObservationWindow.tsx";
import ZiweiPatternFrame from "./ZiweiPatternFrame.tsx";
import { buildTopicGuide } from "../ziweiTopicGuide.js";
import "./ZiweiTopicGuide.css";
export default function ZiweiTopicGuide(incoming: any = {}) {
  const props = merge({ incomplete: false }, incoming);
  const emit = makeEmitter(props);
  const guide = derived(() =>
    buildTopicGuide(props as Parameters<typeof buildTopicGuide>[0]),
  );

  return (
    <>
      <section
        data-s-ziweitopicguide=""
        aria-label="本题解读与现实核对"
        class={"zguide " + sx.zguide}
      >
        <header data-s-ziweitopicguide="">
          <small data-s-ziweitopicguide="">
            {props.report.topic.name}
            {" · "}
            {guide.value.focus.name}
            {"在"}
            {guide.value.focus.branch}
          </small>
          <h4 data-s-ziweitopicguide="">{guide.value.title}</h4>
          <Show when={guide.value.plan.cause}>
            <p data-s-ziweitopicguide="" class="caution">
              {guide.value.plan.cause}
              {" 只看已核实的部分，暂不判断应期。"}
            </p>
          </Show>
          <Show when={guide.value.boundary}>
            <p data-s-ziweitopicguide="" role="status" class="caution">
              {guide.value.boundary}
              {" 此处只读本命。"}
            </p>
          </Show>
          <Show when={guide.value.event}>
            <p data-s-ziweitopicguide="">
              <b data-s-ziweitopicguide="">
                {guide.value.event.label}
                {"的核对标准"}
              </b>
              {"　"}
              {guide.value.event.required}
              {guide.value.event.separate}
              {" 盘面联系不足以确认这个结果。"}
            </p>
          </Show>
        </header>
        <div
          data-s-ziweitopicguide=""
          aria-label="解读顺序"
          class={"order " + sx.order}
        >
          <div data-s-ziweitopicguide="">
            <small data-s-ziweitopicguide="">{"一　主宫与身宫"}</small>
            <p data-s-ziweitopicguide="">{guide.value.plan.start}</p>
          </div>
          <div data-s-ziweitopicguide="">
            <small data-s-ziweitopicguide="">
              {"二　"}
              {guide.value.plan.mode}
            </small>
            <p data-s-ziweitopicguide="">{guide.value.plan.primary}</p>
          </div>
          <Show when={guide.value.plan.secondary}>
            <div data-s-ziweitopicguide="">
              <small data-s-ziweitopicguide="">{"三　补充条件"}</small>
              <p data-s-ziweitopicguide="">{guide.value.plan.secondary}</p>
            </div>
          </Show>
        </div>
        <div data-s-ziweitopicguide="" class="columns">
          <div data-s-ziweitopicguide="">
            <h5 data-s-ziweitopicguide="">{"盘面线索"}</h5>
            <p data-s-ziweitopicguide="">
              <b data-s-ziweitopicguide="">
                {guide.value.focus.name}
                {" · "}
                {guide.value.focus.stars}
              </b>
            </p>
            <p data-s-ziweitopicguide="">{guide.value.focus.anchor}</p>
            <Show when={guide.value.focus.question}>
              <p data-s-ziweitopicguide="">{guide.value.focus.question}</p>
            </Show>
          </div>
          <div data-s-ziweitopicguide="">
            <h5 data-s-ziweitopicguide="">{"现实核对"}</h5>
            <p data-s-ziweitopicguide="">{guide.value.action}</p>
            <p data-s-ziweitopicguide="" class="note">
              <b data-s-ziweitopicguide="">{"另一种解释"}</b>
              {"　"}
              {guide.value.counter}
            </p>
          </div>
        </div>
        <ZiweiEventPath
          candidate={props.candidate}
          topic={props.report.topic}
          guide={guide.value}
          interpretation={props.interpretation}
          date={props.date}
          timeIndex={props.timeIndex}
        />
        <div data-s-ziweitopicguide="" class={"links " + sx.links}>
          <For each={guide.value.links}>
            {(p) => (
              <p data-s-ziweitopicguide="">
                <small data-s-ziweitopicguide="">
                  {p.relation}
                  {" · "}
                  {p.name}
                </small>
                <b data-s-ziweitopicguide="">{p.stars}</b>
                <span data-s-ziweitopicguide="">
                  {p.subject}
                  {" · "}
                  {p.anchor}
                </span>
              </p>
            )}
          </For>
        </div>
        <Show when={guide.value.others.length}>
          <p data-s-ziweitopicguide="" class="note">
            {"另看"}
            {guide.value.others
              .map((p) => p.name + "（" + p.subject + "）")
              .join("、")}
            {"，按问题补充，不列入主宫三方四正。"}
          </p>
        </Show>
        <Show when={guide.value.prompts.length}>
          <div data-s-ziweitopicguide="" class="prompts">
            <h5 data-s-ziweitopicguide="">
              {"四化落在本命"}
              {guide.value.focus.name}
              {"，可以核对什么"}
            </h5>
            <For each={guide.value.prompts}>
              {(prompt) => (
                <div data-s-ziweitopicguide="">
                  <p data-s-ziweitopicguide="">
                    <b data-s-ziweitopicguide="">{prompt.hits.join("、")}</b>
                    {"　"}
                    {prompt.text}
                  </p>
                  <p data-s-ziweitopicguide="" class="note">
                    {
                      guide.value.plan.tests.find((t) => t.kind === prompt.kind)
                        ?.limit
                    }
                  </p>
                </div>
              )}
            </For>
          </div>
        </Show>
        <ZiweiPatternFrame
          chart={props.candidate.chart}
          branchIndex={guide.value.focus.branchIndex}
        />
        <ZiweiObservationWindow
          candidate={props.candidate}
          guide={guide.value}
          topicId={props.report.topic.id}
          interpretation={props.interpretation}
          date={props.date}
          timeIndex={props.timeIndex}
          onSelectDate={($event) => {
            emit("select-date", $event);
          }}
        />
        <details data-s-ziweitopicguide="" class="evidence">
          <summary data-s-ziweitopicguide="">
            {guide.value.date
              ? "本命与运限四化 · " + guide.value.date
              : "本命四化联系"}
          </summary>
          <p data-s-ziweitopicguide="" class="note">
            {
              "按承化星本命原位归组。生年看本命，十年大限看阶段，流年、流月看所选时间。同一星反复出现只算一条线索。"
            }
          </p>
          <For each={guide.value.held}>
            {(reason) => (
              <p data-s-ziweitopicguide="" class="caution">
                {reason}
              </p>
            )}
          </For>
          <Show when={!guide.value.entries.length}>
            <p data-s-ziweitopicguide="">
              {
                "已核实的层次中没有直接关联所选主题的四化，不能据此判断事件不会发生。"
              }
            </p>
          </Show>
          <For each={guide.value.entries}>
            {(g) => (
              <div data-s-ziweitopicguide="" class={"group " + sx.group}>
                <b data-s-ziweitopicguide="">
                  {g.star}
                  {" · 本命"}
                  {g.palace}
                  {"在"}
                  {g.branch}
                </b>
                <For each={g.marks}>
                  {(m) => (
                    <span data-s-ziweitopicguide="">
                      {m.layer}
                      {"化"}
                      {m.kind}
                      <Show when={m.layerPalace}>
                        <Group>
                          {"（"}
                          {m.layer}
                          {m.layerPalace}
                          {"）"}
                        </Group>
                      </Show>
                      {" · "}
                      {m.effect}
                    </span>
                  )}
                </For>
              </div>
            )}
          </For>
        </details>
        <For each={guide.value.conflicts}>
          {(conflict) => (
            <p data-s-ziweitopicguide="" class="caution">
              {conflict}
            </p>
          )}
        </For>
        <p data-s-ziweitopicguide="" class="note">
          {
            "宫位和四化可按当前排盘口径复算。生活情境是观易的提问示例，不能当作已经发生的事实或命中证据。"
          }
        </p>
      </section>
    </>
  );
}
