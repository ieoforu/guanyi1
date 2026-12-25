import { sx } from "./ZiweiSourceBorrowing.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewWangBorrowing } from "../ziweiWangBorrowing.js";
import "./ZiweiSourceBorrowing.css";
export default function ZiweiSourceBorrowing(incoming: any = {}) {
  const props = incoming;
  const report = derived(() =>
    reviewWangBorrowing(props.chart, props.branchIndex),
  );
  const labels = {
    main: "十四主星",
    support: "辅星",
    other: "其他已排星曜",
  };
  const text = (ss) =>
    ss
      .map(
        (s) =>
          s.name +
          (s.mutagen ? "化" + s.mutagen : "") +
          (s.brightness ? "（" + s.brightness + "）" : ""),
      )
      .join("、") || "本组未排星曜";

  return (
    <>
      <details
        data-s-ziweisourceborrowing=""
        class={["zw-borrow", sx.zwBorrow]}
      >
        <summary data-s-ziweisourceborrowing="">
          {"空宫如何参照对宫：展开完整路径"}
        </summary>
        <Show
          when={report.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweisourceborrowing="">
                {
                  "本宫及其三方四正逐宫核对。有主星的宫位保留本宫星系；空宫同时列出本宫已有星曜与对宫参照，来源位置分开显示。"
                }
              </p>
              <For each={report.value.rows}>
                {(r) => (
                  <article data-s-ziweisourceborrowing="">
                    <h5 data-s-ziweisourceborrowing="">
                      {r.relation}
                      {" · "}
                      {r.target.name}
                      {"（"}
                      {r.target.ganzhi}
                      {"）"}
                      <small data-s-ziweisourceborrowing="">
                        {r.empty ? "无十四主星" : "有十四主星"}
                      </small>
                    </h5>
                    <Show
                      when={!r.empty}
                      fallback={
                        <Group>
                          <Show
                            when={r.status === "held"}
                            fallback={
                              <Group>
                                <p
                                  data-s-ziweisourceborrowing=""
                                  class="zw-borrow-from"
                                >
                                  {"参照来源："}
                                  {r.reference.name}
                                  {"（"}
                                  {r.reference.ganzhi}
                                  {"），星曜仍位于该宫。"}
                                </p>
                                <dl data-s-ziweisourceborrowing="">
                                  <For each={Object.entries(labels)}>
                                    {([group, label]) => (
                                      <div data-s-ziweisourceborrowing="">
                                        <dt data-s-ziweisourceborrowing="">
                                          {label}
                                        </dt>
                                        <dd data-s-ziweisourceborrowing="">
                                          {text(
                                            r.borrowed.filter(
                                              (s) => s.group === group,
                                            ),
                                          )}
                                        </dd>
                                      </div>
                                    )}
                                  </For>
                                </dl>
                              </Group>
                            }
                          >
                            <p data-s-ziweisourceborrowing="">
                              {"对宫也未提供十四主星，参照资料不足。"}
                            </p>
                          </Show>
                          <details data-s-ziweisourceborrowing="">
                            <summary data-s-ziweisourceborrowing="">
                              {"本宫自身已有的辅星、杂曜"}
                            </summary>
                            <p data-s-ziweisourceborrowing="">
                              {text(r.own.filter((s) => s.group !== "main"))}
                            </p>
                          </details>
                        </Group>
                      }
                    >
                      <p data-s-ziweisourceborrowing="">
                        {"本宫已有主星，本节不额外生成对宫借星路径。"}
                      </p>
                    </Show>
                  </article>
                )}
              </For>
              <details data-s-ziweisourceborrowing="">
                <summary data-s-ziweisourceborrowing="">
                  {"同一星曜经不同路径出现时如何合并"}
                </summary>
                <p data-s-ziweisourceborrowing="">
                  {
                    "按原宫位与星曜合并，只保留一份位置事实。以下列出本次出现多条路径的星曜："
                  }
                </p>
                <For
                  each={report.value.evidence.filter(
                    (s) => s.routes.length > 1,
                  )}
                >
                  {(s) => (
                    <p data-s-ziweisourceborrowing="">
                      {s.name}
                      {"原在"}
                      {s.sourcePalace}
                      {"（"}
                      {s.sourceBranch}
                      {"）："}
                      {s.routes
                        .map(
                          (r) =>
                            r.targetPalace +
                            "（" +
                            r.targetBranch +
                            "）" +
                            (r.kind === "own" ? "本宫已有" : "对宫参照"),
                        )
                        .join("；")}
                      {"。"}
                    </p>
                  )}
                </For>
                <Show
                  when={!report.value.evidence.some((s) => s.routes.length > 1)}
                >
                  <p data-s-ziweisourceborrowing="">
                    {"本范围未出现多条路径指向同一星曜的情况。"}
                  </p>
                </Show>
              </details>
              <p data-s-ziweisourceborrowing="">{report.value.boundary}</p>
            </Group>
          }
        >
          <p data-s-ziweisourceborrowing="">{report.value.reason}</p>
        </Show>
        <p data-s-ziweisourceborrowing="" class="zw-borrow-source">
          {"依据："}
          <a
            data-s-ziweisourceborrowing=""
            href={report.value.source.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {report.value.source.title}
          </a>
          {
            "，PDF 第116—118页。仅实现位置参照；书目版次及完整事件规则仍待核定。"
          }
        </p>
      </details>
    </>
  );
}
