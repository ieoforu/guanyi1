import { For, Show, createEffect, createSignal, onSettled } from "solid-js";
import type { JSX } from "@solidjs/web";
import { createOpening } from "../three/celestialOpening.js";
import { account, openPanel, panel } from "../privateAccess.js";
import AccessMark from "./AccessMark.tsx";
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
    copy: "先别急着提离职。面试通过、内部审批、发出录用通知是三步。选「求职」里的「已面试，等书面录用」，到周五再核对进展。",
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

function Glyph(props: { name: string; class?: string }) {
  return (
    <svg class={props.class} aria-hidden="true">
      <use href={"#" + props.name} />
    </svg>
  );
}

function Sky(props: { running: boolean }) {
  let canvas!: HTMLCanvasElement;
  let scene: ReturnType<typeof createOpening> | undefined;
  const [visible, setVisible] = createSignal(false);
  const [awake, setAwake] = createSignal(!document.hidden);
  let time = 1.2;
  onSettled(() => {
    scene = createOpening(canvas, { landing: true });
    function resize() {
      scene.resize();
      scene.draw(time);
    }
    resize();
    const size = new ResizeObserver(resize);
    const viewport = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    const visibility = () => setAwake(!document.hidden);
    size.observe(canvas);
    viewport.observe(canvas);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      size.disconnect();
      viewport.disconnect();
      document.removeEventListener("visibilitychange", visibility);
    };
  });
  createEffect(
    () => visible() && awake() && props.running,
    (animate) => {
      if (!animate) return;
      let last = 0;
      let frame = requestAnimationFrame(draw);
      function draw(now: number) {
        if (!last || now - last >= 32) {
          if (last) time += Math.min(0.09, (now - last) / 1000);
          last = now;
          scene.draw(time);
        }
        frame = requestAnimationFrame(draw);
      }
      return () => cancelAnimationFrame(frame);
    },
  );
  return (
    <canvas
      id="sky"
      ref={(el) => {
        canvas = el;
      }}
      aria-hidden="true"
    />
  );
}

function Examples(props: { follow: (e: MouseEvent, key: string) => void }) {
  const [selected, select] = createSignal(0);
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
      <p class="landing-eyebrow">生活实例 · 求职</p>
      <h2 id="question">
        收到口头录用，
        <br class="phone-break" />
        现在能提离职吗？
      </h2>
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
        {(item, index) => (
          <article
            id={item.panel}
            role="tabpanel"
            aria-labelledby={item.tab}
            class="panel"
            hidden={selected() !== index()}
          >
            <div class="illustration">
              <Glyph name={item.symbol} />
              <span>{item.caption}</span>
            </div>
            <div class="landing-insight">
              <h3>{item.title}</h3>
              <p>{item.copy}</p>
              <blockquote>{item.quote}</blockquote>
              <a
                class="home-link"
                href={"#/" + item.destination}
                onClick={(e) => props.follow(e, item.destination)}
              >
                {item.link}
                <Glyph name="arr" />
              </a>
            </div>
          </article>
        )}
      </For>
    </section>
  );
}

export default function Landing(props: {
  onNavigate: (key: string) => void;
  onReadExample: () => void;
}) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const [playing, setPlaying] = createSignal(!reduce.matches);
  const [film, setFilm] = createSignal(false);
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
    if (key === "hex/20") props.onReadExample();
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
        <div class="space" aria-hidden="true" />
        <Sky running={playing() && !film() && !panel()} />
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
              我的研习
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
        <div class="tools">
          <button
            class="watch"
            type="button"
            aria-haspopup="dialog"
            onClick={() => setFilm(true)}
          >
            <Glyph name="play" />
            易之演化<small>01:08</small>
          </button>
          <a
            href="#example"
            class="examples"
            onClick={(e) => jump(e, "example")}
          >
            生活实例
            <Glyph name="chev" />
          </a>
          <button
            class="sound"
            type="button"
            aria-label={skyLabel()}
            onClick={() => setPlaying((x) => !x)}
          >
            <Glyph name={playing() ? "pause" : "play"} />
            <span>{skyLabel()}</span>
          </button>
        </div>
      </section>
      <Examples follow={follow} />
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
      <Show when={film()}>
        <LandingFilm onClose={() => setFilm(false)} />
      </Show>
    </div>
  );
}
