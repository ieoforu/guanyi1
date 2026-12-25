import { For } from "solid-js";
import { cell, classes, makeEmitter } from "../state";
import { ArrowUpRight, ArrowLeft } from "../icons";
import InkText from "./InkText.tsx";
export default function QimenIntro(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const active = cell("地"),
    selected = cell(4);
  const layers = {
    天: "天盘，以九星观察时机与变化。",
    地: "地盘，以洛书九宫建立空间与方位。",
    人: "人盘，以八门观察行动与人事。",
    神: "神盘，以八神呈现传统术数中的象意。",
  };
  const palaces = [
    {
      name: "巽四宫",
      image: "风",
      direction: "东南",
    },
    {
      name: "离九宫",
      image: "火",
      direction: "南",
    },
    {
      name: "坤二宫",
      image: "地",
      direction: "西南",
    },
    {
      name: "震三宫",
      image: "雷",
      direction: "东",
    },
    {
      name: "中五宫",
      image: "中",
      direction: "中央",
    },
    {
      name: "兑七宫",
      image: "泽",
      direction: "西",
    },
    {
      name: "艮八宫",
      image: "山",
      direction: "东北",
    },
    {
      name: "坎一宫",
      image: "水",
      direction: "北",
    },
    {
      name: "乾六宫",
      image: "天",
      direction: "西北",
    },
  ];

  return (
    <>
      <div data-page-shell="" class="qimen-page">
        <div class="qimen-intro-heading">
          <span class="origin-eyebrow">{"THE ART OF TIME & SPACE"}</span>
          <h1>
            {"奇门遁甲"}
            <span>{"。"}</span>
          </h1>
          <p>
            <InkText text="识时，辨位，观其变。" />
          </p>
        </div>
        <section class="qimen-study">
          <div class="qimen-study-art">
            <div class="qimen-orbit orbit-one" />
            <div class="qimen-grid interactive-grid">
              <For each={palaces}>
                {(p, i) => (
                  <button
                    aria-label={p.name + "，" + p.direction}
                    aria-pressed={selected.value === i() ? "true" : "false"}
                    class={classes({
                      chosen: selected.value === i(),
                    })}
                    onClick={() => {
                      selected.value = i();
                    }}
                  >
                    <b>{p.image}</b>
                    <small>{p.name}</small>
                  </button>
                )}
              </For>
            </div>
          </div>
          <div class="qimen-study-copy">
            <span class="origin-eyebrow">{"一座九宫，四重观察"}</span>
            <h2>
              {"天地为盘，"}
              <br />
              {"时空为局。"}
            </h2>
            <p>
              {
                "奇门遁甲以九宫承载方位，将干支、九星、八门与八神等要素组织成局，用来观察时空关系与事物变化。"
              }
            </p>
            <div class="qimen-layer-tabs">
              <For each={Object.entries(layers)}>
                {([k, _]) => (
                  <button
                    aria-pressed={active.value === k ? "true" : "false"}
                    class={classes({
                      active: active.value === k,
                    })}
                    onClick={() => {
                      active.value = k;
                    }}
                  >
                    {k}
                  </button>
                )}
              </For>
            </div>
            <p aria-live="polite" class="qimen-layer-text">
              {layers[active.value]}
            </p>
            <div aria-live="polite" class="qimen-palace-note">
              <b>{palaces[selected.value].name}</b>
              <span>
                {palaces[selected.value].direction}
                {" · "}
                {palaces[selected.value].image}
              </span>
              <small>{"九宫方位示意 · 上南下北"}</small>
            </div>
          </div>
        </section>
        <section class="qimen-next">
          <span class="origin-eyebrow">{"由认识，走向实践"}</span>
          <h2>{"先明其理，再察其局。"}</h2>
          <p>
            {"本版先开放九宫与四盘入门。奇门排盘正在筹备，"}
            <br />
            {"现在可以通过梅花易数，体验取象与推演。"}
          </p>
          <button
            class="origin-gold-button"
            onClick={() => {
              emit("cast");
            }}
          >
            {"体验梅花起卦 "}
            <ArrowUpRight size={17} />
          </button>
          <button
            class="origin-link"
            onClick={() => {
              emit("home");
            }}
          >
            <ArrowLeft size={15} />
            {" 返回观易"}
          </button>
        </section>
      </div>
    </>
  );
}
