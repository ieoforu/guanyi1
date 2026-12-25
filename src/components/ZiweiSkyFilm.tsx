import { sx } from "./ZiweiSkyFilm.stylex";
import { Show } from "solid-js";
import { cell, onMount, onCleanup, nodeRef, cssValues } from "../state";

import "./ZiweiSkyFilm.css";
export default function ZiweiSkyFilm(incoming: any = {}) {
  const props = incoming;
  const host = cell(null),
    playing = cell(true),
    progress = cell(0),
    ready = cell(false);
  let sky,
    disposed = false;
  onMount(async () => {
    try {
      const { createZiweiSky } = await import("../three/ziweiSky.js");
      if (disposed) return;
      sky = createZiweiSky(host.value, {
        onProgress: (v) => (progress.value = v),
      });
      ready.value = true;
    } catch {
      ready.value = false;
    }
  });
  onCleanup(() => {
    disposed = true;
    sky?.dispose();
  });
  function toggle() {
    playing.value = !playing.value;
    sky?.setPlaying(playing.value);
  }
  function replay() {
    playing.value = true;
    sky?.replay();
  }

  return (
    <>
      <figure
        data-s-ziweiskyfilm=""
        aria-label="紫微垣星轨意境动画，群星环绕中央灵光"
        class={"z-sky " + sx.zSky}
      >
        <div
          data-s-ziweiskyfilm=""
          aria-hidden="true"
          class={"z-sky-aura " + sx.zSkyAura}
        />
        <Show when={!ready.value}>
          <div
            data-s-ziweiskyfilm=""
            aria-hidden="true"
            class={"z-sky-poster " + sx.zSkyPoster}
          >
            <i data-s-ziweiskyfilm="" />
            <i data-s-ziweiskyfilm="" />
            <i data-s-ziweiskyfilm="" />
            <b data-s-ziweiskyfilm="">{"✦"}</b>
          </div>
        </Show>
        <div
          data-s-ziweiskyfilm=""
          ref={nodeRef(host)}
          aria-hidden="true"
          class={"z-sky-canvas " + sx.zSkyCanvas}
        />
        <div data-s-ziweiskyfilm="" class={"z-sky-heading " + sx.zSkyHeading}>
          <span data-s-ziweiskyfilm="">{"紫 微 垣"}</span>
          <small data-s-ziweiskyfilm="">{"群星拱极 · 万象循序"}</small>
        </div>
        <figcaption data-s-ziweiskyfilm="">
          <span data-s-ziweiskyfilm="">{"星象意境 / 实时星幕"}</span>
          <Show when={ready.value}>
            <div
              data-s-ziweiskyfilm=""
              class={"z-film-controls " + sx.zFilmControls}
            >
              <button
                data-s-ziweiskyfilm=""
                type="button"
                aria-label={playing.value ? "暂停星幕" : "播放星幕"}
                aria-pressed={!playing.value ? "true" : "false"}
                onClick={toggle}
              >
                {playing.value ? "Ⅱ" : "▷"}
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
        <Show when={ready.value}>
          <div
            data-s-ziweiskyfilm=""
            aria-hidden="true"
            class={"z-film-track " + sx.zFilmTrack}
          >
            <i
              data-s-ziweiskyfilm=""
              style={cssValues({
                transform: `scaleX(${progress.value})`,
              })}
            />
          </div>
        </Show>
      </figure>
    </>
  );
}
