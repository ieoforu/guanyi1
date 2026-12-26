import { For, Show, createMemo, createSignal, onSettled } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Feather,
  Search,
  X,
} from "../icons";
import { hexagrams, trigrams, lineStudy, palace } from "../engine.js";
import { yiCommentaries } from "../data/yiCommentaries.ts";
import { chapterExamples } from "../yiStudy.ts";
import { perspectives, type Subject } from "../perspectives.ts";
import type { ReviewSeed } from "../practice.ts";
import { Commentaries, YiStudy } from "./YiStudy.tsx";
import Hexagram from "./HexagramCanvas.tsx";
import YiLandscape from "./YiLandscape.tsx";
import { sx } from "./YiReading.stylex";
import "./YiReading.css";

type Hex = (typeof hexagrams)[number];
type ReadingProps = {
  hex: Hex | null;
  subject?: Subject;
  question?: string;
  stepId?: string;
  onReview?: (entry: ReviewSeed) => void;
  query: string;
  trigram: string;
  order: string;
  onlySaved: boolean;
  saved: readonly number[];
  learned: readonly number[];
  tab: string;
  note: string;
  onQuery: (value: string) => void;
  onTrigram: (value: string) => void;
  onOrder: (value: string) => void;
  onFilterSaved: (value: boolean) => void;
  onOpen: (hex: Hex, tab?: string) => Promise<void>;
  onBack: () => void;
  onNotebook: () => void;
  onSave: (id: number) => void;
  onLearn: (id: number) => void;
  onTab: (tab: string) => void;
  onNote: (text: string) => void;
  onExport: () => void;
  renderContext: () => JSX.Element;
};

const pad = (n: number) => String(n).padStart(2, "0");
const featured = hexagrams[19];
const catalogue = hexagrams.map((h) => {
  return {
    h,
    group: palace(h).trigram.n,
    terms: [
      h.number,
      pad(h.number),
      h.name,
      h.fullName,
      h.guide.theme,
      h.guide.tag,
      h.guaci,
      h.tuan,
      ...h.xiang,
      ...h.yaoci.map((y) => y.text),
      h.guide.overview,
      h.guide.practice,
      ...(h.wenyan ?? []),
      ...Object.values(perspectives)
        .filter((item) => item.hex === h.number)
        .map((item) => item.name),
      ...chapterExamples(h).examples.flatMap(({ line, ...prose }) =>
        Object.values(prose),
      ),
      yiCommentaries[h.name].zhuxi,
      yiCommentaries[h.name].kong,
    ].join(" "),
  };
});

function jump(id: string, focus = false) {
  onSettled(() => {
    const target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ block: "start", behavior: "instant" });
    if (focus) target.focus({ preventScroll: true });
  });
}

function Library(props: ReadingProps) {
  const filtered = createMemo(() => {
    const needle = props.query.trim();
    const results = catalogue.filter(
      ({ h, terms }) =>
        (!needle || terms.includes(needle)) &&
        (props.trigram === "all" || props.trigram === h.upper.name) &&
        (!props.onlySaved || props.saved.includes(h.number)),
    );
    if (props.order === "palace") results.sort((a, b) => a.group - b.group);
    return results.map((item) => item.h);
  });
  const restricted = () =>
    props.trigram !== "all" || !!props.query || props.onlySaved;
  function clear() {
    props.onQuery("");
    props.onTrigram("all");
    props.onFilterSaved(false);
  }
  async function openVerses() {
    await props.onOpen(featured);
    if (location.hash === "#/hex/20") jump("yi-verses");
  }
  return (
    <>
      <section class={["yi-front", sx.front]} aria-labelledby="yi-feature">
        <YiLandscape
          bits={featured.bits}
          upper={featured.upper.n}
          lower={featured.lower.n}
        />
        <div class={["yi-kicker", sx.kicker]}>今日共读　·　第二十卦</div>
        <h1 id="yi-feature">
          {featured.fullName}
          <span>{featured.guide.theme}</span>
        </h1>
        <p class="yi-saying">{featured.xiang[0]}</p>
        <p class="yi-practice">{featured.guide.practice}</p>
        <button
          class={["yi-primary", sx.action]}
          aria-label="阅读观卦"
          onClick={() => props.onOpen(featured)}
        >
          阅读观卦 <ArrowRight size={18} />
        </button>
      </section>
      <nav class={["yi-path", sx.paths]} aria-label="四步读懂一卦">
        <button onClick={() => props.onOpen(featured)}>
          <small>01</small>辨上下卦
        </button>
        <button onClick={openVerses}>
          <small>02</small>读卦辞与彖
        </button>
        <button onClick={() => props.onOpen(featured, "lines")}>
          <small>03</small>察六个爻位
        </button>
        <button onClick={props.onNotebook}>
          <small>04</small>留一页札记
        </button>
      </nav>
      <section id="hex-library" aria-label="六十四卦目录">
        <div class={["yi-titlebar", sx.spread]}>
          <h2>
            六十四卦 <small>已研习 {props.learned.length} / 64</small>
          </h2>
          <div class={["yi-search", sx.row]}>
            <Search size={17} />
            <input
              type="text"
              aria-label="搜索六十四卦"
              value={props.query}
              placeholder="搜索卦名、经文或生活情境"
              onInput={(e) => props.onQuery(e.currentTarget.value)}
            />
            <Show when={props.query}>
              <button aria-label="清空搜索" onClick={() => props.onQuery("")}>
                <X size={17} />
              </button>
            </Show>
          </div>
        </div>
        <div class={["yi-filter", sx.spread]}>
          <div
            class={["yi-trigrams", sx.row]}
            role="group"
            aria-label="按上卦筛选"
          >
            <button
              aria-pressed={props.trigram === "all" ? "true" : "false"}
              onClick={() => props.onTrigram("all")}
            >
              全部
            </button>
            <For each={trigrams}>
              {(t) => (
                <button
                  aria-pressed={props.trigram === t.name ? "true" : "false"}
                  onClick={() => props.onTrigram(t.name)}
                >
                  <span>{t.symbol}</span>
                  {t.name}
                </button>
              )}
            </For>
          </div>
          <div class={["yi-sort", sx.row]}>
            <button
              class={sx.action}
              aria-pressed={props.onlySaved ? "true" : "false"}
              onClick={() => props.onFilterSaved(!props.onlySaved)}
            >
              <Bookmark
                size={15}
                fill={props.onlySaved ? "currentColor" : "none"}
              />
              {props.onlySaved ? "已收藏" : "只看收藏"}
            </button>
            <select
              aria-label="卦序排列"
              value={props.order}
              onChange={(e) => props.onOrder(e.currentTarget.value)}
            >
              <option value="wen">文王卦序</option>
              <option value="palace">八宫归类</option>
            </select>
          </div>
        </div>
        <Show when={restricted()}>
          <div class={["yi-result", sx.spread]}>
            <span role="status">
              找到 {filtered().length} 卦
              {props.trigram === "all" ? "" : " · 上卦为" + props.trigram}
            </span>
            <button onClick={clear}>重置筛选</button>
          </div>
        </Show>
        <div class={["yi-list", sx.list]}>
          <For each={filtered()}>
            {(h) => {
              const saved = () => props.saved.includes(h.number);
              return (
                <article class="yi-entry">
                  <button class="yi-open" onClick={() => props.onOpen(h)}>
                    <span class="yi-index">
                      {pad(h.number)}
                      <Show when={props.learned.includes(h.number)}>
                        <span aria-label="已研习">
                          <CheckCircle2 size={13} />
                        </span>
                      </Show>
                    </span>
                    <Hexagram bits={h.bits} size="tiny" />
                    <span class="yi-entry-copy">
                      <strong>{h.fullName}</strong>
                      <span>{h.guide.theme}</span>
                      <small>
                        {props.order === "palace"
                          ? palace(h).trigram.name + "宫 · "
                          : ""}
                        {h.upper.image}上 · {h.lower.image}下
                      </small>
                    </span>
                  </button>
                  <button
                    class="yi-bookmark"
                    aria-pressed={saved() ? "true" : "false"}
                    aria-label={(saved() ? "取消收藏" : "收藏") + h.name + "卦"}
                    onClick={() => props.onSave(h.number)}
                  >
                    <Bookmark
                      size={16}
                      fill={saved() ? "currentColor" : "none"}
                    />
                  </button>
                </article>
              );
            }}
          </For>
        </div>
        <Show when={!filtered().length}>
          <div class="yi-empty">
            <h3>暂未找到相应的卦</h3>
            <p>试试卦名、序号、“潜龙”或“求职”，也可重置筛选。</p>
            <button onClick={clear}>查看全部六十四卦</button>
          </div>
        </Show>
        <p class="yi-end">从乾坤始，于未济续。</p>
      </section>
    </>
  );
}

function readSize() {
  try {
    const value = localStorage.getItem("guanyi.yiFont");
    if (value !== null && /^[012]$/.test(value)) return Number(value);
  } catch {
    /* Reading works with storage disabled. */
  }
  return 1;
}

export default function YiReading(props: ReadingProps) {
  const [size, setSize] = createSignal(readSize());
  const [original, setOriginal] = createSignal(false);
  function resize(n: number) {
    setSize(n);
    try {
      localStorage.setItem("guanyi.yiFont", String(n));
    } catch {
      /* Only keep the session setting. */
    }
  }
  function switchTab(tab: string, anchor = "yi-tabs") {
    props.onTab(tab);
    jump(anchor, tab === "notes" && anchor === "hex-note");
  }
  function excerpt(text: string) {
    const quote = "「" + text + "」";
    const old = props.note;
    if (!old.includes(quote))
      props.onNote((old.trim() ? old + "\n\n" : "") + quote + "\n");
    switchTab("notes", "hex-note");
  }
  return (
    <div class={["yi-book", sx.book]} data-page-shell="" data-scale={size()}>
      <div class="yi-sheet">
        <Show when={props.hex} keyed fallback={<Library {...props} />}>
          {(h) => {
            const house = palace(h);
            const [mask, setMask] = createSignal(0);
            const chapter = createMemo(() =>
              chapterExamples(h, props.subject, props.stepId, props.query),
            );
            const [choice, setChoice] = createSignal<{
              source: ReturnType<typeof chapterExamples>;
              index: number;
              varied: boolean;
            } | null>(null);
            const current = () =>
              choice()?.source === chapter() ? choice() : null;
            const selected = () => current()?.index ?? chapter().selected;
            const variation = () => current()?.varied ?? false;
            const choose = (index: number, varied = false) =>
              setChoice({ source: chapter(), index, varied });
            const example = () => chapter().examples[selected()];
            const picked = () => h.yaoci[example().line - 1];
            const review = () => {
              const useQuestion =
                chapter().contextual && selected() === chapter().selected;
              const item = example();
              props.onReview?.({
                title: h.fullName + " · " + item.label,
                question:
                  (useQuestion && props.question?.trim()) || item.question,
                action:
                  (variation() ? item.variation : item.action) +
                  " 回看时再问自己，" +
                  item.review,
                basis:
                  picked().text +
                  " 今读举例，" +
                  item.question +
                  " " +
                  h.guide.lines[item.line - 1],
              });
            };
            const saved = () => props.saved.includes(h.number);
            const learned = () => props.learned.includes(h.number);
            const previous = hexagrams[h.number - 2];
            const next = hexagrams[h.number];
            const tab = () => props.tab;
            return (
              <>
                <nav class={["yi-turn", sx.spread]} aria-label="卦序导航">
                  <button class={sx.action} onClick={props.onBack}>
                    <ChevronLeft size={17} />
                    返回六十四卦
                  </button>
                  <div class={sx.row}>
                    <button
                      disabled={!previous}
                      onClick={() => props.onOpen(previous)}
                      aria-label="上一卦"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <span>{h.number} / 64</span>
                    <button
                      disabled={!next}
                      onClick={() => props.onOpen(next)}
                      aria-label="下一卦"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </nav>
                <section class={["yi-front", "yi-chapter", sx.front]}>
                  <YiLandscape
                    bits={h.bits}
                    upper={h.upper.n}
                    lower={h.lower.n}
                  />
                  <div class={["yi-kicker", sx.kicker]}>
                    第 {pad(h.number)} 卦 · {house.trigram.name}宫
                    {house.trigram.element} · {house.type}
                  </div>
                  <h1>
                    {h.fullName}
                    <span>{h.guide.theme}</span>
                  </h1>
                  <p class="yi-subject">
                    {h.upper.name}上{h.lower.name}下　·　{h.guide.tag}
                  </p>
                  <div class={["yi-actions", sx.row]}>
                    <button
                      class={sx.action}
                      aria-pressed={saved() ? "true" : "false"}
                      onClick={() => props.onSave(h.number)}
                    >
                      <Bookmark
                        size={15}
                        fill={saved() ? "currentColor" : "none"}
                      />
                      {saved() ? "已收藏" : "收藏此卦"}
                    </button>
                    <button
                      class={sx.action}
                      aria-pressed={learned() ? "true" : "false"}
                      onClick={() => props.onLearn(h.number)}
                    >
                      <Check size={16} />
                      {learned() ? "已完成研习" : "标记已研习"}
                    </button>
                  </div>
                </section>
                {props.renderContext()}
                <div class={["yi-bar", sx.spread]} id="yi-tabs">
                  <div
                    class={["yi-tabs", sx.row]}
                    role="group"
                    aria-label="阅读章节"
                  >
                    <button
                      aria-pressed={tab() === "study" ? "true" : "false"}
                      onClick={() => props.onTab("study")}
                    >
                      卦象与经传
                    </button>
                    <button
                      aria-pressed={tab() === "lines" ? "true" : "false"}
                      onClick={() => props.onTab("lines")}
                    >
                      爻辞详解
                    </button>
                    <button
                      class={sx.action}
                      aria-pressed={tab() === "notes" ? "true" : "false"}
                      onClick={() => props.onTab("notes")}
                    >
                      我的札记
                      <Feather size={14} />
                    </button>
                  </div>
                  <div
                    class={["yi-prefs", sx.row]}
                    role="group"
                    aria-label="阅读设置"
                  >
                    <Show when={tab() !== "notes"}>
                      <button
                        aria-pressed={original() ? "true" : "false"}
                        onClick={() => setOriginal((v) => !v)}
                      >
                        {original() ? "恢复对照" : "只读原文"}
                      </button>
                    </Show>
                    <button
                      aria-label="减小字号"
                      disabled={size() === 0}
                      onClick={() => resize(size() - 1)}
                    >
                      字−
                    </button>
                    <button
                      aria-label="放大字号"
                      disabled={size() === 2}
                      onClick={() => resize(size() + 1)}
                    >
                      字＋
                    </button>
                  </div>
                </div>
                <div
                  class={[
                    "yi-reading",
                    { "yi-original": original() && tab() !== "notes" },
                  ]}
                >
                  <Show when={tab() === "study"}>
                    <article aria-label="卦象与经传">
                      <section id="yi-verses" class={["yi-verses", sx.columns]}>
                        <div>
                          <h2 class="yi-label">卦辞</h2>
                          <blockquote>{h.guaci}</blockquote>
                          <Show when={!original()}>
                            <p>{h.guide.overview}</p>
                            <button
                              class={["yi-annotate", sx.action]}
                              onClick={() => excerpt(h.guaci)}
                            >
                              <Feather size={14} />
                              摘录卦辞
                            </button>
                          </Show>
                        </div>
                        <Show when={!original()}>
                          <aside class="yi-now">
                            <div class={sx.spread}>
                              <h2 class="yi-label">今读 · 情境练习</h2>
                              <select
                                class={sx.choose}
                                aria-label="切换生活情境"
                                value={String(selected())}
                                onChange={(e) =>
                                  choose(Number(e.currentTarget.value))
                                }
                              >
                                <For each={chapter().examples}>
                                  {(item, i) => (
                                    <option value={String(i())}>
                                      {item.label}
                                    </option>
                                  )}
                                </For>
                              </select>
                            </div>
                            <h3>{example().question}</h3>
                            <p>{example().action}</p>
                            <Show when={variation()}>
                              <p>{example().variation}</p>
                            </Show>
                            <small class={sx.caption}>
                              {picked().position}今读 ·{" "}
                              {h.guide.lines[example().line - 1]}
                            </small>
                            <div class={sx.links}>
                              <button
                                class={sx.action}
                                onClick={() =>
                                  switchTab(
                                    "lines",
                                    "yi-line-" + example().line,
                                  )
                                }
                              >
                                对照{picked().position} <ArrowRight size={15} />
                              </button>
                              <button
                                aria-expanded={variation() ? "true" : "false"}
                                onClick={() => choose(selected(), !variation())}
                              >
                                {variation() ? "收起变化" : "换个条件"}
                              </button>
                            </div>
                            <small class={sx.caption}>
                              回头验证 · {example().review}
                            </small>
                            <Show when={props.onReview}>
                              <button class={sx.action} onClick={review}>
                                <Feather size={14} />
                                {variation() ? "用新条件写复盘" : "写一则复盘"}
                              </button>
                            </Show>
                          </aside>
                        </Show>
                      </section>
                      <Show when={!original()}>
                        <section class="yi-divider" aria-label="上下卦">
                          <div class={["yi-pair", sx.pair]}>
                            <For each={[h.upper, h.lower]}>
                              {(t, i) => (
                                <div>
                                  <h3>
                                    <span>{t.symbol}</span>
                                    {i() === 0 ? "上卦 · 外卦" : "下卦 · 内卦"}
                                    　{t.name}为{t.image}
                                  </h3>
                                  <p>
                                    卦德为“{t.nature}”，五行属{t.element}
                                    ，后天方位{t.direction}。
                                  </p>
                                  <small>类象　{t.objects}</small>
                                </div>
                              )}
                            </For>
                          </div>
                          <YiStudy
                            hex={h}
                            mask={mask()}
                            onToggleLine={(i) => setMask((v) => v ^ (1 << i))}
                            onClear={() => setMask(0)}
                            onOpen={props.onOpen}
                            onLine={(line) =>
                              switchTab("lines", "yi-line-" + line)
                            }
                          />
                          <Commentaries hex={h} />
                        </section>
                      </Show>
                      <section class={["yi-divider", "yi-verses", sx.columns]}>
                        <div>
                          <h2 class="yi-label">彖传</h2>
                          <blockquote>{h.tuan}</blockquote>
                        </div>
                        <Show when={!original()}>
                          <aside>
                            <h3>从上下卦读起</h3>
                            <p>
                              下卦{h.lower.name}，取“{h.lower.nature}”；上卦
                              {h.upper.name}，取“{h.upper.nature}
                              ”。再读一次彖传，哪一句最能说明“{h.guide.theme}”？
                            </p>
                            <p>
                              读到吉、凶、悔、吝、无咎时，回头找一找，经文说的是谁在什么处境下做了什么。
                            </p>
                          </aside>
                        </Show>
                      </section>
                      <section class={["yi-divider", "yi-verses", sx.columns]}>
                        <div>
                          <h2 class="yi-label">大象传</h2>
                          <blockquote>{h.xiang[0]}</blockquote>
                        </div>
                        <Show when={!original()}>
                          <aside>
                            <h3>今日可试</h3>
                            <p>{h.guide.practice}</p>
                            <button
                              class={sx.action}
                              onClick={() => excerpt(h.xiang[0])}
                            >
                              <Feather size={14} />
                              摘录大象传
                            </button>
                          </aside>
                        </Show>
                      </section>
                      <Show when={h.wenyan?.length}>
                        <details class="yi-wenyan">
                          <summary>文言传 · 展开阅读</summary>
                          <For each={h.wenyan}>
                            {(text) => <blockquote>{text}</blockquote>}
                          </For>
                        </details>
                      </Show>
                      <button
                        class={["yi-continue", sx.action]}
                        onClick={() => switchTab("lines")}
                      >
                        继续细读爻辞 <ArrowRight size={16} />
                      </button>
                    </article>
                  </Show>
                  <Show when={tab() === "lines"}>
                    <article aria-label="爻辞详解">
                      <div class="yi-sequence">
                        <h2>自下而上，六个爻位</h2>
                        <Show when={!original()}>
                          <p>
                            从初爻读到上爻。选一个位置，对照爻辞、小象与白话。
                          </p>
                        </Show>
                        <nav
                          class={["yi-positions", sx.positions]}
                          aria-label="跳至爻位"
                        >
                          <For each={h.yaoci.slice(0, 6)}>
                            {(y, i) => (
                              <button
                                onClick={() => jump("yi-line-" + (i() + 1))}
                              >
                                <i class={{ broken: !h.bits[i()] }} />
                                {y.position}
                              </button>
                            )}
                          </For>
                        </nav>
                      </div>
                      <For each={h.yaoci.slice(0, 6)}>
                        {(y, i) => {
                          const study = createMemo(() => lineStudy(h, i()));
                          return (
                            <section
                              class={["yi-divider", "yi-verses", sx.columns]}
                              id={"yi-line-" + (i() + 1)}
                            >
                              <div>
                                <h3 class="yi-label">
                                  {y.position} · {h.bits[i()] ? "阳爻" : "阴爻"}
                                  {[1, 4].includes(i()) ? " · 得中" : ""}
                                </h3>
                                <blockquote>{y.text}</blockquote>
                                <div class="yi-small-xiang">
                                  <b>小象曰</b>
                                  <blockquote>{h.xiang[i() + 1]}</blockquote>
                                </div>
                              </div>
                              <Show when={!original()}>
                                <aside>
                                  <h3>白话理解</h3>
                                  <p>{study().gloss}</p>
                                  <Show when={!!(mask() & (1 << i()))}>
                                    <button
                                      class={sx.action}
                                      onClick={() =>
                                        switchTab("study", "yi-move")
                                      }
                                    >
                                      <ChevronLeft size={15} />
                                      返回试变 · 已选{y.position}
                                    </button>
                                  </Show>
                                  <Show when={i() + 1 === example().line}>
                                    <div class="yi-line-case">
                                      <h4>{example().question}</h4>
                                      <p>{example().action}</p>
                                      <Show when={variation()}>
                                        <p>{example().variation}</p>
                                      </Show>
                                      <small class={sx.caption}>
                                        以上为现代类比，回看时可以问自己，
                                        {example().review}
                                      </small>
                                    </div>
                                  </Show>
                                  <details>
                                    <summary>从爻位再看一层</summary>
                                    <p>{study().position}</p>
                                    <p>{study().structure}</p>
                                  </details>
                                  <button
                                    class={["yi-annotate", sx.action]}
                                    onClick={() => excerpt(y.text)}
                                  >
                                    <Feather size={14} />
                                    摘录{y.position}
                                  </button>
                                </aside>
                              </Show>
                            </section>
                          );
                        }}
                      </For>
                      <Show when={h.yaoci.length > 6}>
                        <section class="yi-divider">
                          <h3 class="yi-label">
                            {h.yaoci[6]?.position} · 特别用辞
                          </h3>
                          <blockquote>{h.yaoci[6]?.text}</blockquote>
                          <blockquote>{h.xiang[7]}</blockquote>
                          <Show when={!original()}>
                            <p>
                              乾有用九，坤有用六。两者均为六爻之外的特别用辞。
                            </p>
                          </Show>
                        </section>
                      </Show>
                      <button
                        class={["yi-continue", sx.action]}
                        onClick={() => switchTab("notes", "hex-note")}
                      >
                        写一页札记 <ArrowRight size={16} />
                      </button>
                    </article>
                  </Show>
                  <Show when={tab() === "notes"}>
                    <section class="yi-notes">
                      <label for="hex-note">{h.fullName} · 研习笔记</label>
                      <p>今天读到哪一句？记下一件想改变的小事。</p>
                      <textarea
                        id="hex-note"
                        data-lenis-prevent=""
                        value={props.note}
                        placeholder={
                          "经文原句：\n我的理解：\n仍有疑问：\n准备实践的一件事："
                        }
                        onInput={(e) => props.onNote(e.currentTarget.value)}
                      />
                      <div class={sx.spread}>
                        <span class={sx.quiet}>
                          当前浏览器自动保存 · {Array.from(props.note).length}{" "}
                          字
                        </span>
                        <button class={sx.action} onClick={props.onExport}>
                          <Download size={15} />
                          导出备份
                        </button>
                      </div>
                    </section>
                  </Show>
                  <footer class={["yi-source", sx.spread]}>
                    <div>
                      古经原文　
                      <a
                        href={h.source}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        维基文库《周易 · {h.name}》<ExternalLink size={12} />
                      </a>
                      <p>标点随底本。白话与生活举例为本站自编，供研习参考。</p>
                    </div>
                    <button onClick={props.onNotebook} class={sx.action}>
                      我的观易 <ArrowUpRight size={15} />
                    </button>
                  </footer>
                </div>
              </>
            );
          }}
        </Show>
      </div>
    </div>
  );
}
