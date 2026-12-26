import { For, Show, createSignal, onSettled } from "solid-js";
import { paths } from "../data/lifeStories.ts";
import { stars, dippers } from "../data/dippers.ts";
import { hexagrams } from "../engine.js";
import { ArrowRight, ArrowUp, ChevronDown, Play } from "../icons";
import { filmRoute, filmSeconds } from "../three/dipperTimeline.ts";
import DipperFilm from "./DipperFilm.tsx";
import LandingFilm from "./LandingFilm.tsx";
import XuScene from "./XuScene.tsx";
import XuPosters from "./XuPosters.tsx";
import { sx } from "./Landing.stylex";
import "./Landing.css";

const chapters = [
  ["xu-home", "万象未定"],
  ["xu-genesis", "易之演化"],
  ["xu-five", "五行"],
  ["xu-bagua", "八卦"],
  ["xu-paths", "三种研习"],
] as const;

function jump(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({
    block: "start",
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
  el.setAttribute("tabindex", "-1");
  el.focus({ preventScroll: true });
}
function ChapterRail() {
  const [current, setCurrent] = createSignal(0);
  onSettled(() => {
    const nodes = chapters.map(([id]) => document.getElementById(id));
    const select = () => {
      const middle = window.innerHeight / 2;
      const index = nodes.findLastIndex(
        (n) => n && n.getBoundingClientRect().top <= middle,
      );
      if (index >= 0) setCurrent(index);
    };
    const tracker = new IntersectionObserver(select, {
      threshold: [0, 0.25, 0.5, 0.75, 1],
    });
    for (const node of nodes) if (node) tracker.observe(node);
    select();
    return () => tracker.disconnect();
  });
  return (
    <nav aria-label="首页分幕" class="xu-rail">
      <span aria-hidden="true">
        0{current() + 1}
        <i />
        05
      </span>
      <For each={chapters}>
        {([id, label], i) => (
          <button
            type="button"
            aria-label={label}
            aria-current={i() === current() ? "step" : undefined}
            onClick={() => jump(id)}
          >
            <span>{label}</span>
          </button>
        )}
      </For>
    </nav>
  );
}

// These small previews use the same line and star positions as the full plates.
function Preview(props: { kind: string }) {
  return (
    <svg
      viewBox="0 0 240 136"
      aria-hidden="true"
      class="xu-mini"
      fill="none"
      stroke="currentColor"
    >
      <ellipse cx="120" cy="113" rx="103" ry="12" stroke-opacity=".28" />
      <Show when={props.kind === "library"}>
        <g transform="translate(74 17) skewY(-6)" stroke-width="5">
          <For each={[...hexagrams[19].bits].reverse()}>
            {(solid, i) => (
              <path
                class="xu-yao"
                style={{ "--delay": i() * 0.26 + "s" }}
                d={"M0 " + (i() * 16 + 8) + (solid ? "h92" : "h38m16 0h38")}
              />
            )}
          </For>
        </g>
      </Show>
      <Show when={props.kind === "ziwei"}>
        <g transform="translate(6 -7) scale(.36 .23)" stroke-width="4">
          <For each={dippers}>
            {(d) => (
              <For each={[d.path, d.handle]}>
                {(seq) => (
                  <polyline
                    class="xu-join"
                    pathLength={1}
                    points={seq
                      .map((i) => stars[i].x + "," + stars[i].y)
                      .join(" ")}
                  />
                )}
              </For>
            )}
          </For>
          <For each={stars}>
            {(s) => (
              <ellipse
                class="xu-spark"
                cx={s.x}
                cy={s.y}
                rx={s.r}
                ry={s.r * 1.6}
                fill="currentColor"
              />
            )}
          </For>
        </g>
      </Show>
      <Show when={props.kind === "qimen"}>
        <g transform="matrix(1 .34 -1 .34 120 13)">
          <For each={Array.from({ length: 9 }, (_, i) => i)}>
            {(i) => (
              <g
                transform={
                  "translate(" +
                  (i % 3) * 36 +
                  " " +
                  Math.floor(i / 3) * 36 +
                  ")"
                }
              >
                <path
                  class="xu-block"
                  style={{ "--delay": i * 0.24 + "s" }}
                  d="M0 0h30v30H0Z"
                  fill="#c3756330"
                  stroke-width="1.4"
                />
              </g>
            )}
          </For>
        </g>
      </Show>
    </svg>
  );
}

export default function Landing(props: { onNavigate: (key: string) => void }) {
  const [film, setFilm] = createSignal<"genesis" | "stars" | null>(null);
  function follow(event: MouseEvent, key: string) {
    if (
      event.button ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    event.preventDefault();
    if (key === filmRoute) setFilm("stars");
    else props.onNavigate(key);
  }
  return (
    <div class="gy-landing">
      <ChapterRail />
      <section
        id="xu-home"
        class={["xu-chapter", "xu-opening", sx.section]}
        aria-labelledby="xu-title"
      >
        <XuScene
          poster
          label="黑曜石曲面"
          load={async (canvas) =>
            (await import("../three/xuRibbon.ts")).createRibbon(canvas)
          }
        />
        <div class="xu-intro">
          <h1 id="xu-title" class={sx.title}>
            万象未定，
            <br />
            变化有迹。
          </h1>
          <p>观其象，知其变。</p>
        </div>
        <button type="button" class="xu-go" onClick={() => jump("xu-genesis")}>
          向下 · 探索易之演化
          <i />
        </button>
      </section>
      <section
        id="xu-genesis"
        class={["xu-chapter", "xu-genesis", sx.section]}
        aria-label="易之演化"
      >
        <LandingFilm inline />
        <button
          type="button"
          class="xu-skip"
          aria-label="跳过动画，进入五行"
          onClick={() => jump("xu-five")}
        >
          <ChevronDown size={24} />
        </button>
      </section>
      <XuPosters />
      <section
        id="xu-paths"
        class={["xu-chapter", "xu-destinations", sx.section]}
      >
        <h2 class={sx.title}>三种研习</h2>
        <nav aria-label="从这里开始" class="paths">
          <For each={[paths[2], paths[1], paths[0]]}>
            {(item) => (
              <a
                data-kind={item.key}
                href={"#/" + item.key}
                onClick={(e) => follow(e, item.key)}
              >
                <Preview kind={item.key} />
                <div>
                  <strong>{item.label}</strong>
                  <span>
                    {item.action}
                    <ArrowRight size={17} />
                  </span>
                </div>
              </a>
            )}
          </For>
        </nav>
        <nav class="chapter-links" aria-label="观易图卷">
          <button
            type="button"
            class={["watch", sx.link]}
            aria-haspopup="dialog"
            onClick={() => setFilm("genesis")}
          >
            <Play size={14} />
            易之演化<small>01:08</small>
          </button>
          <a href="#/explore/genesis">太极转盘</a>
          <a href="#/explore">五行生克</a>
          <a href="#/explore/bagua">后天八卦</a>
          <a href="#/explore/palaces">奇门九宫</a>
          <a href="#/explore/stars">南北斗星图</a>
          <a
            class={["star-watch", sx.link]}
            href={filmRoute}
            aria-haspopup="dialog"
            onClick={(e) => follow(e, filmRoute)}
          >
            <Play size={14} />
            紫微垣<small>00:{filmSeconds}</small>
          </a>
        </nav>
        <footer class={sx.row}>
          <span>观易</span>
          <a href="#/cases" onClick={(e) => follow(e, "cases")}>
            案例馆
          </a>
          <a href="#/sources" onClick={(e) => follow(e, "sources")}>
            典籍与方法
          </a>
          <a href="#/notebook" onClick={(e) => follow(e, "notebook")}>
            我的观易
          </a>
          <button type="button" class={sx.link} onClick={() => jump("xu-home")}>
            回到顶部 <ArrowUp size={14} />
          </button>
        </footer>
      </section>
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
