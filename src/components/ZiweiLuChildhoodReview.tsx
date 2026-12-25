import { sx } from "./ZiweiLuChildhoodReview.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewLuChildhood } from "../ziweiLuChildhood.js";
import "./ZiweiLuChildhoodReview.css";
export default function ZiweiLuChildhoodReview(incoming: any = {}) {
  const props = incoming;
  const r = derived(() =>
    reviewLuChildhood(
      props.candidate,
      props.date,
      props.timeIndex,
      props.periods,
    ),
  );

  return (
    <>
      <details
        data-s-ziweiluchildhoodreview=""
        aria-label="童限文献核对"
        class={"zlc " + sx.zlc}
      >
        <summary data-s-ziweiluchildhoodreview="">
          {"起运以前，另核童限的观察宫位"}
        </summary>
        <p data-s-ziweiluchildhoodreview="">{r.value.source.distinction}</p>
        <p data-s-ziweiluchildhoodreview="" role="status">
          {r.value.reason}
        </p>
        <Show when={r.value.status !== "held"}>
          <Group>
            <p data-s-ziweiluchildhoodreview="" class="zlc-note">
              {r.value.ageBasis}
            </p>
            <Show when={r.value.status === "ready"}>
              <Group>
                <p data-s-ziweiluchildhoodreview="">
                  {"本节年龄宫位与软件"}
                  {r.value.software.name || "未标层次"}
                  {r.value.software.landing
                    ? "落本命" + r.value.software.landing
                    : "落点缺失"}
                  {"："}
                  {r.value.software.agrees
                    ? "对应一致"
                    : "存在差异，保留两者分别核对"}
                  {"。"}
                </p>
                <dl data-s-ziweiluchildhoodreview="">
                  <For each={r.value.palaces}>
                    {(p) => (
                      <div data-s-ziweiluchildhoodreview="">
                        <dt data-s-ziweiluchildhoodreview="">
                          {p.relation}
                          {" · "}
                          {p.name} {p.ganzhi}
                        </dt>
                        <dd data-s-ziweiluchildhoodreview="">
                          {"主星："}
                          {p.major.join("、") || "无十四主星"}
                          <br data-s-ziweiluchildhoodreview="" />
                          {"辅星："}
                          {p.support.join("、") || "本宫无已排辅星"}
                        </dd>
                      </div>
                    )}
                  </For>
                </dl>
              </Group>
            </Show>
            <details data-s-ziweiluchildhoodreview="">
              <summary data-s-ziweiluchildhoodreview="">
                {"逐岁宫位与本次起运范围"}
              </summary>
              <For each={r.value.rows}>
                {(row) => (
                  <p data-s-ziweiluchildhoodreview="">
                    {row.age}
                    {"岁 → "}
                    {row.name}
                    {" · "}
                    {row.beforeDecade
                      ? "在本次起运前范围"
                      : "本次已起运，不按童限使用"}
                    {row.current ? " · 当前年龄" : ""}
                  </p>
                )}
              </For>
            </details>
            <p data-s-ziweiluchildhoodreview="" class="zlc-note">
              {r.value.boundary}
            </p>
          </Group>
        </Show>
        <p data-s-ziweiluchildhoodreview="" class="zlc-note">
          {r.value.source.identity}
          {" 来源："}
          <a
            data-s-ziweiluchildhoodreview=""
            href={r.value.source.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {r.value.source.title}
          </a>
          {"，"}
          {r.value.source.locator}
          {"。"}
        </p>
      </details>
    </>
  );
}
