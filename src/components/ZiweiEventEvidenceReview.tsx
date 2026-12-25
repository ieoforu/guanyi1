import { sx } from "./ZiweiEventEvidenceReview.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived, makeEmitter } from "../state";
import { ziweiQuestionStageSubject } from "../ziweiQuestionStageCatalog.js";
import ZiweiCitationLink from "./ZiweiCitationLink.tsx";
import ZiweiSourceChecks from "./ZiweiSourceChecks.tsx";
import { reviewZiweiEventEvidence } from "../ziweiEventEvidence.js";
import ZiweiEventArgument from "./ZiweiEventArgument.tsx";
import "./ZiweiEventEvidenceReview.css";
export default function ZiweiEventEvidenceReview(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const review = derived(() => reviewZiweiEventEvidence(props));
  const methodRows = (e) =>
    review.value.methods.filter((m) => e.methodIds.includes(m.id));
  const referenceStatus = (s) =>
    ({
      ready: "所列原位与引用可核对",
      held: "本项资料或引用待核",
      "not-started": "尚未进入，保留已知前提",
      unreferenced: "本条没有独立事实引用",
    })[s] || "待核对";

  return (
    <>
      <Show when={review.value.status !== "not-applicable"}>
        <details
          data-s-ziweieventevidencereview=""
          aria-label="本次事件的依据与取舍"
          class={"zee " + sx.zee}
        >
          <summary data-s-ziweieventevidencereview="">
            {"这次事件，依据能回答到哪一步"}
          </summary>
          <Show
            when={review.value.status === "held"}
            fallback={
              <Group>
                <p data-s-ziweieventevidencereview="">
                  {"当前浏览日："}
                  {review.value.currentDate}
                  {"。"}
                  {review.value.contextCaption}
                </p>
                <p data-s-ziweieventevidencereview="" class="zee-note">
                  {review.value.candidateNote} {review.value.knownBackground}
                </p>
                <For each={review.value.events}>
                  {(e) => (
                    <section
                      data-s-ziweieventevidencereview=""
                      aria-label={e.label + "的依据范围"}
                    >
                      <h4 data-s-ziweieventevidencereview="">
                        {e.label}
                        {"：目前保留未决"}
                      </h4>
                      <Show when={e.timingCaption}>
                        <p data-s-ziweieventevidencereview="">
                          {"本项期限核对："}
                          {e.timingCaption}
                        </p>
                      </Show>
                      <Show when={e.criterion}>
                        <p data-s-ziweieventevidencereview="">
                          {"本次发生标准："}
                          {e.criterion}
                        </p>
                      </Show>
                      <Show
                        when={
                          e.questionStages.length || e.criterionStages.length
                        }
                      >
                        <p data-s-ziweieventevidencereview="">
                          {"所问阶段："}
                          {e.questionStages.join("、") || "尚未细分"}
                          {"；标准阶段："}
                          {e.criterionStages.join("、") || "尚未细分"}
                          {"。"}
                        </p>
                      </Show>
                      <Show when={e.blockers.length}>
                        <ul data-s-ziweieventevidencereview="">
                          <For each={e.blockers}>
                            {(b) => (
                              <li data-s-ziweieventevidencereview="">{b}</li>
                            )}
                          </For>
                        </ul>
                      </Show>
                      <Show when={e.topicStatus === "mismatch"}>
                        <div
                          data-s-ziweieventevidencereview=""
                          class={"zee-actions " + sx.zeeActions}
                        >
                          <For each={e.suggestedTopics}>
                            {(t) => (
                              <button
                                data-s-ziweieventevidencereview=""
                                type="button"
                                onClick={() => {
                                  emit("select-topic", t.id);
                                }}
                              >
                                {"切到"}
                                {t.name}
                                {"核对依据"}
                              </button>
                            )}
                          </For>
                        </div>
                      </Show>
                      <Show when={e.stageContexts.length}>
                        <details data-s-ziweieventevidencereview="">
                          <summary data-s-ziweieventevidencereview="">
                            {"各" +
                              ziweiQuestionStageSubject(e.id) +
                              "阶段分别核对日期与标准"}
                          </summary>
                          <For each={e.stageContexts}>
                            {(s) => (
                              <section
                                data-s-ziweieventevidencereview=""
                                aria-label={s.label + "的依据期限"}
                              >
                                <h5 data-s-ziweieventevidencereview="">
                                  {s.label}
                                  {"：结果保留未决"}
                                </h5>
                                <p data-s-ziweieventevidencereview="">
                                  {"问题："}
                                  {s.questionClauses.join("；") ||
                                    "尚无明确分句"}
                                </p>
                                <p data-s-ziweieventevidencereview="">
                                  {"发生标准："}
                                  {s.criterionClauses.join("；") || "尚未对应"}
                                </p>
                                <p data-s-ziweieventevidencereview="">
                                  {s.timingCaption}
                                </p>
                                <Show when={s.blockers.length}>
                                  <ul data-s-ziweieventevidencereview="">
                                    <For each={s.blockers}>
                                      {(b) => (
                                        <li data-s-ziweieventevidencereview="">
                                          {b}
                                        </li>
                                      )}
                                    </For>
                                  </ul>
                                </Show>
                              </section>
                            )}
                          </For>
                          <p
                            data-s-ziweieventevidencereview=""
                            class="zee-note"
                          >
                            {
                              "各阶段只核对文字、期限与当前浏览日，以下作者资料仍是当前日期的依据，未被改写为本阶段已经发生。"
                            }
                          </p>
                        </details>
                      </Show>
                      <ZiweiEventArgument argument={e.argument} />
                      <Show when={e.alternatives.length}>
                        <details data-s-ziweieventevidencereview="">
                          <summary data-s-ziweieventevidencereview="">
                            {"这项问题要分清哪些现实结果"}
                          </summary>
                          <ul data-s-ziweieventevidencereview="">
                            <For each={e.alternatives}>
                              {(a) => (
                                <li data-s-ziweieventevidencereview="">{a}</li>
                              )}
                            </For>
                          </ul>
                          <p
                            data-s-ziweieventevidencereview=""
                            class="zee-note"
                          >
                            {
                              "这些是不同完成结果的产品梳理，不表示当前盘面已支持其中任何一项。"
                            }
                          </p>
                        </details>
                      </Show>
                      <For each={methodRows(e)}>
                        {(m) => (
                          <details
                            data-s-ziweieventevidencereview=""
                            aria-label={e.label + " · " + m.title}
                          >
                            <summary data-s-ziweieventevidencereview="">
                              {m.title}
                              {"：逐项事实、有限阅读与限制"}
                            </summary>
                            <Show when={m.identity}>
                              <p
                                data-s-ziweieventevidencereview=""
                                class="zee-note"
                              >
                                {m.identity}
                              </p>
                            </Show>
                            <For each={m.findings}>
                              {(f) => (
                                <details
                                  data-s-ziweieventevidencereview=""
                                  class="zee-finding"
                                >
                                  <summary data-s-ziweieventevidencereview="">
                                    {f.title}
                                    <Show
                                      when={
                                        f.coverageKind ===
                                        "product-organization"
                                      }
                                    >
                                      <span data-s-ziweieventevidencereview="">
                                        {" · 观易衔接整理 · 非作者规则"}
                                      </span>
                                    </Show>
                                    {" · "}
                                    {referenceStatus(f.referenceStatus)}
                                  </summary>
                                  <p data-s-ziweieventevidencereview="">
                                    <strong data-s-ziweieventevidencereview="">
                                      {f.coverageKind === "product-organization"
                                        ? "本条衔接整理："
                                        : "本条有限阅读："}
                                    </strong>
                                    {f.text}
                                  </p>
                                  <Show when={f.missingRefs.length}>
                                    <p
                                      data-s-ziweieventevidencereview=""
                                      class="zee-note"
                                    >
                                      {
                                        "部分引用缺少事实、来源或本条角色，缺失内容没有被补成已核。"
                                      }
                                    </p>
                                  </Show>
                                  <Show
                                    when={f.evidence.length}
                                    fallback={
                                      <p
                                        data-s-ziweieventevidencereview=""
                                        class="zee-note"
                                      >
                                        {
                                          "本条尚无可展开的独立事实；不能因此当作已排除某个事件。"
                                        }
                                      </p>
                                    }
                                  >
                                    <details data-s-ziweieventevidencereview="">
                                      <summary data-s-ziweieventevidencereview="">
                                        {"盘面事实、条文条件与本条引用角色"}
                                      </summary>
                                      <ul data-s-ziweieventevidencereview="">
                                        <For each={f.evidence}>
                                          {(fact) => (
                                            <li data-s-ziweieventevidencereview="">
                                              {fact.text}
                                              <small data-s-ziweieventevidencereview="">
                                                {fact.roles.join("／")}
                                              </small>
                                              <ZiweiCitationLink
                                                source={fact.source}
                                              />
                                            </li>
                                          )}
                                        </For>
                                      </ul>
                                    </details>
                                  </Show>
                                  <Show when={f.source}>
                                    <p
                                      data-s-ziweieventevidencereview=""
                                      class="zee-note"
                                    >
                                      {"本条所用出处："}
                                      <ZiweiCitationLink source={f.source} />
                                      <Show when={f.source.locator}>
                                        <span data-s-ziweieventevidencereview="">
                                          {" · "}
                                          {f.source.locator}
                                        </span>
                                      </Show>
                                      {"。"}
                                    </p>
                                  </Show>
                                  <Show when={f.pending.length}>
                                    <ul data-s-ziweieventevidencereview="">
                                      <For each={f.pending}>
                                        {(p) => (
                                          <li data-s-ziweieventevidencereview="">
                                            <strong data-s-ziweieventevidencereview="">
                                              {"仍待核："}
                                            </strong>
                                            {p.text}
                                          </li>
                                        )}
                                      </For>
                                    </ul>
                                  </Show>
                                  <Show when={f.checks.length}>
                                    <details data-s-ziweieventevidencereview="">
                                      <summary data-s-ziweieventevidencereview="">
                                        {"逐项位置与条文条件"}
                                      </summary>
                                      <ul data-s-ziweieventevidencereview="">
                                        <For each={f.checks}>
                                          {(c) => (
                                            <li data-s-ziweieventevidencereview="">
                                              {c.text}
                                            </li>
                                          )}
                                        </For>
                                      </ul>
                                    </details>
                                  </Show>
                                  <ZiweiSourceChecks checks={f.sourceChecks} />
                                  <Show when={f.unresolvedFacts}>
                                    <p
                                      data-s-ziweieventevidencereview=""
                                      class="zee-note"
                                    >
                                      {
                                        "本条引用中有明确待核的事实状态，已知原位单独保留。"
                                      }
                                    </p>
                                  </Show>
                                  <p data-s-ziweieventevidencereview="">
                                    <strong data-s-ziweieventevidencereview="">
                                      {"取舍与限制："}
                                    </strong>
                                    {f.qualification}
                                  </p>
                                  <p
                                    data-s-ziweieventevidencereview=""
                                    class="zee-note"
                                  >
                                    {f.boundary}
                                  </p>
                                </details>
                              )}
                            </For>
                            <Show when={m.limitations}>
                              <ul data-s-ziweieventevidencereview="">
                                <For each={m.limitations}>
                                  {(l) => (
                                    <li data-s-ziweieventevidencereview="">
                                      {l}
                                    </li>
                                  )}
                                </For>
                              </ul>
                            </Show>
                          </details>
                        )}
                      </For>
                      <p data-s-ziweieventevidencereview="">{e.reason}</p>
                    </section>
                  )}
                </For>
              </Group>
            }
          >
            <p data-s-ziweieventevidencereview="" role="status">
              {review.value.reason}
            </p>
          </Show>
          <p data-s-ziweieventevidencereview="" class="zee-note">
            {review.value.boundary}
          </p>
        </details>
      </Show>
    </>
  );
}
