import type { Example, Viewpoint } from "../perspectives";
import { For, Show, createSignal, onSettled } from "solid-js";
import type { JSX } from "@solidjs/web";
import { filmRoute, filmSeconds } from "../three/dipperTimeline.ts";
import { drawHorizon } from "../three/inkHorizon.ts";
import ZiweiOrbit from "./ZiweiOrbit.tsx";
import { account, openPanel, panel } from "../privateAccess.js";
import AccessMark from "./AccessMark.tsx";
import DipperFilm from "./DipperFilm.tsx";
import LandingFilm from "./LandingFilm.tsx";
import LandingSymbols from "./LandingSymbols.tsx";
import { sx } from "./Landing.stylex";
import "./Landing.css";

const paths = [
  {
    key: "qimen",
    label: "奇门遁甲",
    action: "问一件事",
    symbol: "qimen",
    tab: "qtab",
    panel: "ask",
    caption: "问事 · 等书面录用",
    title: "周五前，能收到书面录用通知吗？",
    copy: "先别急着提离职。面试通过、内部审批、发出录用通知是三步。先问清审批走到哪一步，再给自己定个回看的日子。",
    quote:
      "「您好，想确认一下，目前审批到哪一步了？预计哪天能收到写明岗位和待遇的录用通知？」",
    link: "进入奇门问事",
    destination: "qimen",
  },
  {
    key: "ziwei",
    label: "紫微斗数",
    action: "看命盘",
    symbol: "ziwei",
    tab: "ztab",
    panel: "reflect",
    caption: "观己 · 职业选择",
    title: "我想换的，究竟是岗位还是工作方式？",
    copy: "排好命盘后，可以从官禄宫读起。挑一条和工作有关的解读，回想过去做得最投入的一次项目，看看哪些地方吻合，哪些地方和经历有出入。",
    quote:
      "如果我最在意的是自主权，新岗位上有哪些事能由我拍板？接受之前，值得和未来的主管谈一谈。",
    link: "进入紫微斗数",
    destination: "ziwei",
  },
  {
    key: "library",
    label: "易经",
    action: "读一卦",
    symbol: "yi",
    tab: "ytab",
    panel: "read",
    caption: "读卦 · 风地观",
    title: "「观我生，进退。」",
    copy: "《周易》观卦六三谈到进退。放回换工作的处境，可以先看看自己手里已有的条件，再想哪一天适合开口提离职。",
    quote:
      "把已经确认的待遇、还没落笔的承诺、自己能承受的空窗期分开写。如果入职推迟一个月，我还能从容安排吗？",
    link: "读第二十卦 · 风地观",
    destination: "hex/20",
  },
] as const;

const stories = [
  {
    id: "job",
    label: "求职",
    lead: "收到口头录用，",
    question: "现在能提离职吗？",
    readings: paths,
  },
  {
    id: "rent",
    label: "租房",
    lead: "钥匙已经交了，",
    question: "押金迟迟没退怎么办？",
    readings: [
      {
        caption: "问事 · 退租押金",
        title: "这笔押金能全额退回吗？",
        copy: "交接完成后，先找出合同约定的退款期限，再把交接照片、水电结清单和押金凭证放在一起。到账前，别急着把这笔钱安排出去。",
        quote:
          "「您好，我们已经完成交接，想确认一下押金的退回时间。如有扣费，可以发一份明细和依据吗？」",
        link: "按退租进度问事",
        destination: "qimen",
      },
      {
        caption: "观己 · 居住选择",
        title: "下次租房，我最想安顿好什么？",
        copy: "从田宅宫读起，回想上一次住得最踏实的地方。让你安心的是空间本身，还是清楚的合约和稳定的邻里关系？",
        quote:
          "下次看房时，除了采光和通勤，我还会问清楚日常维修由谁负责、退租时怎么交接。",
        link: "从居住主题看命盘",
        destination: "ziwei",
      },
      {
        caption: "读卦 · 火山旅",
        title: "「山上有火，旅。」",
        copy: "旅卦写人在外暂居。把目光放回眼前，回想搬进来和搬出去时，哪些情况双方都亲眼见过、留下了记录？",
        quote: "把入住清单与退租清单并排放好。哪些是新添的损伤，哪些原来就有？",
        link: "读第五十六卦 · 火山旅",
        destination: "hex/56",
      },
    ],
  },
  {
    id: "business",
    label: "合作",
    lead: "朋友约我合作，",
    question: "现在就开始做吗？",
    readings: [
      {
        caption: "问事 · 等签约",
        title: "合作意向能落到正式合同上吗？",
        copy: "开始投入时间前，先对一版交付范围、验收标准和付款节点。口头说过的事，双方各写一遍，往往能发现遗漏。",
        quote:
          "「我把第一阶段的工作列好了。我们能一起核对一下验收条件、付款时间和签字人吗？」",
        link: "按合作进度问事",
        destination: "qimen",
      },
      {
        caption: "观己 · 合伙关系",
        title: "一起做事，怎样分工最自在？",
        copy: "从官禄宫和交友宫读起。选一次合作最顺畅的经历，想想自己在做什么、对方补上了什么。",
        quote:
          "遇上临时改需求的情况，哪些事可以各自拍板，哪些必须两个人都同意？",
        link: "从合作主题看命盘",
        destination: "ziwei",
      },
      {
        caption: "读卦 · 天火同人",
        title: "「天与火，同人。」",
        copy: "同人卦让人想到，同行要有共同的方向。把这次合作最重要的目标各自写成一句话，再交换着读。",
        quote: "如果项目只能做好一件事，我们最想交付的东西一样吗？",
        link: "读第十三卦 · 天火同人",
        destination: "hex/13",
      },
    ],
  },
] as const;
type FollowExample = (to: Viewpoint, example: Example) => void;

function Glyph(props: { name: string; class?: string }) {
  return (
    <svg class={props.class} aria-hidden="true">
      <use href={"#" + props.name} />
    </svg>
  );
}

function Horizon() {
  let canvas!: HTMLCanvasElement;
  onSettled(() => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    function resize() {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      const ratio = Math.min(
        devicePixelRatio,
        2,
        Math.sqrt(4_500_000 / (w * h)),
      );
      const width = Math.round(w * ratio),
        height = Math.round(h * ratio);
      if (width === canvas.width && height === canvas.height) return;
      canvas.width = width;
      canvas.height = height;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawHorizon(ctx, w, h);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    return () => observer.disconnect();
  });
  return (
    <canvas
      class="ink-horizon"
      ref={(el) => {
        canvas = el;
      }}
      aria-hidden="true"
    />
  );
}

function Examples(props: {
  onExample?: FollowExample;
  follow: (e: MouseEvent, key: string) => void;
}) {
  const [selected, select] = createSignal(0);
  const [story, choose] = createSignal(0);
  const current = () => stories[story()];
  const buttons: HTMLButtonElement[] = [];
  const move: JSX.EventHandler<HTMLButtonElement, KeyboardEvent> = (event) => {
    const count = paths.length;
    let next = selected();
    switch (event.key) {
      case "ArrowLeft":
        next = (next + count - 1) % count;
        break;
      case "ArrowRight":
        next = (next + 1) % count;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = count - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    select(next);
    buttons[next].focus();
  };
  return (
    <section
      id="example"
      tabindex="-1"
      class="cases"
      aria-labelledby="question"
    >
      <div class="case-lead">
        <p class="case-title">生活实例</p>
        <div class="story-picker" role="group" aria-label="选择生活实例">
          <For each={stories}>
            {(entry, i) => (
              <button
                type="button"
                aria-pressed={story() === i() ? "true" : "false"}
                onClick={() => choose(i())}
              >
                {entry.label}
              </button>
            )}
          </For>
        </div>
        <h2 id="question" aria-live="polite">
          {current().lead}
          <br class="phone-break" />
          {current().question}
        </h2>
      </div>
      <div class="case-reading">
        <div role="tablist" class="tabs" aria-label="从三个角度看这件事">
          <For each={paths}>
            {(item, index) => (
              <button
                type="button"
                role="tab"
                id={item.tab}
                aria-controls={item.panel}
                ref={(el) => {
                  buttons[index()] = el;
                }}
                aria-selected={selected() === index() ? "true" : "false"}
                tabindex={selected() === index() ? 0 : -1}
                onClick={() => select(index())}
                onKeyDown={move}
              >
                {item.label}
              </button>
            )}
          </For>
        </div>
        <For each={paths}>
          {(item, index) => {
            const reading = () => current().readings[index()];
            return (
              <article
                id={item.panel}
                role="tabpanel"
                aria-labelledby={item.tab}
                class="panel"
                hidden={selected() !== index()}
              >
                <div class="illustration">
                  <Glyph name={item.symbol} />
                  <span>{reading().caption}</span>
                </div>
                <div class="landing-insight">
                  <h3>{reading().title}</h3>
                  <p>{reading().copy}</p>
                  <blockquote>{reading().quote}</blockquote>
                  <a
                    class="home-link"
                    href={"#/" + reading().destination}
                    onClick={(e) => {
                      if (
                        !props.onExample ||
                        e.button ||
                        e.metaKey ||
                        e.ctrlKey ||
                        e.shiftKey ||
                        e.altKey
                      )
                        return props.follow(e, reading().destination);
                      e.preventDefault();
                      props.onExample(item.key, current().id);
                    }}
                  >
                    {reading().link}
                    <Glyph name="arr" />
                  </a>
                </div>
              </article>
            );
          }}
        </For>
      </div>
    </section>
  );
}

export default function Landing(props: {
  onNavigate: (key: string) => void;
  onReadExample: () => void;
  onExample?: FollowExample;
}) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const [playing, setPlaying] = createSignal(!reduce.matches);
  const [film, setFilm] = createSignal<"genesis" | "stars" | null>(null);
  const skyLabel = () => (playing() ? "暂停星盘" : "播放星盘");
  onSettled(() => {
    const change = () => setPlaying(!reduce.matches);
    reduce.addEventListener("change", change);
    return () => reduce.removeEventListener("change", change);
  });
  function follow(event: MouseEvent, key: string) {
    if (
      event.button ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    if (key === filmRoute) setFilm("stars");
    else if (key === "hex/20") props.onReadExample();
    else props.onNavigate(key);
  }
  function jump(event: MouseEvent, id: string) {
    event.preventDefault();
    const target = document.getElementById(id);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({
      behavior: reduce.matches ? "instant" : "smooth",
      block: "start",
    });
  }
  return (
    <div class="gy-landing">
      <LandingSymbols />
      <section
        class="landing-hero"
        id="home"
        tabindex="-1"
        aria-label="观易首页"
      >
        <Horizon />
        <a
          class="opening-dial"
          href="#/explore/stars"
          aria-label="打开紫微垣星图，认识北斗七星与南斗六星"
        >
          <ZiweiOrbit paused={!playing() || !!film() || !!panel()} />
        </a>
        <header>
          <AccessMark class="brand" onHome={() => props.onNavigate("home")}>
            <Glyph class="logo" name="logo" />
            <span class="brand-text">
              <b>观易</b>
              <small>GUAN YI</small>
            </span>
          </AccessMark>
          <nav class="center" aria-label="主导航">
            <a
              href="#/home"
              aria-current="page"
              onClick={(e) => follow(e, "home")}
            >
              首页
            </a>
            <For each={[paths[2], paths[0], paths[1]]}>
              {(item) => (
                <a href={"#/" + item.key} onClick={(e) => follow(e, item.key)}>
                  {item.label}
                </a>
              )}
            </For>
          </nav>
          <div class={sx.accountLinks}>
            <button
              class="sound"
              type="button"
              aria-label={skyLabel()}
              title={skyLabel()}
              onClick={() => setPlaying((x) => !x)}
            >
              <Glyph name={playing() ? "pause" : "play"} />
            </button>
            <Show when={account()}>
              <button
                class={["book", sx.desk]}
                type="button"
                onClick={() => openPanel()}
              >
                工作台
              </button>
            </Show>
            <a
              class="book"
              href="#/notebook"
              onClick={(e) => follow(e, "notebook")}
            >
              <Glyph name="book" />
              我的观易
            </a>
          </div>
        </header>
        <div class="headline">
          <h1>
            <span>观天察地</span>
            <i aria-hidden="true">易</i>
          </h1>
          <p>知变 · 明理 · 观己</p>
        </div>
        <nav class="chapter-links" aria-label="观易图卷">
          <button
            class="watch"
            type="button"
            aria-haspopup="dialog"
            onClick={() => setFilm("genesis")}
          >
            <Glyph name="play" />
            易之演化<small>01:08</small>
          </button>
          <a href="#/explore" aria-label="五行生克同流">
            五行<span>生克</span>
          </a>
          <a href="#/explore/bagua" aria-label="后天八卦">
            <span>后天</span>八卦
          </a>
          <a href="#/explore/palaces" aria-label="奇门九宫">
            <span>奇门</span>九宫
          </a>
          <a
            class="star-watch"
            href={filmRoute}
            aria-haspopup="dialog"
            onClick={(e) => follow(e, filmRoute)}
          >
            <Glyph name="play" />
            紫微垣<small>00:{filmSeconds}</small>
          </a>
        </nav>
        <nav aria-label="从这里开始" class="paths">
          <For each={paths}>
            {(item) => (
              <a href={"#/" + item.key} onClick={(e) => follow(e, item.key)}>
                <Glyph name={item.symbol} class="emblem" />
                <span class="path-text">
                  <strong>{item.action}</strong>
                  <small>{item.label}</small>
                </span>
                <Glyph class="path-arrow" name="arr" />
              </a>
            )}
          </For>
        </nav>
        <a href="#example" class="examples" onClick={(e) => jump(e, "example")}>
          生活实例 <Glyph name="chev" />
        </a>
      </section>
      <Examples follow={follow} onExample={props.onExample} />
      <footer>
        <nav class="endlinks" aria-label="延伸阅读">
          <a
            href="#/home"
            aria-label="回到首页"
            onClick={(e) => jump(e, "home")}
          >
            <Glyph class="logo" name="logo" />
            观易
          </a>
          <a href="#/explore">五行与八卦</a>
          <a href="#/sources" onClick={(e) => follow(e, "sources")}>
            典籍与方法
          </a>
          <a href="#/home" onClick={(e) => jump(e, "home")}>
            回到顶部 ↑
          </a>
        </nav>
      </footer>
      <Show when={film() === "genesis"}>
        <LandingFilm onClose={() => setFilm(null)} />
      </Show>
      <Show when={film() === "stars"}>
        <DipperFilm
          onClose={() => setFilm(null)}
          onRead={() => {
            setFilm(null);
            location.hash = "/explore/stars";
          }}
        />
      </Show>
    </div>
  );
}
