import { Group } from "../ui";
import { Show } from "solid-js";
import { derived } from "../state";
import { reviewZiweiPeriodBasis } from "../ziweiPeriodBasis.js";
import "./ZiweiPeriodBasis.css";
export default function ZiweiPeriodBasis(incoming: any = {}) {
  const props = incoming;
  const r = derived(
    () =>
      props.reading ??
      reviewZiweiPeriodBasis(
        props.candidate,
        props.date,
        props.timeIndex,
        props.periods,
      ),
  );

  return (
    <>
      <details
        data-s-ziweiperiodbasis=""
        aria-label={(props.label || "") + "运限日期与虚岁明细"}
        class="zpb"
      >
        <summary data-s-ziweiperiodbasis="">
          {"核对"}
          {props.label || ""}
          {"查询采用日与虚岁算法"}
        </summary>
        <Show
          when={r.value.status === "held"}
          fallback={
            <Group>
              <dl data-s-ziweiperiodbasis="">
                <div data-s-ziweiperiodbasis="">
                  <dt data-s-ziweiperiodbasis="">{"钟表查询"}</dt>
                  <dd data-s-ziweiperiodbasis="">
                    {r.value.date}
                    {" · "}
                    {r.value.hour}
                  </dd>
                </div>
                <div data-s-ziweiperiodbasis="">
                  <dt data-s-ziweiperiodbasis="">{"运限采用公历日"}</dt>
                  <dd data-s-ziweiperiodbasis="">{r.value.effectiveDate}</dd>
                </div>
                <div data-s-ziweiperiodbasis="">
                  <dt data-s-ziweiperiodbasis="">{"查询农历日"}</dt>
                  <dd data-s-ziweiperiodbasis="">{r.value.queryLunar}</dd>
                </div>
                <div data-s-ziweiperiodbasis="">
                  <dt data-s-ziweiperiodbasis="">{"当前候选出生农历日"}</dt>
                  <dd data-s-ziweiperiodbasis="">{r.value.birthLunar}</dd>
                </div>
                <div data-s-ziweiperiodbasis="">
                  <dt data-s-ziweiperiodbasis="">{"独立核算虚岁"}</dt>
                  <dd data-s-ziweiperiodbasis="">{r.value.age.formula}</dd>
                </div>
                <div data-s-ziweiperiodbasis="">
                  <dt data-s-ziweiperiodbasis="">{"当前软件结果"}</dt>
                  <dd data-s-ziweiperiodbasis="">
                    {r.value.age.software}
                    {" · "}
                    {r.value.age.agrees ? "核算对应" : "存在差异，保留待核"}
                  </dd>
                </div>
              </dl>
              <p data-s-ziweiperiodbasis="">{r.value.dayNote}</p>
              <p data-s-ziweiperiodbasis="">{r.value.age.rule}</p>
              <Show when={r.value.age.leapNote}>
                <p data-s-ziweiperiodbasis="">{r.value.age.leapNote}</p>
              </Show>
              <p data-s-ziweiperiodbasis="">
                {r.value.yearGanzhi}
                {"流年 · "}
                {r.value.monthGanzhi}
                {"流月。"}
                {r.value.yearRule}
              </p>
              <p data-s-ziweiperiodbasis="" class="zpb-note">
                {r.value.boundary}
              </p>
            </Group>
          }
        >
          <p data-s-ziweiperiodbasis="" role="status">
            {r.value.reason}
          </p>
        </Show>
      </details>
    </>
  );
}
