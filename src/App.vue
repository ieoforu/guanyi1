<script setup>
import { ref, computed, watch, onMounted, onUnmounted, nextTick, defineAsyncComponent } from "vue";
import {
  BookOpen,
  Compass,
  Bookmark,
  ArrowUpRight,
  ArrowRight,
  Search,
  ChevronRight,
  ChevronLeft,
  Sun,
  Menu,
  X,
  Check,
  Feather,
  Library,
  History,
  Download,
  Plus,
  ExternalLink,
  CheckCircle2,
} from "lucide-vue-next";
import Hexagram from "./components/HexagramCanvas.vue";
import OriginJourney from "./components/OriginJourney.vue";
import HomeSections from "./components/HomeSections.vue";
import QimenRouteState from "./components/QimenRouteState.vue";
import { mergeStudyBackup } from "./studyBackup.js";
const ZiweiPage = defineAsyncComponent({
  loader: () => import("./components/ZiweiWorkbench.vue"),
  loadingComponent: QimenRouteState,
  errorComponent: QimenRouteState,
  delay: 200,
  timeout: 30000,
});
const QimenIntro = defineAsyncComponent({
  loader: () => import("./components/QimenWorkbench.vue"),
  loadingComponent: QimenRouteState,
  errorComponent: QimenRouteState,
  delay: 200,
  timeout: 30000,
});
import NavSigil from "./components/NavSigil.vue";
import AccessMark from "./components/AccessMark.vue";
import {account,openPanel,panel,restoreSession} from "./privateAccess.js";
const PrivateDesk=defineAsyncComponent(()=>import("./components/PrivateDesk.vue"));
import {
  animatePage,
  refreshMotion,
  startMotion,
  scrollTo as glideTo,
} from "./motion";
import {
  hexagrams,
  trigrams,
  palace,
  lineStudy,
} from "./engine";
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
const view = ref("home"),
  selected = ref(null),
  mobileMenu = ref(false),
  query = ref(""),
  trigram = ref("all"),
  onlySaved = ref(false),
  order = ref("wen"),
  detailTab = ref("study"),
  saved = ref(readLocal("saved", [])),
  learned = ref(readLocal("learned", [])),
  notes = ref(readLocal("notes", {})),
  records = ref(readLocal("records", []).filter((r) => r?.method !== "liuyao")),
  note = ref(""),
  toast = ref("");
let toastTimer;
watch(toast, () => {
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.value = ""), 3200);
});
watch(saved, (v) => writeLocal("saved", v), { deep: true });
watch(learned, (v) => writeLocal("learned", v), { deep: true });
watch(notes, (v) => writeLocal("notes", v), { deep: true });
watch(records, (v) => writeLocal("records", v), { deep: true });
watch(note, (v) => {
  if (selected.value) notes.value[selected.value.number] = v;
});
const navigation = [
  { key: "home", label: "观易", icon: Compass, sub: "太极生化 · 万象初生" },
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
  { key: "ziwei", label: "紫微斗数", icon: Compass, sub: "星曜为象 · 十二宫观人生" },
];
function transitionView(update) {
  if (
    !document.startViewTransition ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    update();
    return Promise.resolve();
  }
  const transition=document.startViewTransition(async () => {
    update();
    await nextTick();
  });
  // Resizing/rotating a phone can legitimately skip the visual transition.
  // Keep the committed navigation, and consume that expected ready rejection.
  transition.ready.catch(()=>{});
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
watch([panel, account], ([active, user]) => {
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
  if(parts[0]==='divination'){parts[0]='qimen';history.replaceState(null,'','#/qimen');}
  if(parts[0]==='explore'){
    history.replaceState(null,'','#/home');
    view.value='home';
    // WebKit needs the first layout before it can resolve the two dvh panels.
    nextTick(()=>requestAnimationFrame(()=>{
      document.querySelector('.journey-more')?.scrollIntoView({block:'start',behavior:'instant'});
    }));
    return;
  }
  const route = [...navigation.map(n => n.key), 'notebook', 'sources'].includes(parts[0])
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
  await nextTick();
  glideTo(0, { immediate: true });
}
async function openHex(h,tab='study') {
  await transitionView(() => {
    selected.value = h;
    detailTab.value = tab;
    note.value = notes.value[h.number] || "";
    view.value = "library";
    location.hash = "/hex/" + h.number;
  });
  await nextTick();
  glideTo(0, { immediate: true });
}
function navigate(key) {
  go(key);
}
let stopMotion;
onMounted(() => {
  syncRoute();
  stopMotion = startMotion();
  window.addEventListener("hashchange", syncRoute);
});
onUnmounted(() => {
  stopMotion?.();
  clearTimeout(toastTimer);
  window.removeEventListener("hashchange", syncRoute);
});
watch([view, selected], async () => {
  await nextTick();
  // Translating the home wrapper also moves its scroll snap positions.
  if (!['home','qimen','ziwei'].includes(view.value) || selected.value) animatePage();
  refreshMotion();
});
async function onQimenReady() {
  await nextTick();
  if (['qimen','ziwei'].includes(view.value) && !selected.value) {
    animatePage();
    refreshMotion();
  }
}
function toggle(arr, id) {
  const i = arr.indexOf(id);
  i < 0 ? arr.push(id) : arr.splice(i, 1);
}
const filtered = computed(() => {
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
    list = [...list].sort((a, b) => palace(a).trigram.n - palace(b).trigram.n);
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
const selectedPalace = computed(() =>
  selected.value ? palace(selected.value) : null,
);
const noteEntries = computed(() =>
  hexagrams.filter((h) => notes.value[h.number]?.trim()),
);
function download(name, content, type = "application/json") {
  const url = URL.createObjectURL(new Blob([content], { type }));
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
const importEl = ref(null);
async function importNotes(e) {
  const input = e.currentTarget || e.target;
  try {
    const f = input.files[0];
    if (!f) return;
    if (f.size > 5000000) throw new Error("备份文件过大");
    const data = JSON.parse(await f.text());
    const merged = mergeStudyBackup(
      { saved: saved.value, learned: learned.value, notes: notes.value, records: records.value },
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
</script>

<template>
  <div
    class="app-shell"
    :data-lenis-prevent="view === 'home' ? '' : null"
    :class="{ 'is-home': view === 'home' && !selected }"
  >
    <header class="global-nav">
      <div class="global-nav-inner">
        <AccessMark @home="go('home')"/>
        <PrivateDesk v-if="panel" :chart="panel.chart" :initial-registration="panel.registering" @close="panel=null"/>
        <nav class="desktop-navigation" aria-label="主要导航">
          <a
            v-for="n in navigation"
            :key="n.key"
            :href="'#/' + n.key"
            :class="{ active: view === n.key }"
            @click.prevent="navigate(n.key)"
            ><NavSigil :kind="n.key" />{{ n.label }}</a
          >
        </nav>
        <div class="nav-right">
          <button v-if="account" type="button" class="desk-trigger" @click="openPanel()">工作台</button>
          <button
            class="icon-button nav-menu-button"
            :aria-label="mobileMenu ? '关闭菜单' : '打开菜单'"
            :aria-expanded="mobileMenu"
            @click="mobileMenu = !mobileMenu"
          >
            <X v-if="mobileMenu" :size="21" /><Menu v-else :size="21" />
          </button>
        </div>
      </div>
      <nav v-if="mobileMenu" class="mobile-navigation" aria-label="手机导航">
        <a
          v-for="n in navigation"
          :key="n.key"
          :href="'#/' + n.key"
          @click.prevent="navigate(n.key)"
          ><NavSigil :kind="n.key" /><span
            >{{ n.label }}<small>{{ n.sub }}</small></span
          ><ArrowUpRight :size="17" /></a
        ><span class="mobile-nav-note">观其象 · 玩其辞 · 察其变</span>
      </nav>
    </header>
    <main>
      <header v-if="!['home', 'qimen', 'library', 'ziwei'].includes(view) || selected" class="topbar">
        <div class="breadcrumb">
          <span>研习手记</span><i>/</i
          ><span>{{
            selected
              ? selected.fullName
              : (navigation.find((n) => n.key === view)?.label || {notebook:'我的研习',sources:'典籍与方法'}[view])
          }}</span>
        </div>
        <div class="topbar-right">
          <span class="quiet-date">{{ nowLabel }}</span
          ><span class="edition">乙 · 学无止境</span
          ><button
            class="icon-button"
            aria-label="打开我的收藏"
            @click="go('notebook')"
          >
            <Bookmark :size="17" />
          </button>
        </div>
      </header>

      <OriginJourney v-if="view === 'home' && !selected" v-slot="{ replay }">
        <HomeSections @replay="replay" @library="go('library')" @qimen="go('qimen')" @ziwei="go('ziwei')" />
      </OriginJourney>
      <QimenIntro v-if="view === 'qimen' && !selected" @home="go('home')" @ready="onQimenReady" />
      <ZiweiPage v-if="view === 'ziwei' && !selected" name="紫微斗数" @ready="onQimenReady" />
      <div v-if="view === 'library' && !selected" class="page library-page">
        <section class="daily-panel" v-reveal>
          <div class="daily-visual">
            <span class="tiny-label">今日共读</span
            ><Hexagram :bits="today.bits" size="medium" /><span
              class="daily-number"
              >第二十卦</span
            >
          </div>
          <div class="daily-copy">
            <div class="eyebrow rust">静下心来，读一卦</div>
            <h2>
              {{ today.fullName }} <span>{{ today.guide.theme }}</span>
            </h2>
            <p class="classical">{{ today.xiang[0] }}</p>
            <p class="muted">{{ today.guide.practice }}</p>
          </div>
          <button
            class="round-arrow"
            aria-label="阅读观卦"
            @click="openHex(today)"
          >
            <ArrowUpRight :size="23" />
          </button>
        </section>
        <section class="learning-path" v-reveal>
          <div class="learning-path-heading">
            <div>
              <span class="eyebrow rust">初学不必一次读完</span>
              <h2>四步，读懂一卦。</h2>
            </div>
            <p>
              先看上下卦，再读卦辞与大象；最后细察爻位，把理解写回自己的处境。
            </p>
          </div>
          <div class="learning-path-grid">
            <button @click="openHex(today)">
              <span>01</span><b>辨上下卦</b>
              <p>从八卦的自然物象、卦德与内外关系进入。</p>
              <ArrowUpRight :size="17" />
            </button>
            <button @click="openHex(today)">
              <span>02</span><b>读卦辞与彖</b>
              <p>先找处境、条件与行动，不急着把吉凶当结论。</p>
              <ArrowUpRight :size="17" />
            </button>
            <button
              @click="
                openHex(today);
                detailTab = 'lines';
              "
            >
              <span>03</span><b>察六个爻位</b>
              <p>由初至上，看变化如何在不同阶段展开。</p>
              <ArrowUpRight :size="17" />
            </button>
            <button @click="go('notebook')">
              <span>04</span><b>留一页札记</b>
              <p>分开记录经文、他人讲解与自己的体会。</p>
              <ArrowUpRight :size="17" />
            </button>
          </div>
        </section>
        <section id="hex-library" class="hex-library">
          <div class="catalogue-caption">
            EXPLORE THE CHANGES <span>01 — 64</span>
          </div>
          <div class="section-title">
            <div>
              <div class="eyebrow">六十四种处境，六十四重智慧</div>
              <h2>六十四卦<span class="count">六十四 · 全</span></h2>
            </div>
            <div class="small-controls">
              <button
                class="text-button"
                :class="{ rust: onlySaved }"
                @click="onlySaved = !onlySaved"
              >
                <Bookmark :size="15" />{{
                  onlySaved ? "已收藏" : "只看收藏"
                }}</button
              ><select aria-label="卦序排列" v-model="order">
                <option value="wen">文王卦序</option>
                <option value="palace">八宫归类</option>
              </select>
            </div>
          </div>
          <div class="filter-bar">
            <div class="trigram-tabs" aria-label="按上卦筛选">
              <button
                :class="{ active: trigram === 'all' }"
                @click="trigram = 'all'"
              >
                全部</button
              ><button
                v-for="t in trigrams"
                :key="t.name"
                :class="{ active: trigram === t.name }"
                @click="trigram = t.name"
              >
                <span>{{ t.symbol }}</span
                >{{ t.name }}
              </button>
            </div>
            <label class="search"
              ><Search :size="16" /><input
                v-model="query"
                placeholder="搜索卦名、卦辞或关键词"
                aria-label="搜索六十四卦" /><button
                v-if="query"
                class="icon-button"
                aria-label="清空搜索"
                @click="query = ''"
              >
                <X :size="14" /></button
            ></label>
          </div>
          <p
            v-if="trigram !== 'all' || query || onlySaved"
            class="filter-result"
          >
            找到 {{ filtered.length }} 卦
            <span v-if="trigram !== 'all'">· 上卦为{{ trigram }}</span
            ><button
              class="text-button"
              @click="
                query = '';
                trigram = 'all';
                onlySaved = false;
              "
            >
              重置筛选
            </button>
          </p>
          <div class="hex-grid">
            <article
              v-for="h in filtered"
              :key="h.number"
              class="hex-card"
              v-reveal
            >
              <button class="card-main" @click="openHex(h)">
                <div class="card-top">
                  <span class="card-number">{{
                    String(h.number).padStart(2, "0")
                  }}</span
                  ><span class="tiny-label"
                    >{{ h.upper.image }}上 · {{ h.lower.image }}下</span
                  >
                </div>
                <div class="card-center">
                  <Hexagram :bits="h.bits" size="small" />
                  <div>
                    <h3>{{ h.name }}<span>卦</span></h3>
                    <p>{{ h.fullName }}</p>
                  </div>
                </div>
                <div class="card-bottom">
                  <span>{{ h.guide.theme }}</span
                  ><ArrowUpRight :size="15" />
                </div></button
              ><button
                class="card-bookmark"
                :class="{ marked: saved.includes(h.number) }"
                :aria-label="
                  (saved.includes(h.number) ? '取消收藏' : '收藏') +
                  h.name +
                  '卦'
                "
                @click="toggle(saved, h.number)"
              >
                <Bookmark
                  :size="14"
                  :fill="saved.includes(h.number) ? 'currentColor' : 'none'"
                /></button
              ><CheckCircle2
                v-if="learned.includes(h.number)"
                class="learned-indicator"
                :size="13"
              />
            </article>
          </div>
          <div v-if="!filtered.length" class="empty-state">
            <Search :size="30" />
            <h3>暂未找到相应的卦</h3>
            <p>试试卦名、序号，或“潜龙”等爻辞关键词。</p>
          </div>
          <div class="library-end">
            <span>☰</span> 从乾坤始，于未济续。易道无穷，日日有新。
          </div>
        </section>
      </div>

      <div v-if="selected" class="page detail-page">
        <div class="detail-nav">
          <button class="text-button" @click="go('library')">
            <ChevronLeft :size="16" />返回六十四卦
          </button>
          <div>
            <button
              class="icon-button"
              :disabled="selected.number === 1"
              aria-label="上一卦"
              @click="openHex(hexagrams[selected.number - 2])"
            >
              <ChevronLeft :size="18" /></button
            ><span>{{ selected.number }} / 64</span
            ><button
              class="icon-button"
              :disabled="selected.number === 64"
              aria-label="下一卦"
              @click="openHex(hexagrams[selected.number])"
            >
              <ChevronRight :size="18" />
            </button>
          </div>
        </div>
        <section class="detail-heading">
          <div class="large-gua">
            <Hexagram :bits="selected.bits" size="large" />
          </div>
          <div class="detail-heading-copy">
            <div class="eyebrow rust">
              第 {{ String(selected.number).padStart(2, "0") }} 卦 ·
              {{ selectedPalace.trigram.name }}宫{{
                selectedPalace.trigram.element
              }}
              · {{ selectedPalace.type }}
            </div>
            <h1>
              {{ selected.fullName }}<span>{{ selected.guide.theme }}</span>
            </h1>
            <p>
              {{ selected.upper.name }}上{{ selected.lower.name }}下 ·
              {{ selected.guide.tag }}
            </p>
            <div class="detail-actions">
              <button class="secondary" @click="toggle(saved, selected.number)">
                <Bookmark
                  :size="15"
                  :fill="
                    saved.includes(selected.number) ? 'currentColor' : 'none'
                  "
                />{{
                  saved.includes(selected.number) ? "已收藏" : "收藏此卦"
                }}</button
              ><button
                class="secondary"
                :class="{ done: learned.includes(selected.number) }"
                @click="toggle(learned, selected.number)"
              >
                <Check :size="15" />{{
                  learned.includes(selected.number)
                    ? "已完成研习"
                    : "标记已研习"
                }}
              </button>
            </div>
          </div>
          <span class="ghost-symbol">{{ selected.symbol }}</span>
        </section>
        <div class="page-tabs">
          <button
            :class="{ active: detailTab === 'study' }"
            @click="detailTab = 'study'"
          >
            卦象与经传</button
          ><button
            :class="{ active: detailTab === 'lines' }"
            @click="detailTab = 'lines'"
          >
            爻辞详解 <span>6</span></button
          ><button
            :class="{ active: detailTab === 'notes' }"
            @click="detailTab = 'notes'"
          >
            我的札记 <Feather :size="14" />
          </button>
        </div>
        <div class="reading-layout">
          <div class="reading-main">
            <template v-if="detailTab === 'study'"
              ><section class="reading-section" v-reveal>
                <div class="section-kicker">01 / 先观其象</div>
                <h2>这一卦，讲什么？</h2>
                <p class="prose">{{ selected.guide.overview }}</p>
                <div class="trigram-pair">
                  <div
                    v-for="(t, i) in [selected.upper, selected.lower]"
                    :key="i"
                  >
                    <span>{{ t.symbol }}</span>
                    <div>
                      <strong
                        >{{ i === 0 ? "上卦 · 外卦" : "下卦 · 内卦" }}
                        {{ t.name }}为{{ t.image }}</strong
                      >
                      <p>
                        卦德为“{{ t.nature }}”，五行属{{
                          t.element
                        }}，后天方位{{ t.direction }}。
                      </p>
                      <small>类象：{{ t.objects }}</small>
                    </div>
                  </div>
                </div>
                <div class="insight">
                  <Feather :size="19" />
                  <div>
                    <b>把卦义带回日常</b>
                    <p>{{ selected.guide.practice }}</p>
                  </div>
                </div>
              </section>
              <section class="reading-section" v-reveal>
                <div class="section-kicker">02 / 玩其辞</div>
                <h2>卦辞</h2>
                <blockquote>{{ selected.guaci }}</blockquote>
                <p class="prose">
                  卦辞从全局提示这类处境中的条件与取舍。阅读“吉、凶、悔、吝、无咎”时，应连同前面的行为、位置和时机理解；它们不是脱离条件的结果标签。
                </p>
                <h3>彖传 · 从整体解释卦义</h3>
                <p class="original-text">{{ selected.tuan }}</p>
                <p class="prose">
                  对照上下卦的“{{ selected.lower.nature }}”与“{{
                    selected.upper.nature
                  }}”，再找出彖传如何解释卦名和卦辞。重卦里既有内外之别，也有事情发展的不同层次，不宜把一个自然物象直接等同于现实结局。
                </p>
              </section>
              <section class="reading-section" v-reveal>
                <div class="section-kicker">03 / 观象取法</div>
                <h2>大象传</h2>
                <blockquote>{{ selected.xiang[0] }}</blockquote>
                <p class="prose">
                  大象由{{ selected.upper.image }}与{{
                    selected.lower.image
                  }}的关系取法，把自然变化转成修身与处事的提醒。阅读时可依次问：看见了什么自然结构？古人由此提出什么行动？放在今天有哪些适用条件？
                </p>
                <button
                  class="text-button rust"
                  @click="
                    detailTab = 'lines';
                    scrollToReading();
                  "
                >
                  继续细读爻辞 <ArrowRight :size="16" />
                </button>
              </section>
              <section
                v-if="selected.wenyan?.length"
                class="reading-section"
                v-reveal
              >
                <details>
                  <summary>文言传 · 展开阅读</summary>
                  <p
                    class="original-text"
                    v-for="(w, i) in selected.wenyan"
                    :key="i"
                  >
                    {{ w }}
                  </p>
                </details>
              </section></template
            >
            <template v-if="detailTab === 'lines'"
              ><div class="section-intro">
                <div class="eyebrow rust">自下而上 · 由初至极</div>
                <h2>六个位置，六重变化</h2>
                <p>
                  初爻在下，上爻在上。以下依经文顺序逐爻阅读；白话与结构说明为本站自编学习札记。
                </p>
              </div>
              <section
                v-for="(y, i) in selected.yaoci.slice(0, 6)"
                :key="i"
                class="line-study"
                v-reveal
              >
                <div class="line-study-title">
                  <span class="line-index">{{
                    String(i + 1).padStart(2, "0")
                  }}</span>
                  <h3>{{ y.position }}</h3>
                  <span class="line-tag"
                    >{{ selected.bits[i] ? "阳爻" : "阴爻"
                    }}{{ [1, 4].includes(i) ? " · 得中" : "" }}</span
                  >
                </div>
                <blockquote>{{ y.text }}</blockquote>
                <div class="small-xiang">
                  <b>小象曰</b>
                  <p>{{ selected.xiang[i + 1] }}</p>
                </div>
                <h4>白话理解</h4>
                <p class="prose">{{ lineStudy(selected, i).gloss }}</p>
                <h4>从爻位再看一层</h4>
                <p>{{ lineStudy(selected, i).position }}</p>
                <p class="structure-note">
                  {{ lineStudy(selected, i).structure }}
                </p>
              </section>
              <section
                v-if="selected.yaoci.length > 6"
                class="reading-section"
                v-reveal
              >
                <h3>{{ selected.yaoci[6].position }} · 特别用辞</h3>
                <blockquote>{{ selected.yaoci[6].text }}</blockquote>
                <p>{{ selected.xiang[7] }}</p>
                <p class="muted">
                  用九、用六为乾坤特有，不是第七条爻；应与六个爻位分别理解。
                </p>
              </section></template
            >
            <template v-if="detailTab === 'notes'"
              ><div class="section-intro">
                <div class="eyebrow rust">我的观卦札记</div>
                <h2>把所读，变成所得。</h2>
                <p>
                  记录一处触动、一条疑问，或一个可以实践的改变。文字随输入保存在当前浏览器中。
                </p>
              </div>
              <label class="note-label" for="hex-note"
                >{{ selected.fullName }} · 研习笔记</label
              ><textarea
                id="hex-note"
                class="note-editor"
                v-model="note"
                placeholder="今天读到哪一句？\n\n经文原句：\n我的理解：\n仍有疑问：\n准备实践的一件事："
              ></textarea>
              <div class="note-footer">
                <span
                  ><CheckCircle2 :size="14" /> 当前浏览器自动保存 ·
                  {{ note.length }} 字</span
                ><button class="secondary" @click="exportNotes">
                  <Download :size="14" />导出备份
                </button>
              </div></template
            >
            <p class="source-line">
              古经原文：<a
                :href="selected.source"
                target="_blank"
                rel="noopener noreferrer"
                >维基文库《周易 · {{ selected.name }}》
                <ExternalLink :size="11"
              /></a>
              · 标点随底本，白话札记为本站自编。
            </p>
          </div>
          <aside class="reading-aside">
            <div class="aside-note">
              <span class="eyebrow">研习次第</span>
              <h3>先读懂，再会通。</h3>
              <ol>
                <li>辨上下卦，观察自然之象</li>
                <li>读卦辞，寻找处境与条件</li>
                <li>读彖传、大象，把握整体</li>
                <li>自初至上，细读爻位变化</li>
                <li>回到现实，写下一点所得</li>
              </ol>
            </div>
            <div class="aside-quote">
              “君子居则观其象<br />而玩其辞。”<span>慢一点，读出变化。</span>
            </div>
          </aside>
        </div>
      </div>

      <div v-if="view === 'notebook' && !selected" class="page notebook-page">
        <div class="page-heading">
          <div class="eyebrow rust">日日有所得，时时可回看</div>
          <h1>我的研习<span>读过的卦，走过的路。</span></h1>
          <p>记录保存在当前浏览器。更换设备或清理浏览器前，请导出备份。</p>
        </div>
        <div class="stats-row">
          <div>
            <span>研习进度</span
            ><strong>{{ learned.length }}<small>/ 64 卦</small></strong>
          </div>
          <div>
            <span>我的收藏</span
            ><strong>{{ saved.length }}<small>卦</small></strong>
          </div>
          <div>
            <span>研习札记</span
            ><strong>{{ noteEntries.length }}<small>篇</small></strong>
          </div>
          <div>
            <span>待读之卦</span
            ><strong>{{ 64 - learned.length }}<small>卦</small></strong>
          </div>
        </div>
        <div class="backup-actions">
          <button class="secondary" @click="exportNotes">
            <Download :size="15" />导出全部备份</button
          ><button class="secondary" @click="importEl.click()">
            <Plus :size="15" />导入备份</button
          ><input
            ref="importEl"
            type="file"
            accept=".json,application/json"
            hidden
            @change="importNotes"
          />
        </div>
        <section class="notebook-section">
          <h2>
            收藏的卦 <span>{{ saved.length }}</span>
          </h2>
          <div v-if="saved.length" class="saved-list">
            <button
              v-for="h in hexagrams.filter((h) => saved.includes(h.number))"
              :key="h.number"
              @click="openHex(h)"
            >
              <Hexagram :bits="h.bits" size="tiny" />
              <div>
                <h3>{{ h.fullName }}</h3>
                <small>{{ h.guide.theme }}</small>
              </div>
              <ArrowUpRight :size="16" />
            </button>
          </div>
          <div v-else class="empty-state">
            <Bookmark :size="28" />
            <p>遇见有触动的卦，就把它收藏起来。</p>
            <button class="text-button rust" @click="go('library')">
              去读一卦 <ArrowRight :size="14" />
            </button>
          </div>
        </section>
        <section class="notebook-section">
          <h2>
            我的札记 <span>{{ noteEntries.length }}</span>
          </h2>
          <div v-if="noteEntries.length" class="note-list">
            <button
              v-for="h in noteEntries"
              :key="h.number"
              @click="openHex(h,'notes')"
            >
              <h3>{{ h.fullName }}</h3>
              <p>{{ notes[h.number] }}</p>
              <span>继续书写 <Feather :size="14" /></span>
            </button>
          </div>
          <div v-else class="empty-state">
            <Feather :size="27" />
            <p>进入任一卦的“我的札记”，写下第一点所得。</p>
          </div>
        </section>
      </div>

      <div v-if="view === 'sources' && !selected" class="page sources-page">
        <div class="page-heading">
          <div class="eyebrow rust">知其所本，亦知其边界</div>
          <h1>典籍与方法<span>每一步，都有来处。</span></h1>
          <p>把古经原文、后世术数和本站编写的学习内容分清，才能认真会通。</p>
        </div>
        <div class="sources-layout">
          <section class="paper-panel source-card">
            <span class="source-no">01</span>
            <h2>《周易》古经与十翼</h2>
            <p>
              六十四卦的卦辞、384
              条爻辞、大象、小象和彖传，由维基文库各卦页面的公版古文整理；乾坤另含用九、用六和文言。页面保留标点与底本异文差异，必要时请比较其他校本。
            </p>
            <p>
              白话、主题标签、实践建议与爻位说明为本站自编学习札记，是帮助初学者入门的解释，不代表唯一经义。相应、得位、得中等结构也不等于吉凶结论。
            </p>
            <a
              href="https://zh.wikisource.org/zh-hans/周易"
              target="_blank"
              rel="noopener noreferrer"
              >维基文库《周易》 <ExternalLink :size="14"
            /></a>
          </section>
          <section class="paper-panel source-card">
            <span class="source-no">02</span>
            <h2>八卦取象 · 从三画到重卦</h2>
            <p>
              乾、兑、离、震、巽、坎、艮、坤由三画组成，既可观察天、泽、火、雷、风、水、山、地，也包含健、悦、丽、动、入、陷、止、顺等卦德。八卦上下相重，形成六十四卦。
            </p>
            <p>
              下卦可视作内在、基础或事情前段，上卦可视作外在、表现或后段；这是阅读结构的入口，不是机械对应。相同卦象放入不同经文与时代语境，也会呈现不同层次。
            </p>
            <p>
              阅读时可依次问：两种自然物象如何相遇？卦名点出了什么矛盾或方向？彖传怎样解释卦辞？大象又把这种结构转化成何种修身与处事之道？
            </p>
            <p>
              爻位从下往上排列：初为开始，二多居内卦之中，三临内外之交，四初入外卦，五居上卦之中，上为发展之极。得位、得中、相应等结构只提供观察线索，不能脱离爻辞直接判定吉凶。
            </p>
            <a
              href="https://zh.wikisource.org/zh-hans/周易"
              target="_blank"
              rel="noopener noreferrer"
              >从《周易》原文开始 <ExternalLink :size="14"
            /></a>
          </section>
          <section class="paper-panel source-card">
            <span class="source-no">03</span>
            <h2>研习与局例的保存</h2>
            <p>笔记、收藏与奇门局例保存在当前浏览器。研习资料可在“我的研习”导出备份；奇门原始报告与追加回访可在“奇门遁甲”导出。</p>
            <p>奇门采用固定的时家转盘拆补规则，规则版本、采用原文、排盘核对与各轮进度，在奇门页面逐项列出。</p>
            <button class="text-button rust" @click="go('qimen')">查看奇门遁甲 <ArrowRight :size="14" /></button>
          </section>
          <section class="paper-panel source-card">
            <span class="source-no">04</span>
            <h2>一卦的完整研习次第</h2>
            <p>
              第一次阅读，先只看卦名、上下卦与卦辞，用一句话写下“这是什么处境”。第二次再读彖传与大象，分辨文本是在解释卦义，还是提出行动方式。
            </p>
            <p>
              第三次逐条阅读爻辞与小象，留意同一主题怎样随位置改变。不要把六条爻辞拼成单一故事，也不要离开具体语句只谈阴阳符号。
            </p>
            <p>
              最后把古经原文、参考讲解与个人联想分栏记录：哪些来自文本，哪些来自解释，哪些能回到现实验证。隔一段时间重读，往往比追求一次性的答案更有所得。
            </p>
            <button class="text-button rust" @click="openHex(today)">
              从今日共读开始 <ArrowRight :size="14" />
            </button>
          </section>
        </div>
      </div>

      <footer class="site-footer">
        <span class="footer-brand">观易 <i>·</i> 以象观物，以易观心。</span
        ><span class="origin-footer-links"><button @click="go('notebook')">我的研习</button><button v-if="view !== 'ziwei'" @click="go('sources')">典籍与方法</button><span>古经为本 · 学习为用</span></span>
      </footer>
    </main>
    <nav class="mobile-quick-nav" :style="{gridTemplateColumns:`repeat(${navigation.length},1fr)`}" aria-label="手机快捷导航">
      <button v-for="n in navigation" :key="n.key" :class="{ active: view === n.key }" @click="go(n.key)"><NavSigil :kind="n.key" /><span>{{ n.label }}</span></button>
    </nav>
    <Transition name="toast"
      ><div v-if="toast" class="toast-message" role="status">
        <CheckCircle2 :size="17" />{{ toast }}
      </div></Transition
    >
  </div>
</template>

<style scoped>
.nav-right:has(.desk-trigger){display:flex;gap:12px;align-items:center}
.desk-trigger{border:1px solid #c8a46b66;border-radius:30px;padding:6px 12px;background:#dfb7750d;color:#edcf9b;font:13px var(--serif);letter-spacing:.12em;white-space:nowrap;cursor:pointer}
</style>
