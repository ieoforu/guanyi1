import type { castQimen } from "../qimen.js";
import type { QIMEN_PROTOCOLS } from "../data/qimenProtocols.js";
import type { verifyQimenRecord } from "../qimenAudit.js";
import type { SavedRecord } from "./qimenReportTypes";
import { sx } from "./QimenEvidence.stylex";
import { Group } from "../ui";
import { For, Show, createSignal, createMemo } from "solid-js";

import {
  QIMEN_RULES,
  QIMEN_CONFLICTS,
  QIMEN_PHASES,
} from "../data/qimenRules.js";
import verification from "../data/qimenVerification.json";
import witnesses from "../data/qimenWitnesses.json";
import QimenWitness from "./QimenWitness.tsx";
import QimenModernStudy from "./QimenModernStudy.tsx";
import "./QimenEvidence.css";

type Finding = ReturnType<typeof castQimen>["globalSignals"][number] & {
  palace?: number;
};
type EvidenceProps =
  | {
      mode: "rules";
      chart?: never;
      report?: never;
      audit?: never;
      record?: never;
    }
  | {
      mode?: "chart";
      chart: {
        globalSignals: Finding[];
        signals: Finding[];
        cells: Record<number, { name: string }>;
      };
      report: {
        reportVersion?: string;
        profile: string;
        rulesSnapshot?: typeof QIMEN_RULES;
        witnessSourcesSnapshot?: typeof witnesses.sources;
        research?: {
          protocol: (typeof QIMEN_PROTOCOLS)[keyof typeof QIMEN_PROTOCOLS];
        };
      };
      audit?: Awaited<ReturnType<typeof verifyQimenRecord>>;
      record?: Pick<SavedRecord, "events">;
    };
export default function QimenEvidence(props: EvidenceProps) {
  const [panel, setPanel] = createSignal("findings");
  const rules = createMemo(() =>
    props.report ? props.report.rulesSnapshot || [] : QIMEN_RULES,
  );
  const witnessSources = createMemo(() =>
    props.report
      ? props.report.witnessSourcesSnapshot || []
      : witnesses.sources,
  );
  const findings = createMemo(() => [
    ...(props.chart?.globalSignals || []),
    ...(props.chart?.signals || []),
  ]);
  const rule = (id: string) => rules().find((r) => r.id === id);

  return (
    <>
      <Show
        when={props.mode === "rules"}
        fallback={
          <details
            data-s-qimenevidence=""
            class={["qm-evidence", sx.qmEvidence]}
          >
            <summary data-s-qimenevidence="">
              {"本局规则研读与封存状态 "}
              <span data-s-qimenevidence="">
                {props.audit?.status === "valid"
                  ? "摘要一致"
                  : props.audit?.status === "legacy"
                    ? "旧版未封存"
                    : "待核对"}
              </span>
            </summary>
            <Show when={props.audit}>
              <p data-s-qimenevidence="" class="qm-tiny">
                {props.audit.reason}
                {" 本地摘要不是第三方时间戳，也不能证明原始输入或预测真实。"}
              </p>
            </Show>
            <div
              data-s-qimenevidence=""
              class={["qm-evidence-tabs", sx.qmEvidenceTabs]}
            >
              <button
                data-s-qimenevidence=""
                class={{
                  active: panel() === "findings",
                }}
                onClick={() => {
                  setPanel("findings");
                }}
              >
                {"盘面条件 "}
                {findings().length}
              </button>
              <button
                data-s-qimenevidence=""
                class={{
                  active: panel() === "scope",
                }}
                onClick={() => {
                  setPanel("scope");
                }}
              >
                {"所问环节"}
              </button>
              <button
                data-s-qimenevidence=""
                class={{
                  active: panel() === "rules",
                }}
                onClick={() => {
                  setPanel("rules");
                }}
              >
                {"采用规则"}
              </button>
              <button
                data-s-qimenevidence=""
                class={{
                  active: panel() === "history",
                }}
                onClick={() => {
                  setPanel("history");
                }}
              >
                {"追加历史"}
              </button>
            </div>
            <Show when={panel() === "findings"}>
              <div data-s-qimenevidence="">
                <For each={findings()}>
                  {(s, i) => (
                    <article
                      data-s-qimenevidence=""
                      class={["qm-finding", sx.qmFinding]}
                    >
                      <span data-s-qimenevidence="">{s.ruleId}</span>
                      <div data-s-qimenevidence="">
                        <h4 data-s-qimenevidence="">
                          {s.palace
                            ? props.chart.cells[s.palace].name + "宫 · "
                            : ""}
                          {s.label}
                        </h4>
                        <p data-s-qimenevidence="">{s.explanation}</p>
                        <Show when={rule(s.ruleId)?.source}>
                          <a
                            data-s-qimenevidence=""
                            href={rule(s.ruleId).source}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {rule(s.ruleId).section}
                            {" ↗"}
                          </a>
                        </Show>
                      </div>
                    </article>
                  )}
                </For>
                <Show when={!findings().length}>
                  <p data-s-qimenevidence="" class="qm-tiny">
                    {"本局未触发当前实现的条件，不能据此推断所有条件均有利。"}
                  </p>
                </Show>
              </div>
            </Show>
            <Show when={panel() === "scope" && props.report?.research}>
              <div data-s-qimenevidence="" class="qm-protocol">
                <h3 data-s-qimenevidence="">
                  {props.report.research.protocol.title}
                </h3>
                <p data-s-qimenevidence="">
                  {props.report.research.protocol.scope}
                </p>
                <p data-s-qimenevidence="">
                  {props.report.research.protocol.milestones.join(" → ")}
                </p>
                <ul data-s-qimenevidence="">
                  <For each={props.report.research.protocol.checks}>
                    {(x) => <li data-s-qimenevidence="">{x}</li>}
                  </For>
                </ul>
                <p data-s-qimenevidence="">
                  {props.report.research.protocol.excluded}
                </p>
                <p data-s-qimenevidence="" class="qm-tiny">
                  {"以上用于界定现代事务，不冒充古籍断语。"}
                  {props.report.research.protocol.taking}
                </p>
              </div>
            </Show>
            <Show when={panel() === "rules"}>
              <div data-s-qimenevidence="">
                <For each={rules()}>
                  {(r) => (
                    <article
                      data-s-qimenevidence=""
                      class={["qm-finding", sx.qmFinding]}
                    >
                      <span data-s-qimenevidence="">{r.id}</span>
                      <div data-s-qimenevidence="">
                        <h4 data-s-qimenevidence="">{r.name}</h4>
                        <p data-s-qimenevidence="">{r.decision}</p>
                        <small data-s-qimenevidence="">{r.status}</small>
                        <QimenWitness
                          items={r.witnesses}
                          sources={witnessSources()}
                        />
                      </div>
                    </article>
                  )}
                </For>
              </div>
            </Show>
            <Show when={panel() === "history"}>
              <div data-s-qimenevidence="" class="qm-history">
                <p data-s-qimenevidence="" class="qm-tiny">
                  {"报告版本 "}
                  {props.report?.reportVersion || "旧版未记录"}
                  {" · 盘面规则 "}
                  {props.report?.profile}
                  {"。封存时间按本机记录，不能替代第三方存证。"}
                </p>
                <For each={props.record?.events || []}>
                  {(e) => (
                    <article
                      data-s-qimenevidence=""
                      class={["qm-finding", sx.qmFinding]}
                    >
                      <span data-s-qimenevidence="">
                        {"0"}
                        {e.seq + 1}
                      </span>
                      <div data-s-qimenevidence="">
                        <h4 data-s-qimenevidence="">
                          {{
                            created: "原始封存",
                            "legacy-import": "旧版导入封存",
                            feedback: "追加回访",
                          }[e.type] || e.type}
                        </h4>
                        <p data-s-qimenevidence="">{e.at}</p>
                        <Show when={e.type === "feedback"}>
                          <Group>
                            <p data-s-qimenevidence="">
                              {e.payload.feedback.result}
                              {" · "}
                              {e.payload.feedback.timing}
                            </p>
                            <p data-s-qimenevidence="">
                              {e.payload.feedback.actual}
                            </p>
                          </Group>
                        </Show>
                        <small data-s-qimenevidence="">
                          {"事件摘要 "}
                          {e.hash.slice(0, 16)}
                          {"…"}
                        </small>
                      </div>
                    </article>
                  )}
                </For>
                <Show when={!props.record?.events?.length}>
                  <p data-s-qimenevidence="" class="qm-tiny">
                    {"该旧版记录没有追加事件链，不能追认为历史已封存。"}
                  </p>
                </Show>
              </div>
            </Show>
          </details>
        }
      >
        <section
          data-s-qimenevidence=""
          class={["qm-evidence qm-evidence-full", sx.qmEvidence]}
        >
          <span data-s-qimenevidence="" class="origin-eyebrow">
            {"规则登记 / 异文 / 外部核对"}
          </span>
          <h2 data-s-qimenevidence="">{"每一条，都有采用边界。"}</h2>
          <div
            data-s-qimenevidence=""
            class={["qm-crosscheck", sx.qmCrosscheck]}
          >
            <b data-s-qimenevidence="">{verification.total.toLocaleString()}</b>
            <div data-s-qimenevidence="">
              <h3 data-s-qimenevidence="">{"时刻样本与独立排盘实现一致"}</h3>
              <p data-s-qimenevidence="">
                {verification.combinations}
                {
                  "种局时组合，逐项比较四柱、节气、局数、值符值使、天地盘、星门神与空支。外部版本"
                }
                {verification.external.version}
                {"，统一23点换日、中五寄坤、天禽随芮。"}
              </p>
              <p data-s-qimenevidence="">
                {"核对日期 "}
                {verification.checkedAt.slice(0, 10)}
                {"。这是程序间交叉核对，不是预测准确率或天文精度认证。"}
              </p>
              <a
                data-s-qimenevidence=""
                href={verification.external.source}
                target="_blank"
                rel="noopener noreferrer"
              >
                {"外部实现与MIT许可 ↗"}
              </a>
            </div>
          </div>
          <div
            data-s-qimenevidence=""
            class={["qm-phase-list", sx.qmPhaseList]}
          >
            <For each={QIMEN_PHASES}>
              {(p) => (
                <article data-s-qimenevidence="">
                  <span data-s-qimenevidence="">
                    {"0"}
                    {p.round}
                  </span>
                  <div data-s-qimenevidence="">
                    <h3 data-s-qimenevidence="">
                      {p.name}
                      {" · "}
                      {p.state}
                    </h3>
                    <p data-s-qimenevidence="">{p.detail}</p>
                  </div>
                </article>
              )}
            </For>
          </div>
          <QimenModernStudy overview={true} />
          <h3 data-s-qimenevidence="">{"已登记规则"}</h3>
          <p data-s-qimenevidence="" class="qm-tiny">
            {witnesses.scope}
          </p>
          <For each={rules()}>
            {(r) => (
              <details
                data-s-qimenevidence=""
                class={["qm-rule-item", sx.qmRuleItem]}
              >
                <summary data-s-qimenevidence="">
                  <span data-s-qimenevidence="">{r.id}</span>
                  {r.name}
                  <small data-s-qimenevidence="">{r.status}</small>
                </summary>
                <p data-s-qimenevidence="" class="qm-tiny">
                  {r.kind}
                  {" · "}
                  {r.section}
                </p>
                <Show when={r.quote}>
                  <blockquote data-s-qimenevidence="">{r.quote}</blockquote>
                </Show>
                <p data-s-qimenevidence="">{r.decision}</p>
                <Show when={r.source}>
                  <a
                    data-s-qimenevidence=""
                    href={r.source}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {"查看固定版本原文 ↗"}
                  </a>
                </Show>
                <QimenWitness items={r.witnesses} sources={witnessSources()} />
              </details>
            )}
          </For>
          <h3 data-s-qimenevidence="">{"异文与排除项"}</h3>
          <For each={QIMEN_CONFLICTS}>
            {(c) => (
              <article data-s-qimenevidence="" class="qm-conflict">
                <h4 data-s-qimenevidence="">
                  {c.id}
                  {" · "}
                  {c.name}
                </h4>
                <p data-s-qimenevidence="">{c.observed}</p>
                <p data-s-qimenevidence="">
                  <b data-s-qimenevidence="">{"本版采用："}</b>
                  {c.decision}
                </p>
                <small data-s-qimenevidence="">{c.effect}</small>
                <QimenWitness items={c.witnesses} sources={witnessSources()} />
              </article>
            )}
          </For>
          <p data-s-qimenevidence="" class="qm-tiny">
            {
              "原文引文采用固定版本录文与简体转录，标点整理；书影未核项保留状态。现代教材已核部分选页，完整体系校勘与预测验证仍未完成。"
            }
          </p>
        </section>
      </Show>
    </>
  );
}
