import type { CaseReading } from "./qimenReportTypes";
import { sx } from "./QimenJobSynthesis.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { jobRoleLabel } from "../qimenJobIntegration.js";
import "./QimenJobSynthesis.css";

export default function QimenJobSynthesis(props: {
  synthesis?: CaseReading["synthesis"];
}) {
  const status = (value: boolean | null) =>
    value === true
      ? "组成对应"
      : value === false
        ? "本路径条件未齐"
        : "前提待核";

  return (
    <>
      <Show when={props.synthesis}>
        <details
          data-s-qimenjobsynthesis=""
          class={["qm-job-synthesis", sx.qmJobSynthesis]}
        >
          <summary data-s-qimenjobsynthesis="">{props.synthesis.title}</summary>
          <p data-s-qimenjobsynthesis="">{props.synthesis.summary}</p>
          <Show when={props.synthesis.integration}>
            <section data-s-qimenjobsynthesis="" class="qm-job-integration">
              <h4 data-s-qimenjobsynthesis="">
                {"支持、制约与例外的综合核对"}
              </h4>
              <p data-s-qimenjobsynthesis="">
                {props.synthesis.integration.summary}
              </p>
              <For each={props.synthesis.integration.conditions}>
                {(g) => (
                  <article data-s-qimenjobsynthesis="">
                    <h5 data-s-qimenjobsynthesis="">
                      {g.palaceName}
                      {"宫 · "}
                      {g.names.join(" / ")}
                    </h5>
                    <p data-s-qimenjobsynthesis="">{g.facts.join("；")}</p>
                    <For each={g.rules}>
                      {(r) => (
                        <div data-s-qimenjobsynthesis="">
                          <strong data-s-qimenjobsynthesis="">
                            {r.name}
                            {" · "}
                            {r.status === "exception-qualified"
                              ? "限定例外"
                              : "保留核对"}
                          </strong>
                          <p data-s-qimenjobsynthesis="">{r.meaning}</p>
                          <For each={r.exceptions}>
                            {(x) => <p data-s-qimenjobsynthesis="">{x}</p>}
                          </For>
                        </div>
                      )}
                    </For>
                    <small data-s-qimenjobsynthesis="">
                      {"关联观察点："}
                      {g.roleIds.map(jobRoleLabel).join("、")}
                      {"；同一位置事实不重复计数。"}
                    </small>
                    <For each={g.sourceRefs}>
                      {(ref, i) => (
                        <small data-s-qimenjobsynthesis="">
                          {ref.sectionId}
                          {" · 正文"}
                          {ref.printedPages.join("、")}
                          {"页 / PDF"}
                          {ref.pdfPages.join("、")}
                          {"页"}
                        </small>
                      )}
                    </For>
                  </article>
                )}
              </For>
              <For each={props.synthesis.integration.globalConditions}>
                {(g) => (
                  <p data-s-qimenjobsynthesis="">
                    {g.name}
                    {"："}
                    {g.facts.join("；")}
                    {"。"}
                    {g.note}
                  </p>
                )}
              </For>
              <Show when={props.synthesis.integration.locationCautions?.length}>
                <section data-s-qimenjobsynthesis="">
                  <h5 data-s-qimenjobsynthesis="">{"仍需综合的位置限制"}</h5>
                  <For each={props.synthesis.integration.locationCautions}>
                    {(c) => (
                      <p data-s-qimenjobsynthesis="">
                        {jobRoleLabel(c.roleId)}
                        {"："}
                        {c.facts.join("；")}
                      </p>
                    )}
                  </For>
                </section>
              </Show>
              <Show
                when={props.synthesis.integration.qualifiedCautions?.length}
              >
                <section data-s-qimenjobsynthesis="">
                  <h5 data-s-qimenjobsynthesis="">{"已按原文例外区分"}</h5>
                  <p data-s-qimenjobsynthesis="">
                    {
                      "以下条目保留核对，但不单独计作普通制约，也不因此确认录用。"
                    }
                  </p>
                  <For each={props.synthesis.integration.qualifiedCautions}>
                    {(c) => (
                      <p data-s-qimenjobsynthesis="">
                        {jobRoleLabel(c.roleId)}
                        {"："}
                        {c.facts.join("；")}
                      </p>
                    )}
                  </For>
                </section>
              </Show>
              <p data-s-qimenjobsynthesis="">
                {props.synthesis.integration.priorityStatus}
              </p>
              <p data-s-qimenjobsynthesis="">
                {props.synthesis.integration.boundary}
              </p>
            </section>
          </Show>
          <For each={props.synthesis.paths}>
            {(path) => (
              <article data-s-qimenjobsynthesis="">
                <h4 data-s-qimenjobsynthesis="">{path.label}</h4>
                <Show
                  when={path.sharedWith}
                  fallback={
                    <Group>
                      <For each={path.routes}>
                        {(route) => (
                          <section data-s-qimenjobsynthesis="">
                            <h5 data-s-qimenjobsynthesis="">
                              {route.label}
                              {" · "}
                              {status(route.met)}
                            </h5>
                            <ul data-s-qimenjobsynthesis="">
                              <For each={route.parts}>
                                {(part) => (
                                  <li data-s-qimenjobsynthesis="">
                                    <strong data-s-qimenjobsynthesis="">
                                      {part.met === true
                                        ? "已对应"
                                        : part.met === false
                                          ? "未满足"
                                          : "待核"}
                                      {" · "}
                                      {part.label}
                                    </strong>
                                    <p data-s-qimenjobsynthesis="">
                                      {part.facts.join("；")}
                                    </p>
                                    <For each={part.sourceRefs || []}>
                                      {(ref) => (
                                        <small data-s-qimenjobsynthesis="">
                                          {ref.sectionId}
                                          {" · 正文"}
                                          {ref.printedPages.join("、")}
                                          {"页 / PDF"}
                                          {ref.pdfPages.join("、")}
                                          {"页"}
                                        </small>
                                      )}
                                    </For>
                                  </li>
                                )}
                              </For>
                            </ul>
                            <p data-s-qimenjobsynthesis="">{route.note}</p>
                          </section>
                        )}
                      </For>
                      <Show when={path.cautions.length}>
                        <p data-s-qimenjobsynthesis="">
                          {"需同时保留："}
                          {path.cautions.join("；")}
                        </p>
                      </Show>
                    </Group>
                  }
                >
                  <p data-s-qimenjobsynthesis="">{path.sharedNote}</p>
                </Show>
              </article>
            )}
          </For>
          <p data-s-qimenjobsynthesis="">{props.synthesis.boundary}</p>
          <small data-s-qimenjobsynthesis="">
            {props.synthesis.source.id}
            {" · 正文"}
            {props.synthesis.source.printedPage}
            {"页 / PDF"}
            {props.synthesis.source.pdfPage}
            {"页"}
          </small>
        </details>
      </Show>
    </>
  );
}
