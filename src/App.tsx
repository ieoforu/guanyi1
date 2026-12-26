import type { ReviewSeed, Draft, Source } from "./practice.ts";
import { stories } from "./data/lifeStories";
import type { ReadingKind, ReadingTimes } from "./journal";
import { visitHistory } from "./visitHistory";
import {
  perspectives,
  isSubject,
  examples,
  reviseQuestion,
  qimenVisit,
  type Visit,
  type Viewpoint,
} from "./perspectives";
import Perspectives from "./components/Perspectives";
import { sx } from "./App.stylex";
import { Group, asyncPage, transitionText } from "./ui";
import {
  For,
  Show,
  createSignal,
  onSettled,
  flush,
  createEffect,
} from "solid-js";

import {
  BookOpen,
  Compass,
  Bookmark,
  ArrowUpRight,
  ArrowRight,
  Menu,
  X,
  ExternalLink,
  CheckCircle2,
} from "./icons";
import Landing from "./components/Landing";
import XuEntrance from "./components/XuEntrance.tsx";
import QimenRouteState from "./components/QimenRouteState.tsx";
import { mergeStudyBackup } from "./studyBackup.js";
import NavSigil from "./components/NavSigil.tsx";
import AccessMark from "./components/AccessMark.tsx";
import {
  account,
  closePanel,
  openPanel,
  panel,
  restoreSession,
  stopSessionRestore,
} from "./privateAccess.js";
import {
  animatePage,
  refreshMotion,
  startMotion,
  scrollTo as glideTo,
} from "./motion";
import { hexagrams } from "./engine";
import "./App.css";
const OriginJourney = asyncPage(
  () => import("./components/OriginJourney"),
  (status) => <QimenRouteState name="观易图卷" error={status.error} />,
);
const MethodGuide = asyncPage(() => import("./components/MethodGuide.tsx"));
const PracticeDialog = asyncPage(
  () => import("./components/PracticeDialog.tsx"),
);
const Casebook = asyncPage(() => import("./components/Casebook.tsx"));
const Journal = asyncPage(
  () => import("./components/Journal"),
  (status) => <QimenRouteState name="我的观易" error={status.error} />,
);
const YiReading = asyncPage(
  () => import("./components/YiReading.tsx"),
  (status) => <QimenRouteState name="易经" error={status.error} />,
);
const ZiweiPage = asyncPage(
  () => import("./components/ZiweiWorkbench.tsx"),
  (status) => <QimenRouteState name="紫微斗数" error={status.error} />,
);
const QimenPage = asyncPage(
  () => import("./components/QimenWorkbench.tsx"),
  (status) => <QimenRouteState error={status.error} />,
);
const PrivateDesk = asyncPage(() => import("./components/PrivateDesk.tsx"));

export default function App() {
  const readLocal = <T,>(key: string, fallback: T): T => {
    try {
      const value = JSON.parse(localStorage.getItem("guanyi." + key));
      if (Array.isArray(fallback))
        return Array.isArray(value) ? (value as T) : fallback;
      return value && typeof value === "object" && !Array.isArray(value)
        ? value
        : fallback;
    } catch {
      return fallback;
    }
  };
  const writeLocal = (key, value) => {
    try {
      localStorage.setItem("guanyi." + key, JSON.stringify(value));
    } catch {
      setToast("浏览器未能保存，请导出备份。");
    }
  };
  const [draft, setDraft] = createSignal<Draft | null>(null);
  const [reviewRevision, bumpReviews] = createSignal(0);
  const rememberFrom = (source: Source) => (entry: ReviewSeed) =>
    setDraft({ ...entry, source });
  const historyContext = visitHistory();
  const [visit, setVisit] = createSignal<Visit>(historyContext.current());
  const navigation = [
    {
      key: "home",
      label: "观易",
      icon: Compass,
      sub: "太极生化 · 万象初生",
    },
    {
      key: "library",
      label: "易经",
      icon: BookOpen,
      sub: "太极生化 · 六十四卦",
    },
    {
      key: "ziwei",
      label: "紫微斗数",
      icon: Compass,
      sub: "星曜为象 · 十二宫观人生",
    },
    {
      key: "qimen",
      label: "奇门遁甲",
      icon: Compass,
      sub: "九宫为盘 · 时空为局",
    },
    {
      key: "notebook",
      label: "我的观易",
      icon: BookOpen,
      sub: "问事回看 · 命盘与札记",
    },
  ];
  const shortLabels = {
    home: "首页",
    library: "易经",
    qimen: "奇门",
    ziwei: "紫微",
    notebook: "我的",
  };
  function readRoute() {
    const [key, id] = location.hash.replace("#/", "").split("/");
    const desk = isInviteEntry() || key === "desk";
    const hex =
      key === "hex" && !desk
        ? (hexagrams.find((h) => h.number === Number(id)) ?? null)
        : null;
    const page = desk
      ? "ziwei"
      : hex
        ? "library"
        : key === "divination"
          ? "qimen"
          : navigation.some((n) => n.key === key) ||
              key === "explore" ||
              key === "notebook" ||
              key === "cases" ||
              key === "sources"
            ? key
            : "home";
    return { key, page, hex, desk };
  }
  const route = readRoute();
  const [view, setView] = createSignal(route.page),
    [selected, setSelected] = createSignal(route.hex),
    [mobileMenu, setMobileMenu] = createSignal(false),
    [query, setQuery] = createSignal(""),
    [trigram, setTrigram] = createSignal("all"),
    [onlySaved, setOnlySaved] = createSignal(false),
    [order, setOrder] = createSignal("wen"),
    [detailTab, setDetailTab] = createSignal("study"),
    [saved, setSaved] = createSignal(readLocal<number[]>("saved", [])),
    [learned, setLearned] = createSignal(readLocal<number[]>("learned", [])),
    [notes, setNotes] = createSignal(
      readLocal<Record<number, string>>("notes", {}),
    ),
    [records, setRecords] = createSignal(
      readLocal("records", []).filter((r) => r?.method !== "liuyao"),
    ),
    [toast, setToast] = createSignal("");
  const [times, setTimes] = createSignal(
    readLocal<ReadingTimes>("study.times", {}),
  );
  function markTime(kind: ReadingKind, id: number, keep: boolean) {
    setTimes((prev) => {
      const next = { ...prev },
        key = kind + "." + id;
      if (keep) next[key] = Date.now();
      else delete next[key];
      return next;
    });
  }
  const note = () => notes()[selected()?.number] || "";
  function updateNote(text: string) {
    const id = selected()?.number;
    if (id) {
      setNotes((prev) => ({ ...prev, [id]: text }));
      markTime("notes", id, !!text.trim());
    }
  }
  createEffect(toast, (message) => {
    if (!message) return;
    const timer = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(timer);
  });
  for (const [key, read] of Object.entries({
    saved,
    learned,
    notes,
    "study.times": times,
    records,
  })) {
    createEffect(read as () => unknown, (value) => writeLocal(key, value), {
      defer: true,
    });
  }
  function transitionView(update: () => void) {
    if (
      !document.startViewTransition ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      update();
      return Promise.resolve();
    }
    const transition = document.startViewTransition(() => {
      update();
      // The browser captures its new snapshot before this callback returns.
      flush();
    });
    // Resizing/rotating a phone can legitimately skip the visual transition.
    // Keep the committed navigation, and consume that expected ready rejection.
    transition.ready.catch(() => {});
    return transition.updateCallbackDone;
  }
  let sessionReady: Promise<void>;
  function isInviteEntry() {
    return location.pathname === "/invite.html";
  }
  function leaveInvite() {
    history.replaceState(history.state, "", "/#/ziwei");
    document.title = "观易";
  }
  // Preserve the invitation URL when reloading or opening in the system browser.
  createEffect(
    () => [panel(), account()],
    ([active, user]) => {
      if (isInviteEntry() && (!active || user)) leaveInvite();
    },
    { defer: true },
  );
  function syncRoute() {
    const { key, page, hex, desk } = readRoute();
    setDraft(null);
    // Native Back can run before the previous chapters are back in the DOM.
    // The atlas owns its own chapter anchors.
    if ((view() !== page || selected() !== hex) && page !== "explore") {
      const position = history.state?.gyScroll;
      onSettled(() =>
        glideTo(Number.isFinite(position) ? position : 0, { immediate: true }),
      );
    }
    setVisit(() => historyContext.current());
    setSelected(hex);
    setView(page);
    setMobileMenu(false);
    const invite = isInviteEntry();
    if (desk) {
      sessionReady.then(() => {
        if (invite) {
          if (!account() && !isInviteEntry()) return;
          openPanel(null, !account());
        } else if (location.hash === "#/desk") {
          history.replaceState(history.state, "", "#/ziwei");
          openPanel();
        }
      });
      return;
    }
    if (key === "divination") {
      history.replaceState(null, "", "#/qimen");
      const direct = { workspace: true };
      historyContext.remember(direct);
      setVisit(direct);
    }
  }
  // A direct visit, restored record or reading takes precedence over the introduction.
  function entrance(): Viewpoint | undefined {
    const page = view();
    if (page !== "library" && page !== "qimen" && page !== "ziwei") return;
    const target = visit();
    if (
      selected() ||
      target.subject ||
      target.recordId ||
      target.archive ||
      target.historySaved ||
      target.workspace ||
      isInviteEntry() ||
      location.hash === "#/desk"
    )
      return;
    return page;
  }
  function rememberVisit(next: Visit) {
    setVisit(() => next);
    historyContext.remember(next);
  }
  function followPerspective(to: Viewpoint, next: Visit) {
    if (!next.subject) return;
    if (view() === "qimen" && next.recordId) historyContext.remember(next);
    if (to === "library")
      return openHex(
        hexagrams[perspectives[next.subject].hex - 1],
        "study",
        next,
      );
    return go(to, next);
  }
  function lens(from: Viewpoint, info: Visit) {
    if (!info.subject) return null;
    const h = hexagrams[perspectives[info.subject].hex - 1];
    return (
      <Perspectives
        from={from}
        visit={info}
        hexName={h.fullName}
        onFollow={followPerspective}
      />
    );
  }
  function readingContext() {
    const info = visit();
    return info.subject && selected()?.number === perspectives[info.subject].hex
      ? lens("library", info)
      : null;
  }
  async function go(key: string, next: Visit = {}) {
    await transitionView(() => {
      historyContext.enter("/" + key, next);
      setVisit(() => next);
      setView(key);
      setSelected(null);
      setMobileMenu(false);
    });
    onSettled(() => {
      glideTo(0, { immediate: true });
    });
  }
  async function openHex(
    h: (typeof hexagrams)[number],
    tab = "study",
    next: Visit = {},
  ) {
    await transitionView(() => {
      setSelected(h);
      setDetailTab(tab);
      setView("library");
      historyContext.enter("/hex/" + h.number, next);
      setVisit(() => next);
      setMobileMenu(false);
    });
    onSettled(() => {
      glideTo(0, { immediate: true });
    });
  }

  onSettled(() => {
    sessionReady = restoreSession();
    const stopMotion = startMotion();
    function closeMenu(e: KeyboardEvent) {
      if (e.key === "Escape" && mobileMenu()) {
        setMobileMenu(false);
        document.querySelector<HTMLButtonElement>(".nav-menu-button")?.focus();
      }
    }
    window.addEventListener("keydown", closeMenu);
    window.addEventListener("hashchange", syncRoute);
    syncRoute();
    return () => {
      stopSessionRestore();
      stopMotion?.();
      window.removeEventListener("keydown", closeMenu);
      window.removeEventListener("hashchange", syncRoute);
    };
  });
  createEffect(
    () => [view(), selected()] as const,
    ([page, hex]) => {
      // The landing and atlas own their animated layers and chapter positions.
      if (!["home", "explore", "qimen", "ziwei"].includes(page) || hex)
        animatePage();
      refreshMotion();
    },
    { defer: true },
  );
  createEffect(
    () => [view(), selected()?.fullName] as const,
    ([page, name]) => {
      if (isInviteEntry()) return;
      const title =
        name ||
        navigation.find((item) => item.key === page)?.label ||
        (page === "cases"
          ? "生活案例馆"
          : page === "sources"
            ? "典籍与方法"
            : "观易图卷");
      document.title =
        page === "home" || page === "notebook" || page === "explore"
          ? title
          : title + " · 观易";
    },
  );
  function onWorkbenchReady() {
    animatePage();
    refreshMotion();
  }
  function toggle(id: number) {
    return (values: number[]) =>
      values.includes(id) ? values.filter((n) => n !== id) : [...values, id];
  }
  const nowLabel = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(new Date());
  const today = hexagrams[19];

  function download(name, content, type = "application/json") {
    const url = URL.createObjectURL(
      new Blob([content], {
        type,
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function exportNotes() {
    download(
      "观易-研习备份.json",
      JSON.stringify(
        {
          version: 1,
          exportedAt: new Date().toISOString(),
          times: times(),
          saved: saved(),
          learned: learned(),
          notes: notes(),
          records: records(),
        },
        null,
        2,
      ),
    );
    setToast("研习备份已导出");
  }
  async function importNotes(e) {
    const input = e.currentTarget || e.target;
    try {
      const f = input.files[0];
      if (!f) return;
      if (f.size > 5000000) throw new Error("备份文件过大");
      const data = JSON.parse(await f.text());
      const merged = mergeStudyBackup(
        {
          times: times(),
          saved: saved(),
          learned: learned(),
          notes: notes(),
          records: records(),
        },
        data,
      );
      setSaved(merged.saved);
      setLearned(merged.learned);
      setNotes(merged.notes);
      setTimes(merged.times);
      setRecords(merged.records);
      setToast("备份已合并到当前研习记录");
    } catch (err) {
      setToast(err.message);
    } finally {
      input.value = "";
    }
  }

  return (
    <>
      <div
        data-s-app=""
        data-area={view()}
        data-lenis-prevent={
          view() === "home" || view() === "explore" ? "" : null
        }
        class={[
          "app-shell",
          {
            "is-atlas": view() === "explore",
            "is-landing": view() === "home",
          },
        ]}
      >
        <Show when={draft()} keyed>
          {(d) => (
            <PracticeDialog
              draft={d}
              onClose={() => setDraft(null)}
              onSaved={() => {
                setDraft(null);
                bumpReviews((n) => n + 1);
                setToast("已存到本机，可在「我的观易 → 复盘」查看。");
              }}
            />
          )}
        </Show>
        <Show when={panel()}>
          <PrivateDesk
            chart={panel().chart}
            initialRegistration={panel().registering}
            onClose={closePanel}
          />
        </Show>
        <Show when={view() !== "explore"}>
          <header data-s-app="" class="global-nav">
            <div data-s-app="" class="global-nav-inner">
              <AccessMark
                onHome={() => {
                  go("home");
                }}
              >
                <strong>观易</strong>
              </AccessMark>
              <nav
                data-s-app=""
                aria-label="主要导航"
                class="desktop-navigation"
              >
                <For each={navigation}>
                  {(n) => (
                    <a
                      data-s-app=""
                      aria-current={view() === n.key ? "page" : undefined}
                      href={"#/" + n.key}
                      class={{
                        active: view() === n.key,
                      }}
                      onClick={($event) => {
                        $event.preventDefault();
                        {
                          go(n.key);
                        }
                      }}
                    >
                      {n.key === "home" ? "首页" : n.label}
                    </a>
                  )}
                </For>
              </nav>
              <div data-s-app="" class="nav-right">
                <Show when={account()}>
                  <button
                    data-s-app=""
                    type="button"
                    class={["desk-trigger", sx.deskTrigger]}
                    onClick={() => {
                      openPanel();
                    }}
                  >
                    {"工作台"}
                  </button>
                </Show>
                <button
                  data-s-app=""
                  aria-label={mobileMenu() ? "关闭菜单" : "打开菜单"}
                  aria-expanded={mobileMenu() ? "true" : "false"}
                  class="icon-button nav-menu-button"
                  onClick={() => {
                    setMobileMenu((open) => !open);
                  }}
                >
                  <Show when={mobileMenu()} fallback={<Menu size={21} />}>
                    <X size={21} />
                  </Show>
                </button>
              </div>
            </div>
            <Show when={mobileMenu()}>
              <button
                type="button"
                tabindex="-1"
                class="menu-backdrop"
                aria-label="收起菜单"
                onClick={() => setMobileMenu(false)}
              />
              <nav
                data-lenis-prevent=""
                data-s-app=""
                aria-label="手机导航"
                class="mobile-navigation"
              >
                <For each={navigation}>
                  {(n) => (
                    <a
                      data-s-app=""
                      aria-current={view() === n.key ? "page" : undefined}
                      href={"#/" + n.key}
                      onClick={($event) => {
                        $event.preventDefault();
                        {
                          go(n.key);
                        }
                      }}
                    >
                      <NavSigil kind={n.key} />
                      <span data-s-app="">
                        {n.label}
                        <small data-s-app="">{n.sub}</small>
                      </span>
                      <ArrowUpRight size={17} />
                    </a>
                  )}
                </For>
                <div class="menu-extras">
                  <a href="#/explore" onClick={() => setMobileMenu(false)}>
                    五行与八卦
                  </a>
                  <button onClick={() => go("cases")}>案例馆</button>
                  <button onClick={() => go("sources")}>典籍与方法</button>
                </div>
                <span data-s-app="" class="mobile-nav-note">
                  {"观其象 · 玩其辞 · 察其变"}
                </span>
              </nav>
            </Show>
          </header>
        </Show>
        <main data-s-app="">
          <Show when={view() === "sources"}>
            <header data-s-app="" class="topbar">
              <div data-s-app="" class="breadcrumb">
                <span data-s-app="">{"研习手记"}</span>
                <i data-s-app="">{"/"}</i>
                <span data-s-app="">典籍与方法</span>
              </div>
              <div data-s-app="" class="topbar-right">
                <span data-s-app="" class="quiet-date">
                  {nowLabel}
                </span>
                <span data-s-app="" class="edition">
                  {"乙 · 学无止境"}
                </span>
                <button
                  data-s-app=""
                  aria-label="打开我的收藏"
                  class="icon-button"
                  onClick={() => {
                    go("notebook");
                  }}
                >
                  <Bookmark size={17} />
                </button>
              </div>
            </header>
          </Show>
          <Show when={view() === "home"}>
            <Landing onNavigate={go} />
          </Show>
          <Show when={entrance()} keyed>
            {(page) => (
              <XuEntrance
                page={page}
                onExample={(to, example) => {
                  const story = stories.find((x) => x.id === example);
                  followPerspective(to, {
                    subject: example,
                    example,
                    question: story.lead + story.question,
                  });
                }}
              />
            )}
          </Show>
          <Show when={view() === "explore"}>
            <OriginJourney onNavigate={go} />
          </Show>
          <Show when={view() === "cases"}>
            <Casebook
              selected={visit().caseKey}
              onSelect={(caseKey) => rememberVisit({ caseKey })}
              onFollow={followPerspective}
              onReview={rememberFrom("cases")}
            />
          </Show>
          <Show when={view() === "qimen" && !selected()}>
            <QimenPage
              subject={visit().subject}
              recordId={visit().recordId}
              archive={visit().archive}
              startCase={
                visit().practice ??
                (visit().example ? examples[visit().example] : undefined)
              }
              startOffer={visit().example === "job"}
              question={visit().question}
              onReview={rememberFrom("qimen")}
              renderPerspectives={(topicId, recordId, question, practice) =>
                isSubject(topicId)
                  ? lens(
                      "qimen",
                      qimenVisit(
                        visit(),
                        topicId,
                        recordId,
                        question,
                        practice,
                      ),
                    )
                  : null
              }
              onHome={() => {
                go("home");
              }}
              onReady={onWorkbenchReady}
            />
          </Show>
          <Show when={view() === "ziwei" && !selected()}>
            <ZiweiPage
              onReady={onWorkbenchReady}
              historySaved={visit().historySaved}
              topic={
                visit().ziTopic ??
                (visit().subject
                  ? perspectives[visit().subject].topic
                  : undefined)
              }
              question={visit().question}
              onReview={rememberFrom("ziwei")}
              onQuestion={(question) =>
                rememberVisit(reviseQuestion(visit(), question))
              }
              renderPerspectives={
                visit().subject ? () => lens("ziwei", visit()) : undefined
              }
            />
          </Show>
          <Show when={view() === "library"}>
            <YiReading
              onReview={rememberFrom("library")}
              stepId={
                visit().practice?.stepId ??
                (visit().example ? examples[visit().example].stepId : undefined)
              }
              subject={visit().subject}
              question={visit().question}
              hex={selected()}
              query={query()}
              trigram={trigram()}
              order={order()}
              onlySaved={onlySaved()}
              saved={saved()}
              learned={learned()}
              tab={detailTab()}
              note={note()}
              onQuery={setQuery}
              onTrigram={setTrigram}
              onOrder={setOrder}
              onFilterSaved={setOnlySaved}
              onOpen={openHex}
              onBack={() => go("library", { workspace: true })}
              onNotebook={() => go("notebook")}
              onSave={(id) => {
                markTime("saved", id, !saved().includes(id));
                setSaved(toggle(id));
              }}
              onLearn={(id) => {
                markTime("learned", id, !learned().includes(id));
                setLearned(toggle(id));
              }}
              onTab={setDetailTab}
              onNote={updateNote}
              onExport={exportNotes}
              renderContext={readingContext}
            />
          </Show>
          <Show when={view() === "notebook" && !selected()}>
            <Journal
              onReview={rememberFrom("personal")}
              reviewRevision={reviewRevision()}
              saved={saved()}
              learned={learned()}
              notes={notes()}
              times={times()}
              onExport={exportNotes}
              onImport={importNotes}
              go={go}
              openHex={(id, tab) => openHex(hexagrams[id - 1], tab)}
            />
          </Show>
          <Show when={view() === "sources" && !selected()}>
            <div data-s-app="" class="page sources-page">
              <div data-s-app="" class="page-heading">
                <div data-s-app="" class="eyebrow rust">
                  {"知其所本，亦知其边界"}
                </div>
                <h1 data-s-app="">
                  {"典籍与方法"}
                  <span data-s-app="">{"每一步，都有来处。"}</span>
                </h1>
                <p data-s-app="">
                  {
                    "把古经原文、后世术数和本站编写的学习内容分清，才能认真会通。"
                  }
                </p>
              </div>
              <div data-s-app="" class="sources-layout">
                <section data-s-app="" class="paper-panel source-card">
                  <span data-s-app="" class="source-no">
                    {"01"}
                  </span>
                  <h2 data-s-app="">{"《周易》古经与十翼"}</h2>
                  <p data-s-app="">
                    {
                      " 六十四卦的卦辞、384 条爻辞、大象、小象和彖传，由维基文库各卦页面的公版古文整理；乾坤另含用九、用六和文言。页面保留标点与底本异文差异，必要时请比较其他校本。 "
                    }
                  </p>
                  <p data-s-app="">
                    {
                      " 白话、主题标签、实践建议与爻位说明为本站自编学习札记，是帮助初学者入门的解释，不代表唯一经义。相应、得位、得中等结构也不等于吉凶结论。 "
                    }
                  </p>
                  <a
                    data-s-app=""
                    href="https://zh.wikisource.org/zh-hans/周易"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {"维基文库《周易》 "}
                    <ExternalLink size={14} />
                  </a>
                </section>
                <section data-s-app="" class="paper-panel source-card">
                  <span data-s-app="" class="source-no">
                    {"02"}
                  </span>
                  <h2 data-s-app="">{"八卦取象 · 从三画到重卦"}</h2>
                  <p data-s-app="">
                    {
                      " 乾、兑、离、震、巽、坎、艮、坤由三画组成，既可观察天、泽、火、雷、风、水、山、地，也包含健、悦、丽、动、入、陷、止、顺等卦德。八卦上下相重，形成六十四卦。 "
                    }
                  </p>
                  <p data-s-app="">
                    {
                      " 下卦可视作内在、基础或事情前段，上卦可视作外在、表现或后段；这是阅读结构的入口，不是机械对应。相同卦象放入不同经文与时代语境，也会呈现不同层次。 "
                    }
                  </p>
                  <p data-s-app="">
                    {
                      " 阅读时可依次问：两种自然物象如何相遇？卦名点出了什么矛盾或方向？彖传怎样解释卦辞？大象又把这种结构转化成何种修身与处事之道？ "
                    }
                  </p>
                  <p data-s-app="">
                    {
                      " 爻位从下往上排列：初为开始，二多居内卦之中，三临内外之交，四初入外卦，五居上卦之中，上为发展之极。得位、得中、相应等结构只提供观察线索，不能脱离爻辞直接判定吉凶。 "
                    }
                  </p>
                  <a
                    data-s-app=""
                    href="https://zh.wikisource.org/zh-hans/周易"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {"从《周易》原文开始 "}
                    <ExternalLink size={14} />
                  </a>
                </section>
                <section data-s-app="" class="paper-panel source-card">
                  <span data-s-app="" class="source-no">
                    {"03"}
                  </span>
                  <h2 data-s-app="">{"研习与局例的保存"}</h2>
                  <p data-s-app="">
                    {
                      "笔记、收藏与奇门局例保存在当前浏览器。研习资料可在“我的观易”导出备份；奇门原始报告与追加回访可在“奇门遁甲”导出。"
                    }
                  </p>
                  <p data-s-app="">
                    {
                      "奇门采用固定的时家转盘拆补规则，规则版本、采用原文、排盘核对与各轮进度，在奇门页面逐项列出。"
                    }
                  </p>
                  <button
                    data-s-app=""
                    class="text-button rust"
                    onClick={() => {
                      go("qimen");
                    }}
                  >
                    {"查看奇门遁甲 "}
                    <ArrowRight size={14} />
                  </button>
                </section>
                <section data-s-app="" class="paper-panel source-card">
                  <span data-s-app="" class="source-no">
                    {"04"}
                  </span>
                  <h2 data-s-app="">{"一卦的完整研习次第"}</h2>
                  <p data-s-app="">
                    {
                      " 第一次阅读，先只看卦名、上下卦与卦辞，用一句话写下“这是什么处境”。第二次再读彖传与大象，分辨文本是在解释卦义，还是提出行动方式。 "
                    }
                  </p>
                  <p data-s-app="">
                    {
                      " 第三次逐条阅读爻辞与小象，留意同一主题怎样随位置改变。不要把六条爻辞拼成单一故事，也不要离开具体语句只谈阴阳符号。 "
                    }
                  </p>
                  <p data-s-app="">
                    {
                      " 最后把古经原文、参考讲解与个人联想分栏记录：哪些来自文本，哪些来自解释，哪些能回到现实验证。隔一段时间重读，往往比追求一次性的答案更有所得。 "
                    }
                  </p>
                  <button
                    data-s-app=""
                    class="text-button rust"
                    onClick={() => {
                      openHex(today);
                    }}
                  >
                    {" 从今日共读开始 "}
                    <ArrowRight size={14} />
                  </button>
                </section>
                <MethodGuide go={go} />
              </div>
            </div>
          </Show>
          <Show when={view() !== "home" && view() !== "explore"}>
            <footer data-s-app="" class="site-footer">
              <span data-s-app="" class="footer-brand">
                {"观易 "}
                <i data-s-app="">{"·"}</i>
                {" 以象观物，以易观心。"}
              </span>
              <span data-s-app="" class="origin-footer-links">
                <Show
                  when={view() !== "notebook"}
                  fallback={<a href="#/explore">五行与八卦</a>}
                >
                  <button
                    data-s-app=""
                    onClick={() => {
                      go("notebook");
                    }}
                  >
                    {"我的观易"}
                  </button>
                </Show>
                <Show when={view() !== "cases"}>
                  <button data-s-app="" onClick={() => go("cases")}>
                    生活案例馆
                  </button>
                </Show>
                <Show when={view() !== "sources"}>
                  <button
                    data-s-app=""
                    onClick={() => {
                      go("sources");
                    }}
                  >
                    {"典籍与方法"}
                  </button>
                </Show>
                <span data-s-app="">{"古经为本 · 学习为用"}</span>
              </span>
            </footer>
          </Show>
        </main>
        <Show when={view() !== "home" && view() !== "explore"}>
          <nav
            data-s-app=""
            style={{
              "grid-template-columns": `repeat(${navigation.length},1fr)`,
            }}
            aria-label="手机快捷导航"
            class="mobile-quick-nav"
          >
            <For each={navigation}>
              {(n) => (
                <button
                  data-s-app=""
                  aria-label={n.label}
                  aria-current={view() === n.key ? "page" : undefined}
                  class={{
                    active: view() === n.key,
                  }}
                  onClick={() => {
                    go(n.key);
                  }}
                >
                  <NavSigil kind={n.key} />
                  <span data-s-app="">{shortLabels[n.key]}</span>
                </button>
              )}
            </For>
          </nav>
        </Show>
        <Group>
          <Show when={toast()}>
            <div
              data-s-app=""
              ref={transitionText("toast", () => toast())}
              role="status"
              class="toast-message"
            >
              <CheckCircle2 size={17} />
              {toast()}
            </div>
          </Show>
        </Group>
      </div>
    </>
  );
}
