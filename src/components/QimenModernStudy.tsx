import type { Study } from "./qimenReportTypes";
import { sx } from "./QimenModernStudy.stylex";
import { Group } from "../ui";
import { For, Show, createMemo } from "solid-js";

import {
  MODERN_STUDY,
  MODERN_BOOK_EXAMPLE_AUDIT,
} from "../data/qimenModernStudy.js";
import QimenStateStudy from "./QimenStateStudy.tsx";
import QimenPatternStudy from "./QimenPatternStudy.tsx";
import QimenTimingStudy from "./QimenTimingStudy.tsx";
import QimenAdverseStudy from "./QimenAdverseStudy.tsx";
import QimenCompoundStudy from "./QimenCompoundStudy.tsx";
import QimenJobSynthesis from "./QimenJobSynthesis.tsx";
import QimenDebtIntegration from "./QimenDebtIntegration.tsx";
import QimenPartnerSynthesis from "./QimenPartnerSynthesis.tsx";
import { roleContextLines } from "../qimenRoleContext.js";
import "./QimenModernStudy.css";

export default function QimenModernStudy(
  props: { overview: true; study?: never } | { overview?: false; study: Study },
) {
  const reference = createMemo(() =>
    props.overview ? MODERN_STUDY : props.study?.reference,
  );
  function sourceLink(source: (typeof MODERN_STUDY)["sources"][number]) {
    try {
      const u = new URL(source.catalog || source.copyUrl);
      return u.protocol === "https:" &&
        ["item.xhsd.com", "github.com"].includes(u.hostname)
        ? u.href
        : null;
    } catch {
      return null;
    }
  }

  return (
    <>
      <Show when={reference()}>
        <section
          data-s-qimenmodernstudy=""
          aria-label="分类取用研读"
          class={["qm-modern", sx.qmModern]}
        >
          <span data-s-qimenmodernstudy="" class="origin-eyebrow">
            {"分类取用 / 同版选页"}
          </span>
          <h3 data-s-qimenmodernstudy="">
            {props.overview ? "现代教材，核到哪一步。" : "先看角色，再看关系。"}
          </h3>
          <Show when={props.study && !props.overview}>
            <Group>
              <p data-s-qimenmodernstudy="" class="qm-modern-status">
                {props.study.status}
              </p>
              <p data-s-qimenmodernstudy="">{props.study.scope}</p>
              <Show when={props.study.protocol}>
                <Group>
                  <p data-s-qimenmodernstudy="">
                    {props.study.protocol.selection}
                  </p>
                  <div
                    data-s-qimenmodernstudy=""
                    class={["qm-modern-roles", sx.qmModernRoles]}
                  >
                    <For each={props.study.roles}>
                      {(r) => (
                        <article data-s-qimenmodernstudy="">
                          <span data-s-qimenmodernstudy="">{r.label}</span>
                          <h4 data-s-qimenmodernstudy="">
                            {r.symbol}{" "}
                            <small data-s-qimenmodernstudy="">
                              {"→ "}
                              {r.palaceName}
                              {"宫 · "}
                              {r.element}
                            </small>
                          </h4>
                          <p data-s-qimenmodernstudy="">{r.basis}</p>
                        </article>
                      )}
                    </For>
                  </div>
                  <Show when={props.study.roleContext}>
                    <details
                      data-s-qimenmodernstudy=""
                      class={["qm-modern-details", sx.qmModernDetails]}
                    >
                      <summary data-s-qimenmodernstudy="">
                        {"按角色查看星门与天干环境"}
                      </summary>
                      <For
                        each={roleContextLines(props.study.roleContext).slice(
                          1,
                        )}
                      >
                        {(line, i) => <p data-s-qimenmodernstudy="">{line}</p>}
                      </For>
                    </details>
                  </Show>
                  <h4 data-s-qimenmodernstudy="">{"本局能核对的关系"}</h4>
                  <ul data-s-qimenmodernstudy="">
                    <For each={props.study.relations}>
                      {(r) => <li data-s-qimenmodernstudy="">{r.text}</li>}
                    </For>
                  </ul>
                  <Show when={props.study.conditions.length}>
                    <details
                      data-s-qimenmodernstudy=""
                      class={["qm-modern-details", sx.qmModernDetails]}
                    >
                      <summary data-s-qimenmodernstudy="">
                        {"教材组合条件 · "}
                        {props.study.conditions.filter((x) => x.met).length}
                        {" 项满足位置关系"}
                      </summary>
                      <For each={props.study.conditions}>
                        {(c) => (
                          <article data-s-qimenmodernstudy="">
                            <h4 data-s-qimenmodernstudy="">
                              {c.met ? "位置关系满足" : "位置关系未满足"}
                              {" · "}
                              {c.label}
                            </h4>
                            <Show
                              when={c.met}
                              fallback={
                                <small data-s-qimenmodernstudy="">
                                  {"本局不应用该条释义。"}
                                </small>
                              }
                            >
                              <p data-s-qimenmodernstudy="">{c.meaning}</p>
                            </Show>
                            <small data-s-qimenmodernstudy="">
                              {"《神奇之门》2011版，第"}
                              {c.printedPage}
                              {"页 · "}
                              {c.id}
                            </small>
                          </article>
                        )}
                      </For>
                      <p data-s-qimenmodernstudy="">
                        {
                          "这些条件不按数量计分；尚未核齐的旺衰、格局和相反信息仍可能影响综合判断。"
                        }
                      </p>
                    </details>
                  </Show>
                  <h4 data-s-qimenmodernstudy="">{"应期还缺什么"}</h4>
                  <p data-s-qimenmodernstudy="">
                    {props.study.timing.explanation}
                  </p>
                  <div
                    data-s-qimenmodernstudy=""
                    class={["qm-modern-tags", sx.qmModernTags]}
                  >
                    <For each={props.study.timing.positions}>
                      {(p) => (
                        <span data-s-qimenmodernstudy="">
                          {p.role}
                          {" · "}
                          {p.palaceName}
                          {" · "}
                          {p.region}
                        </span>
                      )}
                    </For>
                    <For each={props.study.timing.movement}>
                      {(x) => <span data-s-qimenmodernstudy="">{x}</span>}
                    </For>
                  </div>
                  <p data-s-qimenmodernstudy="" class="qm-modern-status">
                    {props.study.boundary}
                  </p>
                </Group>
              </Show>
            </Group>
          </Show>
          <Show
            when={props.study?.reading?.compounds?.length && !props.overview}
          >
            <QimenCompoundStudy compounds={props.study.reading.compounds} />
          </Show>
          <Show when={!props.overview}>
            <QimenJobSynthesis synthesis={props.study?.reading?.synthesis} />
          </Show>
          <Show when={!props.overview}>
            <QimenDebtIntegration debt={props.study?.reading?.debt} />
          </Show>
          <Show when={!props.overview}>
            <QimenPartnerSynthesis partner={props.study?.reading?.partner} />
          </Show>
          <Show when={props.study?.states && !props.overview}>
            <QimenStateStudy
              states={props.study.states}
              roles={props.study.roles}
            />
          </Show>
          <Show when={props.study?.patterns && !props.overview}>
            <QimenPatternStudy
              patterns={props.study.patterns}
              roles={props.study.roles}
            />
          </Show>
          <Show when={props.study?.adverse && !props.overview}>
            <QimenAdverseStudy
              adverse={props.study.adverse}
              roles={props.study.roles}
            />
          </Show>
          <Show when={props.study?.timing?.version && !props.overview}>
            <QimenTimingStudy timing={props.study.timing} />
          </Show>
          <Show when={props.overview}>
            <details
              data-s-qimenmodernstudy=""
              class={["qm-modern-details", sx.qmModernDetails]}
            >
              <summary data-s-qimenmodernstudy="">
                {"原例复核 · 盘面与应期分别检查"}
              </summary>
              <p data-s-qimenmodernstudy="">
                {"以下均为结果已知的出版案例，只用于核对学习过程。"}
              </p>
              <For each={MODERN_BOOK_EXAMPLE_AUDIT}>
                {(e) => (
                  <article data-s-qimenmodernstudy="">
                    <h4 data-s-qimenmodernstudy="">{e.title}</h4>
                    <small data-s-qimenmodernstudy="">
                      {"正文第"}
                      {e.printedPages.join("、")}
                      {"页 / PDF第"}
                      {e.pdfPages.join("、")}
                      {"页"}
                    </small>
                    <p data-s-qimenmodernstudy="">{e.chart}</p>
                    <p data-s-qimenmodernstudy="">{e.result}</p>
                  </article>
                )}
              </For>
            </details>
          </Show>
          <details
            data-s-qimenmodernstudy=""
            open={props.overview}
            class={["qm-modern-details", sx.qmModernDetails]}
          >
            <summary data-s-qimenmodernstudy="">
              {"版本、页码与未解决的分歧"}
            </summary>
            <For each={reference().sources}>
              {(s) => (
                <article data-s-qimenmodernstudy="">
                  <h4 data-s-qimenmodernstudy="">
                    {"《"}
                    {s.title}
                    {"》"}
                  </h4>
                  <p data-s-qimenmodernstudy="">
                    {s.author}
                    {" · "}
                    {s.publisher}
                    {" · "}
                    {s.edition}
                    <br data-s-qimenmodernstudy="" />
                    {"ISBN "}
                    {s.isbn}
                    {" · 版权页为PDF第"}
                    {s.copyrightPdfPage}
                    {"页"}
                  </p>
                  <p data-s-qimenmodernstudy="">{s.note}</p>
                  <Show when={sourceLink(s)}>
                    <a
                      data-s-qimenmodernstudy=""
                      href={sourceLink(s)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {s.catalog ? "核对版本书目" : "查看所核版本来源"}
                      {" ↗"}
                    </a>
                  </Show>
                  <details
                    data-s-qimenmodernstudy=""
                    class={["qm-modern-digest", sx.qmModernDigest]}
                  >
                    <summary data-s-qimenmodernstudy="">
                      {"核对原文件摘要"}
                    </summary>
                    <code data-s-qimenmodernstudy="">{s.sha256}</code>
                    <small data-s-qimenmodernstudy="">
                      {s.bytes.toLocaleString()}
                      {" 字节 · PDF共"}
                      {s.pdfPages}
                      {"页"}
                    </small>
                  </details>
                </article>
              )}
            </For>
            <For each={reference().sections}>
              {(s) => (
                <article data-s-qimenmodernstudy="">
                  <h4 data-s-qimenmodernstudy="">{s.title}</h4>
                  <small data-s-qimenmodernstudy="">
                    {s.sourceId}
                    {" · 正文第"}
                    {s.printedPages.join("、")}
                    {"页 / PDF第"}
                    {s.pdfPages.join("、")}
                    {"页"}
                  </small>
                  <p data-s-qimenmodernstudy="">{s.decision}</p>
                </article>
              )}
            </For>
            <For each={reference().compatibility}>
              {(c) => (
                <article
                  data-s-qimenmodernstudy=""
                  class={["qm-modern-conflict", sx.qmModernConflict]}
                >
                  <h4 data-s-qimenmodernstudy="">{c.title}</h4>
                  <p data-s-qimenmodernstudy="">{c.finding}</p>
                  <p data-s-qimenmodernstudy="">{c.decision}</p>
                  <small data-s-qimenmodernstudy="">
                    {c.sourceId}
                    {" · 正文第"}
                    {c.printedPages.join("、")}
                    {"页 / PDF第"}
                    {c.pdfPages.join("、")}
                    {"页"}
                  </small>
                </article>
              )}
            </For>
            <p data-s-qimenmodernstudy="" class="qm-modern-status">
              {reference().version}
              {" · 核对"}
              {reference().checkedAt}
              <br data-s-qimenmodernstudy="" />
              {reference().boundary}
            </p>
          </details>
        </section>
      </Show>
    </>
  );
}
