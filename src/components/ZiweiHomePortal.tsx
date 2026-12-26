import { createSignal, Show, onSettled, untrack } from "solid-js";
import { ArrowRight, ArrowUpRight, Pause, Play } from "../icons";
import { stars } from "../data/dippers.ts";
import { filmRoute } from "../three/dipperTimeline.ts";
import DipperFilm from "./DipperFilm.tsx";
import ZiweiOrbit from "./ZiweiOrbit.tsx";
import { sx } from "./ZiweiHomePortal.stylex";
import "./ZiweiHomePortal.css";

export default function ZiweiHomePortal(props: {
  onEnter: () => void;
  fromWorkbench?: boolean;
}) {
  const [film, setFilm] = createSignal<"manual" | "route" | null>(null);
  function closeFilm() {
    if (film() === "route" && location.hash === filmRoute)
      window.history.replaceState(window.history.state, "", "#/explore/stars");
    setFilm(null);
  }
  onSettled(() => {
    if (untrack(() => props.fromWorkbench)) return;
    function syncFilm() {
      if (location.hash === filmRoute) setFilm("route");
      else setFilm((source) => (source === "route" ? null : source));
    }
    syncFilm();
    window.addEventListener("hashchange", syncFilm);
    return () => window.removeEventListener("hashchange", syncFilm);
  });
  const [selection, select] = createSignal(-1);
  const selected = () =>
    selection() === stars.length
      ? {
          name: "北极星",
          group: "pole",
          bayer: "小熊座 α",
          note: "北极星靠近北天极。环绕它的淡紫色星点示意紫微垣的两道垣墙，左垣八星，右垣七星。它与北斗的七颗星各有其位。",
        }
      : stars[selection()];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const [paused, pause] = createSignal(motion.matches);
  onSettled(() => {
    const change = () => pause(motion.matches);
    motion.addEventListener("change", change);
    return () => motion.removeEventListener("change", change);
  });
  return (
    <section
      id="atlas-stars"
      class="atlas-chapter zw-home-portal"
      aria-labelledby="ziwei-home-title"
    >
      <div class={["twin-atlas", sx.layout]}>
        <header>
          <p>
            北斗七星 <i /> <span>南斗六星</span>
          </p>
          <h2 id="ziwei-home-title">紫微垣</h2>
          <button
            type="button"
            class={["twin-film-trigger", sx.option]}
            aria-haspopup="dialog"
            onClick={() => setFilm("manual")}
          >
            <Play size={16} />
            播放动画
          </button>
        </header>
        <div class="twins-plate">
          <ZiweiOrbit
            labels
            paused={paused() || !!film()}
            selected={selection()}
            onSelect={select}
          />
        </div>
        <div class="twins-reading">
          <div class={["twins-legend", sx.actions]}>
            <button
              class={sx.option}
              type="button"
              aria-pressed={selection() === -1 ? "true" : "false"}
              onClick={() => select(-1)}
            >
              全图
            </button>
            <button
              class={sx.option}
              type="button"
              aria-pressed={selected()?.group === "north" ? "true" : "false"}
              onClick={() => select(0)}
            >
              北斗
            </button>
            <button
              class={sx.option}
              type="button"
              aria-pressed={selected()?.group === "south" ? "true" : "false"}
              onClick={() => select(7)}
            >
              南斗
            </button>
            <button
              class={sx.option}
              type="button"
              aria-label={paused() ? "播放星光" : "暂停星光"}
              onClick={() => pause((v) => !v)}
            >
              <Show when={paused()} fallback={<Pause size={16} />}>
                <Play size={16} />
              </Show>
            </button>
          </div>
          <div aria-live="polite" aria-atomic="true" class="twin-caption">
            <Show
              when={selected()}
              fallback={
                <>
                  <h3>北极居中，南北两斗遥相望。</h3>
                  <p>
                    紫微垣环绕北天极，左右两垣如宫墙。北斗七星在大熊座，南斗六星属二十八宿中的斗宿，位于人马座。
                  </p>
                </>
              }
            >
              <h3>
                {selected()?.name} <small>{selected()?.bayer}</small>
              </h3>
              <p>{selected()?.note}</p>
            </Show>
          </div>
          <div class={["twins-actions", sx.actions]}>
            <button
              type="button"
              class={sx.option}
              onClick={() => select((i) => (i >= stars.length - 1 ? 0 : i + 1))}
            >
              {selected() ? "下一颗" : "逐星看"}
              <ArrowRight size={16} />
            </button>
            <button
              type="button"
              class={sx.option}
              onClick={() => props.onEnter()}
            >
              {props.fromWorkbench ? "回到排盘" : "进入紫微斗数"}{" "}
              <ArrowUpRight size={16} />
            </button>
          </div>
          <p class="twins-note">
            点星看解说。两斗分别缩放，图中间距与朝向仅作示意。
          </p>
        </div>
      </div>
      <Show when={film()}>
        <DipperFilm onClose={closeFilm} onRead={closeFilm} />
      </Show>
    </section>
  );
}
