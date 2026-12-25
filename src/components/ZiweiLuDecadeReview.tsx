import { sx } from "./ZiweiLuDecadeReview.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewLuDecade } from "../ziweiLuDecade.js";
import "./ZiweiLuDecadeReview.css";
export default function ZiweiLuDecadeReview(incoming: any = {}) {
  const props = incoming;
  const r = derived<Record<string, any>>(() =>
    reviewLuDecade(props.candidate, props.date, props.timeIndex, props.periods),
  );
  const text = (s) => `${s.star}入本命${s.palace}（${s.branch}）`;

  return (
    <>
      <details
        data-s-ziweiludecadereview=""
        aria-label="大限起运与宫干四化核对"
        class={"zld " + sx.zld}
      >
        <summary data-s-ziweiludecadereview="">
          {"大限从何宫起，宫干四化怎样核对"}
        </summary>
        <p data-s-ziweiludecadereview="">{r.value.source.distinction}</p>
        <Show
          when={r.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweiludecadereview="">{r.value.basis}</p>
              <p data-s-ziweiludecadereview="">
                {"命宫纳音"}
                {r.value.formula.bureau.ganzhi}
                {" · "}
                {r.value.formula.bureau.nayin}
                {" · "}
                {r.value.formula.bureau.label}
                {"；"}
                {r.value.formula.directionText}
                {"。"}
              </p>
              <Show
                when={r.value.status === "not-applicable"}
                fallback={
                  <Group>
                    <p data-s-ziweiludecadereview="">
                      {"虚岁"}
                      {r.value.formula.age}
                      {" · 第"}
                      {r.value.formula.step + 1}
                      {"限 · "}
                      {r.value.formula.ageRange.join("—")}
                      {"岁"}
                      <br data-s-ziweiludecadereview="" />
                      {"独立公式："}
                      {r.value.expected.ganzhi}
                      {" · 本命"}
                      {r.value.expected.name}
                      <br data-s-ziweiludecadereview="" />
                      {"当前软件"}
                      {r.value.softwareName}
                      {"："}
                      {r.value.software
                        ? r.value.software.ganzhi +
                          " · 本命" +
                          r.value.software.name
                        : "原位缺失"}
                      <br data-s-ziweiludecadereview="" />
                      {r.value.agrees === null
                        ? "软件资料不足，暂不判定一致"
                        : r.value.agrees
                          ? "大限原位对应一致"
                          : "大限原位存在差异"}
                    </p>
                    <For each={r.value.rows}>
                      {(row) => (
                        <article data-s-ziweiludecadereview="">
                          <h5 data-s-ziweiludecadereview="">
                            {r.value.formula.stem}
                            {"干化"}
                            {row.kind}
                          </h5>
                          <p data-s-ziweiludecadereview="">
                            {"正文表："}
                            {text(row.body)}
                            <br data-s-ziweiludecadereview="" />
                            {"王注采用表："}
                            {text(row.annotation)}
                            <br data-s-ziweiludecadereview="" />
                            {"当前表："}
                            {text(row.active)}
                            <br data-s-ziweiludecadereview="" />
                            {"软件本层："}
                            {row.software || "缺失"}
                            {" · "}
                            {row.agrees === null
                              ? "待核"
                              : row.agrees
                                ? "承化星一致"
                                : "承化星不同"}
                          </p>
                        </article>
                      )}
                    </For>
                    <p data-s-ziweiludecadereview="">{r.value.boundary}</p>
                  </Group>
                }
              >
                <p data-s-ziweiludecadereview="" role="status">
                  {r.value.reason}
                </p>
              </Show>
            </Group>
          }
        >
          <p data-s-ziweiludecadereview="" role="status">
            {r.value.reason}
          </p>
        </Show>
        <p data-s-ziweiludecadereview="">
          {
            "四化承星表另据同一扫描本印刷79—81页正文与83页补注；宫干和纳音局数复用既有基础计算，未在本节重新从出生月时起命宫。"
          }
        </p>
        <p data-s-ziweiludecadereview="">
          {"来源："}
          <a
            data-s-ziweiludecadereview=""
            href={r.value.source.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {r.value.source.title}
          </a>
          {"，"}
          {r.value.source.locator}
          {"。"}
          {r.value.source.identity}
        </p>
      </details>
    </>
  );
}
