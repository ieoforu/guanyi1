import {
  selectValue,
  cell,
  draft as mutableCell,
  derived,
  observe,
  onMount,
  afterRender,
  onCleanup,
  classes,
  nodeRef,
  cssValues,
} from "./state";
import { sx } from "./App.stylex";
import { Group, asyncPage, transitionText } from "./ui";
import { For, Show } from "solid-js";

import {
  BookOpen,
  Compass,
  Bookmark,
  ArrowUpRight,
  ArrowRight,
  Search,
  ChevronRight,
  ChevronLeft,
  Menu,
  X,
  Check,
  Feather,
  Download,
  Plus,
  ExternalLink,
  CheckCircle2,
} from "./icons";
import Hexagram from "./components/HexagramCanvas.tsx";
import OriginJourney from "./components/OriginJourney.tsx";
import HomeSections from "./components/HomeSections.tsx";
import QimenRouteState from "./components/QimenRouteState.tsx";
import { mergeStudyBackup } from "./studyBackup.js";
import NavSigil from "./components/NavSigil.tsx";
import AccessMark from "./components/AccessMark.tsx";
import { account, openPanel, panel, restoreSession } from "./privateAccess.js";
import {
  reveal,
  animatePage,
  refreshMotion,
  startMotion,
  scrollTo as glideTo,
} from "./motion";
import { hexagrams, trigrams, palace, lineStudy } from "./engine";
import "./App.css";
function revealNode() {
  let element: HTMLElement;
  onCleanup(() => reveal.unmounted(element));
  return (el: HTMLElement) => {
    element = el;
    reveal.mounted(el);
  };
}
export default function App(incoming: any = {}) {
  const props = incoming;
  const ZiweiPage = asyncPage({
    loader: () => import("./components/ZiweiWorkbench.tsx"),
    loadingComponent: QimenRouteState,
    errorComponent: QimenRouteState,
    delay: 200,
    timeout: 30000,
  });
  const QimenIntro = asyncPage({
    loader: () => import("./components/QimenWorkbench.tsx"),
    loadingComponent: QimenRouteState,
    errorComponent: QimenRouteState,
    delay: 200,
    timeout: 30000,
  });
  const PrivateDesk = asyncPage(() => import("./components/PrivateDesk.tsx"));
  const readLocal = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem("guanyi." + key)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const writeLocal = (key, value) => {
    try {
      localStorage.setItem("guanyi." + key, JSON.stringify(value));
    } catch {
      toast.value = "浏览器未能保存，请导出备份。";
    }
  };
  const view = cell("home"),
    selected = cell(null),
    mobileMenu = cell(false),
    query = cell(""),
    trigram = cell("all"),
    onlySaved = cell(false),
    order = cell("wen"),
    detailTab = cell("study"),
    saved = mutableCell(readLocal("saved", [])),
    learned = mutableCell(readLocal("learned", [])),
    notes = mutableCell(readLocal("notes", {})),
    records = mutableCell(
      readLocal("records", []).filter((r) => r?.method !== "liuyao"),
    ),
    note = cell(""),
    toast = cell("");
  let toastTimer;
  observe(toast, () => {
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast.value = ""), 3200);
  });
  observe(saved, (v) => writeLocal("saved", v), {
    deep: true,
  });
  observe(learned, (v) => writeLocal("learned", v), {
    deep: true,
  });
  observe(notes, (v) => writeLocal("notes", v), {
    deep: true,
  });
  observe(records, (v) => writeLocal("records", v), {
    deep: true,
  });
  observe(note, (v) => {
    if (selected.value) notes.value[selected.value.number] = v;
  });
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
      key: "qimen",
      label: "奇门遁甲",
      icon: Compass,
      sub: "九宫为盘 · 时空为局",
    },
    {
      key: "ziwei",
      label: "紫微斗数",
      icon: Compass,
      sub: "星曜为象 · 十二宫观人生",
    },
  ];
  function transitionView(update) {
    if (
      !document.startViewTransition ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      update();
      return Promise.resolve();
    }
    const transition = document.startViewTransition(async () => {
      update();
      await afterRender();
    });
    // Resizing/rotating a phone can legitimately skip the visual transition.
    // Keep the committed navigation, and consume that expected ready rejection.
    transition.ready.catch(() => {});
    return transition.updateCallbackDone;
  }
  const sessionReady = restoreSession();
  function isInviteEntry() {
    return location.pathname === "/invite.html";
  }
  function leaveInvite() {
    history.replaceState(history.state, "", "/#/ziwei");
    document.title = "观易";
  }
  // Preserve the invitation URL when reloading or opening in the system browser.
  observe([panel, account], ([active, user]) => {
    if (isInviteEntry() && (!active || user)) leaveInvite();
  });
  function syncRoute() {
    const invite = isInviteEntry();
    if (invite || location.hash === "#/desk") {
      selected.value = null;
      mobileMenu.value = false;
      view.value = "ziwei";
      sessionReady.then(() => {
        if (invite) {
          if (!account.value && !isInviteEntry()) return;
          openPanel(null, !account.value);
        } else if (location.hash === "#/desk") {
          history.replaceState(history.state, "", "#/ziwei");
          openPanel();
        }
      });
      return;
    }
    const parts = location.hash.replace("#/", "").split("/");
    if (parts[0] === "hex") {
      const h = hexagrams.find((h) => h.number === Number(parts[1]));
      if (h) {
        selected.value = h;
        note.value = notes.value[h.number] || "";
        view.value = "library";
        return;
      }
    }
    selected.value = null;
    if (parts[0] === "divination") {
      parts[0] = "qimen";
      history.replaceState(null, "", "#/qimen");
    }
    if (parts[0] === "explore") {
      history.replaceState(null, "", "#/home");
      view.value = "home";
      // WebKit needs the first layout before it can resolve the two dvh panels.
      afterRender(() =>
        requestAnimationFrame(() => {
          document.querySelector(".journey-more")?.scrollIntoView({
            block: "start",
            behavior: "instant",
          });
        }),
      );
      return;
    }
    const route = [
      ...navigation.map((n) => n.key),
      "notebook",
      "sources",
    ].includes(parts[0])
      ? parts[0]
      : "home";
    view.value = route;
    if (route === "library" && parts[0] && parts[0] !== "library")
      history.replaceState(null, "", "#/library");
  }
  async function go(key) {
    await transitionView(() => {
      location.hash = "/" + key;
      view.value = key;
      selected.value = null;
      mobileMenu.value = false;
    });
    await afterRender();
    glideTo(0, {
      immediate: true,
    });
  }
  async function openHex(h, tab = "study") {
    await transitionView(() => {
      selected.value = h;
      detailTab.value = tab;
      note.value = notes.value[h.number] || "";
      view.value = "library";
      location.hash = "/hex/" + h.number;
    });
    await afterRender();
    glideTo(0, {
      immediate: true,
    });
  }
  function navigate(key) {
    go(key);
  }
  let stopMotion;
  onMount(() => {
    stopMotion = startMotion();
    window.addEventListener("hashchange", syncRoute);
  });
  onCleanup(() => {
    stopMotion?.();
    clearTimeout(toastTimer);
    window.removeEventListener("hashchange", syncRoute);
  });
  observe([view, selected], async () => {
    await afterRender();
    // Translating the home wrapper also moves its scroll snap positions.
    if (!["home", "qimen", "ziwei"].includes(view.value) || selected.value)
      animatePage();
    refreshMotion();
  });
  async function onQimenReady() {
    await afterRender();
    if (["qimen", "ziwei"].includes(view.value) && !selected.value) {
      animatePage();
      refreshMotion();
    }
  }
  function toggle(arr, id) {
    const i = arr.indexOf(id);
    i < 0 ? arr.push(id) : arr.splice(i, 1);
  }
  const filtered = derived(() => {
    let list = hexagrams.filter(
      (h) =>
        (!query.value ||
          `${h.number} ${h.name} ${h.fullName} ${h.guide.theme} ${h.guaci} ${h.yaoci.map((y) => y.text).join(" ")}`.includes(
            query.value.trim(),
          )) &&
        (trigram.value === "all" || h.upper.name === trigram.value) &&
        (!onlySaved.value || saved.value.includes(h.number)),
    );
    if (order.value === "palace")
      list = [...list].sort(
        (a, b) => palace(a).trigram.n - palace(b).trigram.n,
      );
    return list;
  });
  const nowLabel = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(new Date());
  const today = hexagrams[19];
  function scrollToReading() {
    glideTo(".page-tabs");
  }
  const selectedPalace = derived(() =>
    selected.value ? palace(selected.value) : null,
  );
  const noteEntries = derived(() =>
    hexagrams.filter((h) => notes.value[h.number]?.trim()),
  );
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
          saved: saved.value,
          learned: learned.value,
          notes: notes.value,
          records: records.value,
        },
        null,
        2,
      ),
    );
    toast.value = "研习备份已导出";
  }
  const importEl = cell(null);
  async function importNotes(e) {
    const input = e.currentTarget || e.target;
    try {
      const f = input.files[0];
      if (!f) return;
      if (f.size > 5000000) throw new Error("备份文件过大");
      const data = JSON.parse(await f.text());
      const merged = mergeStudyBackup(
        {
          saved: saved.value,
          learned: learned.value,
          notes: notes.value,
          records: records.value,
        },
        data,
      );
      saved.value = merged.saved;
      learned.value = merged.learned;
      notes.value = merged.notes;
      records.value = merged.records;
      toast.value = "备份已合并到当前研习记录";
    } catch (err) {
      toast.value = err.message;
    } finally {
      input.value = "";
    }
  }

  syncRoute();
  return (
    <>
      <div
        data-s-app=""
        data-lenis-prevent={view.value === "home" ? "" : null}
        class={classes("app-shell", {
          "is-home": view.value === "home" && !selected.value,
        })}
      >
        <header data-s-app="" class="global-nav">
          <div data-s-app="" class="global-nav-inner">
            <AccessMark
              onHome={() => {
                go("home");
              }}
            />
            <Show when={panel.value}>
              <PrivateDesk
                chart={panel.value.chart}
                initialRegistration={panel.value.registering}
                onClose={() => {
                  panel.value = null;
                }}
              />
            </Show>
            <nav data-s-app="" aria-label="主要导航" class="desktop-navigation">
              <For each={navigation}>
                {(n) => (
                  <a
                    data-s-app=""
                    href={"#/" + n.key}
                    class={classes({
                      active: view.value === n.key,
                    })}
                    onClick={($event) => {
                      $event.preventDefault();
                      {
                        navigate(n.key);
                      }
                    }}
                  >
                    <NavSigil kind={n.key} />
                    {n.label}
                  </a>
                )}
              </For>
            </nav>
            <div data-s-app="" class="nav-right">
              <Show when={account.value}>
                <button
                  data-s-app=""
                  type="button"
                  class={"desk-trigger " + sx.deskTrigger}
                  onClick={() => {
                    openPanel();
                  }}
                >
                  {"工作台"}
                </button>
              </Show>
              <button
                data-s-app=""
                aria-label={mobileMenu.value ? "关闭菜单" : "打开菜单"}
                aria-expanded={mobileMenu.value ? "true" : "false"}
                class="icon-button nav-menu-button"
                onClick={() => {
                  mobileMenu.value = !mobileMenu.value;
                }}
              >
                <Show when={mobileMenu.value} fallback={<Menu size={21} />}>
                  <X size={21} />
                </Show>
              </button>
            </div>
          </div>
          <Show when={mobileMenu.value}>
            <nav data-s-app="" aria-label="手机导航" class="mobile-navigation">
              <For each={navigation}>
                {(n) => (
                  <a
                    data-s-app=""
                    href={"#/" + n.key}
                    onClick={($event) => {
                      $event.preventDefault();
                      {
                        navigate(n.key);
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
              <span data-s-app="" class="mobile-nav-note">
                {"观其象 · 玩其辞 · 察其变"}
              </span>
            </nav>
          </Show>
        </header>
        <main data-s-app="">
          <Show
            when={
              !["home", "qimen", "library", "ziwei"].includes(view.value) ||
              selected.value
            }
          >
            <header data-s-app="" class="topbar">
              <div data-s-app="" class="breadcrumb">
                <span data-s-app="">{"研习手记"}</span>
                <i data-s-app="">{"/"}</i>
                <span data-s-app="">
                  {selected.value
                    ? selected.value.fullName
                    : navigation.find((n) => n.key === view.value)?.label ||
                      {
                        notebook: "我的研习",
                        sources: "典籍与方法",
                      }[view.value]}
                </span>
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
          <Show when={view.value === "home" && !selected.value}>
            <OriginJourney
              renderSlot={(slot) => (
                <Group>
                  <HomeSections
                    onReplay={slot.replay}
                    onLibrary={() => {
                      go("library");
                    }}
                    onQimen={() => {
                      go("qimen");
                    }}
                    onZiwei={() => {
                      go("ziwei");
                    }}
                  />
                </Group>
              )}
            />
          </Show>
          <Show when={view.value === "qimen" && !selected.value}>
            <QimenIntro
              onHome={() => {
                go("home");
              }}
              onReady={onQimenReady}
            />
          </Show>
          <Show when={view.value === "ziwei" && !selected.value}>
            <ZiweiPage name="紫微斗数" onReady={onQimenReady} />
          </Show>
          <Show when={view.value === "library" && !selected.value}>
            <div data-s-app="" class="page library-page">
              <section data-s-app="" ref={revealNode()} class="daily-panel">
                <div data-s-app="" class="daily-visual">
                  <span data-s-app="" class="tiny-label">
                    {"今日共读"}
                  </span>
                  <Hexagram bits={today.bits} size="medium" />
                  <span data-s-app="" class="daily-number">
                    {"第二十卦"}
                  </span>
                </div>
                <div data-s-app="" class="daily-copy">
                  <div data-s-app="" class="eyebrow rust">
                    {"静下心来，读一卦"}
                  </div>
                  <h2 data-s-app="">
                    {today.fullName}{" "}
                    <span data-s-app="">{today.guide.theme}</span>
                  </h2>
                  <p data-s-app="" class="classical">
                    {today.xiang[0]}
                  </p>
                  <p data-s-app="" class="muted">
                    {today.guide.practice}
                  </p>
                </div>
                <button
                  data-s-app=""
                  aria-label="阅读观卦"
                  class="round-arrow"
                  onClick={() => {
                    openHex(today);
                  }}
                >
                  <ArrowUpRight size={23} />
                </button>
              </section>
              <section data-s-app="" ref={revealNode()} class="learning-path">
                <div data-s-app="" class="learning-path-heading">
                  <div data-s-app="">
                    <span data-s-app="" class="eyebrow rust">
                      {"初学不必一次读完"}
                    </span>
                    <h2 data-s-app="">{"四步，读懂一卦。"}</h2>
                  </div>
                  <p data-s-app="">
                    {
                      " 先看上下卦，再读卦辞与大象；最后细察爻位，把理解写回自己的处境。 "
                    }
                  </p>
                </div>
                <div data-s-app="" class="learning-path-grid">
                  <button
                    data-s-app=""
                    onClick={() => {
                      openHex(today);
                    }}
                  >
                    <span data-s-app="">{"01"}</span>
                    <b data-s-app="">{"辨上下卦"}</b>
                    <p data-s-app="">
                      {"从八卦的自然物象、卦德与内外关系进入。"}
                    </p>
                    <ArrowUpRight size={17} />
                  </button>
                  <button
                    data-s-app=""
                    onClick={() => {
                      openHex(today);
                    }}
                  >
                    <span data-s-app="">{"02"}</span>
                    <b data-s-app="">{"读卦辞与彖"}</b>
                    <p data-s-app="">
                      {"先找处境、条件与行动，不急着把吉凶当结论。"}
                    </p>
                    <ArrowUpRight size={17} />
                  </button>
                  <button
                    data-s-app=""
                    onClick={() => {
                      openHex(today);
                      detailTab.value = "lines";
                    }}
                  >
                    <span data-s-app="">{"03"}</span>
                    <b data-s-app="">{"察六个爻位"}</b>
                    <p data-s-app="">
                      {"由初至上，看变化如何在不同阶段展开。"}
                    </p>
                    <ArrowUpRight size={17} />
                  </button>
                  <button
                    data-s-app=""
                    onClick={() => {
                      go("notebook");
                    }}
                  >
                    <span data-s-app="">{"04"}</span>
                    <b data-s-app="">{"留一页札记"}</b>
                    <p data-s-app="">
                      {"分开记录经文、他人讲解与自己的体会。"}
                    </p>
                    <ArrowUpRight size={17} />
                  </button>
                </div>
              </section>
              <section data-s-app="" id="hex-library" class="hex-library">
                <div data-s-app="" class="catalogue-caption">
                  {" EXPLORE THE CHANGES "}
                  <span data-s-app="">{"01 — 64"}</span>
                </div>
                <div data-s-app="" class="section-title">
                  <div data-s-app="">
                    <div data-s-app="" class="eyebrow">
                      {"六十四种处境，六十四重智慧"}
                    </div>
                    <h2 data-s-app="">
                      {"六十四卦"}
                      <span data-s-app="" class="count">
                        {"六十四 · 全"}
                      </span>
                    </h2>
                  </div>
                  <div data-s-app="" class="small-controls">
                    <button
                      data-s-app=""
                      class={classes("text-button", {
                        rust: onlySaved.value,
                      })}
                      onClick={() => {
                        onlySaved.value = !onlySaved.value;
                      }}
                    >
                      <Bookmark size={15} />
                      {onlySaved.value ? "已收藏" : "只看收藏"}
                    </button>
                    <select
                      data-s-app=""
                      aria-label="卦序排列"
                      ref={selectValue(() => order.value)}
                      onChange={($event) => {
                        order.value = $event.currentTarget.value;
                      }}
                    >
                      <option data-s-app="" value="wen">
                        {"文王卦序"}
                      </option>
                      <option data-s-app="" value="palace">
                        {"八宫归类"}
                      </option>
                    </select>
                  </div>
                </div>
                <div data-s-app="" class="filter-bar">
                  <div
                    data-s-app=""
                    aria-label="按上卦筛选"
                    class="trigram-tabs"
                  >
                    <button
                      data-s-app=""
                      class={classes({
                        active: trigram.value === "all",
                      })}
                      onClick={() => {
                        trigram.value = "all";
                      }}
                    >
                      {" 全部"}
                    </button>
                    <For each={trigrams}>
                      {(t) => (
                        <button
                          data-s-app=""
                          class={classes({
                            active: trigram.value === t.name,
                          })}
                          onClick={() => {
                            trigram.value = t.name;
                          }}
                        >
                          <span data-s-app="">{t.symbol}</span>
                          {t.name}
                        </button>
                      )}
                    </For>
                  </div>
                  <label data-s-app="" class="search">
                    <Search size={16} />
                    <input
                      data-s-app=""
                      value={query.value}
                      placeholder="搜索卦名、卦辞或关键词"
                      aria-label="搜索六十四卦"
                      onInput={($event) => {
                        query.value = $event.currentTarget.value;
                      }}
                    />
                    <Show when={query.value}>
                      <button
                        data-s-app=""
                        aria-label="清空搜索"
                        class="icon-button"
                        onClick={() => {
                          query.value = "";
                        }}
                      >
                        <X size={14} />
                      </button>
                    </Show>
                  </label>
                </div>
                <Show
                  when={
                    trigram.value !== "all" || query.value || onlySaved.value
                  }
                >
                  <p data-s-app="" class="filter-result">
                    {" 找到 "}
                    {filtered.value.length}
                    {" 卦 "}
                    <Show when={trigram.value !== "all"}>
                      <span data-s-app="">
                        {"· 上卦为"}
                        {trigram.value}
                      </span>
                    </Show>
                    <button
                      data-s-app=""
                      class="text-button"
                      onClick={() => {
                        query.value = "";
                        trigram.value = "all";
                        onlySaved.value = false;
                      }}
                    >
                      {" 重置筛选 "}
                    </button>
                  </p>
                </Show>
                <div data-s-app="" class="hex-grid">
                  <For each={filtered.value}>
                    {(h) => (
                      <article
                        data-s-app=""
                        ref={revealNode()}
                        class="hex-card"
                      >
                        <button
                          data-s-app=""
                          class="card-main"
                          onClick={() => {
                            openHex(h);
                          }}
                        >
                          <div data-s-app="" class="card-top">
                            <span data-s-app="" class="card-number">
                              {String(h.number).padStart(2, "0")}
                            </span>
                            <span data-s-app="" class="tiny-label">
                              {h.upper.image}
                              {"上 · "}
                              {h.lower.image}
                              {"下"}
                            </span>
                          </div>
                          <div data-s-app="" class="card-center">
                            <Hexagram bits={h.bits} size="small" />
                            <div data-s-app="">
                              <h3 data-s-app="">
                                {h.name}
                                <span data-s-app="">{"卦"}</span>
                              </h3>
                              <p data-s-app="">{h.fullName}</p>
                            </div>
                          </div>
                          <div data-s-app="" class="card-bottom">
                            <span data-s-app="">{h.guide.theme}</span>
                            <ArrowUpRight size={15} />
                          </div>
                        </button>
                        <button
                          data-s-app=""
                          aria-label={
                            (saved.value.includes(h.number)
                              ? "取消收藏"
                              : "收藏") +
                            h.name +
                            "卦"
                          }
                          class={classes("card-bookmark", {
                            marked: saved.value.includes(h.number),
                          })}
                          onClick={() => {
                            toggle(saved.value, h.number);
                          }}
                        >
                          <Bookmark
                            size={14}
                            fill={
                              saved.value.includes(h.number)
                                ? "currentColor"
                                : "none"
                            }
                          />
                        </button>
                        <Show when={learned.value.includes(h.number)}>
                          <CheckCircle2 size={13} class="learned-indicator" />
                        </Show>
                      </article>
                    )}
                  </For>
                </div>
                <Show when={!filtered.value.length}>
                  <div data-s-app="" class="empty-state">
                    <Search size={30} />
                    <h3 data-s-app="">{"暂未找到相应的卦"}</h3>
                    <p data-s-app="">
                      {"试试卦名、序号，或“潜龙”等爻辞关键词。"}
                    </p>
                  </div>
                </Show>
                <div data-s-app="" class="library-end">
                  <span data-s-app="">{"☰"}</span>
                  {" 从乾坤始，于未济续。易道无穷，日日有新。 "}
                </div>
              </section>
            </div>
          </Show>
          <Show when={selected.value}>
            <div data-s-app="" class="page detail-page">
              <div data-s-app="" class="detail-nav">
                <button
                  data-s-app=""
                  class="text-button"
                  onClick={() => {
                    go("library");
                  }}
                >
                  <ChevronLeft size={16} />
                  {"返回六十四卦 "}
                </button>
                <div data-s-app="">
                  <button
                    data-s-app=""
                    disabled={selected.value.number === 1}
                    aria-label="上一卦"
                    class="icon-button"
                    onClick={() => {
                      openHex(hexagrams[selected.value.number - 2]);
                    }}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <span data-s-app="">
                    {selected.value.number}
                    {" / 64"}
                  </span>
                  <button
                    data-s-app=""
                    disabled={selected.value.number === 64}
                    aria-label="下一卦"
                    class="icon-button"
                    onClick={() => {
                      openHex(hexagrams[selected.value.number]);
                    }}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
              <section data-s-app="" class="detail-heading">
                <div data-s-app="" class="large-gua">
                  <Hexagram bits={selected.value.bits} size="large" />
                </div>
                <div data-s-app="" class="detail-heading-copy">
                  <div data-s-app="" class="eyebrow rust">
                    {" 第 "}
                    {String(selected.value.number).padStart(2, "0")}
                    {" 卦 · "}
                    {selectedPalace.value.trigram.name}
                    {"宫"}
                    {selectedPalace.value.trigram.element}
                    {" · "}
                    {selectedPalace.value.type}
                  </div>
                  <h1 data-s-app="">
                    {selected.value.fullName}
                    <span data-s-app="">{selected.value.guide.theme}</span>
                  </h1>
                  <p data-s-app="">
                    {selected.value.upper.name}
                    {"上"}
                    {selected.value.lower.name}
                    {"下 · "}
                    {selected.value.guide.tag}
                  </p>
                  <div data-s-app="" class="detail-actions">
                    <button
                      data-s-app=""
                      class="secondary"
                      onClick={() => {
                        toggle(saved.value, selected.value.number);
                      }}
                    >
                      <Bookmark
                        size={15}
                        fill={
                          saved.value.includes(selected.value.number)
                            ? "currentColor"
                            : "none"
                        }
                      />
                      {saved.value.includes(selected.value.number)
                        ? "已收藏"
                        : "收藏此卦"}
                    </button>
                    <button
                      data-s-app=""
                      class={classes("secondary", {
                        done: learned.value.includes(selected.value.number),
                      })}
                      onClick={() => {
                        toggle(learned.value, selected.value.number);
                      }}
                    >
                      <Check size={15} />
                      {learned.value.includes(selected.value.number)
                        ? "已完成研习"
                        : "标记已研习"}
                    </button>
                  </div>
                </div>
                <span data-s-app="" class="ghost-symbol">
                  {selected.value.symbol}
                </span>
              </section>
              <div data-s-app="" class="page-tabs">
                <button
                  data-s-app=""
                  class={classes({
                    active: detailTab.value === "study",
                  })}
                  onClick={() => {
                    detailTab.value = "study";
                  }}
                >
                  {" 卦象与经传"}
                </button>
                <button
                  data-s-app=""
                  class={classes({
                    active: detailTab.value === "lines",
                  })}
                  onClick={() => {
                    detailTab.value = "lines";
                  }}
                >
                  {" 爻辞详解 "}
                  <span data-s-app="">{"6"}</span>
                </button>
                <button
                  data-s-app=""
                  class={classes({
                    active: detailTab.value === "notes",
                  })}
                  onClick={() => {
                    detailTab.value = "notes";
                  }}
                >
                  {" 我的札记 "}
                  <Feather size={14} />
                </button>
              </div>
              <div data-s-app="" class="reading-layout">
                <div data-s-app="" class="reading-main">
                  <Show when={detailTab.value === "study"}>
                    <Group>
                      <section
                        data-s-app=""
                        ref={revealNode()}
                        class="reading-section"
                      >
                        <div data-s-app="" class="section-kicker">
                          {"01 / 先观其象"}
                        </div>
                        <h2 data-s-app="">{"这一卦，讲什么？"}</h2>
                        <p data-s-app="" class="prose">
                          {selected.value.guide.overview}
                        </p>
                        <div data-s-app="" class="trigram-pair">
                          <For
                            each={[selected.value.upper, selected.value.lower]}
                          >
                            {(t, i) => (
                              <div data-s-app="">
                                <span data-s-app="">{t.symbol}</span>
                                <div data-s-app="">
                                  <strong data-s-app="">
                                    {i() === 0 ? "上卦 · 外卦" : "下卦 · 内卦"}{" "}
                                    {t.name}
                                    {"为"}
                                    {t.image}
                                  </strong>
                                  <p data-s-app="">
                                    {" 卦德为“"}
                                    {t.nature}
                                    {"”，五行属"}
                                    {t.element}
                                    {"，后天方位"}
                                    {t.direction}
                                    {"。 "}
                                  </p>
                                  <small data-s-app="">
                                    {"类象："}
                                    {t.objects}
                                  </small>
                                </div>
                              </div>
                            )}
                          </For>
                        </div>
                        <div data-s-app="" class="insight">
                          <Feather size={19} />
                          <div data-s-app="">
                            <b data-s-app="">{"把卦义带回日常"}</b>
                            <p data-s-app="">{selected.value.guide.practice}</p>
                          </div>
                        </div>
                      </section>
                      <section
                        data-s-app=""
                        ref={revealNode()}
                        class="reading-section"
                      >
                        <div data-s-app="" class="section-kicker">
                          {"02 / 玩其辞"}
                        </div>
                        <h2 data-s-app="">{"卦辞"}</h2>
                        <blockquote data-s-app="">
                          {selected.value.guaci}
                        </blockquote>
                        <p data-s-app="" class="prose">
                          {
                            " 卦辞从全局提示这类处境中的条件与取舍。阅读“吉、凶、悔、吝、无咎”时，应连同前面的行为、位置和时机理解；它们不是脱离条件的结果标签。 "
                          }
                        </p>
                        <h3 data-s-app="">{"彖传 · 从整体解释卦义"}</h3>
                        <p data-s-app="" class="original-text">
                          {selected.value.tuan}
                        </p>
                        <p data-s-app="" class="prose">
                          {" 对照上下卦的“"}
                          {selected.value.lower.nature}
                          {"”与“"}
                          {selected.value.upper.nature}
                          {
                            "”，再找出彖传如何解释卦名和卦辞。重卦里既有内外之别，也有事情发展的不同层次，不宜把一个自然物象直接等同于现实结局。 "
                          }
                        </p>
                      </section>
                      <section
                        data-s-app=""
                        ref={revealNode()}
                        class="reading-section"
                      >
                        <div data-s-app="" class="section-kicker">
                          {"03 / 观象取法"}
                        </div>
                        <h2 data-s-app="">{"大象传"}</h2>
                        <blockquote data-s-app="">
                          {selected.value.xiang[0]}
                        </blockquote>
                        <p data-s-app="" class="prose">
                          {" 大象由"}
                          {selected.value.upper.image}
                          {"与"}
                          {selected.value.lower.image}
                          {
                            "的关系取法，把自然变化转成修身与处事的提醒。阅读时可依次问：看见了什么自然结构？古人由此提出什么行动？放在今天有哪些适用条件？ "
                          }
                        </p>
                        <button
                          data-s-app=""
                          class="text-button rust"
                          onClick={() => {
                            detailTab.value = "lines";
                            scrollToReading();
                          }}
                        >
                          {" 继续细读爻辞 "}
                          <ArrowRight size={16} />
                        </button>
                      </section>
                      <Show when={selected.value.wenyan?.length}>
                        <section
                          data-s-app=""
                          ref={revealNode()}
                          class="reading-section"
                        >
                          <details data-s-app="">
                            <summary data-s-app="">
                              {"文言传 · 展开阅读"}
                            </summary>
                            <For each={selected.value.wenyan}>
                              {(w, i) => (
                                <p data-s-app="" class="original-text">
                                  {w}
                                </p>
                              )}
                            </For>
                          </details>
                        </section>
                      </Show>
                    </Group>
                  </Show>
                  <Show when={detailTab.value === "lines"}>
                    <Group>
                      <div data-s-app="" class="section-intro">
                        <div data-s-app="" class="eyebrow rust">
                          {"自下而上 · 由初至极"}
                        </div>
                        <h2 data-s-app="">{"六个位置，六重变化"}</h2>
                        <p data-s-app="">
                          {
                            " 初爻在下，上爻在上。以下依经文顺序逐爻阅读；白话与结构说明为本站自编学习札记。 "
                          }
                        </p>
                      </div>
                      <For each={selected.value.yaoci.slice(0, 6)}>
                        {(y, i) => (
                          <section
                            data-s-app=""
                            ref={revealNode()}
                            class="line-study"
                          >
                            <div data-s-app="" class="line-study-title">
                              <span data-s-app="" class="line-index">
                                {String(i() + 1).padStart(2, "0")}
                              </span>
                              <h3 data-s-app="">{y.position}</h3>
                              <span data-s-app="" class="line-tag">
                                {selected.value.bits[i()] ? "阳爻" : "阴爻"}
                                {[1, 4].includes(i()) ? " · 得中" : ""}
                              </span>
                            </div>
                            <blockquote data-s-app="">{y.text}</blockquote>
                            <div data-s-app="" class="small-xiang">
                              <b data-s-app="">{"小象曰"}</b>
                              <p data-s-app="">
                                {selected.value.xiang[i() + 1]}
                              </p>
                            </div>
                            <h4 data-s-app="">{"白话理解"}</h4>
                            <p data-s-app="" class="prose">
                              {lineStudy(selected.value, i()).gloss}
                            </p>
                            <h4 data-s-app="">{"从爻位再看一层"}</h4>
                            <p data-s-app="">
                              {lineStudy(selected.value, i()).position}
                            </p>
                            <p data-s-app="" class="structure-note">
                              {lineStudy(selected.value, i()).structure}
                            </p>
                          </section>
                        )}
                      </For>
                      <Show when={selected.value.yaoci.length > 6}>
                        <section
                          data-s-app=""
                          ref={revealNode()}
                          class="reading-section"
                        >
                          <h3 data-s-app="">
                            {selected.value.yaoci[6].position}
                            {" · 特别用辞"}
                          </h3>
                          <blockquote data-s-app="">
                            {selected.value.yaoci[6].text}
                          </blockquote>
                          <p data-s-app="">{selected.value.xiang[7]}</p>
                          <p data-s-app="" class="muted">
                            {
                              " 用九、用六为乾坤特有，不是第七条爻；应与六个爻位分别理解。 "
                            }
                          </p>
                        </section>
                      </Show>
                    </Group>
                  </Show>
                  <Show when={detailTab.value === "notes"}>
                    <Group>
                      <div data-s-app="" class="section-intro">
                        <div data-s-app="" class="eyebrow rust">
                          {"我的观卦札记"}
                        </div>
                        <h2 data-s-app="">{"把所读，变成所得。"}</h2>
                        <p data-s-app="">
                          {
                            " 记录一处触动、一条疑问，或一个可以实践的改变。文字随输入保存在当前浏览器中。 "
                          }
                        </p>
                      </div>
                      <label data-s-app="" for="hex-note" class="note-label">
                        {selected.value.fullName}
                        {" · 研习笔记"}
                      </label>
                      <textarea
                        data-s-app=""
                        id="hex-note"
                        value={note.value}
                        placeholder={
                          "今天读到哪一句？\\n\\n经文原句：\\n我的理解：\\n仍有疑问：\\n准备实践的一件事："
                        }
                        class="note-editor"
                        onInput={($event) => {
                          note.value = $event.currentTarget.value;
                        }}
                      />
                      <div data-s-app="" class="note-footer">
                        <span data-s-app="">
                          <CheckCircle2 size={14} />
                          {" 当前浏览器自动保存 · "}
                          {note.value.length}
                          {" 字"}
                        </span>
                        <button
                          data-s-app=""
                          class="secondary"
                          onClick={exportNotes}
                        >
                          <Download size={14} />
                          {"导出备份 "}
                        </button>
                      </div>
                    </Group>
                  </Show>
                  <p data-s-app="" class="source-line">
                    {" 古经原文："}
                    <a
                      data-s-app=""
                      href={selected.value.source}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {"维基文库《周易 · "}
                      {selected.value.name}
                      {"》 "}
                      <ExternalLink size={11} />
                    </a>
                    {" · 标点随底本，白话札记为本站自编。 "}
                  </p>
                </div>
                <aside data-s-app="" class="reading-aside">
                  <div data-s-app="" class="aside-note">
                    <span data-s-app="" class="eyebrow">
                      {"研习次第"}
                    </span>
                    <h3 data-s-app="">{"先读懂，再会通。"}</h3>
                    <ol data-s-app="">
                      <li data-s-app="">{"辨上下卦，观察自然之象"}</li>
                      <li data-s-app="">{"读卦辞，寻找处境与条件"}</li>
                      <li data-s-app="">{"读彖传、大象，把握整体"}</li>
                      <li data-s-app="">{"自初至上，细读爻位变化"}</li>
                      <li data-s-app="">{"回到现实，写下一点所得"}</li>
                    </ol>
                  </div>
                  <div data-s-app="" class="aside-quote">
                    {" “君子居则观其象"}
                    <br data-s-app="" />
                    {"而玩其辞。”"}
                    <span data-s-app="">{"慢一点，读出变化。"}</span>
                  </div>
                </aside>
              </div>
            </div>
          </Show>
          <Show when={view.value === "notebook" && !selected.value}>
            <div data-s-app="" class="page notebook-page">
              <div data-s-app="" class="page-heading">
                <div data-s-app="" class="eyebrow rust">
                  {"日日有所得，时时可回看"}
                </div>
                <h1 data-s-app="">
                  {"我的研习"}
                  <span data-s-app="">{"读过的卦，走过的路。"}</span>
                </h1>
                <p data-s-app="">
                  {"记录保存在当前浏览器。更换设备或清理浏览器前，请导出备份。"}
                </p>
              </div>
              <div data-s-app="" class="stats-row">
                <div data-s-app="">
                  <span data-s-app="">{"研习进度"}</span>
                  <strong data-s-app="">
                    {learned.value.length}
                    <small data-s-app="">{"/ 64 卦"}</small>
                  </strong>
                </div>
                <div data-s-app="">
                  <span data-s-app="">{"我的收藏"}</span>
                  <strong data-s-app="">
                    {saved.value.length}
                    <small data-s-app="">{"卦"}</small>
                  </strong>
                </div>
                <div data-s-app="">
                  <span data-s-app="">{"研习札记"}</span>
                  <strong data-s-app="">
                    {noteEntries.value.length}
                    <small data-s-app="">{"篇"}</small>
                  </strong>
                </div>
                <div data-s-app="">
                  <span data-s-app="">{"待读之卦"}</span>
                  <strong data-s-app="">
                    {64 - learned.value.length}
                    <small data-s-app="">{"卦"}</small>
                  </strong>
                </div>
              </div>
              <div data-s-app="" class="backup-actions">
                <button data-s-app="" class="secondary" onClick={exportNotes}>
                  <Download size={15} />
                  {"导出全部备份"}
                </button>
                <button
                  data-s-app=""
                  class="secondary"
                  onClick={() => {
                    importEl.value.click();
                  }}
                >
                  <Plus size={15} />
                  {"导入备份"}
                </button>
                <input
                  data-s-app=""
                  ref={nodeRef(importEl)}
                  type="file"
                  accept=".json,application/json"
                  hidden={true}
                  onChange={importNotes}
                />
              </div>
              <section data-s-app="" class="notebook-section">
                <h2 data-s-app="">
                  {" 收藏的卦 "}
                  <span data-s-app="">{saved.value.length}</span>
                </h2>
                <Show
                  when={saved.value.length}
                  fallback={
                    <div data-s-app="" class="empty-state">
                      <Bookmark size={28} />
                      <p data-s-app="">{"遇见有触动的卦，就把它收藏起来。"}</p>
                      <button
                        data-s-app=""
                        class="text-button rust"
                        onClick={() => {
                          go("library");
                        }}
                      >
                        {" 去读一卦 "}
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  }
                >
                  <div data-s-app="" class="saved-list">
                    <For
                      each={hexagrams.filter((h) =>
                        saved.value.includes(h.number),
                      )}
                    >
                      {(h) => (
                        <button
                          data-s-app=""
                          onClick={() => {
                            openHex(h);
                          }}
                        >
                          <Hexagram bits={h.bits} size="tiny" />
                          <div data-s-app="">
                            <h3 data-s-app="">{h.fullName}</h3>
                            <small data-s-app="">{h.guide.theme}</small>
                          </div>
                          <ArrowUpRight size={16} />
                        </button>
                      )}
                    </For>
                  </div>
                </Show>
              </section>
              <section data-s-app="" class="notebook-section">
                <h2 data-s-app="">
                  {" 我的札记 "}
                  <span data-s-app="">{noteEntries.value.length}</span>
                </h2>
                <Show
                  when={noteEntries.value.length}
                  fallback={
                    <div data-s-app="" class="empty-state">
                      <Feather size={27} />
                      <p data-s-app="">
                        {"进入任一卦的“我的札记”，写下第一点所得。"}
                      </p>
                    </div>
                  }
                >
                  <div data-s-app="" class="note-list">
                    <For each={noteEntries.value}>
                      {(h) => (
                        <button
                          data-s-app=""
                          onClick={() => {
                            openHex(h, "notes");
                          }}
                        >
                          <h3 data-s-app="">{h.fullName}</h3>
                          <p data-s-app="">{notes.value[h.number]}</p>
                          <span data-s-app="">
                            {"继续书写 "}
                            <Feather size={14} />
                          </span>
                        </button>
                      )}
                    </For>
                  </div>
                </Show>
              </section>
            </div>
          </Show>
          <Show when={view.value === "sources" && !selected.value}>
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
                      "笔记、收藏与奇门局例保存在当前浏览器。研习资料可在“我的研习”导出备份；奇门原始报告与追加回访可在“奇门遁甲”导出。"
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
              </div>
            </div>
          </Show>
          <footer data-s-app="" class="site-footer">
            <span data-s-app="" class="footer-brand">
              {"观易 "}
              <i data-s-app="">{"·"}</i>
              {" 以象观物，以易观心。"}
            </span>
            <span data-s-app="" class="origin-footer-links">
              <button
                data-s-app=""
                onClick={() => {
                  go("notebook");
                }}
              >
                {"我的研习"}
              </button>
              <Show when={view.value !== "ziwei"}>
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
        </main>
        <nav
          data-s-app=""
          style={cssValues({
            gridTemplateColumns: `repeat(${navigation.length},1fr)`,
          })}
          aria-label="手机快捷导航"
          class="mobile-quick-nav"
        >
          <For each={navigation}>
            {(n) => (
              <button
                data-s-app=""
                class={classes({
                  active: view.value === n.key,
                })}
                onClick={() => {
                  go(n.key);
                }}
              >
                <NavSigil kind={n.key} />
                <span data-s-app="">{n.label}</span>
              </button>
            )}
          </For>
        </nav>
        <Group>
          <Show when={toast.value}>
            <div
              data-s-app=""
              ref={transitionText("toast", () => toast.value)}
              role="status"
              class="toast-message"
            >
              <CheckCircle2 size={17} />
              {toast.value}
            </div>
          </Show>
        </Group>
      </div>
    </>
  );
}
