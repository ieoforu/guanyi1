import { sx } from "./QimenDebtIntegration.stylex";
import { For, Show } from "solid-js";
import { debtVigorLines } from "../qimenDebtVigorBasis.js";
import { debtRuleDetailLines } from "../qimenDebtRuleDetails.js";
import "./QimenDebtIntegration.css";
export default function QimenDebtIntegration(incoming: any = {}) {
  const props = incoming;
  const status = {
    "support-present": "有已核支持条件",
    "constraints-present": "有已核制约条件",
    "support-and-constraints": "支持与制约并存",
    unmatched: "未匹配到本栏条目",
  };

  return (
    <>
      <Show when={props.debt}>
        <details
          data-s-qimendebtintegration=""
          class={"qm-debt-integration " + sx.qmDebtIntegration}
        >
          <summary data-s-qimendebtintegration="">
            {"借贷追讨：回收与全额分别核对"}
          </summary>
          <For
            each={[
              {
                key: "recovery",
                label: "能否回收",
              },
              {
                key: "amount",
                label: "能否全额",
              },
            ].filter((x) => props.debt[x.key])}
          >
            {(entry) => (
              <section data-s-qimendebtintegration="">
                <h4 data-s-qimendebtintegration="">
                  {entry.label}
                  {" · "}
                  {status[props.debt[entry.key].status]}
                </h4>
                <For
                  each={[
                    ...props.debt[entry.key].support,
                    ...props.debt[entry.key].constraints,
                  ]}
                >
                  {(e) => (
                    <article data-s-qimendebtintegration="">
                      <h5 data-s-qimendebtintegration="">{e.title}</h5>
                      <p data-s-qimendebtintegration="">{e.facts.join("；")}</p>
                      <p data-s-qimendebtintegration="">{e.meaning}</p>
                      <small data-s-qimendebtintegration="">
                        {e.source.id}
                        {" · 正文"}
                        {e.source.printedPage}
                        {"页 / PDF"}
                        {e.source.pdfPage}
                        {"页"}
                      </small>
                    </article>
                  )}
                </For>
                <Show when={props.debt[entry.key].status === "unmatched"}>
                  <p data-s-qimendebtintegration="">
                    {"未匹配不等于有利或不利，不从缺少条目反推事件结果。"}
                  </p>
                </Show>
              </section>
            )}
          </For>
          <Show when={props.debt.ruleDetails}>
            <details data-s-qimendebtintegration="">
              <summary data-s-qimendebtintegration="">
                {"各条判式需要的前提"}
              </summary>
              <For each={debtRuleDetailLines(props.debt.ruleDetails).slice(1)}>
                {(line, i) => <p data-s-qimendebtintegration="">{line}</p>}
              </For>
            </details>
          </Show>
          <Show when={props.debt.vigorBasis}>
            <section data-s-qimendebtintegration="">
              <h4 data-s-qimendebtintegration="">{"天乙旺衰采用依据"}</h4>
              <For each={debtVigorLines(props.debt.vigorBasis).slice(1)}>
                {(line, i) => <p data-s-qimendebtintegration="">{line}</p>}
              </For>
            </section>
          </Show>
          <h4 data-s-qimendebtintegration="">{"尚需一起核对"}</h4>
          <For each={props.debt.roleConstraints}>
            {(r) => (
              <p data-s-qimendebtintegration="">
                {r.title}
                {"："}
                {r.facts.join("；").replace(/[；。]+$/, "")}
                {"。"}
                {r.meaning}
              </p>
            )}
          </For>
          <For each={props.debt.globalConditions}>
            {(g) => (
              <p data-s-qimendebtintegration="">
                {g.name}
                {"："}
                {g.facts.join("；")}
                {"。"}
                {g.note}
              </p>
            )}
          </For>
          <For each={props.debt.unresolved}>
            {(text) => <p data-s-qimendebtintegration="">{text}</p>}
          </For>
          <For each={props.debt.locations.filter((g) => g.roles.length > 1)}>
            {(g) => (
              <p data-s-qimendebtintegration="">
                {g.palaceName}
                {"同宫仍分别保留"}
                {g.roles.map((r) => r.label).join("、")}
                {"，不合并人物身份或当作多份独立依据。"}
              </p>
            )}
          </For>
          <Show when={props.debt.adverseScope}>
            <section data-s-qimendebtintegration="">
              <h4 data-s-qimendebtintegration="">{"制约的具体适用范围"}</h4>
              <For each={props.debt.adverseScope.groups}>
                {(g) => (
                  <article data-s-qimendebtintegration="">
                    <p data-s-qimendebtintegration="">
                      {g.palace}
                      {"宫"}
                    </p>
                    <For each={g.rules}>
                      {(r) => (
                        <p data-s-qimendebtintegration="">
                          {r.name}
                          {"："}
                          {r.status === "exception-qualified"
                            ? "已对应明确例外，不单独计作普通制约"
                            : "仍保留核对"}
                          {"。"}
                          {r.exceptions.join("；")}
                        </p>
                      )}
                    </For>
                  </article>
                )}
              </For>
              <p data-s-qimendebtintegration="">
                {props.debt.adverseScope.boundary}
              </p>
            </section>
          </Show>
          <p data-s-qimendebtintegration="">{props.debt.boundary}</p>
          <small data-s-qimendebtintegration="">
            {props.debt.source.id}
            {" · 正文"}
            {props.debt.source.printedPages.join("、")}
            {"页 / PDF"}
            {props.debt.source.pdfPages.join("、")}
            {"页"}
          </small>
        </details>
      </Show>
    </>
  );
}
