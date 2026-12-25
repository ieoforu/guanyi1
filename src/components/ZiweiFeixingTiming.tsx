import { sx } from "./ZiweiFeixingTiming.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewFeixingTiming } from "../ziweiFeixingTiming.js";
import "./ZiweiFeixingTiming.css";
export default function ZiweiFeixingTiming(incoming: any = {}) {
  const props = incoming;
  const r = derived(() =>
    reviewFeixingTiming(
      props.candidate,
      props.date,
      props.timeIndex,
      props.periods,
    ),
  );
  const landing = (p) => `${p.branch} · 本命${p.name}（${p.ganzhi}）`;

  return (
    <>
      <details
        data-s-ziweifeixingtiming=""
        aria-label="飞星资料月日时公式核对"
        class={"zft " + sx.zft}
      >
        <summary data-s-ziweifeixingtiming="">
          {"另核飞星资料的月、日、时位置"}
        </summary>
        <Show
          when={r.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweifeixingtiming="">
                {"查询"}
                {r.value.scope.queryDate}
                {"，采用"}
                {r.value.scope.effectiveDate}
                {" · "}
                {r.value.scope.month}
                {"月"}
                {r.value.scope.day}
                {"日"}
                {r.value.scope.leap ? "（闰月）" : ""}
                {"。"}
                {r.value.basis.dayNote}
              </p>
              <p data-s-ziweifeixingtiming="">
                {r.value.scope.yearBoundary}
                {"（"}
                {r.value.scope.yearGanzhi}
                {"）；本命寅宫为"}
                {r.value.scope.tiger.name}
                {"，以流年同名宫所在的本命"}
                {r.value.scope.firstMonth.name}
                {"（"}
                {r.value.scope.firstMonth.ganzhi}
                {"）起正月。"}
              </p>
              <For each={r.value.rows}>
                {(row) => (
                  <article data-s-ziweifeixingtiming="">
                    <h5 data-s-ziweifeixingtiming="">
                      {row.label}
                      {"位置"}
                    </h5>
                    <Show
                      when={row.referenceStatus === "held"}
                      fallback={
                        <Group>
                          <p data-s-ziweifeixingtiming="">
                            {"本节公式："}
                            {landing(row.referenceLanding)}
                            {"。"}
                          </p>
                          <Show
                            when={row.comparisonStatus === "ready"}
                            fallback={
                              <p data-s-ziweifeixingtiming="" role="status">
                                {row.reason}
                              </p>
                            }
                          >
                            <p data-s-ziweifeixingtiming="">
                              {"当前软件："}
                              {landing(row.softwareLanding)}
                              {"。"}
                              {row.agrees ? "位置相同" : "位置不同，分别保留"}
                              {"。"}
                            </p>
                          </Show>
                          <p data-s-ziweifeixingtiming="">{row.rule}</p>
                        </Group>
                      }
                    >
                      <p data-s-ziweifeixingtiming="" role="status">
                        {row.reason}
                      </p>
                    </Show>
                    <p data-s-ziweifeixingtiming="" class="zft-note">
                      {"公式依据："}
                      <a
                        data-s-ziweifeixingtiming=""
                        href={row.source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {row.source.title}
                      </a>
                      {" · "}
                      {row.source.locator}
                      {"。"}
                    </p>
                  </article>
                )}
              </For>
              <p data-s-ziweifeixingtiming="" class="zft-note">
                {r.value.boundary}
              </p>
            </Group>
          }
        >
          <p data-s-ziweifeixingtiming="" role="status">
            {r.value.reason}
          </p>
        </Show>
        <For each={r.value.sources}>
          {(s) => (
            <p data-s-ziweifeixingtiming="" class="zft-note">
              {s.identity}
            </p>
          )}
        </For>
      </details>
    </>
  );
}
