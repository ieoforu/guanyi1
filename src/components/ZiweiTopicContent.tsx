import { sx } from "./ZiweiTopicContent.stylex";
import { Group } from "../ui";
import { For, Show, merge } from "solid-js";
import {
  cell,
  derived,
  observe,
  afterRender,
  onCleanup,
  makeEmitter,
  nodeRef,
} from "../state";
import ZiweiTopicGuide from "./ZiweiTopicGuide.tsx";
import { reviewReadingChart } from "../ziweiReadingLens.js";
import { analyzeZiweiLayers } from "../ziweiDynamics.js";
import { buildTopicReading } from "../ziweiTopicReading.js";
import ZiweiQuestionAnswer from "./ZiweiQuestionAnswer.tsx";
import ZiweiDecisionComparison from "./ZiweiDecisionComparison.tsx";
import ZiweiTopicSynthesis from "./ZiweiTopicSynthesis.tsx";
import ZiweiTalentSourceReading from "./ZiweiTalentSourceReading.tsx";
import ZiweiRelationship from "./ZiweiRelationship.tsx";
import ZiweiPartnershipSourceReading from "./ZiweiPartnershipSourceReading.tsx";
import ZiweiFeixingReview from "./ZiweiFeixingReview.tsx";
import ZiweiTiming from "./ZiweiTiming.tsx";
import ZiweiSourceReading from "./ZiweiSourceReading.tsx";
import ZiweiCareerSourceReading from "./ZiweiCareerSourceReading.tsx";
import ZiweiRomanceSourceReading from "./ZiweiRomanceSourceReading.tsx";
import ZiweiTopicAnalysis from "./ZiweiTopicAnalysis.tsx";
import ZiweiTopicReadingNav from "./ZiweiTopicReadingNav.tsx";
import ZiweiTopicReadingSection from "./ZiweiTopicReadingSection.tsx";
import {
  ZIWEI_TOPIC_READING_SECTIONS,
  ZIWEI_NO_READING_SECTIONS,
} from "../ziweiTopicReadingSections.js";
import { revealZiweiReading } from "../ziweiReadingNavigation.js";
import "./ZiweiTopicContent.css";
export default function ZiweiTopicContent(incoming: any = {}) {
  const props = merge({ decisionContextReady: false }, incoming);
  const emit = makeEmitter(props);
  const chart = derived(() => props.candidate?.chart);
  const query = derived(() => ({
    date: props.date,
    timeIndex: Number(props.timeIndex),
  }));
  const verified = derived(
    () => props.candidate && reviewReadingChart(props.candidate),
  );
  const report = derived(() => {
    if (!props.candidate) return null;
    if (verified.value.status !== "ready")
      return {
        ...verified.value,
        limit: "请按当前资料重新生成命盘。",
      };
    return buildTopicReading(
      props.candidate,
      props.topic,
      props.periods,
      query.value,
    );
  });
  const analysis = derived(() =>
    analyzeZiweiLayers(
      props.candidate,
      props.topic,
      props.periods,
      query.value,
    ),
  );
  const readingSections = derived(() => {
    const value = report.value;
    return value && value.status !== "held"
      ? ZIWEI_TOPIC_READING_SECTIONS
      : ZIWEI_NO_READING_SECTIONS;
  });
  const readingNavigationElement = cell(null),
    readingNavigationReturn = cell(null),
    readingSectionNodes = new Map();
  let readingNavigationToken = 0,
    readingNavigationActive = true;
  const readingSection = (id) =>
    ZIWEI_TOPIC_READING_SECTIONS.find((s) => s.id === id);
  function clearReadingNavigation() {
    readingNavigationToken++;
    readingNavigationReturn.value = null;
  }
  observe(
    [
      () => props.candidate,
      () => props.packet,
      () => props.periods,
      () => props.date,
      () => props.timeIndex,
      () => props.topic,
      () => props.interpretation,
      () => props.question,
      () => props.task,
      () => props.criterion,
      () => props.realContext,
      () => props.referenceDate,
      () => props.decisionContextReady,
      readingSections,
    ],
    clearReadingNavigation,
    {
      flush: "sync",
    },
  );
  onCleanup(() => {
    readingNavigationActive = false;
    clearReadingNavigation();
    readingSectionNodes.clear();
  });
  function setReadingSectionNode({ id, element }: Record<string, any> = {}) {
    if (!readingSection(id)) return;
    if (!element) {
      readingSectionNodes.delete(id);
      return;
    }
    if (readingNavigationActive) readingSectionNodes.set(id, element);
  }
  function currentReadingNavigationSource(element, id) {
    return (
      element?.isConnected &&
      readingNavigationElement.value?.contains(element) &&
      element.matches?.(".ztrn button") &&
      element.getAttribute("data-reading-destination") === id
    );
  }
  function currentReadingSectionNode(element, id) {
    return (
      element?.isConnected &&
      element.getAttribute("data-reading-section") === id &&
      readingSectionNodes.get(id) === element
    );
  }
  async function navigateReadingSection({
    id,
    returnElement,
  }: Record<string, any> = {}) {
    if (
      !readingNavigationActive ||
      !readingSections.value.some((s) => s.id === id) ||
      !currentReadingNavigationSource(returnElement, id)
    )
      return;
    const target = readingSectionNodes.get(id);
    if (!currentReadingSectionNode(target, id)) return;
    clearReadingNavigation();
    const token = readingNavigationToken;
    await afterRender();
    if (
      !readingNavigationActive ||
      token !== readingNavigationToken ||
      !readingSections.value.some((s) => s.id === id) ||
      !currentReadingNavigationSource(returnElement, id) ||
      !currentReadingSectionNode(target, id)
    )
      return;
    if (revealZiweiReading(target))
      readingNavigationReturn.value = {
        id,
        returnElement,
      };
  }
  function returnToReadingNavigation() {
    const source = readingNavigationReturn.value;
    if (
      readingNavigationActive &&
      source &&
      readingSections.value.some((s) => s.id === source.id) &&
      currentReadingNavigationSource(source.returnElement, source.id)
    )
      revealZiweiReading(source.returnElement);
    clearReadingNavigation();
  }

  return (
    <>
      <Show
        when={report.value?.status === "held"}
        fallback={
          <Show when={report.value}>
            <Group>
              <ZiweiTopicReadingSection
                section={readingSection("overview")}
                active={readingNavigationReturn.value?.id === "overview"}
                onHeading={setReadingSectionNode}
                onReturnNavigation={returnToReadingNavigation}
              />
              <ZiweiQuestionAnswer
                interpretation={props.interpretation}
                question={props.question}
                task={props.task}
                criterion={props.criterion}
                realContext={props.realContext}
                topicName={report.value.topic.name}
                topicId={props.topic}
                referenceDate={props.referenceDate}
                date={props.date}
                birthDate={props.candidate.options.dateStr}
                onSetBackgroundRole={($event) => {
                  emit("set-background-role", $event);
                }}
                onSelectTopic={($event) => {
                  emit("select-topic", $event);
                }}
                onSelectDate={($event) => {
                  emit("select-date", $event);
                }}
              />
              <Show when={props.interpretation.taskLabel === "现实选择"}>
                <ZiweiDecisionComparison
                  question={props.question}
                  realContext={props.realContext}
                  onContextReady={($event) => {
                    emit("context-ready", $event);
                  }}
                />
              </Show>
              <ZiweiTopicGuide
                candidate={props.candidate}
                report={report.value}
                analysis={analysis.value}
                interpretation={props.interpretation}
                date={props.date}
                timeIndex={props.timeIndex}
                count={props.packet.candidates.length}
                incomplete={Boolean(
                  props.packet.invalidSamples ||
                  props.packet.unavailableCandidates?.length,
                )}
                onSelectDate={($event) => {
                  emit("select-date", $event);
                }}
              />
              <Show when={["career", "money"].includes(props.topic)}>
                <button
                  data-s-ziweitopiccontent=""
                  type="button"
                  class={"zg-verify " + sx.zgVerify}
                  onClick={() => {
                    emit("verify");
                  }}
                >
                  {"查看下月前瞻检验规则 ↗"}
                </button>
              </Show>
              <Show when={props.topic === "relationship"}>
                <ZiweiRelationship
                  primary={props.candidate}
                  primaryInput={props.packet.input}
                  date={props.date}
                  timeIndex={props.timeIndex}
                />
              </Show>
              <div
                data-s-ziweitopiccontent=""
                ref={nodeRef(readingNavigationElement)}
              >
                <ZiweiTopicReadingNav
                  sections={readingSections.value}
                  activeKey={readingNavigationReturn.value?.id}
                  onNavigate={navigateReadingSection}
                />
              </div>
              <details
                data-s-ziweitopiccontent=""
                open={props.task === "explanation-review"}
                class="zg-more"
              >
                <summary data-s-ziweitopiccontent="">
                  {"主题论证与逐条依据"}
                </summary>
                <ZiweiTopicReadingSection
                  section={readingSection("argument")}
                  active={readingNavigationReturn.value?.id === "argument"}
                  onHeading={setReadingSectionNode}
                  onReturnNavigation={returnToReadingNavigation}
                />
                <ZiweiTopicSynthesis
                  analysis={analysis.value}
                  interpretation={props.interpretation}
                  candidate={props.candidate}
                  report={report.value}
                  periods={props.periods}
                  candidateCount={props.packet.candidates.length}
                  packet={props.packet}
                  date={props.date}
                  timeIndex={Number(props.timeIndex)}
                  onOpenMigrationPalace={($event) => {
                    emit("open-migration-palace", $event);
                  }}
                  onSelectDate={($event) => {
                    emit("select-date", $event);
                  }}
                  onSelectTopic={($event) => {
                    emit("select-topic", $event);
                  }}
                />
                <Show when={props.topic === "self"}>
                  <ZiweiTalentSourceReading candidate={props.candidate} />
                </Show>
                <Show when={props.topic === "business"}>
                  <ZiweiPartnershipSourceReading
                    candidate={props.candidate}
                    question={props.question}
                  />
                </Show>
                <Show when={props.topic === "family"}>
                  <p data-s-ziweitopiccontent="" class={"zp-note " + sx.zpNote}>
                    {
                      "飞星家道条文在此只核田宅为体的背景与路径；上方家庭主题的子女、父母等入口继续分别观察，不由家道推断亲子沟通、照护责任或生育健康。"
                    }
                  </p>
                </Show>
                <Show when={props.topic === "money"}>
                  <p data-s-ziweitopiccontent="" class={"zp-note " + sx.zpNote}>
                    {
                      "后天财产条文以田宅为体，收入、经营盈亏与实际回款继续分别核对；原文要求研究的性格取舍条件尚未核定，不据路径判断财务结果。"
                    }
                  </p>
                </Show>
                <Show
                  when={["home", "career", "study", "family", "money"].includes(
                    props.topic,
                  )}
                >
                  <ZiweiFeixingReview
                    candidate={props.candidate}
                    branchIndex={
                      chart.value.palaces.find(
                        (p) =>
                          p.name ===
                          (["home", "family", "money"].includes(props.topic)
                            ? "田宅"
                            : props.topic === "study"
                              ? "父母"
                              : "兄弟"),
                      )?.branchIndex
                    }
                    initialProfile={
                      props.topic === "home"
                        ? "property"
                        : props.topic === "family"
                          ? "family-background"
                          : props.topic === "money"
                            ? "earned-wealth"
                            : props.topic === "study"
                              ? "study"
                              : "career-achievement"
                    }
                  />
                </Show>
              </details>
              <details data-s-ziweitopiccontent="" class="zg-more">
                <summary data-s-ziweitopiccontent="">
                  {"年月、运限与出生候选"}
                </summary>
                <ZiweiTopicReadingSection
                  section={readingSection("timing")}
                  active={readingNavigationReturn.value?.id === "timing"}
                  onHeading={setReadingSectionNode}
                  onReturnNavigation={returnToReadingNavigation}
                />
                <ZiweiTiming
                  restorePalace={props.layerPalaceReturn}
                  candidate={props.candidate}
                  packet={props.packet}
                  periods={props.periods}
                  date={props.date}
                  timeIndex={props.timeIndex}
                  topicId={props.topic}
                  onOpenLayerStar={($event) => {
                    emit("open-layer-star", $event);
                  }}
                  onOpenLayerPalace={($event) => {
                    emit("open-layer-palace", $event);
                  }}
                  onSelectDate={($event) => {
                    emit("select-date", $event);
                  }}
                />
              </details>
              <details data-s-ziweitopiccontent="" class="zg-more">
                <summary data-s-ziweitopiccontent="">
                  {"文献与口径对照"}
                </summary>
                <ZiweiTopicReadingSection
                  section={readingSection("sources")}
                  active={readingNavigationReturn.value?.id === "sources"}
                  onHeading={setReadingSectionNode}
                  onReturnNavigation={returnToReadingNavigation}
                />
                <ZiweiSourceReading
                  candidate={props.candidate}
                  topic={report.value.topic}
                  periods={props.periods}
                  date={props.date}
                  timeIndex={Number(props.timeIndex)}
                />
                <Show when={props.topic === "career"}>
                  <ZiweiCareerSourceReading
                    candidate={props.candidate}
                    packet={props.packet}
                  />
                </Show>
                <Show when={["romance", "marriage"].includes(props.topic)}>
                  <ZiweiRomanceSourceReading candidate={props.candidate} />
                </Show>
              </details>
              <details data-s-ziweitopiccontent="" class="zg-more">
                <summary data-s-ziweitopiccontent="">
                  {"本命宫位与星曜组合"}
                </summary>
                <ZiweiTopicReadingSection
                  section={readingSection("natal")}
                  active={readingNavigationReturn.value?.id === "natal"}
                  onHeading={setReadingSectionNode}
                  onReturnNavigation={returnToReadingNavigation}
                />
                <ZiweiTopicAnalysis report={report.value} />
                <div
                  data-s-ziweitopiccontent=""
                  class={"zp-topic-facts " + sx.zpTopicFacts}
                >
                  <For each={report.value.facts}>
                    {(p) => (
                      <button
                        data-s-ziweitopiccontent=""
                        type="button"
                        data-topic-branch={p.branchIndex}
                        aria-label={"查看本命" + p.name + "的宫位细读"}
                        onClick={() => {
                          emit("open-palace", {
                            candidate: props.candidate,
                            topicId: props.topic,
                            branchIndex: p.branchIndex,
                          });
                        }}
                      >
                        <small data-s-ziweitopiccontent="">{p.ganzhi}</small>
                        <strong data-s-ziweitopiccontent="">{p.name}</strong>
                        <span data-s-ziweitopiccontent="">
                          {p.majorStars.map((s) => s.name).join("、") ||
                            "无主星"}
                        </span>
                      </button>
                    )}
                  </For>
                </div>
              </details>
              <details data-s-ziweitopiccontent="" class="zg-more">
                <summary data-s-ziweitopiccontent="">
                  {"适用条件与解读限度"}
                </summary>
                <ZiweiTopicReadingSection
                  section={readingSection("limits")}
                  active={readingNavigationReturn.value?.id === "limits"}
                  onHeading={setReadingSectionNode}
                  onReturnNavigation={returnToReadingNavigation}
                />
                <div
                  data-s-ziweitopiccontent=""
                  class={"zp-layers " + sx.zpLayers}
                >
                  <For each={report.value.layers}>
                    {(l) => (
                      <article data-s-ziweitopiccontent="">
                        <h4 data-s-ziweitopiccontent="">{l.name}</h4>
                        <p data-s-ziweitopiccontent="">{l.text}</p>
                      </article>
                    )}
                  </For>
                </div>
                <h4 data-s-ziweitopiccontent="">{"把几种可能分开"}</h4>
                <p data-s-ziweitopiccontent="">
                  {report.value.topic.alternatives}
                </p>
                <p data-s-ziweitopiccontent="">{report.value.limit}</p>
                <details data-s-ziweitopiccontent="">
                  <summary data-s-ziweitopiccontent="">
                    {"本次解释的条件与依据"}
                  </summary>
                  <ul data-s-ziweitopiccontent="">
                    <For each={report.value.conditions}>
                      {(c) => (
                        <li data-s-ziweitopiccontent="">
                          {c.name}
                          {"："}
                          {c.status}
                        </li>
                      )}
                    </For>
                  </ul>
                  <p data-s-ziweitopiccontent="">
                    {
                      "主题宫位组织与上述综合顺序是观易的阅读框架；星曜、宫位、四化和运限位置由所选排盘口径计算。两者身份分别说明。"
                    }
                  </p>
                </details>
              </details>
            </Group>
          </Show>
        }
      >
        <section
          data-s-ziweitopiccontent=""
          role="status"
          class="zp-topic-held"
        >
          <h4 data-s-ziweitopiccontent="">{"本命资料需要重新核对"}</h4>
          <p data-s-ziweitopiccontent="">{report.value.reason}</p>
          <p data-s-ziweitopiccontent="">{report.value.limit}</p>
        </section>
      </Show>
    </>
  );
}
