import { sx } from "./ZiweiTopicSynthesis.stylex";
import { Group } from "../ui";
import { For, Show, merge } from "solid-js";
import { cell, derived, observe, onCleanup, makeEmitter } from "../state";
import ZiweiSynthesisSensitivity from "./ZiweiSynthesisSensitivity.tsx";
import ZiweiMethodSources from "./ZiweiMethodSources.tsx";
import ZiweiMethodOverview from "./ZiweiMethodOverview.tsx";
import ZiweiCitationLink from "./ZiweiCitationLink.tsx";
import ZiweiEventEvidenceReview from "./ZiweiEventEvidenceReview.tsx";
import ZiweiExplanationReview from "./ZiweiExplanationReview.tsx";
import ZiweiFlowMethodReview from "./ZiweiFlowMethodReview.tsx";
import ZiweiTransformationScopes from "./ZiweiTransformationScopes.tsx";
import ZiweiMigrationMatrix from "./ZiweiMigrationMatrix.tsx";
import { buildZiweiMigrationMatrixView } from "../ziweiMigrationMatrixView.js";
import ZiweiQuestionPeriodReading from "./ZiweiQuestionPeriodReading.tsx";
import { PROFESSIONAL_VERSION } from "../ziweiProfessionalChart.js";
import { analyzeZiweiLayers } from "../ziweiDynamics.js";
import { synthesizeZiweiTopic } from "../ziweiTopicSynthesis.js";
import { reviewZiweiStructureReadings } from "../ziweiStructureReview.js";
import ZiweiSourceChecks from "./ZiweiSourceChecks.tsx";
import { revealZiweiReading } from "../ziweiReadingNavigation.js";
import "./ZiweiTopicSynthesis.css";
export default function ZiweiTopicSynthesis(incoming: any = {}) {
  const props = merge({ candidateCount: 1 }, incoming);
  const emit = makeEmitter(props);
  const result = derived(() =>
    synthesizeZiweiTopic(
      props.report,
      props.analysis ||
        analyzeZiweiLayers(
          props.candidate,
          props.report.topic.id,
          props.periods,
          {
            date: props.date,
            timeIndex: props.timeIndex,
          },
        ),
      props.candidateCount,
    ),
  );
  const reviews = derived(
    () =>
      new Map<string, ReturnType<typeof reviewZiweiStructureReadings>[number]>(
        reviewZiweiStructureReadings(result.value).map((r) => [r.findingId, r]),
      ),
  );
  const findingReview = (f) => reviews.value.get(f.id);
  const basis = (f) => findingReview(f).evidence;
  const pending = (f) => findingReview(f).pending;
  const migrationMatrix = (f) =>
    buildZiweiMigrationMatrixView(f, findingReview(f));
  const sections = derived<Record<string, any>[]>(() => {
    const methods = result.value.methods || [],
      assigned = new Set(methods.flatMap((m) => m.findingIds));
    return [
      {
        id: "shared",
        title: "本题共同盘面与基础象意",
        summary:
          "按当前候选及查询日期展示计算位置；以下分别进入两份资料的有限条件核对。",
        findings: result.value.findings.filter((f) => !assigned.has(f.id)),
      },
      ...methods.map((m) => ({
        ...m,
        findings: result.value.findings.filter((f) =>
          m.findingIds.includes(f.id),
        ),
      })),
    ];
  });
  const findingNodes = new Map();
  const methodNodes = new Map();
  const methodReturn = cell(null),
    findingReturn = cell(null);
  let active = true;
  function clearReadingReturns() {
    methodReturn.value = null;
    findingReturn.value = null;
  }
  observe(
    () => [
      props.candidate,
      props.report,
      props.report?.topic?.id,
      props.periods,
      props.packet,
      props.date,
      props.timeIndex,
      props.interpretation,
      props.candidateCount,
    ],
    clearReadingReturns,
    {
      flush: "sync",
    },
  );
  onCleanup(() => {
    active = false;
    clearReadingReturns();
    methodNodes.clear();
    findingNodes.clear();
  });
  function returnElementMatches(element, selector, attribute, id) {
    return (
      element?.isConnected === true &&
      element.matches?.(selector) &&
      element.getAttribute?.(attribute) === id &&
      typeof element.focus === "function" &&
      typeof element.scrollIntoView === "function"
    );
  }
  function setMethodNode(id, node) {
    if (node && active) methodNodes.set(id, node);
    else methodNodes.delete(id);
  }
  function locateMethod(payload) {
    if (!active) return;
    const id = typeof payload === "string" ? payload : payload?.id;
    if (
      !result.value.methods?.some((m) => m.id === id) ||
      !revealZiweiReading(methodNodes.get(id))
    )
      return;
    findingReturn.value = null;
    methodReturn.value = returnElementMatches(
      payload?.returnElement,
      ".zmo button",
      "data-method-id",
      id,
    )
      ? {
          id,
          element: payload.returnElement,
        }
      : null;
  }
  function returnToMethod() {
    const source = methodReturn.value;
    if (
      active &&
      source &&
      result.value.methods?.some((m) => m.id === source.id) &&
      returnElementMatches(
        source.element,
        ".zmo button",
        "data-method-id",
        source.id,
      )
    )
      revealZiweiReading(source.element);
    clearReadingReturns();
  }
  function setFindingNode(id, node) {
    if (node && active) findingNodes.set(id, node);
    else findingNodes.delete(id);
  }
  function locateFinding(payload) {
    if (!active) return;
    const id = typeof payload === "string" ? payload : payload?.findingId;
    if (
      !result.value.findings.some((f) => f.id === id) ||
      !revealZiweiReading(findingNodes.get(id))
    )
      return;
    const owner = result.value.methods?.find((m) => m.findingIds.includes(id));
    if (methodReturn.value?.id !== owner?.id) methodReturn.value = null;
    findingReturn.value = returnElementMatches(
      payload?.returnElement,
      ".zms-uses button",
      "data-finding-id",
      id,
    )
      ? {
          id,
          element: payload.returnElement,
        }
      : null;
  }
  function returnToFindingSource() {
    const source = findingReturn.value;
    if (
      active &&
      source &&
      result.value.findings.some((f) => f.id === source.id) &&
      returnElementMatches(
        source.element,
        ".zms-uses button",
        "data-finding-id",
        source.id,
      )
    )
      revealZiweiReading(source.element);
    findingReturn.value = null;
  }
  const methodStatus = (s) =>
    s === "not-covered"
      ? "本主题尚未接入"
      : s === "partial"
        ? "部分条件待核"
        : s === "shared-only"
          ? "仅通用关系可核对"
          : "有限条件可核对";

  return (
    <>
      <Show when={props.interpretation?.isExplanationReview}>
        <ZiweiExplanationReview
          question={props.interpretation.text}
          candidate={props.candidate}
          topic={props.report.topic.name}
          date={props.date}
          version={PROFESSIONAL_VERSION}
          synthesis={result.value}
        />
      </Show>
      <ZiweiEventEvidenceReview
        interpretation={props.interpretation}
        synthesis={result.value}
        topicId={props.report.topic.id}
        date={props.date}
        candidateCount={props.candidateCount}
        onSelectTopic={($event) => {
          emit("select-topic", $event);
        }}
      />
      <ZiweiFlowMethodReview review={result.value.flowMethodReview} />
      <ZiweiQuestionPeriodReading
        packet={props.packet}
        candidate={props.candidate}
        interpretation={props.interpretation}
        topicId={props.report.topic.id}
        date={props.date}
        timeIndex={props.timeIndex}
        onSelectDate={($event) => {
          emit("select-date", $event);
        }}
      />
      <ZiweiTransformationScopes
        review={result.value.transformationScopeReview}
      />
      <Show when={props.packet?.candidates.length > 1}>
        <ZiweiSynthesisSensitivity
          packet={props.packet}
          topicId={props.report.topic.id}
          date={props.date}
          timeIndex={props.timeIndex}
        />
      </Show>
      <ZiweiMethodOverview
        methods={result.value.methods}
        reviews={[...reviews.value.values()]}
        onLocateMethod={locateMethod}
      />
      <details
        data-s-ziweitopicsynthesis=""
        aria-label="主题综合阅读"
        class="zsy"
      >
        <summary data-s-ziweitopicsynthesis="">
          {"把这一主题的依据连起来"}
        </summary>
        <p data-s-ziweitopicsynthesis="" class="zsy-note">
          {"观易结构阅读 · "}
          {result.value.candidateNote}
        </p>
        <p data-s-ziweitopicsynthesis="" class="zsy-note">
          {
            "“已列引用可核对”只指当前登记的事实与引用；原条目状态、必要前提和运限是否进入分别标明。"
          }
        </p>
        <Show when={result.value.status === "held"}>
          <p data-s-ziweitopicsynthesis="" role="status">
            {result.value.reason}
          </p>
        </Show>
        <For each={sections.value}>
          {(s) => (
            <section
              data-s-ziweitopicsynthesis=""
              ref={(node) => setMethodNode(s.id, node)}
              tabindex="-1"
              aria-label={s.title}
              class={"zsy-method " + sx.zsyMethod}
            >
              <h3 data-s-ziweitopicsynthesis="">{s.title}</h3>
              <Show when={methodReturn.value?.id === s.id}>
                <button
                  data-s-ziweitopicsynthesis=""
                  type="button"
                  aria-label={"返回本题资料覆盖中的" + s.title}
                  class="zsy-return"
                  onClick={returnToMethod}
                >
                  {"返回本题资料覆盖"}
                </button>
              </Show>
              <p data-s-ziweitopicsynthesis="">{s.summary}</p>
              <Show when={s.id !== "shared"}>
                <Group>
                  <p data-s-ziweitopicsynthesis="" class="zsy-note">
                    {methodStatus(s.status)}
                  </p>
                  <details data-s-ziweitopicsynthesis="">
                    <summary data-s-ziweitopicsynthesis="">
                      {"本资料当前覆盖与待核范围"}
                    </summary>
                    <p data-s-ziweitopicsynthesis="">{s.identity}</p>
                    <ZiweiMethodSources method={s} onLocate={locateFinding} />
                    <p data-s-ziweitopicsynthesis="">
                      {"主题覆盖："}
                      {s.coverage}
                    </p>
                    <ul data-s-ziweitopicsynthesis="">
                      <For each={s.limitations}>
                        {(l) => <li data-s-ziweitopicsynthesis="">{l}</li>}
                      </For>
                    </ul>
                  </details>
                </Group>
              </Show>
              <For each={s.findings}>
                {(f) => (
                  <article
                    data-s-ziweitopicsynthesis=""
                    ref={(node) => setFindingNode(f.id, node)}
                    tabindex="-1"
                    aria-label={f.title}
                  >
                    <header data-s-ziweitopicsynthesis="">
                      <h4 data-s-ziweitopicsynthesis="">{f.title}</h4>
                      <span
                        data-s-ziweitopicsynthesis=""
                        class={"zsy-statuses " + sx.zsyStatuses}
                      >
                        <For each={findingReview(f).badges}>
                          {(badge) => (
                            <small data-s-ziweitopicsynthesis="">
                              {badge.label}
                            </small>
                          )}
                        </For>
                      </span>
                    </header>
                    <Show when={findingReturn.value?.id === f.id}>
                      <div
                        data-s-ziweitopicsynthesis=""
                        class={"zsy-return-actions " + sx.zsyReturnActions}
                      >
                        <button
                          data-s-ziweitopicsynthesis=""
                          type="button"
                          aria-label={"返回" + f.title + "的出处定位"}
                          class="zsy-return"
                          onClick={returnToFindingSource}
                        >
                          {"返回出处定位"}
                        </button>
                        <Show when={methodReturn.value?.id === s.id}>
                          <button
                            data-s-ziweitopicsynthesis=""
                            type="button"
                            aria-label={"直接返回本题资料覆盖中的" + s.title}
                            class="zsy-return"
                            onClick={returnToMethod}
                          >
                            {"返回本题资料覆盖"}
                          </button>
                        </Show>
                      </div>
                    </Show>
                    <p data-s-ziweitopicsynthesis="">{f.text}</p>
                    <details data-s-ziweitopicsynthesis="">
                      <summary data-s-ziweitopicsynthesis="">
                        {"这条阅读依据什么，有哪些限制"}
                      </summary>
                      <ZiweiSourceChecks
                        checks={findingReview(f).sourceChecks}
                      />
                      <Show when={findingReview(f).missingRefs.length}>
                        <p data-s-ziweitopicsynthesis="" class="zsy-note">
                          {
                            "本条部分引用尚未完整对应；已有可定位的依据分别保留，没有补齐缺项。"
                          }
                        </p>
                      </Show>
                      <Show when={findingReview(f).unresolvedFacts}>
                        <p data-s-ziweitopicsynthesis="" class="zsy-note">
                          {
                            "本条引用中有明确待核的事实状态，其他已列依据不代为解除。"
                          }
                        </p>
                      </Show>
                      <Show
                        when={migrationMatrix(f)}
                        fallback={
                          <Group>
                            <ul data-s-ziweitopicsynthesis="">
                              <For each={basis(f)}>
                                {(e) => (
                                  <li data-s-ziweitopicsynthesis="">
                                    {e.text}
                                    <small data-s-ziweitopicsynthesis="">
                                      {e.roles.join("／")}
                                    </small>
                                    <ZiweiCitationLink source={e.source} />
                                  </li>
                                )}
                              </For>
                            </ul>
                          </Group>
                        }
                      >
                        <Group>
                          <ZiweiMigrationMatrix
                            finding={f}
                            review={findingReview(f)}
                            candidate={props.candidate}
                            onOpenOrigin={($event) => {
                              emit("open-migration-palace", $event);
                            }}
                          />
                          <details
                            data-s-ziweitopicsynthesis=""
                            class="zsy-raw-references"
                          >
                            <summary data-s-ziweitopicsynthesis="">
                              {"逐项原始事实与引用"}
                            </summary>
                            <ul data-s-ziweitopicsynthesis="">
                              <For each={basis(f)}>
                                {(e) => (
                                  <li data-s-ziweitopicsynthesis="">
                                    {e.text}
                                    <small data-s-ziweitopicsynthesis="">
                                      {e.roles.join("／")}
                                    </small>
                                    <ZiweiCitationLink source={e.source} />
                                  </li>
                                )}
                              </For>
                            </ul>
                          </details>
                        </Group>
                      </Show>
                      <Show when={pending(f).length}>
                        <details data-s-ziweitopicsynthesis="">
                          <summary data-s-ziweitopicsynthesis="">
                            {"本条仍待核的条件"}
                          </summary>
                          <ul data-s-ziweitopicsynthesis="">
                            <For each={pending(f)}>
                              {(p) => (
                                <li data-s-ziweitopicsynthesis="">{p.text}</li>
                              )}
                            </For>
                          </ul>
                        </details>
                      </Show>
                      <Show when={f.checks?.length}>
                        <details data-s-ziweitopicsynthesis="">
                          <summary data-s-ziweitopicsynthesis="">
                            {"逐项位置与状态"}
                          </summary>
                          <ul data-s-ziweitopicsynthesis="">
                            <For each={f.checks}>
                              {(c) => (
                                <li data-s-ziweitopicsynthesis="">{c.text}</li>
                              )}
                            </For>
                          </ul>
                        </details>
                      </Show>
                      <p data-s-ziweitopicsynthesis="" class="zsy-note">
                        {"位置来自当前候选的计算。"}
                        {f.qualification}
                      </p>
                      <Show when={f.source?.identity}>
                        <p data-s-ziweitopicsynthesis="" class="zsy-note">
                          {f.source.identity}
                        </p>
                      </Show>
                      <Show when={f.source}>
                        <p data-s-ziweitopicsynthesis="" class="zsy-note">
                          {"条目出处："}
                          <ZiweiCitationLink source={f.source} />
                          <Show when={f.source.locator}>
                            <span data-s-ziweitopicsynthesis="">
                              {" · "}
                              {f.source.locator}
                            </span>
                          </Show>
                          <Show when={f.source.pages?.length}>
                            <span data-s-ziweitopicsynthesis="">
                              {" · PDF文件页 "}
                              {f.source.pages.join("、")}
                              {"；网络重排本与印本版次对应未核"}
                            </span>
                          </Show>
                          {"。"}
                        </p>
                      </Show>
                    </details>
                  </article>
                )}
              </For>
              <Show when={s.boundary}>
                <p data-s-ziweitopicsynthesis="" class="zsy-note">
                  {s.boundary}
                </p>
              </Show>
            </section>
          )}
        </For>
        <p data-s-ziweitopicsynthesis="" class="zsy-note">
          {result.value.boundary}
        </p>
      </details>
    </>
  );
}
