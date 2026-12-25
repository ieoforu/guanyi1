import { sx } from "./ZiweiResearchSources.stylex";
import { For } from "solid-js";
import {
  ZIWEI_RESEARCH_SOURCES,
  ZIWEI_BASE_RULES,
  ZIWEI_SOURCE_DATE,
} from "../data/ziweiResearch.js";
import "./ZiweiResearchSources.css";
export default function ZiweiResearchSources(incoming: any = {}) {
  const props = incoming;

  return (
    <>
      <details
        data-s-ziweiresearchsources=""
        class={["zr-sources", sx.zrSources]}
      >
        <summary data-s-ziweiresearchsources="">{"资料与规则核验记录"}</summary>
        <p data-s-ziweiresearchsources="" class={["zr-note", sx.zrNote]}>
          {"核查日期 "}
          {ZIWEI_SOURCE_DATE}
          {"。书目、转录与书影分别记录；正式规则还需固定体系和采用口径。"}
        </p>
        <div
          data-s-ziweiresearchsources=""
          class={["zr-source-list", sx.zrSourceList]}
        >
          <For each={ZIWEI_RESEARCH_SOURCES}>
            {(source) => (
              <article data-s-ziweiresearchsources="">
                <h3 data-s-ziweiresearchsources="">{source.title}</h3>
                <b data-s-ziweiresearchsources="">{source.status}</b>
                <p data-s-ziweiresearchsources="">{source.identity}</p>
                <p data-s-ziweiresearchsources="">{source.boundary}</p>
                <a
                  data-s-ziweiresearchsources=""
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {"查看来源"}
                </a>
                <small data-s-ziweiresearchsources="">{source.locator}</small>
              </article>
            )}
          </For>
        </div>
        <h3
          data-s-ziweiresearchsources=""
          class={["zr-rules-title", sx.zrRulesTitle]}
        >
          {"本轮的三条研究计算规则"}
        </h3>
        <For each={ZIWEI_BASE_RULES}>
          {(rule) => (
            <details data-s-ziweiresearchsources="" class="zr-rule">
              <summary data-s-ziweiresearchsources="">
                {rule.title}
                <span data-s-ziweiresearchsources="">{"仅研究试算"}</span>
              </summary>
              <p data-s-ziweiresearchsources="" class={["zr-note", sx.zrNote]}>
                {rule.id}
                {" · "}
                {rule.locator}
              </p>
              <blockquote data-s-ziweiresearchsources="">
                {rule.original}
              </blockquote>
              <p data-s-ziweiresearchsources="">{rule.explanation}</p>
              <dl data-s-ziweiresearchsources="">
                <div data-s-ziweiresearchsources="">
                  <dt data-s-ziweiresearchsources="">{"术语定义"}</dt>
                  <dd data-s-ziweiresearchsources="">{rule.definitions}</dd>
                </div>
                <div data-s-ziweiresearchsources="">
                  <dt data-s-ziweiresearchsources="">{"例外与缺项"}</dt>
                  <dd data-s-ziweiresearchsources="">
                    {rule.exceptions.join(" ")}
                  </dd>
                </div>
                <div data-s-ziweiresearchsources="">
                  <dt data-s-ziweiresearchsources="">{"冲突处理"}</dt>
                  <dd data-s-ziweiresearchsources="">{rule.conflicts}</dd>
                </div>
                <div data-s-ziweiresearchsources="">
                  <dt data-s-ziweiresearchsources="">{"解释范围"}</dt>
                  <dd data-s-ziweiresearchsources="">
                    {rule.interpretationBoundary}
                  </dd>
                </div>
              </dl>
            </details>
          )}
        </For>
        <p data-s-ziweiresearchsources="" class={["zr-note", sx.zrNote]}>
          {"本轮没有新增已审核的事件预测规则，也没有形成独立预测成绩。"}
        </p>
      </details>
    </>
  );
}
