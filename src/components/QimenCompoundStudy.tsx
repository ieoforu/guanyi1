import type { Compound } from "./qimenReportTypes";
import { sx } from "./QimenCompoundStudy.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import "./QimenCompoundStudy.css";

export default function QimenCompoundStudy(props: { compounds?: Compound[] }) {
  const status = (c: Compound) =>
    c.met === true
      ? "组成对应"
      : c.met === false
        ? ["JOB-DAY-SUPPORT", "JOB-NATAL-SUPPORT"].includes(c.id)
          ? "本路径未齐"
          : "关系未满足"
        : "前提待核";

  return (
    <>
      <Show when={props.compounds?.length}>
        <details
          data-s-qimencompoundstudy=""
          class={["qm-compound", sx.qmCompound]}
        >
          <summary data-s-qimencompoundstudy="">{"复合条件逐项核对"}</summary>
          <For each={props.compounds}>
            {(c) => (
              <article data-s-qimencompoundstudy="">
                <h4 data-s-qimencompoundstudy="">
                  {c.label}
                  {" · "}
                  {status(c)}
                </h4>
                <Show
                  when={c.sharedWith}
                  fallback={
                    <Group>
                      <For each={c.parts}>
                        {(p) => (
                          <div
                            data-s-qimencompoundstudy=""
                            class="qm-compound-part"
                          >
                            <p data-s-qimencompoundstudy="">
                              {p.met === true
                                ? "已对应"
                                : p.met === false
                                  ? "未满足"
                                  : "待核"}
                              {" · "}
                              {p.label}
                            </p>
                            <small data-s-qimencompoundstudy="">
                              {p.facts.join("；")}
                            </small>
                            <Show when={p.id === "identity" && c.subjectProof}>
                              <small data-s-qimencompoundstudy="">
                                {c.subjectProof.boundary}
                              </small>
                            </Show>
                            <For each={p.sourceRefs || []}>
                              {(s, i) => (
                                <small data-s-qimencompoundstudy="">
                                  {s.sectionId}
                                  {" · 正文"}
                                  {s.printedPages.join("、")}
                                  {"页 / PDF"}
                                  {s.pdfPages.join("、")}
                                  {"页"}
                                </small>
                              )}
                            </For>
                          </div>
                        )}
                      </For>
                      <For each={c.matches}>
                        {(g) => (
                          <small data-s-qimencompoundstudy="">
                            {g.names.join(" / ")}
                            {" · 依据"}
                            {(g.facts || []).join("、")}
                            {" · 主本正文"}
                            {[
                              ...new Set(
                                g.sourceRefs.flatMap((s) => s.printedPages),
                              ),
                            ].join("、")}
                            {"页"}
                          </small>
                        )}
                      </For>
                      <For each={c.blocked}>
                        {(b, i) => (
                          <div data-s-qimencompoundstudy="">
                            <p data-s-qimencompoundstudy="">
                              {b.names.join(" / ")}
                              {"："}
                              {b.reasons.join("；")}
                            </p>
                            <For each={b.sourceRefs || []}>
                              {(s, j) => (
                                <small data-s-qimencompoundstudy="">
                                  {s.sectionId}
                                  {" · 正文"}
                                  {s.printedPages.join("、")}
                                  {"页 / PDF"}
                                  {s.pdfPages.join("、")}
                                  {"页"}
                                </small>
                              )}
                            </For>
                          </div>
                        )}
                      </For>
                      <Show when={c.cautions?.length}>
                        <div
                          data-s-qimencompoundstudy=""
                          class="qm-compound-cautions"
                        >
                          <h5 data-s-qimencompoundstudy="">
                            {"同宫需要一并核对"}
                          </h5>
                          <For each={c.cautions}>
                            {(x) => <p data-s-qimencompoundstudy="">{x}</p>}
                          </For>
                          <small data-s-qimencompoundstudy="">
                            {"保留制约和例外，不用正项数量将它们抵消。"}
                          </small>
                        </div>
                      </Show>
                    </Group>
                  }
                >
                  <Group>
                    <p data-s-qimencompoundstudy="">{c.sharedNote}</p>
                    <For each={c.sourceRefs || []}>
                      {(s) => (
                        <small data-s-qimencompoundstudy="">
                          {s.sectionId}
                          {" · 正文"}
                          {s.printedPages.join("、")}
                          {"页 / PDF"}
                          {s.pdfPages.join("、")}
                          {"页"}
                        </small>
                      )}
                    </For>
                  </Group>
                </Show>
                <Show when={c.alternative}>
                  <div
                    data-s-qimencompoundstudy=""
                    class="qm-compound-alternative"
                  >
                    <h5 data-s-qimencompoundstudy="">
                      {c.alternative.label}
                      {" · "}
                      {c.alternative.status}
                    </h5>
                    <p data-s-qimencompoundstudy="">{c.alternative.reason}</p>
                  </div>
                </Show>
                <p data-s-qimencompoundstudy="" class="qm-compound-boundary">
                  {c.boundary}
                </p>
              </article>
            )}
          </For>
        </details>
      </Show>
    </>
  );
}
