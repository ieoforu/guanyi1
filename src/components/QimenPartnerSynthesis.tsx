import type { CaseReading } from "./qimenReportTypes";
import { sx } from "./QimenPartnerSynthesis.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import "./QimenPartnerSynthesis.css";

export default function QimenPartnerSynthesis(props: {
  partner?: CaseReading["partner"];
}) {
  const labels = {
    self: "我方",
    partner: "合伙方",
    profit: "经营收益观察点",
  };

  return (
    <>
      <Show when={props.partner}>
        <details
          data-s-qimenpartnersynthesis=""
          class={["qm-partner-synthesis", sx.qmPartnerSynthesis]}
        >
          <summary data-s-qimenpartnersynthesis="">
            {"合伙经营：双方利害与收益分别核对"}
          </summary>
          <Show when={props.partner.benefit}>
            <section data-s-qimenpartnersynthesis="">
              <h4 data-s-qimenpartnersynthesis="">{"双方利益关系"}</h4>
              <p data-s-qimenpartnersynthesis="">
                {props.partner.benefit.relation.text}
              </p>
              <p data-s-qimenpartnersynthesis="">
                {props.partner.benefit.meaning}
              </p>
            </section>
          </Show>
          <Show when={props.partner.profit}>
            <section data-s-qimenpartnersynthesis="">
              <h4 data-s-qimenpartnersynthesis="">{"经营收益"}</h4>
              <p data-s-qimenpartnersynthesis="">
                {props.partner.profit.relation.text}
              </p>
              <p data-s-qimenpartnersynthesis="">
                {props.partner.profit.meaning}
              </p>
            </section>
          </Show>
          <h4 data-s-qimenpartnersynthesis="">{"相反信息与例外"}</h4>
          <For each={props.partner.conditions}>
            {(g) => (
              <article data-s-qimenpartnersynthesis="">
                <p data-s-qimenpartnersynthesis="">
                  {g.palaceName}
                  {"宫："}
                  {g.names.join(" / ")}
                  {"；"}
                  {g.facts.join("；")}
                </p>
                <p data-s-qimenpartnersynthesis="">
                  {"关联"}
                  {g.roleIds.map((id) => labels[id]).join("、")}
                  {"，同一位置事实不重复计数。"}
                </p>
                <For each={g.rules}>
                  {(r) => (
                    <Group>
                      <For each={r.exceptions}>
                        {(e) => (
                          <p data-s-qimenpartnersynthesis="">
                            {r.name}
                            {"的例外："}
                            {e}
                            {" 仅限定本条，不取消同组其他格局。"}
                          </p>
                        )}
                      </For>
                    </Group>
                  )}
                </For>
                <For each={g.sourceRefs}>
                  {(s) => (
                    <small data-s-qimenpartnersynthesis="">
                      {s.sourceId}
                      {" · 正文"}
                      {s.printedPages.join("、")}
                      {"页 / PDF"}
                      {s.pdfPages.join("、")}
                      {"页"}
                    </small>
                  )}
                </For>
              </article>
            )}
          </For>
          <Show when={!props.partner.conditions.length}>
            <p data-s-qimenpartnersynthesis="">
              {"本栏未发现已登记的角色干叠制约，不等于所有制约都不存在。"}
            </p>
          </Show>
          <For each={props.partner.globalConditions}>
            {(g) => (
              <p data-s-qimenpartnersynthesis="">
                {g.name}
                {"："}
                {g.facts.join("；")}
                {"。"}
                {g.note}
              </p>
            )}
          </For>
          <For each={props.partner.unresolved}>
            {(s) => <p data-s-qimenpartnersynthesis="">{s}</p>}
          </For>
          <p data-s-qimenpartnersynthesis="">{props.partner.boundary}</p>
          <small data-s-qimenpartnersynthesis="">
            {props.partner.source.id}
            {" · 正文"}
            {props.partner.source.printedPages.join("、")}
            {"页 / PDF"}
            {props.partner.source.pdfPages.join("、")}
            {"页"}
          </small>
        </details>
      </Show>
    </>
  );
}
