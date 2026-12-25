import { sx } from "./ZiweiLuSmallLimitReview.stylex";
import { Group } from "../ui";
import { Show } from "solid-js";
import { derived } from "../state";
import { reviewLuSmallLimit } from "../ziweiLuSmallLimit.js";
import "./ZiweiLuSmallLimitReview.css";
export default function ZiweiLuSmallLimitReview(incoming: any = {}) {
  const props = incoming;
  const r = derived(() =>
    reviewLuSmallLimit(
      props.candidate,
      props.date,
      props.timeIndex,
      props.periods,
    ),
  );

  return (
    <>
      <details
        data-s-ziweilusmalllimitreview=""
        aria-label="小限起宫与顺逆核对"
        class={"zsl " + sx.zsl}
      >
        <summary data-s-ziweilusmalllimitreview="">
          {"小限怎样起宫，与童限有何不同"}
        </summary>
        <p data-s-ziweilusmalllimitreview="">{r.value.source.distinction}</p>
        <Show
          when={r.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweilusmalllimitreview="">
                {"当前虚岁"}
                {r.value.age}
                {"，本命采用"}
                {r.value.formula.birthBranch}
                {"年支。一岁从"}
                {r.value.formula.start}
                {"宫起，"}
                {r.value.formula.rule}
              </p>
              <p data-s-ziweilusmalllimitreview="">
                {"本节公式："}
                {r.value.reference.branch}
                {"位 · 本命"}
                {r.value.reference.name} {r.value.reference.ganzhi}
                <br data-s-ziweilusmalllimitreview="" />
                {"当前软件："}
                {r.value.software
                  ? r.value.software.branch +
                    "位 · 本命" +
                    r.value.software.name +
                    " " +
                    r.value.software.ganzhi
                  : "小限原位资料缺失"}
                <br data-s-ziweilusmalllimitreview="" />
                {r.value.software
                  ? r.value.agrees
                    ? "原位对应一致"
                    : "原位存在差异，分别保留"
                  : "暂不判定一致或不同"}
              </p>
              <p data-s-ziweilusmalllimitreview="">{r.value.ageNote}</p>
              <p data-s-ziweilusmalllimitreview="">{r.value.boundary}</p>
            </Group>
          }
        >
          <p data-s-ziweilusmalllimitreview="" role="status">
            {r.value.reason}
          </p>
        </Show>
        <p data-s-ziweilusmalllimitreview="">
          {r.value.source.identity}
          {" 来源："}
          <a
            data-s-ziweilusmalllimitreview=""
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
