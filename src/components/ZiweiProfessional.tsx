import {
  selectValue,
  cell,
  draft as mutableCell,
  derived,
  observe,
  afterRender,
  onCleanup,
  markRaw,
  nodeRef,
  toNumber,
} from "../state";
import "./ziweiChartShell.css";
import "./ziweiMobile.css";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import {
  buildProfessionalChart,
  buildProfessionalChartAsync,
  professionalFormInput,
  professionalPeriods,
  palaceFlights,
  periodTransformations,
} from "../ziweiProfessionalChart.js";
import { PROFESSIONAL_TOPICS } from "../ziweiTopicCatalog.js";
import { ZIWEI_BRANCH_POSITIONS } from "../ziweiBase.js";
import { readZiweiPalace } from "../ziweiPalaceReading.js";
import ZiweiBirthFields from "./ZiweiBirthFields.tsx";
import { reviewZiweiPeriodFlightSource } from "../ziweiPeriodFlightSource.js";
import ZiweiFlightLines from "./ZiweiFlightLines.tsx";
import ZiweiTrineLines from "./ZiweiTrineLines.tsx";
import ZiweiLifeOverview from "./ZiweiLifeOverview.tsx";
import {
  buildZiweiPalaceLifeReading,
  ziweiTransformationReading,
} from "../ziweiLifeReading.js";
import ZiweiLazyPanel from "./ZiweiLazyPanel.tsx";
import ZiweiRangeCoverage from "./ZiweiRangeCoverage.tsx";
import ZiweiStarNoteBasis from "./ZiweiStarNoteBasis.tsx";
import { ZIWEI_FLIGHT_COLORS } from "../ziweiFlightRoutes.js";
import ZiweiPeriodBasis from "./ZiweiPeriodBasis.tsx";
import ZiweiMonthStepper from "./ZiweiMonthStepper.tsx";
import ZiweiSourceBorrowing from "./ZiweiSourceBorrowing.tsx";
import ZiweiSourcePairs from "./ZiweiSourcePairs.tsx";
import ZiweiSourceFlanking from "./ZiweiSourceFlanking.tsx";
import ZiweiSourceRelationshipPairs from "./ZiweiSourceRelationshipPairs.tsx";
import ZiweiEmptyPalaceReading from "./ZiweiEmptyPalaceReading.tsx";
import ZiweiStructureReading from "./ZiweiStructureReading.tsx";
import { interpretZiweiQuestion } from "../ziweiQuestion.js";
import { resolveZiweiDecadeTarget } from "../ziweiDecadeYearNavigation.js";
import { firstZiweiQueryDate } from "../ziweiPeriodBasis.js";
import { shiftZiweiQuery, ZIWEI_QUERY_HOURS } from "../ziweiQueryNavigation.js";
import ZiweiStarLookup from "./ZiweiStarLookup.tsx";
import {
  buildZiweiStarLookup,
  resolveZiweiStarLookupSelection,
} from "../ziweiStarLookup.js";
import { reviewZiweiBirthCalendar } from "../ziweiBirthCalendar.js";
import ZiweiLeapMonthBasis from "./ZiweiLeapMonthBasis.tsx";
import {
  reviewZiweiBoardLayer,
  describeZiweiBoardPalace,
} from "../ziweiBoardLayer.js";
import ZiweiNatalPairComparison from "./ZiweiNatalPairComparison.tsx";
import { ziweiNatalCandidateOption } from "../ziweiNatalPairComparison.js";
import { resolveZiweiNatalPairNavigation } from "../ziweiNatalPairNavigation.js";
import {
  resolveZiweiTopicPalaceNavigation,
  resolveZiweiMigrationOriginReturn,
  loadZiweiMigrationNavigation,
  buildZiweiMigrationOriginContext,
  resolveZiweiLayerPalaceReturn,
  loadZiweiLayerPalaceNavigation,
  buildZiweiLayerPalaceContext,
} from "../ziweiTopicPalaceNavigation.js";
import { revealZiweiReading } from "../ziweiReadingNavigation.js";
import ZiweiMigrationOriginContext from "./ZiweiMigrationOriginContext.tsx";
import ZiweiNatalMetadataReview from "./ZiweiNatalMetadataReview.tsx";
import ZiweiLayerPalaceContext from "./ZiweiLayerPalaceContext.tsx";
import ZiweiLayerStarContext from "./ZiweiLayerStarContext.tsx";
import {
  loadZiweiLayerStarNavigation,
  resolveZiweiLayerStarReturn,
  buildZiweiLayerStarContext,
} from "../ziweiLayerStarIdentity.js";
import ZiweiPalaceNavigator from "./ZiweiPalaceNavigator.tsx";
import {
  buildZiweiBoardNavigation,
  resolveZiweiBoardNavigation,
} from "../ziweiBoardNavigation.js";
import {
  reviewZiweiNatalMetadata,
  ziweiNatalMetadataValue,
} from "../ziweiNatalMetadata.js";
import { withZiweiCalculationScope } from "../ziweiCalculationScope.js";
import "./ZiweiProfessional.css";
export default function ZiweiProfessional(incoming: any = {}) {
  const props = incoming;
  const defaults = () => ({
    calendarType: "solar",
    date: "",
    time: "",
    birthSecond: "",
    gender: "",
    lunarYear: "",
    lunarMonth: 1,
    lunarDay: 1,
    isLeapMonth: false,
    province: "",
    city: "",
    longitude: "",
    timeZone: "Asia/Shanghai",
    recordBasis: "legal-clock",
    calculationBasis: "true-solar",
    dayBoundary: "compare",
    leapRule: "split",
    algorithm: "zhongzhou",
    transformationTable: "software",
    yearDivide: "normal",
    horoscopeDivide: "normal",
    ageDivide: "normal",
    rangeEnd: "",
  });
  const flightSource = cell("palace");
  const showFlightLines = cell(false),
    flightKinds = cell(["禄", "权", "科", "忌"]);
  const form = mutableCell(defaults()),
    packet = cell(null),
    selectedId = cell(""),
    selectedBranch = cell(null),
    isDemo = cell(true),
    error = cell(""),
    notice = cell("");
  const building = cell(false),
    buildProgress = cell("");
  let buildToken = 0,
    stopBuildYield = null;
  function cancelBuild(message = "排盘已取消，可重新提交出生资料。") {
    buildToken++;
    stopBuildYield?.();
    building.value = false;
    buildProgress.value = "";
    if (message) notice.value = message;
  }
  function waitForBuildYield(paint) {
    return new Promise<void>((resolve) => {
      let frame = null,
        timer = null,
        finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        if (frame !== null) cancelAnimationFrame(frame);
        if (timer !== null) clearTimeout(timer);
        if (stopBuildYield === finish) stopBuildYield = null;
        resolve();
      };
      stopBuildYield = finish;
      if (paint && typeof requestAnimationFrame === "function")
        frame = requestAnimationFrame(() => {
          frame = null;
          timer = setTimeout(finish, 0);
        });
      else timer = setTimeout(finish, 0);
    });
  }
  let boardActive = true;
  onCleanup(() => {
    boardActive = false;
    cancelBuild("");
    clearNatalPairReturn();
    clearTopicPalaceReturn();
  });
  const view = cell("standard"),
    scope = cell("origin"),
    periodDate = cell("2026-11-27"),
    periodTime = cell(0),
    periods = cell(null),
    periodError = cell(""),
    topic = cell("career"),
    tab = cell("reading"),
    question = cell(""),
    task = cell("structure"),
    criterion = cell(""),
    realContext = cell("");
  const register = cell([]),
    contentTabs = cell(null);
  function openVerification() {
    tab.value = "verify";
    afterRender(() => {
      if (tab.value === "verify")
        revealZiweiReading(
          contentTabs.value?.querySelector('[aria-pressed="true"]'),
        );
    });
  }
  const periodNavigationNote = cell("");
  const periodDateElement = cell(null);
  const periodReturnElement = cell(null);
  const natalPairReturn = cell(null),
    palaceReadingElement = cell(null);
  let natalPairToken = 0;
  const topicPalaceReturn = cell(null),
    topicReturnPending = cell(false),
    topicContentElement = cell(null),
    palaceReadingContentElement = cell(null);
  let topicPalaceToken = 0;
  const queryStep = cell("year"),
    queryStepLabel = derived(
      () =>
        ({
          year: "一年",
          month: "一个月",
          day: "一日",
          hour: "一时段",
        })[queryStep.value],
    );
  const candidate = derived(() =>
    packet.value?.candidates.find((c) => c.id === selectedId.value),
  );
  const chart = derived(() => candidate.value?.chart);
  const metadataByCandidate = derived(
    () =>
      new Map<
        any,
        { status: string; fields: Record<string, { status: string }> }
      >(
        (packet.value?.candidates || []).map((c) => [
          c,
          withZiweiCalculationScope(() => reviewZiweiNatalMetadata(c)),
        ]),
      ),
  );
  const natalMetadata = derived(() =>
    metadataByCandidate.value.get(candidate.value),
  );
  const metadataValue = (c, key) =>
    ziweiNatalMetadataValue(metadataByCandidate.value.get(c), key);
  const metadataGender = (c) =>
    metadataValue(c, "gender") === "待核"
      ? "排盘性别待核"
      : metadataValue(c, "gender") + "命";
  const metadataBureau = (c) =>
    metadataValue(c, "fiveElementsClass") === "待核"
      ? "五行局待核"
      : metadataValue(c, "fiveElementsClass");
  const birthCalendar = derived(() => reviewZiweiBirthCalendar(packet.value));
  const starLookup = derived(() => buildZiweiStarLookup(candidate.value)),
    chartElement = cell(null);
  const cycleDetailsOpen = cell(false),
    cycleDetailsElement = cell(null),
    locatedCycle = cell("");
  const starReading = cell(null);
  let starReadingToken = 0;
  function clearStarReading() {
    starReadingToken++;
    starReading.value = null;
  }
  observe([packet, candidate, selectedBranch, tab], clearStarReading, {
    flush: "sync",
  });
  onCleanup(clearStarReading);
  function currentStarReading() {
    const source = starReading.value;
    if (
      !boardActive ||
      !source ||
      source.candidate !== candidate.value ||
      source.model !== starLookup.value ||
      tab.value !== "reading" ||
      source.target.branchIndex !== selectedBranch.value
    )
      return null;
    return resolveZiweiStarLookupSelection(
      candidate.value,
      starLookup.value,
      source.row,
    )
      ? source
      : null;
  }
  const starReadingContext = derived(() => currentStarReading());
  const isLookupStar = (name, kind) =>
    starReadingContext.value?.target.name === name &&
    starReadingContext.value.target.kind === kind;
  async function readLookupStar({
    row,
    returnElement,
  }: Record<string, any> = {}) {
    clearStarReading();
    const current = candidate.value,
      model = starLookup.value,
      target = resolveZiweiStarLookupSelection(current, model, row);
    if (!boardActive || !target) return;
    selectedBranch.value = target.branchIndex;
    tab.value = "reading";
    if (target.kind === "adjective") view.value = "all";
    else if (target.kind === "support" && view.value === "simple")
      view.value = "standard";
    locatedCycle.value = target.listType === "cycle" ? target.field : "";
    if (target.listType === "cycle" || target.kind === "adjective")
      cycleDetailsOpen.value = true;
    const source = {
      candidate: current,
      model,
      row,
      target,
      returnElement,
    };
    starReading.value = source;
    const token = starReadingToken;
    await afterRender();
    if (token !== starReadingToken || currentStarReading() !== source) return;
    const nodes = [
      ...(palaceReadingContentElement.value?.querySelectorAll(
        target.listType === "cycle"
          ? "[data-cycle-field]"
          : "[data-reading-star]",
      ) || []),
    ].filter(
      (node) =>
        node.isConnected !== false &&
        (target.listType === "cycle"
          ? node.getAttribute("data-cycle-field") === target.field
          : node.getAttribute("data-reading-star") === target.name &&
            node.getAttribute("data-reading-kind") === target.kind),
    );
    if (nodes.length === 1) revealZiweiReading(nodes[0]);
  }
  function returnToStarLookup() {
    const source = currentStarReading(),
      element = source?.returnElement;
    if (
      element?.isConnected &&
      typeof element.focus === "function" &&
      typeof element.scrollIntoView === "function"
    )
      revealZiweiReading(element);
    clearStarReading();
  }
  observe(
    () => [candidate.value, selectedBranch.value],
    () => {
      cycleDetailsOpen.value = false;
      locatedCycle.value = "";
    },
    {
      flush: "sync",
    },
  );
  function toggleCycleDetails(event) {
    if (event.target === cycleDetailsElement.value)
      cycleDetailsOpen.value = event.target.open;
  }
  async function selectStar(row) {
    const current = candidate.value,
      target = resolveZiweiStarLookupSelection(current, starLookup.value, row);
    if (!target) return;
    clearBoardReadingReturn();
    clearStarReading();
    selectedBranch.value = target.branchIndex;
    tab.value = "reading";
    if (target.kind === "adjective") view.value = "all";
    else if (target.kind === "support" && view.value === "simple")
      view.value = "standard";
    locatedCycle.value = target.listType === "cycle" ? target.field : "";
    if (target.listType === "cycle") cycleDetailsOpen.value = true;
    await afterRender();
    if (
      candidate.value !== current ||
      selectedBranch.value !== target.branchIndex ||
      !resolveZiweiStarLookupSelection(current, starLookup.value, row)
    )
      return;
    const element =
      target.listType === "cycle"
        ? cycleDetailsElement.value?.querySelector(
            `[data-cycle-field="${target.field}"]`,
          )
        : chartElement.value?.querySelector(
            `[data-branch-index="${target.branchIndex}"]`,
          );
    element?.focus({
      preventScroll: true,
    });
    element?.scrollIntoView({
      block: "nearest",
    });
  }
  const palaces = derived(() => chart.value?.palaces || []);
  const selected = derived(() =>
    palaces.value.find((p) => p.branchIndex === selectedBranch.value),
  );
  const related = derived(() =>
    selected.value
      ? [4, 8, 6].map((n) => (selected.value.branchIndex + n) % 12)
      : [],
  );
  const reading = derived(() =>
    chart.value && selected.value
      ? readZiweiPalace(chart.value, selectedBranch.value, {
          bodyFlagStatus: natalMetadata.value?.fields.bodyFlags.status,
        })
      : null,
  );
  const lifeDetail = derived(() => buildZiweiPalaceLifeReading(reading.value));
  const flights = derived(() =>
    candidate.value && selected.value
      ? palaceFlights(candidate.value, selectedBranch.value)
      : [],
  );
  const boardLayer = derived(() =>
    reviewZiweiBoardLayer(scope.value, periods.value),
  );
  const activePeriod = derived(() =>
    boardLayer.value.status === "ready" ? periods.value?.[scope.value] : null,
  );
  const activeLayerBranch = derived(
    () =>
      palaces.value.find((p) => p.index === activePeriod.value?.index)
        ?.branchIndex,
  );
  const selectedTrineLabel = derived(() =>
    selected.value
      ? palaceIdentity(selected.value).context + "的三方四正"
      : "三方四正",
  );
  const transformations = derived(() =>
    candidate.value && activePeriod.value
      ? periodTransformations(candidate.value, activePeriod.value)
      : [],
  );
  const boardNavigation = derived(() =>
    buildZiweiBoardNavigation(
      candidate.value,
      boardLayer.value,
      natalMetadata.value?.status === "held"
        ? "held"
        : natalMetadata.value
          ? "ready"
          : "held",
    ),
  );
  const boardReadingReturn = cell(null);
  let boardReadingToken = 0;
  function clearBoardReadingReturn() {
    boardReadingToken++;
    boardReadingReturn.value = null;
  }
  observe(
    [
      packet,
      candidate,
      selectedBranch,
      tab,
      periodDate,
      periodTime,
      scope,
      starReading,
      topicPalaceReturn,
      natalPairReturn,
    ],
    clearBoardReadingReturn,
    {
      flush: "sync",
    },
  );
  onCleanup(clearBoardReadingReturn);
  function boardNavigationTarget(row) {
    return boardActive
      ? resolveZiweiBoardNavigation(candidate.value, boardNavigation.value, row)
      : null;
  }
  function selectBoardNavigation(row) {
    const p = boardNavigationTarget(row);
    if (p) {
      clearBoardReadingReturn();
      selectPalace(p);
    }
  }
  async function locateBoardNavigation(row) {
    const current = candidate.value,
      p = boardNavigationTarget(row);
    if (!p || selectedBranch.value !== p.branchIndex) return;
    clearBoardReadingReturn();
    const token = boardReadingToken;
    await afterRender();
    if (
      token !== boardReadingToken ||
      candidate.value !== current ||
      selectedBranch.value !== p.branchIndex ||
      !boardNavigationTarget(row)
    )
      return;
    const node = chartElement.value?.querySelector(
      `[data-branch-index="${p.branchIndex}"]`,
    );
    if (node?.isConnected) {
      node.focus({
        preventScroll: true,
      });
      node.scrollIntoView({
        block: "nearest",
        inline: "nearest",
        behavior: "auto",
      });
    }
  }
  async function readBoardNavigation({
    row,
    returnElement,
    from,
  }: Record<string, any> = {}) {
    const current = candidate.value,
      model = boardNavigation.value,
      p = boardNavigationTarget(row);
    if (!p || selectedBranch.value !== p.branchIndex) return;
    clearBoardReadingReturn();
    clearStarReading();
    clearTopicPalaceReturn();
    clearNatalPairReturn();
    tab.value = "reading";
    const source = {
      candidate: current,
      model,
      row,
      returnElement,
      returnLabel: from === "board" ? "返回所选宫" : "返回宫位选择",
    };
    boardReadingReturn.value = source;
    const token = boardReadingToken;
    await afterRender();
    if (token !== boardReadingToken || !currentBoardReadingReturn()) return;
    const node = palaceReadingElement.value;
    if (node?.isConnected) {
      node.focus({
        preventScroll: true,
      });
      node.scrollIntoView({
        block: "start",
        behavior: "auto",
      });
    }
  }
  function currentBoardReadingReturn() {
    const s = boardReadingReturn.value;
    return s &&
      boardActive &&
      tab.value === "reading" &&
      s.candidate === candidate.value &&
      s.model === boardNavigation.value &&
      s.row.branchIndex === selectedBranch.value &&
      boardNavigationTarget(s.row)
      ? s
      : null;
  }
  function returnToBoardNavigation() {
    const s = currentBoardReadingReturn();
    if (s?.returnElement?.isConnected) revealZiweiReading(s.returnElement);
    clearBoardReadingReturn();
  }
  function readBoardPalace(p, event) {
    if (!palaces.value.includes(p)) return;
    return readBoardNavigation({
      row: boardNavigation.value.rows.find(
        (r) => r.branchIndex === p.branchIndex,
      ),
      returnElement: event?.currentTarget,
      from: "board",
    });
  }
  const periodFlight = derived(() =>
    candidate.value
      ? reviewZiweiPeriodFlightSource(
          candidate.value,
          periodDate.value,
          Number(periodTime.value),
          periods.value,
          scope.value,
        )
      : {
          status: "held",
          flights: [],
        },
  );
  const shownFlights = derived(() =>
    flightSource.value === "period"
      ? periodFlight.value.flights
      : flights.value,
  );
  observe(scope, (layer) => {
    if (layer === "origin") flightSource.value = "palace";
  });
  const activeTopic = derived(
    () =>
      PROFESSIONAL_TOPICS.find((t) => t.id === topic.value) ||
      PROFESSIONAL_TOPICS[0],
  );
  const scopeLabels = derived(() => ({
    origin: "本命",
    decadal: periods.value?.decadal?.name || "大限",
    age: "小限",
    yearly: "流年",
    monthly: "流月",
    daily: "流日",
    hourly: "流时",
  }));
  const firstPeriodDate = derived(() => {
    if (!candidate.value) return "";
    try {
      return firstZiweiQueryDate(
        candidate.value.options,
        Number(periodTime.value),
      );
    } catch {
      return "";
    }
  });
  const periodYears = derived(() => {
    const year = Number(periodDate.value.slice(0, 4)),
      birth = Number(firstPeriodDate.value.slice(0, 4));
    if (!year || !birth) return [];
    const start = Math.max(birth, Math.min(year - 3, 2093));
    return Array.from(
      {
        length: Math.min(7, 2100 - start),
      },
      (_, i) => start + i,
    );
  });
  const today = () =>
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  const questionReferenceDate = cell(today()),
    decisionContextReady = cell(false);
  const backgroundOverrides = mutableCell([]);
  observe(
    () => [question.value, task.value],
    () => {
      backgroundOverrides.value = [];
    },
    {
      flush: "sync",
    },
  );
  const questionIntent = derived(() =>
    interpretZiweiQuestion({
      question: question.value,
      task: task.value,
      criterion: criterion.value,
      realContext: realContext.value,
      topicName:
        PROFESSIONAL_TOPICS.find((t) => t.id === topic.value)?.name || "",
      referenceDate: questionReferenceDate.value,
      structuredDecisionContext: decisionContextReady.value,
      backgroundOverrides: backgroundOverrides.value,
    }),
  );
  observe(
    [candidate, questionIntent, periodTime, topic, tab],
    () => {
      periodReturnElement.value = null;
    },
    {
      flush: "sync",
    },
  );
  observe(
    [packet, candidate, selectedBranch, tab, periodDate, periodTime, scope],
    clearNatalPairReturn,
    {
      flush: "sync",
    },
  );
  // Decision drafts clear on unmount; that derived readiness change is not a new
  // question. Watch the user's actual context while preserving that privacy rule.
  observe(
    [
      packet,
      candidate,
      selectedBranch,
      topic,
      question,
      task,
      criterion,
      realContext,
      questionReferenceDate,
      backgroundOverrides,
      periodDate,
      periodTime,
      scope,
    ],
    clearTopicPalaceReturn,
    {
      flush: "sync",
    },
  );
  observe(
    tab,
    (value) => {
      if (
        value !== "reading" &&
        !(value === "topic" && topicReturnPending.value)
      )
        clearTopicPalaceReturn();
    },
    {
      flush: "sync",
    },
  );
  function clearTopicPalaceReturn() {
    topicPalaceToken++;
    topicPalaceReturn.value = null;
    topicReturnPending.value = false;
  }
  function currentTopicPalaceReturn() {
    const source = topicPalaceReturn.value;
    if (
      !boardActive ||
      !source ||
      source.candidate !== candidate.value ||
      source.topicId !== topic.value ||
      selectedBranch.value !== source.branchIndex
    )
      return null;
    const query = {
      date: periodDate.value,
      timeIndex: Number(periodTime.value),
    };
    const valid =
      source.navigationKind === "layer-star"
        ? resolveZiweiLayerStarReturn(
            candidate.value,
            topic.value,
            source.request,
            query,
            periods.value,
          )
        : source.navigationKind === "layer-palace"
          ? resolveZiweiLayerPalaceReturn(
              candidate.value,
              topic.value,
              source.request,
              query,
              periods.value,
            )
          : source.navigationKind === "migration-origin"
            ? resolveZiweiMigrationOriginReturn(
                candidate.value,
                topic.value,
                source.request,
                query,
              )
            : resolveZiweiTopicPalaceNavigation(
                candidate.value,
                topic.value,
                source.request,
              );
    return valid?.status === "ready" ? source : null;
  }
  const migrationOriginContext = derived(() =>
    tab.value === "reading" &&
    currentTopicPalaceReturn()?.navigationKind === "migration-origin"
      ? buildZiweiMigrationOriginContext(
          candidate.value,
          topic.value,
          topicPalaceReturn.value,
          {
            date: periodDate.value,
            timeIndex: Number(periodTime.value),
          },
        )
      : null,
  );
  const layerPalaceContext = derived(() =>
    tab.value === "reading" &&
    currentTopicPalaceReturn()?.navigationKind === "layer-palace"
      ? buildZiweiLayerPalaceContext(
          candidate.value,
          topic.value,
          topicPalaceReturn.value,
          {
            date: periodDate.value,
            timeIndex: Number(periodTime.value),
          },
          periods.value,
        )
      : null,
  );
  const layerStarContext = derived(() =>
    tab.value === "reading" &&
    currentTopicPalaceReturn()?.navigationKind === "layer-star"
      ? buildZiweiLayerStarContext(
          candidate.value,
          topic.value,
          topicPalaceReturn.value,
          {
            date: periodDate.value,
            timeIndex: Number(periodTime.value),
          },
          periods.value,
        )
      : null,
  );
  const readingIdentity = derived(() =>
    layerStarContext.value
      ? layerStarContext.value.layerName +
        layerStarContext.value.star +
        "化" +
        layerStarContext.value.kind +
        "／本命" +
        layerStarContext.value.palaceName
      : layerPalaceContext.value
        ? layerPalaceContext.value.layerName +
          layerPalaceContext.value.layerPalace +
          "／本命" +
          layerPalaceContext.value.palaceName
        : selected.value
          ? palaceIdentity(selected.value).context
          : "",
  );
  const layerPalaceRestore = derived(() =>
    topicReturnPending.value &&
    tab.value === "topic" &&
    ["layer-palace", "layer-star"].includes(
      currentTopicPalaceReturn()?.navigationKind,
    )
      ? topicPalaceReturn.value.request
      : null,
  );
  const isLayerStar = (name, kind) =>
    layerStarContext.value?.star === name &&
    layerStarContext.value.category === kind;
  function locateLayerStarBasis() {
    const context = layerStarContext.value;
    if (!boardActive || !context) return;
    const nodes = [
      ...(palaceReadingContentElement.value?.querySelectorAll(
        "[data-reading-star]",
      ) || []),
    ].filter(
      (n) =>
        n.isConnected !== false &&
        n.getAttribute("data-reading-star") === context.star &&
        n.getAttribute("data-reading-kind") === context.category,
    );
    if (nodes.length === 1) revealZiweiReading(nodes[0]);
  }
  function locateMigrationOriginBasis() {
    const context = migrationOriginContext.value;
    if (!boardActive || !context) return;
    const nodes = [
      ...(palaceReadingContentElement.value?.querySelectorAll(
        "[data-reading-star]",
      ) || []),
    ].filter(
      (node) =>
        node.getAttribute("data-reading-star") === context.star &&
        node.isConnected,
    );
    if (nodes.length === 1) revealZiweiReading(nodes[0]);
  }
  function returnToMigrationOriginContext() {
    if (boardActive && migrationOriginContext.value)
      revealZiweiReading(
        palaceReadingContentElement.value?.querySelector(
          "[data-origin-context]",
        ),
      );
  }
  async function openTopicPalace(request) {
    if (!boardActive || tab.value !== "topic") return;
    const target = resolveZiweiTopicPalaceNavigation(
      candidate.value,
      topic.value,
      request,
    );
    if (target.status !== "ready") {
      notice.value = target.reason;
      return;
    }
    await showTopicPalace(target, request);
  }
  async function openMigrationPalace(request) {
    if (
      !boardActive ||
      tab.value !== "topic" ||
      request?.candidate !== candidate.value ||
      request?.topicId !== topic.value
    )
      return;
    clearTopicPalaceReturn();
    const token = topicPalaceToken,
      current = candidate.value,
      currentTopic = topic.value,
      currentPeriods = periods.value,
      query = {
        date: periodDate.value,
        timeIndex: Number(periodTime.value),
      };
    try {
      const { resolveZiweiMigrationOriginNavigation } =
        await loadZiweiMigrationNavigation();
      if (
        !boardActive ||
        token !== topicPalaceToken ||
        tab.value !== "topic" ||
        candidate.value !== current ||
        topic.value !== currentTopic ||
        periods.value !== currentPeriods
      )
        return;
      const target: Record<string, any> = resolveZiweiMigrationOriginNavigation(
        current,
        currentTopic,
        request,
        currentPeriods,
        query,
      );
      if (target.status !== "ready") {
        notice.value = target.reason;
        return;
      }
      await showTopicPalace(target, target.request);
    } catch {
      if (boardActive && token === topicPalaceToken)
        notice.value = "原位阅读暂未载入，请从当前对照重试。";
    }
  }
  async function openLayerPalace(request) {
    if (
      !boardActive ||
      tab.value !== "topic" ||
      request?.candidate !== candidate.value ||
      request?.topicId !== topic.value
    )
      return;
    clearTopicPalaceReturn();
    const token = topicPalaceToken,
      current = candidate.value,
      currentTopic = topic.value,
      currentPeriods = periods.value,
      query = {
        date: periodDate.value,
        timeIndex: Number(periodTime.value),
      };
    try {
      const { resolveZiweiLayerPalaceNavigation } =
        await loadZiweiLayerPalaceNavigation();
      if (
        !boardActive ||
        token !== topicPalaceToken ||
        tab.value !== "topic" ||
        candidate.value !== current ||
        topic.value !== currentTopic ||
        periods.value !== currentPeriods
      )
        return;
      const target = resolveZiweiLayerPalaceNavigation(
        current,
        currentTopic,
        request,
        currentPeriods,
        query,
      );
      if (target.status !== "ready") {
        notice.value = target.reason;
        return;
      }
      await showTopicPalace(target, target.request);
    } catch {
      if (boardActive && token === topicPalaceToken)
        notice.value = "运限原位阅读暂未载入，请从当前层次重试。";
    }
  }
  async function openLayerStar(request) {
    if (
      !boardActive ||
      tab.value !== "topic" ||
      request?.candidate !== candidate.value ||
      request?.topicId !== topic.value
    )
      return;
    clearTopicPalaceReturn();
    const token = topicPalaceToken,
      current = candidate.value,
      currentTopic = topic.value,
      currentPeriods = periods.value,
      query = {
        date: periodDate.value,
        timeIndex: Number(periodTime.value),
      };
    try {
      const { resolveZiweiLayerStarNavigation } =
        await loadZiweiLayerStarNavigation();
      if (
        !boardActive ||
        token !== topicPalaceToken ||
        tab.value !== "topic" ||
        candidate.value !== current ||
        topic.value !== currentTopic ||
        periods.value !== currentPeriods
      )
        return;
      const target = resolveZiweiLayerStarNavigation(
        current,
        currentTopic,
        request,
        currentPeriods,
        query,
      );
      if (target.status !== "ready") {
        notice.value = target.reason;
        return;
      }
      if (target.request.category === "support" && view.value === "simple")
        view.value = "standard";
      await showTopicPalace(target, target.request);
      if (
        topicPalaceReturn.value?.request === target.request &&
        tab.value === "reading"
      )
        locateLayerStarBasis();
    } catch {
      if (boardActive && token === topicPalaceToken)
        notice.value = "时间四化原位暂未载入，请从当前条目重试。";
    }
  }
  async function showTopicPalace(target, request) {
    clearTopicPalaceReturn();
    selectedBranch.value = target.branchIndex;
    tab.value = "reading";
    const token = topicPalaceToken;
    topicPalaceReturn.value = {
      ...target,
      request,
    };
    await afterRender();
    if (
      token !== topicPalaceToken ||
      tab.value !== "reading" ||
      !currentTopicPalaceReturn()
    )
      return;
    const element = palaceReadingElement.value;
    if (!element?.isConnected) return;
    element.focus({
      preventScroll: true,
    });
    element.scrollIntoView({
      block: "start",
      behavior: "auto",
    });
  }
  function returnToTopicPalace() {
    if (tab.value !== "reading" || !currentTopicPalaceReturn()) {
      clearTopicPalaceReturn();
      return;
    }
    topicReturnPending.value = true;
    tab.value = "topic";
  }
  function topicPanelReady(payload) {
    if (
      payload?.kind !== "topic" ||
      !topicReturnPending.value ||
      tab.value !== "topic"
    )
      return;
    const source = currentTopicPalaceReturn();
    if (!source) {
      clearTopicPalaceReturn();
      return;
    }
    const selector =
      source.navigationKind === "layer-star"
        ? `[data-layer-star="${source.returnKey}"]`
        : source.navigationKind === "layer-palace"
          ? `[data-layer-palace="${source.returnKey}"]`
          : source.navigationKind === "migration-origin"
            ? `[data-migration-origin="${source.returnKey}"]`
            : `[data-topic-branch="${source.branchIndex}"]`;
    const button = topicContentElement.value?.querySelector(selector);
    if (
      ["migration-origin", "layer-palace", "layer-star"].includes(
        source.navigationKind,
      )
    ) {
      revealZiweiReading(button);
      clearTopicPalaceReturn();
      return;
    }
    if (button?.isConnected) {
      button.focus({
        preventScroll: true,
      });
      button.scrollIntoView({
        block: "start",
        behavior: "auto",
      });
    }
    clearTopicPalaceReturn();
  }
  function clearNatalPairReturn() {
    natalPairToken++;
    natalPairReturn.value = null;
  }
  async function openNatalPairPalace(payload) {
    if (!boardActive) return;
    const target = resolveZiweiNatalPairNavigation(
      packet.value,
      payload?.request,
      payload?.row,
      payload?.index,
    );
    if (target.status !== "ready") {
      notice.value = target.reason;
      return;
    }
    clearNatalPairReturn();
    const questionContext = questionIntent.value;
    selectedId.value = target.candidateId;
    selectedBranch.value = target.branchIndex;
    tab.value = "reading";
    const token = natalPairToken,
      date = periodDate.value,
      hour = periodTime.value,
      layer = scope.value,
      currentPeriods = periods.value;
    await afterRender();
    if (
      !boardActive ||
      token !== natalPairToken ||
      candidate.value !== target.candidate ||
      selectedBranch.value !== target.branchIndex ||
      tab.value !== "reading" ||
      questionIntent.value !== questionContext ||
      periodDate.value !== date ||
      periodTime.value !== hour ||
      scope.value !== layer ||
      periods.value !== currentPeriods ||
      resolveZiweiNatalPairNavigation(
        packet.value,
        payload.request,
        payload.row,
        payload.index,
      ).status !== "ready"
    )
      return;
    const element = palaceReadingElement.value,
      source = payload.returnElement;
    if (!element?.isConnected) return;
    if (source?.isConnected && source.matches?.(".znp-branch"))
      natalPairReturn.value = {
        ...payload,
        candidate: target.candidate,
      };
    element.focus({
      preventScroll: true,
    });
    element.scrollIntoView({
      block: "start",
      behavior: "auto",
    });
  }
  function returnToNatalPair() {
    const source = natalPairReturn.value;
    if (
      !boardActive ||
      !source?.returnElement?.isConnected ||
      candidate.value !== source.candidate ||
      resolveZiweiNatalPairNavigation(
        packet.value,
        source.request,
        source.row,
        source.index,
      ).status !== "ready"
    ) {
      clearNatalPairReturn();
      return;
    }
    const heading = source.returnElement.querySelector?.("summary");
    if (!heading) {
      clearNatalPairReturn();
      return;
    }
    source.returnElement.open = true;
    heading.focus({
      preventScroll: true,
    });
    heading.scrollIntoView({
      block: "start",
      behavior: "auto",
    });
  }
  function setBackgroundRole(value) {
    if (value?.question !== question.value.trim()) return;
    const part = questionIntent.value.backgroundParts.find(
      (p) => p.id === value?.id && p.text === value.text,
    );
    if (
      !part ||
      !["auto", "question", "occurred", "planned", "excluded"].includes(
        value.role,
      ) ||
      (!part.eventIds.length &&
        !(
          part.automaticRole === "excluded" &&
          ["auto", "question", "excluded"].includes(value.role)
        ))
    )
      return;
    backgroundOverrides.value = backgroundOverrides.value.filter(
      (o) => o.id !== part.id,
    );
    if (value.role !== "auto")
      backgroundOverrides.value.push({
        id: part.id,
        text: part.text,
        question: question.value.trim(),
        role: value.role,
      });
  }
  const criterionPlaceholder = derived(
    () =>
      (
        questionIntent.value.requestedEvents as { criterionExample?: string }[]
      ).find((e) => e.criterionExample)?.criterionExample ||
      "例如：2027年内收到正式改变职级的书面通知；仅加薪不算。",
  );
  periodDate.value = today();
  observe(
    form,
    () => {
      cancelBuild("");
      showFlightLines.value = false;
      flightSource.value = "palace";
      flightKinds.value = ["禄", "权", "科", "忌"];
      packet.value = null;
      selectedId.value = "";
      selectedBranch.value = null;
      periods.value = null;
      error.value = "";
      notice.value = "资料已更改，请重新排盘。";
      isDemo.value = false;
    },
    {
      deep: true,
      flush: "sync",
    },
  );
  observe(
    selectedId,
    () => {
      showFlightLines.value = false;
      flightSource.value = "palace";
      selectedBranch.value =
        chart.value?.palaces.find((p) => p.name === "命宫")?.branchIndex ??
        null;
      calculatePeriod();
    },
    {
      flush: "sync",
    },
  );
  async function selectTiming(payload) {
    periodError.value = "";
    periodNavigationNote.value = "";
    const current = candidate.value,
      date = payload?.date,
      hour = Number(periodTime.value),
      targetScope = payload?.scope,
      wantsQuery = payload?.destination === "query",
      returnElement = payload?.returnElement;
    const questionContext = questionIntent.value,
      requestedTab = tab.value;
    let next;
    try {
      if (!current) throw new Error("请先选择当前出生候选。");
      if (!Object.hasOwn(scopeLabels.value, targetScope))
        throw new Error("请选择有效的盘面层次。");
      next = professionalPeriods(current, date, hour);
    } catch (e) {
      periodError.value = "本次未切换盘面：" + e.message;
      return;
    }
    periodDate.value = date;
    periods.value = markRaw(next);
    scope.value = targetScope;
    if (payload.reanchor) focusLayerPalace();
    if (!wantsQuery) return;
    await afterRender();
    // A date jump may recreate the period reader and remove its source button.
    // Focus only the committed request, never a newer chart or query after it.
    if (
      !boardActive ||
      candidate.value !== current ||
      periodDate.value !== date ||
      Number(periodTime.value) !== hour ||
      periods.value !== next ||
      scope.value !== targetScope ||
      questionIntent.value !== questionContext ||
      tab.value !== requestedTab
    )
      return;
    periodReturnElement.value = returnElement?.isConnected
      ? returnElement
      : null;
    const element = periodDateElement.value;
    if (!element?.isConnected) return;
    element.focus({
      preventScroll: true,
    });
    element.scrollIntoView({
      block: "center",
      behavior: "auto",
    });
  }
  function returnToPeriodReading() {
    const element = periodReturnElement.value;
    if (!boardActive || !element?.isConnected) {
      periodReturnElement.value = null;
      return;
    }
    const target = element.querySelector?.("summary");
    if (!target) {
      periodReturnElement.value = null;
      return;
    }
    element.open = true;
    target.focus({
      preventScroll: true,
    });
    target.scrollIntoView({
      block: "start",
      behavior: "auto",
    });
  }
  async function create() {
    cancelBuild("");
    const token = buildToken;
    building.value = true;
    let paint = true;
    error.value = "";
    notice.value = "";
    isDemo.value = false;
    packet.value = null;
    selectedId.value = "";
    try {
      const submitted = professionalFormInput(form.value);
      const result = await buildProfessionalChartAsync(submitted, {
        shouldCancel: () => token !== buildToken,
        yieldControl: () => {
          const first = paint;
          paint = false;
          return waitForBuildYield(first);
        },
        onProgress: (p) => {
          if (token === buildToken)
            buildProgress.value = `${p.phase === "samples" ? "已核对时间范围" : "已生成候选盘"} ${p.processed}/${p.total}`;
        },
      });
      if (token !== buildToken || result.status === "cancelled") return;
      if (result.status === "failed") {
        error.value = result.error.message;
        return;
      }
      scope.value = "origin";
      tab.value = "natal";
      packet.value = markRaw(result.packet);
      if (packet.value.candidates.length === 1) {
        selectedId.value = packet.value.candidates[0].id;
        await afterRender();
        if (token === buildToken)
          chartElement.value?.scrollIntoView?.({
            block: "start",
            behavior: "auto",
          });
      }
    } catch (e) {
      if (token === buildToken) error.value = e.message;
    } finally {
      if (token === buildToken) {
        building.value = false;
        buildProgress.value = "";
      }
    }
  }
  function demo() {
    cancelBuild("");
    error.value = "";
    notice.value = "";
    isDemo.value = true;
    packet.value = null;
    selectedId.value = "";
    try {
      packet.value = markRaw(
        buildProfessionalChart({
          ...defaults(),
          date: "1990-06-15",
          time: "12:00",
          gender: "男",
          longitude: 116.4074,
          province: 110000,
          city: 110101,
          calculationBasis: "true-solar",
        }),
      );
      selectedId.value = packet.value.candidates[0].id;
    } catch (e) {
      error.value = e.message;
    }
  }
  function clear() {
    register.value = [];
    form.value = defaults();
    question.value = "";
    criterion.value = "";
    realContext.value = "";
    questionReferenceDate.value = today();
    error.value = "";
    notice.value = "本页出生资料及结果已清空。";
  }
  function calculatePeriod(reanchor = false) {
    periods.value = null;
    periodError.value = "";
    periodNavigationNote.value = "";
    if (!candidate.value) return;
    try {
      periods.value = markRaw(
        professionalPeriods(
          candidate.value,
          periodDate.value,
          Number(periodTime.value),
        ),
      );
      if (reanchor && scope.value !== "origin") focusLayerPalace();
    } catch (e) {
      periodError.value = e.message;
      scope.value = "origin";
    }
  }
  function stepQuery(amount) {
    periodError.value = "";
    periodNavigationNote.value = "";
    if (!candidate.value) {
      periodError.value = "请先选择当前出生候选。";
      return;
    }
    try {
      const target = shiftZiweiQuery(
        periodDate.value,
        Number(periodTime.value),
        queryStep.value,
        amount,
      );
      const next = professionalPeriods(
        candidate.value,
        target.date,
        target.timeIndex,
      );
      // Commit only after the target is calculable for this candidate, retaining
      // the previous query and layer when a range/birth boundary rejects a step.
      periodDate.value = target.date;
      periodTime.value = target.timeIndex;
      periods.value = markRaw(next);
      periodNavigationNote.value = target.note;
      if (["decadal", "yearly"].includes(scope.value)) focusLayerPalace();
    } catch (e) {
      periodError.value = "本次未切换日期或时辰：" + e.message;
    }
  }
  function chooseDecade(d) {
    periodNavigationNote.value = "";
    if (!candidate.value?.decades.includes(d)) {
      periodError.value = "当前候选的大限条目已改变，请重新选择。";
      return;
    }
    const target = resolveZiweiDecadeTarget(
      candidate.value,
      d.index,
      Number(periodTime.value),
    );
    if (target.status !== "ready") {
      periodError.value = target.reason;
      return;
    }
    periodDate.value = target.entry.date;
    calculatePeriod();
    if (
      periods.value?.decadal?.name === "大限" &&
      periods.value.decadal.index === target.decade.index
    ) {
      chooseBoardScope("decadal");
      periodNavigationNote.value = `已打开 ${target.entry.date}，沿用当前查询时辰核对 ${target.decade.ageRange.join("—")} 岁大限；此入口只核一日。`;
    }
  }
  function selectPalace(p) {
    clearBoardReadingReturn();
    selectedBranch.value = p.branchIndex;
  }
  function openLifePalace(branch) {
    if (!palaces.value.some((p) => p.branchIndex === branch)) return;
    scope.value = "origin";
    tab.value = "reading";
    afterRender(() => {
      selectedBranch.value = branch;
      afterRender(() => revealZiweiReading(palaceReadingElement.value));
    });
  }
  function choosePeriodYear(year) {
    const first = firstPeriodDate.value;
    if (!first || !Number.isInteger(year) || year < Number(first.slice(0, 4)))
      return;
    const date = `${year}-07-01`;
    selectTiming({
      date: date < first ? first : date,
      scope: "yearly",
      reanchor: true,
    });
  }
  function chooseBoardScope(layer) {
    scope.value = layer;
    focusLayerPalace();
  }
  function focusLayerPalace() {
    const branch =
      scope.value === "origin"
        ? palaces.value.find((p) => p.name === "命宫")?.branchIndex
        : activeLayerBranch.value;
    if (Number.isInteger(branch)) selectedBranch.value = branch;
  }
  function candidateLabel(c) {
    return (
      ziweiNatalCandidateOption(
        c,
        packet.value?.candidates.indexOf(c),
        packet.value?.splitMinute,
      ) + ` · 命宫${metadataValue(c, "life")}`
    );
  }
  function palaceIdentity(p) {
    return describeZiweiBoardPalace(p, boardLayer.value);
  }
  function displayedName(p) {
    return palaceIdentity(p).displayName;
  }
  function periodMarks(p, star) {
    return transformations.value
      .filter((t) => t.star === star.name && t.branch === p.branch)
      .map((t) => t.kind);
  }
  function fmt(v) {
    return v?.replace("T", " ") || "—";
  }
  function minutes(v) {
    return `${v >= 0 ? "+" : ""}${v.toFixed(2)} 分钟`;
  }
  demo();

  return (
    <>
      <section id="zw-chart" aria-labelledby="zp-title" class="zp">
        <header class="zp-heading">
          <div>
            <p class="zp-eyebrow">{"观易 · 紫微排盘"}</p>
            <h2 id="zp-title">{"落笔生辰，星曜归位。"}</h2>
          </div>
          <p>
            {"一份生辰，多种口径。"}
            <br />
            {"从十二宫，读到自己的问题。"}
          </p>
        </header>
        <form
          class="zp-form"
          onSubmit={($event) => {
            $event.preventDefault();
            create();
          }}
        >
          <ZiweiBirthFields
            model={form.value}
            onChange={(patch) => Object.assign(form.value, patch)}
          >
            <Show when={form.value.ageDivide === "birthday"}>
              <p class="zp-note">
                {
                  "普通月出生按普通月过生日。闰月出生遇同名闰月时按闰月，否则按普通月。生日次日加岁，每年一次。"
                }
              </p>
            </Show>
            <p class="zp-note">
              {
                "单次太阳时排盘若只填到分钟，遇到跨时辰或跨日会列出候选。已知整分可填 0 秒。时间范围最多24小时，按分钟检查时辰、日期及夏令时分歧。安星算法与四化表分别选择；两套算法不代表已完成两位作者的全部论命体系。"
              }
            </p>
          </ZiweiBirthFields>
          <div class="zp-form-actions">
            <button type="submit" disabled={building.value} class="zp-primary">
              {building.value ? "正在排盘…" : "生成命盘"}
            </button>
            <Show when={building.value}>
              <button
                type="button"
                class="zp-text"
                onClick={() => {
                  cancelBuild();
                }}
              >
                {"取消排盘"}
              </button>
            </Show>
            <button type="button" class="zp-text" onClick={demo}>
              {"查看示例"}
            </button>
            <button type="button" class="zp-text" onClick={clear}>
              {"清空资料"}
            </button>
            <span>{"本页计算，不保存、不上传"}</span>
          </div>
          <Show when={building.value}>
            <p role="status" class="zp-note">
              {buildProgress.value || "正在准备排盘…"}
              {"；完成后再选择或查看候选盘。"}
            </p>
          </Show>
          <Show when={error.value}>
            <p role="alert" class="zp-error">
              {error.value}
            </p>
          </Show>
          <Show when={notice.value}>
            <p role="status" class="zp-note">
              {notice.value}
            </p>
          </Show>
        </form>
        <Show
          when={
            packet.value?.candidates.length &&
            packet.value?.unavailableCandidates?.length
          }
        >
          <div role="status" class="zp-message zp-partial">
            <For each={packet.value.unavailableCandidates}>
              {(item) => (
                <p>
                  {fmt(item.firstTime)}
                  {" · "}
                  {item.reason}
                  {" 可用候选盘见下方。"}
                </p>
              )}
            </For>
          </div>
        </Show>
        <Show
          when={
            packet.value?.splitMinute && packet.value.candidates.length === 1
          }
        >
          <p role="status" class="zp-note">
            {packet.value.reason}
          </p>
        </Show>
        <Show when={packet.value?.status === "held"}>
          <div role="status" class="zp-message">
            <h3>{"先核实出生记录"}</h3>
            <p>{packet.value.reason}</p>
          </div>
        </Show>
        <Show when={packet.value?.candidates.length > 1}>
          <div class="zp-candidates">
            <h3>
              {"保留了 "}
              {packet.value.candidates.length}
              {" 份候选盘"}
            </h3>
            <p>{packet.value.reason}</p>
            <label>
              {"选择一份查看"}
              <select
                ref={selectValue(() => selectedId.value)}
                onChange={($event) => {
                  selectedId.value = $event.currentTarget.value;
                }}
              >
                <option disabled={true} value="">
                  {"请选择候选盘"}
                </option>
                <For each={packet.value.candidates}>
                  {(c) => <option value={c.id}>{candidateLabel(c)}</option>}
                </For>
              </select>
            </label>
            <div class="zp-candidate-summary">
              <For each={packet.value.candidates}>
                {(c) => (
                  <span>
                    <Show when={packet.value.splitMinute}>
                      <Group>
                        {"原记录 "}
                        {c.recordRangeStart.slice(11)}
                        {"–"}
                        {c.recordRangeEnd.slice(11)}
                        {" · "}
                      </Group>
                    </Show>
                    {"命宫"}
                    {metadataValue(c, "life")}
                    {"／身宫"}
                    {metadataValue(c, "body")}
                    {" · "}
                    {c.time.hour}
                    {" · "}
                    {c.time.policyLabel}
                  </span>
                )}
              </For>
            </div>
          </div>
        </Show>
        <Show
          when={chart.value}
          fallback={
            <Show when={!packet.value}>
              <div class="zp-idle">
                <span aria-hidden="true">{"✦"}</span>
                <h3>{"星盘，始于你的生辰。"}</h3>
                <p>{"填写资料，选择出生地区与时间基准。"}</p>
              </div>
            </Show>
          }
        >
          <Group>
            <div
              class={[
                "zp-board-label",
                {
                  "with-reader": selected.value && view.value !== "all",
                },
              ]}
            >
              <Show when={isDemo.value}>
                <span>{"教学示例"}</span>
              </Show>
              <span>
                {scopeLabels.value[scope.value]}
                {"盘"}
              </span>
              <span>{"点宫位看三方四正"}</span>
            </div>
            <div class="zp-board-wrap">
              <div
                ref={nodeRef(chartElement)}
                role="group"
                aria-label="紫微十二宫命盘"
                class={[
                  "zp-board",
                  {
                    "zp-all": view.value === "all",
                  },
                ]}
              >
                <For each={palaces.value}>
                  {(p) => (
                    <div
                      style={{
                        "grid-row": ZIWEI_BRANCH_POSITIONS[p.branchIndex][0],
                        "grid-column": ZIWEI_BRANCH_POSITIONS[p.branchIndex][1],
                      }}
                      class={[
                        "zp-palace-slot",
                        {
                          "has-reader": selectedBranch.value === p.branchIndex,
                        },
                      ]}
                    >
                      <button
                        type="button"
                        data-branch-index={p.branchIndex}
                        aria-label={palaceIdentity(p).accessibleName}
                        aria-describedby={
                          scope.value !== "origin"
                            ? "zp-board-layer"
                            : undefined
                        }
                        aria-pressed={
                          selectedBranch.value === p.branchIndex
                            ? "true"
                            : "false"
                        }
                        class={[
                          "zp-palace",
                          {
                            "is-selected":
                              selectedBranch.value === p.branchIndex,
                            "is-related": related.value.includes(p.branchIndex),
                            "is-period": activePeriod.value?.index === p.index,
                          },
                        ]}
                        onClick={() => {
                          selectPalace(p);
                        }}
                      >
                        <span class="zp-palace-top">
                          <span>{p.ganzhi}</span>
                          <Show
                            when={
                              natalMetadata.value?.fields.bodyFlags.status ===
                                "ready" && p.isBody
                            }
                          >
                            <i>{"身"}</i>
                          </Show>
                          <Show
                            when={
                              natalMetadata.value?.fields.originalFlags
                                .status === "ready" && p.isOriginalPalace
                            }
                          >
                            <i class="zp-origin">{"来因"}</i>
                          </Show>
                        </span>
                        <span class="zp-major">
                          <For each={p.majorStars}>
                            {(s) => (
                              <span class="zp-star">
                                <strong>{s.name}</strong>
                                <small>{s.brightness}</small>
                                <Show when={s.mutagen}>
                                  <b class={"mut-" + s.mutagen}>{s.mutagen}</b>
                                </Show>
                                <For each={periodMarks(p, s)}>
                                  {(m) => (
                                    <em>
                                      {scopeLabels.value[scope.value]}
                                      {m}
                                    </em>
                                  )}
                                </For>
                              </span>
                            )}
                          </For>
                          <Show when={!p.majorStars.length}>
                            <small class="zp-empty">{"无主星"}</small>
                          </Show>
                        </span>
                        <Show when={view.value !== "simple"}>
                          <span class="zp-minor">
                            <For each={p.supportStars}>
                              {(s) => (
                                <span class={s.type}>
                                  {s.name}
                                  <Show when={s.brightness}>
                                    <small>{s.brightness}</small>
                                  </Show>
                                  <Show when={s.mutagen}>
                                    <b class={"mut-" + s.mutagen}>
                                      {s.mutagen}
                                    </b>
                                  </Show>
                                  <For each={periodMarks(p, s)}>
                                    {(m) => (
                                      <em>
                                        {scopeLabels.value[scope.value]}
                                        {m}
                                      </em>
                                    )}
                                  </For>
                                </span>
                              )}
                            </For>
                          </span>
                        </Show>
                        <Show when={view.value === "all"}>
                          <span class="zp-adjectives">
                            {p.adjectiveStars.map((s) => s.name).join(" · ")}
                            <br />
                            {p.changsheng12}
                            {" · "}
                            {p.boshi12}
                            {" · "}
                            {p.jiangqian12}
                            {" · "}
                            {p.suiqian12}
                          </span>
                        </Show>
                        <Show
                          when={activePeriod.value?.stars?.[p.index]?.length}
                        >
                          <span class="zp-flow-stars">
                            {activePeriod.value.stars[p.index]
                              .map((s) => s.name)
                              .join(" ")}
                          </span>
                        </Show>
                        <span class="zp-palace-bottom">
                          <strong>{displayedName(p)}</strong>
                          <Show when={boardLayer.value.status === "ready"}>
                            <span>
                              {"本"}
                              {p.name}
                            </span>
                          </Show>
                          <small>
                            {p.decadal.range[0]}
                            {"—"}
                            {p.decadal.range[1]}
                          </small>
                        </span>
                      </button>
                      <Show when={selectedBranch.value === p.branchIndex}>
                        <button
                          type="button"
                          data-palace={displayedName(p)}
                          disabled={
                            !boardNavigation.value.rows.some(
                              (r) =>
                                r.branchIndex === p.branchIndex &&
                                r.status === "ready",
                            )
                          }
                          aria-label={
                            "在盘面打开" + palaceIdentity(p).context + "的细读"
                          }
                          class="zp-palace-read"
                          onClick={($event) => {
                            readBoardPalace(p, $event);
                          }}
                        >
                          {"细读"}
                        </button>
                      </Show>
                    </div>
                  )}
                </For>
                <Show when={selected.value}>
                  <ZiweiTrineLines
                    branchIndex={selectedBranch.value}
                    related={related.value}
                    label={selectedTrineLabel.value}
                  />
                </Show>
                <Show
                  when={
                    showFlightLines.value &&
                    (flightSource.value === "palace" ||
                      periodFlight.value.status === "ready")
                  }
                >
                  <ZiweiFlightLines
                    periodModel={
                      flightSource.value === "period"
                        ? periodFlight.value
                        : null
                    }
                    flights={flights.value}
                    branchIndex={selectedBranch.value}
                    kinds={flightKinds.value}
                  />
                </Show>
                <div class="zp-center">
                  <span aria-hidden="true" class="zp-center-symbol">
                    {"✦"}
                  </span>
                  <p class="zp-center-brand">{"观 易"}</p>
                  <h3>{"紫微斗数"}</h3>
                  <p>
                    {metadataGender(candidate.value)}
                    {" · "}
                    {metadataBureau(candidate.value)}
                  </p>
                  <p>
                    {fmt(candidate.value.time.calculationTime).slice(0, 16)}
                    <br />
                    {metadataValue(candidate.value, "lunarDate")}
                    {" · "}
                    {metadataValue(candidate.value, "time")}
                  </p>
                  <p class="zp-fourpillars">
                    {metadataValue(candidate.value, "chineseDate")}
                  </p>
                  <dl>
                    <div>
                      <dt>{"命宫"}</dt>
                      <dd>{metadataValue(candidate.value, "life")}</dd>
                      <dt>{"身宫"}</dt>
                      <dd>{metadataValue(candidate.value, "body")}</dd>
                    </div>
                    <div>
                      <dt>{"命主"}</dt>
                      <dd>{metadataValue(candidate.value, "soul")}</dd>
                      <dt>{"身主"}</dt>
                      <dd>{metadataValue(candidate.value, "bodyStar")}</dd>
                    </div>
                  </dl>
                  <Show when={periods.value}>
                    <p class="zp-center-period">
                      {periodDate.value}
                      <br />
                      {scopeLabels.value[scope.value]}
                      {" · 虚岁"}
                      {periods.value.age.nominalAge}
                    </p>
                  </Show>
                  <span class="zp-center-tip">{"选一宫 · 观其三方四正"}</span>
                </div>
              </div>
            </div>
            <div class="zp-board-legend">
              <span>
                <i class="legend-selected" />
                {"所选宫"}
              </span>
              <span>
                <i class="legend-related" />
                {"三合 · 对宫"}
              </span>
              <Show when={activePeriod.value}>
                <span>
                  <i class="legend-period" />
                  {"当前运限命宫"}
                </span>
              </Show>
              <p>
                {"庙旺为所选表中的星曜状态；禄权科忌分层显示，不作吉凶分数。"}
              </p>
            </div>
            <Show when={transformations.value.length}>
              <div class="zp-transforms">
                <span>
                  {scopeLabels.value[scope.value]}
                  {"四化"}
                </span>
                <For each={transformations.value}>
                  {(t) => (
                    <p>
                      <b class={"mut-" + t.kind}>{t.kind}</b>
                      {t.star}
                      <small>
                        {t.palace}
                        {" · "}
                        {t.branch}
                      </small>
                    </p>
                  )}
                </For>
              </div>
            </Show>
            <div class="zp-period-panel">
              <div class="zp-period-header">
                <h3>{"大限与流年"}</h3>
                <div class="zp-query">
                  <label class="zp-query-step">
                    {"步进"}
                    <select
                      ref={selectValue(() => queryStep.value)}
                      aria-label="运限步进单位"
                      onChange={($event) => {
                        queryStep.value = $event.currentTarget.value;
                      }}
                    >
                      <option value="year">{"公历年"}</option>
                      <option value="month">{"公历月"}</option>
                      <option value="day">{"公历日"}</option>
                      <option value="hour">{"时辰时段"}</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    aria-label={"前" + queryStepLabel.value}
                    onClick={() => {
                      stepQuery(-1);
                    }}
                  >
                    {"−"}
                  </button>
                  <label for="zp-period-date" class="zp-sr">
                    {"运限公历日期"}
                  </label>
                  <span class="zp-picker zp-date">
                    <input
                      ref={nodeRef(periodDateElement)}
                      id="zp-period-date"
                      value={periodDate.value}
                      type="date"
                      min="1950-01-01"
                      max="2099-12-31"
                      onInput={($event) => {
                        periodDate.value = $event.currentTarget.value;
                        {
                          calculatePeriod(true);
                        }
                      }}
                    />
                    <span
                      aria-hidden="true"
                      class={[
                        "zp-value",
                        {
                          empty: !periodDate.value,
                        },
                      ]}
                    >
                      {periodDate.value || "选择日期"}
                    </span>
                  </span>
                  <button
                    type="button"
                    aria-label={"后" + queryStepLabel.value}
                    onClick={() => {
                      stepQuery(1);
                    }}
                  >
                    {"+"}
                  </button>
                  <label class="zp-query-hour">
                    {"时辰"}
                    <select
                      ref={selectValue(() => periodTime.value)}
                      onChange={($event) => {
                        periodTime.value = toNumber($event.currentTarget.value);
                        {
                          calculatePeriod(true);
                        }
                      }}
                    >
                      <For each={ZIWEI_QUERY_HOURS}>
                        {(h, i) => (
                          <option value={i()}>
                            {h}
                            {"时"}
                          </option>
                        )}
                      </For>
                    </select>
                  </label>
                </div>
              </div>
              <Show when={queryStep.value === "month"}>
                <p class="zp-note">
                  {
                    "此处按公历月份移动查询日期；月底不足同日时取目标月末。流月仍按当前运限年月界计算，不把公历月初当作流月起点。"
                  }
                </p>
              </Show>
              <Show when={queryStep.value === "hour"}>
                <p class="zp-note">
                  {
                    "按早子（00:00—01:00）、丑至亥、晚子（23:00—24:00）的钟表顺序逐段移动。晚子之后是次日早子，不按十三个等长时辰计算。"
                  }
                </p>
              </Show>
              <Show when={periodReturnElement.value}>
                <button
                  type="button"
                  class="zp-period-return"
                  onClick={returnToPeriodReading}
                >
                  {"返回期限阅读"}
                </button>
              </Show>
              <Show when={periodError.value}>
                <p role="alert" class="zp-error">
                  {periodError.value}
                </p>
              </Show>
              <Show when={periodNavigationNote.value}>
                <p role="status" class="zp-note">
                  {periodNavigationNote.value}
                </p>
              </Show>
              <div class="zp-rail-heading">
                {"大限 "}
                <small>{"按虚岁"}</small>
              </div>
              <div role="group" aria-label="大限选择" class="zp-decades">
                <For each={candidate.value.decades}>
                  {(d) => (
                    <button
                      type="button"
                      disabled={d.yearRange[0] > 2099}
                      aria-pressed={
                        periods.value?.decadal.name === "大限" &&
                        periods.value?.decadal.index === d.index
                          ? "true"
                          : "false"
                      }
                      onClick={() => {
                        chooseDecade(d);
                      }}
                    >
                      <strong>
                        {d.ageRange[0]}
                        {"—"}
                        {d.ageRange[1]}
                        {"岁"}
                      </strong>
                      <span>
                        {d.heavenlyStem}
                        {d.earthlyBranch}
                        {" · "}
                        {d.palaceName.replace("仆役", "交友")}
                      </span>
                    </button>
                  )}
                </For>
              </div>
              <Show when={periodYears.value.length}>
                <div class="zp-rail-heading">
                  {"流年 "}
                  <small>{"按公历年打开查询"}</small>
                </div>
              </Show>
              <Show when={periodYears.value.length}>
                <div role="group" aria-label="流年选择" class="zp-years">
                  <For each={periodYears.value}>
                    {(year) => (
                      <button
                        type="button"
                        aria-pressed={
                          scope.value === "yearly" &&
                          periodDate.value.startsWith(String(year))
                            ? "true"
                            : "false"
                        }
                        onClick={() => {
                          choosePeriodYear(year);
                        }}
                      >
                        {year}
                        <small>{"年"}</small>
                      </button>
                    )}
                  </For>
                </div>
              </Show>
              <div role="group" aria-label="命盘层次" class="zp-scope">
                <For each={Object.entries(scopeLabels.value)}>
                  {([key, label]) => (
                    <button
                      type="button"
                      disabled={key !== "origin" && !periods.value}
                      aria-pressed={scope.value === key ? "true" : "false"}
                      onClick={() => {
                        chooseBoardScope(key);
                      }}
                    >
                      {label}
                    </button>
                  )}
                </For>
              </div>
              <Show when={periods.value}>
                <p class="zp-note">
                  {periods.value.lunarDate}
                  {" · 虚岁 "}
                  {periods.value.age.nominalAge}
                  {" · 当前"}
                  {scopeLabels.value[scope.value]}
                  {activePeriod.value
                    ? "：" +
                      activePeriod.value.heavenlyStem +
                      activePeriod.value.earthlyBranch
                    : ""}
                  {
                    "。运限查询采用所选公历日期及钟表时辰，未追加出生地太阳时校正。"
                  }
                </p>
              </Show>
            </div>
            <Show when={scope.value === "monthly" && periods.value}>
              <ZiweiMonthStepper
                label="主盘相邻流月切换"
                candidate={candidate.value}
                date={periodDate.value}
                timeIndex={Number(periodTime.value)}
                onSelectDate={selectTiming}
              />
            </Show>
            <Show when={periods.value}>
              <ZiweiPeriodBasis
                candidate={candidate.value}
                date={periodDate.value}
                timeIndex={Number(periodTime.value)}
                periods={periods.value}
              />
            </Show>
            <div class="zp-chart-tools">
              <span>{"盘面显示"}</span>
              <div role="group" aria-label="星曜显示" class="zp-segment">
                <button
                  type="button"
                  aria-pressed={view.value === "simple" ? "true" : "false"}
                  onClick={() => {
                    view.value = "simple";
                  }}
                >
                  {"主星"}
                </button>
                <button
                  type="button"
                  aria-pressed={view.value === "standard" ? "true" : "false"}
                  onClick={() => {
                    view.value = "standard";
                  }}
                >
                  {"主辅星"}
                </button>
                <button
                  type="button"
                  aria-pressed={view.value === "all" ? "true" : "false"}
                  onClick={() => {
                    view.value = "all";
                  }}
                >
                  {"全星曜"}
                </button>
              </div>
            </div>
            <Show when={boardLayer.value.status !== "origin"}>
              <p id="zp-board-layer" role="status" class="zp-note">
                {boardLayer.value.status === "ready"
                  ? `当前${boardLayer.value.label}宫名叠在本命地支宫位上；主星、辅星与基础象意沿本命原位，本层流曜和四化分别标示。`
                  : boardLayer.value.reason}
              </p>
            </Show>
            <ZiweiStarLookup
              model={starLookup.value}
              onSelectStar={selectStar}
              onReadStar={readLookupStar}
              onClearReading={clearStarReading}
            />
            <div class="zp-flight-controls">
              <button
                type="button"
                aria-pressed={showFlightLines.value ? "true" : "false"}
                onClick={() => {
                  showFlightLines.value = !showFlightLines.value;
                }}
              >
                {showFlightLines.value ? "隐藏四化连线" : "显示四化连线"}
              </button>
              <Show when={showFlightLines.value}>
                <div role="group" aria-label="飞化连线来源">
                  <button
                    type="button"
                    aria-pressed={
                      flightSource.value === "palace" ? "true" : "false"
                    }
                    onClick={() => {
                      flightSource.value = "palace";
                    }}
                  >
                    {"所选本命宫干"}
                  </button>
                  <button
                    type="button"
                    aria-pressed={
                      flightSource.value === "period" ? "true" : "false"
                    }
                    disabled={periodFlight.value.status !== "ready"}
                    onClick={() => {
                      flightSource.value = "period";
                    }}
                  >
                    {"当前运限四化"}
                  </button>
                </div>
              </Show>
              <Show when={showFlightLines.value}>
                <div role="group" aria-label="飞化连线种类">
                  <For each={Object.entries(ZIWEI_FLIGHT_COLORS)}>
                    {([kind, color]) => (
                      <button
                        type="button"
                        aria-pressed={
                          flightKinds.value.includes(kind) ? "true" : "false"
                        }
                        style={{
                          color,
                        }}
                        onClick={() => {
                          flightKinds.value = flightKinds.value.includes(kind)
                            ? flightKinds.value.filter((k) => k !== kind)
                            : [...flightKinds.value, kind];
                        }}
                      >
                        {kind}
                        {"线"}
                      </button>
                    )}
                  </For>
                </div>
              </Show>
              <Show
                when={showFlightLines.value && flightSource.value === "palace"}
              >
                <p>
                  {"本命"}
                  {selected.value?.name}
                  {"（"}
                  {selected.value?.ganzhi}
                  {"）宫干 · "}
                  {packet.value.input.transformationTable === "transcription"
                    ? "王氏补注四化表"
                    : "iztro 通行四化表"}
                  {"。箭头指向承化星的本命落宫；运限四化另列。"}
                </p>
              </Show>
              <Show
                when={
                  showFlightLines.value &&
                  flightSource.value === "period" &&
                  periodFlight.value.status === "ready"
                }
              >
                <p>
                  {periodFlight.value.label}
                  {" · "}
                  {periodDate.value}
                  {" · 当前排盘口径。"}
                  {periodFlight.value.boundary}
                </p>
              </Show>
              <Show
                when={
                  showFlightLines.value && periodFlight.value.status !== "ready"
                }
              >
                <p>{periodFlight.value.reason}</p>
              </Show>
              <Show when={showFlightLines.value}>
                <ul class="zp-flight-text">
                  <For
                    each={shownFlights.value.filter((f) =>
                      flightKinds.value.includes(f.kind),
                    )}
                  >
                    {(f) => (
                      <li
                        style={{
                          color: ZIWEI_FLIGHT_COLORS[f.kind],
                        }}
                      >
                        {f.from}
                        {flightSource.value === "palace"
                          ? selected.value?.heavenlyStem + "干"
                          : ""}
                        {" → "}
                        {f.star}
                        {"化"}
                        {f.kind}
                        {" → "}
                        {f.to}
                        {"（"}
                        {f.toBranch}
                        {"）"}
                        <Show when={f.layerPalace}>
                          <Group>
                            {"／本层"}
                            {f.layerPalace}
                          </Group>
                        </Show>
                        {f.self ? " · 本宫自化" : ""}
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
              <Show when={showFlightLines.value && !flightKinds.value.length}>
                <p>{"请选择要显示的连线种类。"}</p>
              </Show>
            </div>
            <ZiweiPalaceNavigator
              model={boardNavigation.value}
              selectedBranch={selectedBranch.value}
              full={view.value === "all"}
              onSelectPalace={selectBoardNavigation}
              onReadPalace={readBoardNavigation}
              onLocatePalace={locateBoardNavigation}
            />
            <nav
              ref={nodeRef(contentTabs)}
              aria-label="命盘内容"
              class="zp-tabs"
            >
              <For
                each={Object.entries({
                  natal: "本命盘解读",
                  reading: "宫位细读",
                  flight: "宫干飞化",
                  topic: "主题解读",
                  verify: "前瞻检验",
                  compare: "口径复查",
                })}
              >
                {([key, label]) => (
                  <button
                    type="button"
                    aria-pressed={tab.value === key ? "true" : "false"}
                    onClick={() => {
                      tab.value = key;
                    }}
                  >
                    {label}
                  </button>
                )}
              </For>
            </nav>
            <Show when={tab.value === "natal"}>
              <ZiweiLifeOverview
                chart={chart.value}
                candidate={candidate.value}
                candidateCount={packet.value.candidates.length}
                onReadPalace={openLifePalace}
              />
            </Show>
            <Show when={tab.value === "reading" && reading.value}>
              <section
                ref={nodeRef(palaceReadingContentElement)}
                aria-live="polite"
                class="zp-detail"
              >
                <header
                  ref={nodeRef(palaceReadingElement)}
                  tabindex="-1"
                  role="group"
                  aria-label={readingIdentity.value + "，本命细读"}
                  class="zp-reading-target"
                >
                  <p class="zp-eyebrow">
                    {selected.value.ganzhi}
                    {" · "}
                    {readingIdentity.value}
                    <Show
                      when={
                        natalMetadata.value?.fields.bodyFlags.status ===
                          "ready" && selected.value.isBody
                      }
                    >
                      <span>{" · 身宫"}</span>
                    </Show>
                  </p>
                  <h3>{reading.value.theme.title}</h3>
                </header>
                <section aria-label="所选宫的三方四正" class="zp-related-focus">
                  <h4>{"三方四正"}</h4>
                  <p>
                    {selectedTrineLabel.value}
                    {"。点击可切换宫位细读。"}
                  </p>
                  <div class="zp-related">
                    <For each={related.value}>
                      {(b, i) => (
                        <button
                          type="button"
                          onClick={() => {
                            selectedBranch.value = b;
                          }}
                        >
                          <small>{i() === 2 ? "对宫" : "三合"}</small>
                          {
                            palaceIdentity(
                              palaces.value.find((p) => p.branchIndex === b),
                            ).context
                          }
                          {" · "}
                          {
                            palaces.value.find((p) => p.branchIndex === b)
                              ?.ganzhi
                          }
                        </button>
                      )}
                    </For>
                  </div>
                </section>
                <Show when={boardReadingReturn.value}>
                  <button
                    type="button"
                    class="zp-period-return"
                    onClick={returnToBoardNavigation}
                  >
                    {boardReadingReturn.value.returnLabel}
                  </button>
                </Show>
                <Show when={natalPairReturn.value}>
                  <button
                    type="button"
                    class="zp-period-return"
                    onClick={returnToNatalPair}
                  >
                    {"返回双候选对照"}
                  </button>
                </Show>
                <Show when={topicPalaceReturn.value}>
                  <button
                    type="button"
                    class="zp-period-return"
                    onClick={returnToTopicPalace}
                  >
                    {topicPalaceReturn.value.returnLabel ||
                      "返回" +
                        topicPalaceReturn.value.topicName +
                        " · " +
                        topicPalaceReturn.value.palaceName +
                        "入口"}
                  </button>
                </Show>
                <ZiweiMigrationOriginContext
                  context={migrationOriginContext.value}
                  onLocateStar={locateMigrationOriginBasis}
                />
                <ZiweiLayerPalaceContext
                  context={layerPalaceContext.value}
                  boardLayerName={scopeLabels.value[scope.value]}
                />
                <ZiweiLayerStarContext
                  context={layerStarContext.value}
                  boardLayerName={scopeLabels.value[scope.value]}
                  onLocateStar={locateLayerStarBasis}
                />
                <Show when={activePeriod.value}>
                  <p class="zp-note">
                    {scopeLabels.value[scope.value]}
                    {"宫名与连线沿用当前运限。星曜象意按本命"}
                    {selected.value.name}
                    {"原位展开。"}
                  </p>
                </Show>
                <p class="zp-lead">{reading.value.facts}</p>
                <p>{reading.value.theme.intro}</p>
                <Show
                  when={lifeDetail.value.pair}
                  fallback={<p>{reading.value.readingAngle}</p>}
                >
                  <p>{lifeDetail.value.pair}</p>
                </Show>
                <div class="zp-application">
                  <h4>
                    {lifeDetail.value.check.subject}
                    {" · 现实核对"}
                  </h4>
                  <p>{lifeDetail.value.check.observe}</p>
                  <p class="zp-note">{lifeDetail.value.check.alternative}</p>
                </div>
                <div class="zp-star-readings">
                  <For each={lifeDetail.value.stars}>
                    {(s) => (
                      <article
                        data-reading-star={s.name}
                        data-reading-kind="major"
                        tabindex="-1"
                        aria-label={s.name + "的本命象意与状态"}
                        class={{
                          "zp-origin-star":
                            migrationOriginContext.value?.star === s.name ||
                            isLayerStar(s.name, "major"),
                          "zp-lookup-star": isLookupStar(s.name, "major"),
                        }}
                      >
                        <Show
                          when={migrationOriginContext.value?.star === s.name}
                        >
                          <small class="zp-origin-marker">
                            {"本次核对原星"}
                          </small>
                        </Show>
                        <Show when={isLayerStar(s.name, "major")}>
                          <small class="zp-origin-marker">
                            {"本次时间四化原星"}
                          </small>
                        </Show>
                        <h4>
                          {s.name}
                          <small>{s.tag}</small>
                        </h4>
                        <p>{s.text}</p>
                        <Show when={s.example}>
                          <p class="zp-reading-example">{s.example}</p>
                        </Show>
                        <Show when={s.brightnessReading}>
                          <p>
                            <strong>{s.brightness}</strong>
                            {" · "}
                            {s.brightnessReading}
                          </p>
                        </Show>
                        <Show when={s.frictionReading}>
                          <p>{s.frictionReading}</p>
                        </Show>
                        <ZiweiStarNoteBasis note={s} />
                        <Show when={isLayerStar(s.name, "major")}>
                          <button
                            type="button"
                            class="zp-period-return"
                            onClick={returnToTopicPalace}
                          >
                            {topicPalaceReturn.value.returnLabel}
                          </button>
                        </Show>
                        <Show when={isLookupStar(s.name, "major")}>
                          <button
                            type="button"
                            class="zp-period-return"
                            onClick={returnToStarLookup}
                          >
                            {"返回查星结果 · "}
                            {s.name}
                          </button>
                        </Show>
                        <Show
                          when={migrationOriginContext.value?.star === s.name}
                        >
                          <button
                            type="button"
                            class="zp-period-return"
                            onClick={returnToMigrationOriginContext}
                          >
                            {"返回本次原位核对"}
                          </button>
                        </Show>
                      </article>
                    )}
                  </For>
                </div>
                <section aria-label="所选宫的四化" class="zp-reading-four">
                  <h4>{"这一宫的四化"}</h4>
                  <Show when={!lifeDetail.value.changes.length}>
                    <p>
                      {
                        "本宫没有标出生年禄、权、科、忌。若三方有关联，展开相应宫位可逐一核对。"
                      }
                    </p>
                  </Show>
                  <For each={lifeDetail.value.changes}>
                    {(s) => <p>{s.transformationReading}</p>}
                  </For>
                  <Show when={activePeriod.value}>
                    <Group>
                      <p class="zp-note">
                        {scopeLabels.value[scope.value]}
                        {"四化按当前运限另列。"}
                      </p>
                      <Show
                        when={
                          !transformations.value.some(
                            (t) => t.branch === selected.value.branch,
                          )
                        }
                      >
                        <p>{"本宫没有当前运限的四化落点。"}</p>
                      </Show>
                      <For
                        each={transformations.value.filter(
                          (t) => t.branch === selected.value.branch,
                        )}
                      >
                        {(t) => (
                          <p>
                            {scopeLabels.value[scope.value]}
                            {" · "}
                            {ziweiTransformationReading(
                              t.star,
                              t.kind,
                              displayedName(selected.value),
                            )}
                          </p>
                        )}
                      </For>
                    </Group>
                  </Show>
                </section>
                <p>{reading.value.combinationNote}</p>
                <Show when={!selected.value.majorStars.length}>
                  <ZiweiEmptyPalaceReading
                    chart={chart.value}
                    branchIndex={selectedBranch.value}
                  />
                </Show>
                <Show when={selected.value.supportStars.length}>
                  <details open={lifeDetail.value.friction.length > 0}>
                    <summary>{"同宫辅星与煞曜"}</summary>
                    <div class="zp-star-readings">
                      <For each={lifeDetail.value.supports}>
                        {(s) => (
                          <article
                            data-reading-star={s.name}
                            data-reading-kind="support"
                            tabindex="-1"
                            aria-label={s.name + "的本命象意与状态"}
                            class={{
                              "zp-origin-star":
                                migrationOriginContext.value?.star === s.name ||
                                isLayerStar(s.name, "support"),
                              "zp-lookup-star": isLookupStar(s.name, "support"),
                            }}
                          >
                            <Show
                              when={
                                migrationOriginContext.value?.star === s.name
                              }
                            >
                              <small class="zp-origin-marker">
                                {"本次核对原星"}
                              </small>
                            </Show>
                            <Show when={isLayerStar(s.name, "support")}>
                              <small class="zp-origin-marker">
                                {"本次时间四化原星"}
                              </small>
                            </Show>
                            <h4>
                              {s.name}
                              <small>
                                {
                                  selected.value.supportStars.find(
                                    (x) => x.name === s.name,
                                  )?.brightness
                                }
                              </small>
                            </h4>
                            <p>{s.text}</p>
                            <Show when={s.example}>
                              <p class="zp-reading-example">{s.example}</p>
                            </Show>
                            <Show when={s.brightnessReading}>
                              <p>
                                <strong>{s.brightness}</strong>
                                {" · "}
                                {s.brightnessReading}
                              </p>
                            </Show>
                            <Show when={s.frictionReading}>
                              <p>{s.frictionReading}</p>
                            </Show>
                            <ZiweiStarNoteBasis note={s} />
                            <Show when={isLayerStar(s.name, "support")}>
                              <button
                                type="button"
                                class="zp-period-return"
                                onClick={returnToTopicPalace}
                              >
                                {topicPalaceReturn.value.returnLabel}
                              </button>
                            </Show>
                            <Show when={isLookupStar(s.name, "support")}>
                              <button
                                type="button"
                                class="zp-period-return"
                                onClick={returnToStarLookup}
                              >
                                {"返回查星结果 · "}
                                {s.name}
                              </button>
                            </Show>
                            <Show
                              when={
                                migrationOriginContext.value?.star === s.name
                              }
                            >
                              <button
                                type="button"
                                class="zp-period-return"
                                onClick={returnToMigrationOriginContext}
                              >
                                {"返回本次原位核对"}
                              </button>
                            </Show>
                          </article>
                        )}
                      </For>
                    </div>
                  </details>
                </Show>
                <details class="zp-reading-sources">
                  <summary>{"展开文献依据与组合条件"}</summary>
                  <ZiweiStructureReading
                    chart={chart.value}
                    branchIndex={selectedBranch.value}
                  />
                  <ZiweiSourceBorrowing
                    chart={chart.value}
                    branchIndex={selectedBranch.value}
                  />
                  <ZiweiSourcePairs
                    chart={chart.value}
                    branchIndex={selectedBranch.value}
                  />
                  <ZiweiSourceFlanking
                    chart={chart.value}
                    branchIndex={selectedBranch.value}
                  />
                  <ZiweiSourceRelationshipPairs
                    chart={chart.value}
                    branchIndex={selectedBranch.value}
                  />
                </details>
                <details
                  ref={nodeRef(cycleDetailsElement)}
                  open={cycleDetailsOpen.value}
                  onToggle={toggleCycleDetails}
                >
                  <summary>{"杂曜、神煞与小限"}</summary>
                  <p>
                    {
                      "杂曜按本命软件清单逐项列出；本栏未登记各星专属象意，不由星名推断事件。"
                    }
                  </p>
                  <Show
                    when={selected.value.adjectiveStars.length}
                    fallback={<p>{"本宫无已排杂曜。"}</p>}
                  >
                    <ul class="zp-adjective-list">
                      <For each={selected.value.adjectiveStars}>
                        {(s, i) => (
                          <li
                            data-reading-star={s.name}
                            data-reading-kind="adjective"
                            tabindex="-1"
                            class={{
                              "zp-lookup-star": isLookupStar(
                                s.name,
                                "adjective",
                              ),
                            }}
                          >
                            <span>
                              {s.name}
                              {" · 本命"}
                              {selected.value.name}
                              {"（"}
                              {selected.value.ganzhi}
                              {"）"}
                            </span>
                            <Show when={isLookupStar(s.name, "adjective")}>
                              <button
                                type="button"
                                class="zp-period-return"
                                onClick={returnToStarLookup}
                              >
                                {"返回查星结果 · "}
                                {s.name}
                              </button>
                            </Show>
                          </li>
                        )}
                      </For>
                    </ul>
                  </Show>
                  <p
                    data-cycle-field="changsheng12"
                    tabindex="-1"
                    class={[
                      "zp-cycle-entry",
                      {
                        "is-located": locatedCycle.value === "changsheng12",
                      },
                    ]}
                  >
                    {"长生十二神（软件清单）："}
                    {selected.value.changsheng12 || "本项资料待核"}
                    <Show
                      when={
                        starReadingContext.value?.target.field ===
                        "changsheng12"
                      }
                    >
                      <button
                        type="button"
                        class="zp-period-return"
                        onClick={returnToStarLookup}
                      >
                        {"返回查星结果 · "}
                        {starReadingContext.value.target.name}
                      </button>
                    </Show>
                  </p>
                  <p
                    data-cycle-field="boshi12"
                    tabindex="-1"
                    class={[
                      "zp-cycle-entry",
                      {
                        "is-located": locatedCycle.value === "boshi12",
                      },
                    ]}
                  >
                    {"博士十二神（软件清单）："}
                    {selected.value.boshi12 || "本项资料待核"}
                    <Show
                      when={
                        starReadingContext.value?.target.field === "boshi12"
                      }
                    >
                      <button
                        type="button"
                        class="zp-period-return"
                        onClick={returnToStarLookup}
                      >
                        {"返回查星结果 · "}
                        {starReadingContext.value.target.name}
                      </button>
                    </Show>
                  </p>
                  <p
                    data-cycle-field="jiangqian12"
                    tabindex="-1"
                    class={[
                      "zp-cycle-entry",
                      {
                        "is-located": locatedCycle.value === "jiangqian12",
                      },
                    ]}
                  >
                    {"将前（软件清单）："}
                    {selected.value.jiangqian12 || "本项资料待核"}
                    <Show
                      when={
                        starReadingContext.value?.target.field === "jiangqian12"
                      }
                    >
                      <button
                        type="button"
                        class="zp-period-return"
                        onClick={returnToStarLookup}
                      >
                        {"返回查星结果 · "}
                        {starReadingContext.value.target.name}
                      </button>
                    </Show>
                  </p>
                  <p
                    data-cycle-field="suiqian12"
                    tabindex="-1"
                    class={[
                      "zp-cycle-entry",
                      {
                        "is-located": locatedCycle.value === "suiqian12",
                      },
                    ]}
                  >
                    {"岁前（软件清单）："}
                    {selected.value.suiqian12 || "本项资料待核"}
                    <Show
                      when={
                        starReadingContext.value?.target.field === "suiqian12"
                      }
                    >
                      <button
                        type="button"
                        class="zp-period-return"
                        onClick={returnToStarLookup}
                      >
                        {"返回查星结果 · "}
                        {starReadingContext.value.target.name}
                      </button>
                    </Show>
                  </p>
                  <p>
                    {"小限虚岁："}
                    {selected.value.ages.join("、")}
                    {"。"}
                  </p>
                </details>
                <p class="zp-note">
                  {
                    "本段为传统基础象意。组合取舍、具体事件和现实结果需要额外依据；不把单星说明相加成个人定论。"
                  }
                </p>
              </section>
            </Show>
            <Show when={tab.value === "flight" && selected.value}>
              <section class="zp-detail">
                <header>
                  <p class="zp-eyebrow">
                    {"本命"}
                    {selected.value.name}
                    {" · "}
                    {selected.value.heavenlyStem}
                    {"干"}
                  </p>
                  <h3>{"从一宫，看四化去向。"}</h3>
                </header>
                <p>
                  {
                    "点击任一宫，查看该本命宫天干所引出的四化。与生年四化、运限四化分别展示。"
                  }
                </p>
                <div class="zp-flights">
                  <For each={flights.value}>
                    {(f) => (
                      <button
                        type="button"
                        onClick={() => {
                          selectedBranch.value = f.toBranchIndex;
                        }}
                      >
                        <b class={"mut-" + f.kind}>
                          {"化"}
                          {f.kind}
                        </b>
                        <span>
                          {f.from}
                          {" · "}
                          {f.fromBranch}
                          <small>{f.star}</small>
                        </span>
                        <span aria-hidden="true" class="zp-flight-line" />
                        <strong>
                          {f.to}
                          {" · "}
                          {f.toBranch}
                          <small>{f.self ? "同宫自化" : "飞入目标宫"}</small>
                        </strong>
                      </button>
                    )}
                  </For>
                </div>
                <p class="zp-note">
                  {
                    "这里计算宫干四化的星曜与落宫，不将单条飞化路径直接解释成晋升、婚期或他人的动机。"
                  }
                </p>
                <ZiweiLazyPanel
                  kind="flight"
                  label="宫干飞化依据"
                  candidate={candidate.value}
                  branchIndex={selectedBranch.value}
                />
              </section>
            </Show>
            <Show when={tab.value === "topic" && candidate.value}>
              <section ref={nodeRef(topicContentElement)} class="zp-detail">
                <header>
                  <p class="zp-eyebrow">{"围绕你的问题"}</p>
                  <h3>{"选择主题，核对具体问题"}</h3>
                </header>
                <div role="group" aria-label="主题选择" class="zp-topic-picker">
                  <For each={PROFESSIONAL_TOPICS}>
                    {(t) => (
                      <button
                        type="button"
                        aria-pressed={topic.value === t.id ? "true" : "false"}
                        onClick={() => {
                          topic.value = t.id;
                        }}
                      >
                        {t.name}
                      </button>
                    )}
                  </For>
                </div>
                <div class="zp-question">
                  <label>
                    {"想问的问题"}
                    <textarea
                      value={question.value}
                      rows="2"
                      placeholder={activeTopic.value.prompt}
                      onInput={($event) => {
                        question.value = $event.currentTarget.value;
                      }}
                    />
                  </label>
                  <label>
                    {"这次要看什么"}
                    <select
                      ref={selectValue(() => task.value)}
                      onChange={($event) => {
                        task.value = $event.currentTarget.value;
                      }}
                    >
                      <option value="structure">{"传统结构解释"}</option>
                      <option value="event">{"具体事件与时间"}</option>
                      <option value="decision">{"现实选择比较"}</option>
                      <option value="review">{"排盘差异复查"}</option>
                      <option value="explanation-review">
                        {"上次解释复查"}
                      </option>
                    </select>
                  </label>
                  <label>
                    {"提问参考日期"}
                    <input
                      value={questionReferenceDate.value}
                      type="date"
                      min="1950-01-01"
                      max="2099-12-31"
                      onInput={($event) => {
                        questionReferenceDate.value =
                          $event.currentTarget.value;
                      }}
                    />
                    <small>
                      {
                        "今年、明年及本月、下个月按此日期解释，不随运限浏览改变。"
                      }
                    </small>
                  </label>
                  <Show
                    when={
                      task.value === "event" ||
                      questionIntent.value.needsEventDefinition ||
                      criterion.value.trim()
                    }
                  >
                    <label>
                      {"期限与什么结果算发生"}
                      <textarea
                        value={criterion.value}
                        rows="2"
                        placeholder={criterionPlaceholder.value}
                        onInput={($event) => {
                          criterion.value = $event.currentTarget.value;
                        }}
                      />
                    </label>
                  </Show>
                  <Show
                    when={
                      task.value === "decision" ||
                      questionIntent.value.realDecision ||
                      realContext.value.trim()
                    }
                  >
                    <label>
                      {"现实选项、成本与约束"}
                      <textarea
                        value={realContext.value}
                        rows="2"
                        placeholder="列出已有条件，便于与传统解释分别考虑。"
                        onInput={($event) => {
                          realContext.value = $event.currentTarget.value;
                        }}
                      />
                    </label>
                  </Show>
                </div>
                <ZiweiLazyPanel
                  kind="topic"
                  label="主题解读"
                  candidate={candidate.value}
                  packet={packet.value}
                  periods={periods.value}
                  date={periodDate.value}
                  timeIndex={Number(periodTime.value)}
                  topic={topic.value}
                  interpretation={questionIntent.value}
                  question={question.value}
                  task={task.value}
                  criterion={criterion.value}
                  realContext={realContext.value}
                  referenceDate={questionReferenceDate.value}
                  decisionContextReady={decisionContextReady.value}
                  layerPalaceReturn={layerPalaceRestore.value}
                  onVerify={openVerification}
                  onSetBackgroundRole={setBackgroundRole}
                  onSelectDate={selectTiming}
                  onSelectTopic={($event) => {
                    topic.value = $event;
                  }}
                  onContextReady={($event) => {
                    decisionContextReady.value = $event;
                  }}
                  onOpenPalace={openTopicPalace}
                  onOpenMigrationPalace={openMigrationPalace}
                  onOpenLayerPalace={openLayerPalace}
                  onOpenLayerStar={openLayerStar}
                  onReady={topicPanelReady}
                />
              </section>
            </Show>
            <Show when={tab.value === "verify"}>
              <ZiweiLazyPanel
                kind="verify"
                label="前瞻检验"
                candidate={candidate.value}
                candidateCount={packet.value.candidates.length}
                demo={isDemo.value}
                incomplete={Boolean(
                  packet.value.invalidSamples ||
                  packet.value.unavailableCandidates?.length,
                )}
                topic={topic.value}
                records={register.value}
                requestedEvents={questionIntent.value.requestedEvents}
                onUpdateRecords={($event) => {
                  register.value = $event;
                }}
              />
            </Show>
            <Show when={tab.value === "compare"}>
              <section class="zp-detail">
                <header>
                  <p class="zp-eyebrow">{"同一出生资料 · 分别计算"}</p>
                  <h3>{"每一处差异，都有来处。"}</h3>
                </header>
                <ZiweiLazyPanel
                  kind="compare"
                  label="口径复查"
                  candidate={candidate.value}
                  packet={packet.value}
                  interpretation={questionIntent.value}
                  topicId={topic.value}
                  date={periodDate.value}
                  timeIndex={Number(periodTime.value)}
                  onSelectTopic={($event) => {
                    topic.value = $event;
                  }}
                />
              </section>
            </Show>
            <details class="zp-chart-advanced">
              <summary>{"校正明细与候选盘复查"}</summary>
              <details class="zp-correction">
                <summary>
                  {"时间校正明细 "}
                  <span>{candidate.value.time.hour}</span>
                </summary>
                <Show when={birthCalendar.value?.status === "held"}>
                  <p class="zp-note">
                    {"农历原输入待核："}
                    {birthCalendar.value.reason}
                  </p>
                </Show>
                <dl>
                  <Show when={birthCalendar.value?.status === "ready"}>
                    <div>
                      <dt>{"原输入农历日期与钟表时间"}</dt>
                      <dd>{birthCalendar.value.inputLabel}</dd>
                    </div>
                  </Show>
                  <div>
                    <dt>
                      {birthCalendar.value?.status === "ready"
                        ? "折合公历钟表记录"
                        : "原始钟表记录"}
                    </dt>
                    <dd>
                      {fmt(candidate.value.recordRangeStart)}
                      <Show
                        when={
                          candidate.value.recordRangeStart !==
                          candidate.value.recordRangeEnd
                        }
                      >
                        <Group>
                          {" 至 "}
                          {fmt(candidate.value.recordRangeEnd)}
                        </Group>
                      </Show>
                    </dd>
                  </div>
                  <div>
                    <dt>{"记录时区与偏移"}</dt>
                    <dd>
                      {packet.value.civil.timeZone}
                      {" · UTC"}
                      {candidate.value.time.recordOffset}
                    </dd>
                  </div>
                  <div>
                    <dt>{"北京时间"}</dt>
                    <dd>{fmt(candidate.value.time.standardTime)}</dd>
                  </div>
                  <Show when={candidate.value.time.localTime}>
                    <div>
                      <dt>{"出生地钟表时间"}</dt>
                      <dd>{fmt(candidate.value.time.localTime)}</dd>
                    </div>
                  </Show>
                  <Show when={candidate.value.time.solar}>
                    <Group>
                      <div>
                        <dt>{"经度校正（相对东经120°）"}</dt>
                        <dd>
                          {minutes(
                            candidate.value.time.solar
                              .longitudeCorrectionMinutes,
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>{"当日均时差"}</dt>
                        <dd>
                          {minutes(
                            candidate.value.time.solar.equationOfTimeMinutes,
                          )}
                        </dd>
                      </div>
                      <div>
                        <dt>{"地方平太阳时"}</dt>
                        <dd>{fmt(candidate.value.time.solar.meanSolarTime)}</dd>
                      </div>
                      <div>
                        <dt>{"真太阳时"}</dt>
                        <dd>{fmt(candidate.value.time.solar.trueSolarTime)}</dd>
                      </div>
                    </Group>
                  </Show>
                  <div class="zp-adopted">
                    <dt>{"本盘采用时间"}</dt>
                    <dd>
                      {fmt(candidate.value.time.calculationTime)}
                      {" · "}
                      {candidate.value.time.hour}
                    </dd>
                  </div>
                  <Show when={birthCalendar.value?.status === "ready"}>
                    <div>
                      <dt>{"软件采用的农历日期"}</dt>
                      <dd>{metadataValue(candidate.value, "lunarDate")}</dd>
                    </div>
                  </Show>
                </dl>
                <Show when={birthCalendar.value?.status === "ready"}>
                  <p class="zp-note">
                    {
                      "农历先折合公历钟表记录，再进行时区与太阳时校正；校正和换日可能改变本盘采用的农历日期。闰月安星按本次所选口径另行处理。"
                    }
                  </p>
                </Show>
                <p class="zp-note">
                  {
                    "太阳时按出生经度与当日均时差换算；显示到秒便于核对，不表示出生记录或地区代表坐标具有秒级精度。先校正时间，再应用所选换日、闰月和年界规则。"
                  }
                </p>
              </details>
              <ZiweiNatalMetadataReview review={natalMetadata.value} />
              <ZiweiLeapMonthBasis candidate={candidate.value} />
              <ZiweiRangeCoverage packet={packet.value} />
              <Show when={packet.value?.invalidSamples}>
                <p role="status" class="zp-message">
                  {"所填时间范围中有 "}
                  {packet.value.invalidSamples}
                  {
                    " 个采样点没有对应的真实钟表时刻，未将它们排盘。请核实原始记录；其余候选不代表出生时刻已经确认。"
                  }
                </p>
              </Show>
            </details>
          </Group>
        </Show>
        <Show when={packet.value?.candidates.length > 1}>
          <ZiweiNatalPairComparison
            packet={packet.value}
            allowOpen={true}
            onOpenPalace={openNatalPairPalace}
            onClearReturn={clearNatalPairReturn}
          />
        </Show>
        <p class="zp-privacy">
          {
            "出生资料与问题只在当前页面内使用。刷新或离开后不保留；不建立命例档案，不评分。"
          }
        </p>
      </section>
    </>
  );
}
