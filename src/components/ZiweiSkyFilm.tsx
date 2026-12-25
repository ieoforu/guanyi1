import { sx } from "./ZiweiSkyFilm.stylex";
import { Show, createSignal, onSettled } from "solid-js";

import "./ZiweiSkyFilm.css";
export default function ZiweiSkyFilm() {
  let host!: HTMLDivElement;
  let sky:
    | ReturnType<typeof import("../three/ziweiSky.js").createZiweiSky>
    | undefined;
  const [playing, setPlaying] = createSignal(true);
  const [progress, setProgress] = createSignal(0);
  const [ready, setReady] = createSignal(false);
  onSettled(() => {
    let disposed = false;
    void import("../three/ziweiSky.js")
      .then(({ createZiweiSky }) => {
        if (disposed) return;
        sky = createZiweiSky(host, { onProgress: setProgress });
        setReady(true);
      })
      .catch(() => {
        // Retain the poster when the WebGL renderer cannot be initialized.
        if (!disposed) setReady(false);
      });
    return () => {
      disposed = true;
      sky?.dispose();
      sky = undefined;
    };
  });
  function toggle() {
    const next = !playing();
    setPlaying(next);
    sky?.setPlaying(next);
  }
  function replay() {
    setPlaying(true);
    sky?.replay();
  }

  return (
    <>
      <figure
        data-s-ziweiskyfilm=""
        aria-label="紫微垣星轨意境动画，群星环绕中央灵光"
        class={["z-sky", sx.zSky]}
      >
        <div
          data-s-ziweiskyfilm=""
          aria-hidden="true"
          class={["z-sky-aura", sx.zSkyAura]}
        />
        <Show when={!ready()}>
          <div
            data-s-ziweiskyfilm=""
            aria-hidden="true"
            class={["z-sky-poster", sx.zSkyPoster]}
          >
            <i data-s-ziweiskyfilm="" />
            <i data-s-ziweiskyfilm="" />
            <i data-s-ziweiskyfilm="" />
            <b data-s-ziweiskyfilm="">{"✦"}</b>
          </div>
        </Show>
        <div
          data-s-ziweiskyfilm=""
          ref={(el) => {
            host = el;
          }}
          aria-hidden="true"
          class={["z-sky-canvas", sx.zSkyCanvas]}
        />
        <div data-s-ziweiskyfilm="" class={["z-sky-heading", sx.zSkyHeading]}>
          <span data-s-ziweiskyfilm="">{"紫 微 垣"}</span>
          <small data-s-ziweiskyfilm="">{"群星拱极 · 万象循序"}</small>
        </div>
        <figcaption data-s-ziweiskyfilm="">
          <span data-s-ziweiskyfilm="">{"星象意境 / 实时星幕"}</span>
          <Show when={ready()}>
            <div
              data-s-ziweiskyfilm=""
              class={["z-film-controls", sx.zFilmControls]}
            >
              <button
                data-s-ziweiskyfilm=""
                type="button"
                aria-label={playing() ? "暂停星幕" : "播放星幕"}
                aria-pressed={!playing() ? "true" : "false"}
                onClick={toggle}
              >
                {playing() ? "Ⅱ" : "▷"}
              </button>
              <button
                data-s-ziweiskyfilm=""
                type="button"
                aria-label="重播星幕"
                onClick={replay}
              >
                {"↺"}
              </button>
            </div>
          </Show>
        </figcaption>
        <Show when={ready()}>
          <div
            data-s-ziweiskyfilm=""
            aria-hidden="true"
            class={["z-film-track", sx.zFilmTrack]}
          >
            <i
              data-s-ziweiskyfilm=""
              style={{
                transform: `scaleX(${progress()})`,
              }}
            />
          </div>
        </Show>
      </figure>
    </>
  );
}
