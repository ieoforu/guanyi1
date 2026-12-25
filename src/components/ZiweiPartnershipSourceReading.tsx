import { selectValue, cell, derived, observe } from "../state";
import { sx } from "./ZiweiPartnershipSourceReading.stylex";
import { For, Show } from "solid-js";

import { buildFeixingGraph } from "../ziweiFeixing.js";
import { reviewFeixingPartnership } from "../ziweiFeixingPartnership.js";
import "./ZiweiPartnershipSourceReading.css";
export default function ZiweiPartnershipSourceReading(incoming: any = {}) {
  const props = incoming;
  const scope = cell("unknown"),
    review = derived(() =>
      reviewFeixingPartnership(buildFeixingGraph(props.candidate), {
        scope: scope.value,
      }),
    );
  observe(
    () => props.question,
    () => {
      scope.value = "unknown";
    },
  );
  const label = (s) =>
    ({
      "reference-held": "生年资料待核",
      "position-not-formed": "未形成指定原位",
      "outside-scope": "当前经营范围不适用",
      "scope-held": "原位成立，经营范围待确认",
      "conditions-held": "原位成立，串连前提待核",
      "limited-caution": "有限传统限制，仍须综合核对",
    })[s] || "待核对";

  return (
    <>
      <details
        data-s-ziweipartnershipsourcereading=""
        aria-label="合伙原位与条文前提核对"
        class={["zps", sx.zps]}
      >
        <summary data-s-ziweipartnershipsourcereading="">
          {"合伙：先分经营范围，再核原位与前提"}
        </summary>
        <p data-s-ziweipartnershipsourcereading="">
          {
            "本节按张世贤网页课件独立核对。生年权、子女宫干权及生年忌各有身份，不把一条权或忌当作创业成败。"
          }
        </p>
        <label data-s-ziweipartnershipsourcereading="">
          {"本节所问经营范围"}
          <select
            data-s-ziweipartnershipsourcereading=""
            ref={selectValue(() => scope.value)}
            onChange={($event) => {
              scope.value = $event.currentTarget.value;
            }}
          >
            <option data-s-ziweipartnershipsourcereading="" value="unknown">
              {"尚未确认"}
            </option>
            <option data-s-ziweipartnershipsourcereading="" value="small-team">
              {"少数人共同经营"}
            </option>
            <option data-s-ziweipartnershipsourcereading="" value="independent">
              {"本人独立经营"}
            </option>
            <option data-s-ziweipartnershipsourcereading="" value="securities">
              {"上市证券投资"}
            </option>
          </select>
        </label>
        <p data-s-ziweipartnershipsourcereading="" role="status">
          {review.value.reason}
        </p>
        <p data-s-ziweipartnershipsourcereading="" class="zps-note">
          {
            "选择只控制本节的适用范围，不改写上方综合阅读、盘面或其他候选的条件。"
          }
        </p>
        <For each={review.value.rows}>
          {(row) => (
            <article data-s-ziweipartnershipsourcereading="">
              <h4 data-s-ziweipartnershipsourcereading="">{row.title}</h4>
              <p data-s-ziweipartnershipsourcereading="" class="zps-state">
                {label(row.interpretation)}
              </p>
              <Show when={row.edge}>
                <p data-s-ziweipartnershipsourcereading="">
                  {row.edge.from}
                  {row.edge.stem}
                  {"干 → "}
                  {row.edge.star}
                  {"化"}
                  {row.edge.kind}
                  {" → 本命"}
                  {row.edge.to}
                  {"（"}
                  {row.edge.toBranch}
                  {"）"}
                </p>
              </Show>
              <p data-s-ziweipartnershipsourcereading="">{row.text}</p>
              <Show when={row.requirements.length}>
                <ul data-s-ziweipartnershipsourcereading="">
                  <For each={row.requirements}>
                    {(c) => (
                      <li data-s-ziweipartnershipsourcereading="">{c.text}</li>
                    )}
                  </For>
                </ul>
              </Show>
              <p data-s-ziweipartnershipsourcereading="" class="zps-note">
                {"条文出处："}
                <a
                  data-s-ziweipartnershipsourcereading=""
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
        <details data-s-ziweipartnershipsourcereading="">
          <summary data-s-ziweipartnershipsourcereading="">
            {"范围、来源与尚未采用的内容"}
          </summary>
          <For each={Object.values(review.value.sources)}>
            {(s) => (
              <p data-s-ziweipartnershipsourcereading="">
                <a
                  data-s-ziweipartnershipsourcereading=""
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {s.title}
                </a>
                {" · "}
                {s.locator}
                {"。"}
                {s.identity}
              </p>
            )}
          </For>
          <p data-s-ziweipartnershipsourcereading="">
            {
              "未将条文中的亲子、身体、人员品质或生育说法迁移到本题；未采用禄或忌的数量分级、完整串连强度及其事件结果。"
            }
          </p>
        </details>
        <p data-s-ziweipartnershipsourcereading="" class="zps-note">
          {review.value.boundary}
        </p>
      </details>
    </>
  );
}
