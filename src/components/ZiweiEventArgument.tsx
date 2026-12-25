import { sx } from "./ZiweiEventArgument.stylex";
import { For, Show } from "solid-js";
import { onCleanup } from "../state";
import ZiweiCitationLink from "./ZiweiCitationLink.tsx";
import ZiweiSourceChecks from "./ZiweiSourceChecks.tsx";
import ZiweiMethodChoices from "./ZiweiMethodChoices.tsx";
import { revealZiweiReading } from "../ziweiReadingNavigation.js";
import "./ZiweiEventArgument.css";
export default function ZiweiEventArgument(incoming: any = {}) {
  const props = incoming;
  const entryNodes = new Map();
  function setEntryNode(id, node) {
    if (node) entryNodes.set(id, node);
    else entryNodes.delete(id);
  }
  function locateEntry(id) {
    if (!props.argument?.steps?.some((s) => s.entries.some((e) => e.id === id)))
      return false;
    return revealZiweiReading(entryNodes.get(id));
  }
  onCleanup(() => entryNodes.clear());
  const methodStatus = (s) =>
    ({
      limited: "有限条件可核对",
      partial: "部分引用或前提待核",
      "shared-only": "仅通用关系可核对",
      "not-covered": "本题尚未接入",
    })[s] || "待核";
  const entryStatus = (e) =>
    e.coverageKind === "product-organization"
      ? e.status === "limited"
        ? "衔接依据可核对"
        : "衔接依据仍待核"
      : e.status === "limited"
        ? "有限条件可核对"
        : "尚有待核条件";

  return (
    <>
      <Show when={props.argument?.status === "ready"}>
        <details
          data-s-ziweieventargument=""
          aria-label={props.argument.topicName + "事件的论证链"}
          class={["zca", sx.zca]}
        >
          <summary data-s-ziweieventargument="">{props.argument.title}</summary>
          <p data-s-ziweieventargument="">{props.argument.retained}</p>
          <Show when={props.argument.gapReview}>
            <details
              data-s-ziweieventargument=""
              aria-label="本次论证的待核与接入缺口"
              class="zca-gaps"
            >
              <summary data-s-ziweieventargument="">
                {"本次尚缺什么：按原因核对"}
              </summary>
              <For each={props.argument.gapReview.groups}>
                {(g) => (
                  <details data-s-ziweieventargument="" aria-label={g.title}>
                    <summary data-s-ziweieventargument="">{g.title}</summary>
                    <ul data-s-ziweieventargument="">
                      <For each={g.rows}>
                        {(row) => (
                          <li data-s-ziweieventargument="">
                            <strong data-s-ziweieventargument="">
                              {row.title}
                            </strong>
                            <Show when={row.methodTitle}>
                              <small data-s-ziweieventargument="">
                                {row.methodTitle}
                                {" · "}
                                {row.stepTitle}
                              </small>
                            </Show>
                            <ul data-s-ziweieventargument="">
                              <For each={row.issues}>
                                {(issue, i) => (
                                  <li data-s-ziweieventargument="">
                                    <Show when={issue.title}>
                                      <span data-s-ziweieventargument="">
                                        {issue.title}
                                        {"："}
                                      </span>
                                    </Show>
                                    {issue.text}
                                  </li>
                                )}
                              </For>
                            </ul>
                            <Show when={row.findingId}>
                              <button
                                data-s-ziweieventargument=""
                                type="button"
                                onClick={() => {
                                  locateEntry(row.findingId);
                                }}
                              >
                                {"查看对应条目"}
                              </button>
                            </Show>
                          </li>
                        )}
                      </For>
                    </ul>
                    <p data-s-ziweieventargument="" class="zca-note">
                      {g.boundary}
                    </p>
                  </details>
                )}
              </For>
              <p data-s-ziweieventargument="" class="zca-note">
                {props.argument.gapReview.boundary}
              </p>
            </details>
          </Show>
          <ZiweiMethodChoices review={props.argument.methodChoices} />
          <section
            data-s-ziweieventargument=""
            aria-label="两份资料各自的论证范围"
          >
            <h5 data-s-ziweieventargument="">
              {"先分开核对每份资料能读到哪一步"}
            </h5>
            <p data-s-ziweieventargument="" class="zca-note">
              {
                "共同盘面与软件年月另列。以下只整理各资料自己的条目，不把一份资料的已核条件补到另一份里。"
              }
            </p>
            <For each={props.argument.methodArguments}>
              {(m) => (
                <details
                  data-s-ziweieventargument=""
                  aria-label={m.title + "的独立论证范围"}
                >
                  <summary data-s-ziweieventargument="">
                    {m.title}
                    {" · "}
                    {methodStatus(m.status)}
                  </summary>
                  <p data-s-ziweieventargument="">{m.summary}</p>
                  <p data-s-ziweieventargument="" class="zca-note">
                    {m.identity}
                  </p>
                  <For each={m.steps}>
                    {(s) => (
                      <section data-s-ziweieventargument="">
                        <h6 data-s-ziweieventargument="">{s.title}</h6>
                        <Show
                          when={s.status === "not-covered"}
                          fallback={
                            <ul data-s-ziweieventargument="">
                              <For each={s.entries}>
                                {(e) => (
                                  <li data-s-ziweieventargument="">
                                    {e.title}
                                    {" · "}
                                    {e.status === "limited"
                                      ? "有限条件可核对"
                                      : "仍有待核条件"}
                                    <ZiweiSourceChecks
                                      checks={e.sourceChecks}
                                    />
                                  </li>
                                )}
                              </For>
                            </ul>
                          }
                        >
                          <p data-s-ziweieventargument="" class="zca-note">
                            {"本资料未列出这一步的独立条目。"}
                          </p>
                        </Show>
                      </section>
                    )}
                  </For>
                  <Show when={m.organizationEntries?.length}>
                    <p data-s-ziweieventargument="" class="zca-note">
                      {"观易衔接整理（不计作者规则）："}
                      {m.organizationEntries.map((e) => e.title).join("、")}
                      {"。"}
                    </p>
                  </Show>
                  <p data-s-ziweieventargument="" class="zca-note">
                    {m.missingStepNote}
                  </p>
                  <p data-s-ziweieventargument="" class="zca-note">
                    {"本资料的事件结果仍保留未决。"}
                  </p>
                </details>
              )}
            </For>
          </section>
          <For each={props.argument.steps}>
            {(s) => (
              <section data-s-ziweieventargument="" aria-label={s.title}>
                <h5 data-s-ziweieventargument="">{s.title}</h5>
                <p data-s-ziweieventargument="" class="zca-note">
                  {s.boundary}
                </p>
                <Show when={s.id === "time"}>
                  <p data-s-ziweieventargument="" class="zca-note">
                    {props.argument.timingNote}
                  </p>
                </Show>
                <Show when={!s.entries.length}>
                  <p data-s-ziweieventargument="">
                    {"本步资料尚未形成，保留待核。"}
                  </p>
                </Show>
                <For each={s.entries}>
                  {(e) => (
                    <details
                      data-s-ziweieventargument=""
                      ref={(node) => setEntryNode(e.id, node)}
                      tabindex="-1"
                    >
                      <summary data-s-ziweieventargument="">
                        {e.title}
                        {" · "}
                        {entryStatus(e)}
                      </summary>
                      <p data-s-ziweieventargument="" class="zca-note">
                        {e.methodTitle}
                      </p>
                      <Show when={e.coverageKind === "product-organization"}>
                        <p data-s-ziweieventargument="" class="zca-note">
                          {
                            "观易衔接整理 · 非作者规则。这里只组织已列事实与查阅顺序，不补齐所引资料缺少的组合或事件条件。"
                          }
                        </p>
                      </Show>
                      <Show
                        when={e.facts.length}
                        fallback={
                          <p data-s-ziweieventargument="" class="zca-note">
                            {
                              "本条尚无完整的事实引用，不能把标题或解释当作已核依据。"
                            }
                          </p>
                        }
                      >
                        <details data-s-ziweieventargument="">
                          <summary data-s-ziweieventargument="">
                            {"这一步采用的事实与原位"}
                          </summary>
                          <ul data-s-ziweieventargument="">
                            <For each={e.facts}>
                              {(f) => (
                                <li data-s-ziweieventargument="">
                                  {f.text}
                                  <small data-s-ziweieventargument="">
                                    {f.roles.join("／")}
                                  </small>
                                  <ZiweiCitationLink source={f.source} />
                                </li>
                              )}
                            </For>
                          </ul>
                        </details>
                      </Show>
                      <Show when={e.source}>
                        <p data-s-ziweieventargument="" class="zca-note">
                          {"条文出处："}
                          <ZiweiCitationLink source={e.source} />
                          <Show when={e.source.pages?.length}>
                            <span data-s-ziweieventargument="">
                              {" · PDF文件页 "}
                              {e.source.pages.join("、")}
                              {"；与印本版次对应未核"}
                            </span>
                          </Show>
                          <Show when={e.source.locator}>
                            <span data-s-ziweieventargument="">
                              {" · "}
                              {e.source.locator}
                            </span>
                          </Show>
                          {"。"}
                        </p>
                      </Show>
                      <Show when={e.checks?.length}>
                        <details data-s-ziweieventargument="">
                          <summary data-s-ziweieventargument="">
                            {"逐项位置与条文条件"}
                          </summary>
                          <ul data-s-ziweieventargument="">
                            <For each={e.checks}>
                              {(c) => (
                                <li data-s-ziweieventargument="">{c.text}</li>
                              )}
                            </For>
                          </ul>
                        </details>
                      </Show>
                      <ZiweiSourceChecks checks={e.sourceChecks} />
                      <Show when={e.unresolvedFacts}>
                        <p data-s-ziweieventargument="" class="zca-note">
                          {
                            "本条引用中仍有明确待核的事实状态，不能以条目可读代替前提齐备。"
                          }
                        </p>
                      </Show>
                      <p data-s-ziweieventargument="">
                        <strong data-s-ziweieventargument="">
                          {"目前能读到："}
                        </strong>
                        {e.reading}
                      </p>
                      <p data-s-ziweieventargument="">
                        <strong data-s-ziweieventargument="">
                          {"本条取舍："}
                        </strong>
                        {e.qualification}
                      </p>
                      <Show when={e.pending.length}>
                        <ul data-s-ziweieventargument="">
                          <For each={e.pending}>
                            {(p) => (
                              <li data-s-ziweieventargument="">
                                {"仍待核："}
                                {p.text}
                              </li>
                            )}
                          </For>
                        </ul>
                      </Show>
                      <Show when={e.missingRefs.length}>
                        <p data-s-ziweieventargument="" class="zca-note">
                          {
                            "本条部分引用不足，已知事实单独保留；尚缺内容没有补成条件通过。"
                          }
                        </p>
                      </Show>
                    </details>
                  )}
                </For>
              </section>
            )}
          </For>
          <section
            data-s-ziweieventargument=""
            aria-label="本次论证的制约与相反依据"
          >
            <h5 data-s-ziweieventargument="">{"保留制约，检查概括是否过宽"}</h5>
            <p data-s-ziweieventargument="">
              {props.argument.restrictions.summary}
            </p>
            <ul data-s-ziweieventargument="">
              <For each={props.argument.restrictions.facts}>
                {(f) => (
                  <li data-s-ziweieventargument="">
                    {f.text}
                    <ZiweiCitationLink source={f.source} />
                  </li>
                )}
              </For>
            </ul>
            <p data-s-ziweieventargument="" class="zca-note">
              {props.argument.restrictions.boundary}
            </p>
          </section>
          <section
            data-s-ziweieventargument=""
            aria-label="本次论证中尚未排除的结果"
          >
            <h5 data-s-ziweieventargument="">{"比较其他结果，说明区分缺口"}</h5>
            <ul data-s-ziweieventargument="">
              <For each={props.argument.alternatives}>
                {(a) => (
                  <li data-s-ziweieventargument="">
                    {a.label}
                    {"：尚未排除。"}
                  </li>
                )}
              </For>
            </ul>
            <p data-s-ziweieventargument="" class="zca-note">
              {
                "这些结果由产品按现实完成方式梳理。现有条目未排除它们，也没有因此证明它们会发生。"
              }
            </p>
          </section>
          <section data-s-ziweieventargument="" aria-label="本次论证的候选范围">
            <h5 data-s-ziweieventargument="">{"再查出生资料与口径敏感性"}</h5>
            <p data-s-ziweieventargument="" class="zca-note">
              {props.argument.candidateNote}
            </p>
          </section>
          <section data-s-ziweieventargument="" aria-label="本次论证的最终取舍">
            <h5 data-s-ziweieventargument="">{"本次保留与暂缓"}</h5>
            <p data-s-ziweieventargument="">{props.argument.conclusion}</p>
            <Show when={props.argument.contextBlockers.length}>
              <ul data-s-ziweieventargument="">
                <For each={props.argument.contextBlockers}>
                  {(b) => <li data-s-ziweieventargument="">{b}</li>}
                </For>
              </ul>
            </Show>
            <p data-s-ziweieventargument="" class="zca-note">
              {props.argument.boundary}
            </p>
          </section>
        </details>
      </Show>
    </>
  );
}
