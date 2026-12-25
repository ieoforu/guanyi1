import { sx } from "./ZiweiFeixingJiContinuation.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewFeixingJiContinuation } from "../ziweiFeixingJiContinuation.js";
import "./ZiweiFeixingJiContinuation.css";
export default function ZiweiFeixingJiContinuation(incoming: any = {}) {
  const props = incoming;
  const report = derived(() =>
    reviewFeixingJiContinuation(props.graph, props.roles),
  );
  const route = (e) =>
    `${e.from}${e.stem}干 → ${e.star}化忌 → ${e.to}（${e.toBranch}）`;
  const stopLabel = (state) =>
    ({
      self: "自化出口停止",
      repeated: "运输边重复停止",
      "reused-donors": "来会来源已用",
      "missing-natal": "生年参考待核",
      "outside-scope": "仅范围外来忌",
      "no-donor": "未见后续承接条件",
    })[state] || "逐项核对";

  return (
    <>
      <details
        data-s-ziweifeixingjicontinuation=""
        aria-label="再度转忌承接条件核对"
        class={"zfj-renewal " + sx.zfjRenewal}
      >
        <summary data-s-ziweifeixingjicontinuation="">
          {"初转以后，凭什么继续转忌"}
        </summary>
        <p data-s-ziweifeixingjicontinuation="">{report.value.reason}</p>
        <Show when={report.value.status !== "held"}>
          <Group>
            <p data-s-ziweifeixingjicontinuation="">
              {"体宫"}
              {report.value.body.name}
              {"；本次相关用宫"}
              {report.value.uses.map((p) => p.name).join("、")}
              {
                "。每个起点分别检查；生年忌、命宫忌另作参考，其他宫干入边只列范围外。"
              }
            </p>
            <For each={report.value.paths}>
              {(p) => (
                <details data-s-ziweifeixingjicontinuation="">
                  <summary data-s-ziweifeixingjicontinuation="">
                    {p.label}
                    {" · "}
                    {stopLabel(p.stop)}
                  </summary>
                  <p data-s-ziweifeixingjicontinuation="">
                    {"起始关系："}
                    {route(p.initial)}
                    <Show when={p.initial.self}>
                      <Group>{"；自化只作出口，不登记独立来源"}</Group>
                    </Show>
                    {"。"}
                  </p>
                  <For each={p.steps}>
                    {(s, i) => (
                      <article data-s-ziweifeixingjicontinuation="">
                        <h5 data-s-ziweifeixingjicontinuation="">
                          {s.name}
                          {"（"}
                          {s.branch}
                          {"） · "}
                          {s.gate === "first-transfer"
                            ? "初转检查"
                            : "再度转忌检查"}
                        </h5>
                        <p data-s-ziweifeixingjicontinuation="">{s.text}</p>
                        <p data-s-ziweifeixingjicontinuation="">
                          {s.transported
                            ? s.transport.self
                              ? "本宫停止出口"
                              : "本步实际运输"
                            : "未继续采用的下一条关系"}
                          {"："}
                          {route(s.transport)}
                          {"。"}
                        </p>
                        <details data-s-ziweifeixingjicontinuation="">
                          <summary data-s-ziweifeixingjicontinuation="">
                            {"本点直接来忌与范围外入边"}
                          </summary>
                          <For each={s.donors}>
                            {(d) => (
                              <p data-s-ziweifeixingjicontinuation="">
                                {d.label}
                                {"："}
                                {route(d.edge)}
                                {"。"}
                                {d.reused
                                  ? "已用作起点、来会或运输，不作为新的承接来源。"
                                  : "本步新来会，保留此原始身份。"}
                              </p>
                            )}
                          </For>
                          <Show when={!s.donors.length}>
                            <p data-s-ziweifeixingjicontinuation="">
                              {"本落点未核到范围内的非自化直接来忌。"}
                            </p>
                          </Show>
                          <For each={s.outside}>
                            {(e) => (
                              <p data-s-ziweifeixingjicontinuation="">
                                {"范围外："}
                                {route(e)}
                                {"；不借它延长本次路径。"}
                              </p>
                            )}
                          </For>
                          <For each={s.usedTransport}>
                            {(e) => (
                              <p data-s-ziweifeixingjicontinuation="">
                                {"已走过的运输关系："}
                                {route(e)}
                                {"；保留经过，不新增来会来源。"}
                              </p>
                            )}
                          </For>
                          <For each={s.selfExits}>
                            {(e) => (
                              <p data-s-ziweifeixingjicontinuation="">
                                {"本宫自化出口："}
                                {route(e)}
                                {"；不增加独立来源。"}
                              </p>
                            )}
                          </For>
                          <Show
                            when={report.value.scope.natalStatus === "held"}
                          >
                            <p data-s-ziweifeixingjicontinuation="">
                              {
                                "生年资料不足，不能将当前清单当作已核无生年来忌。"
                              }
                            </p>
                          </Show>
                        </details>
                      </article>
                    )}
                  </For>
                  <p data-s-ziweifeixingjicontinuation="">{p.reason}</p>
                  <details data-s-ziweifeixingjicontinuation="">
                    <summary data-s-ziweifeixingjicontinuation="">
                      {"本起点保留的原始身份"}
                    </summary>
                    <For each={p.origins}>
                      {(e) => (
                        <p data-s-ziweifeixingjicontinuation="">
                          {route(e)}
                          {"。"}
                        </p>
                      )}
                    </For>
                    <Show when={!p.origins.length}>
                      <p data-s-ziweifeixingjicontinuation="">
                        {"本起点只列自化出口，没有登记非自化原始来忌。"}
                      </p>
                    </Show>
                    <p data-s-ziweifeixingjicontinuation="">
                      {
                        "运输宫不会仅因承担下一段关系而新增来源；不同起点的清单不合计强弱。"
                      }
                    </p>
                  </details>
                </details>
              )}
            </For>
          </Group>
        </Show>
        <p data-s-ziweifeixingjicontinuation="" class="zfj-note">
          {report.value.boundary}
        </p>
        <For each={report.value.sources}>
          {(s) => (
            <p data-s-ziweifeixingjicontinuation="" class="zfj-note">
              {"依据："}
              <a
                data-s-ziweifeixingjicontinuation=""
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
      </details>
    </>
  );
}
