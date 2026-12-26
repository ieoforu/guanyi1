import { createSignal, For } from "solid-js";
import { elements, laterHeaven } from "../data/cosmology.js";
import { ArrowRight } from "../icons";
import XuScene from "./XuScene.tsx";
import { sx } from "./XuPosters.stylex";
import "./XuPosters.css";

function Poster(props: { kind: "bagua" | "five" }) {
  const bagua = props.kind === "bagua";
  const id = bagua ? "xu-bagua" : "xu-five";
  const items = bagua ? laterHeaven : elements;
  const title = bagua ? "八卦" : "五行";
  const [selected, setSelected] = createSignal(bagua ? 2 : 0);
  const buttons: HTMLButtonElement[] = [];
  const current = () =>
    bagua ? laterHeaven[selected()] : elements[selected()];
  function key(e: KeyboardEvent, i: number) {
    const last = items.length - 1;
    const next =
      e.key === "ArrowRight"
        ? (i + 1) % items.length
        : e.key === "ArrowLeft"
          ? (i + last) % items.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : -1;
    if (next === -1) return;
    e.preventDefault();
    setSelected(next);
    buttons[next].focus({ preventScroll: true });
  }
  return (
    <section
      id={id}
      class={["xu-chapter", "xu-poster", sx.chapter]}
      aria-labelledby={id + "-title"}
    >
      <h2 id={id + "-title"}>
        {title}
        <span>·</span>
        {bagua ? "万象之始" : "生生不息"}
      </h2>
      <div class={["xu-poster-stage", sx.stage]}>
        <XuScene
          label={title}
          changeKey={selected()}
          load={async (canvas) => {
            const { createPoster } = await import("../three/xuPosters.ts");
            return createPoster(
              canvas,
              bagua ? "bagua" : "five",
              selected,
              setSelected,
            );
          }}
        />
        <div class="xu-poster-placeholder" aria-hidden="true">
          {bagua ? laterHeaven[selected()].symbol : elements[selected()].name}
        </div>
      </div>
      <div
        class={["xu-poster-choices", sx.choices]}
        role="group"
        aria-label={bagua ? "选择后天八卦" : "选择五行，查看生克"}
      >
        <For each={items}>
          {(item, i) => (
            <button
              class={sx.action}
              type="button"
              ref={(node) => {
                buttons[i()] = node;
              }}
              aria-pressed={selected() === i() ? "true" : "false"}
              onClick={() => setSelected(i())}
              onKeyDown={(e) => key(e, i())}
            >
              {item.name}
            </button>
          )}
        </For>
      </div>
      <div class="xu-poster-detail" aria-live="polite" aria-atomic="true">
        <p>
          {current().name}
          {bagua ? "为" : ""}
          {bagua ? laterHeaven[selected()].image : ""}
          <span>
            {bagua
              ? laterHeaven[selected()].direction + "方"
              : elements[selected()].image}
          </span>
          {bagua
            ? "属" + laterHeaven[selected()].element
            : elements[selected()].verb + "，" + elements[selected()].control}
        </p>
        <p>
          {bagua
            ? "《说卦传》「" + laterHeaven[selected()].phrase + "」"
            : "相生以流转，相克以成衡。"}
        </p>
      </div>
      <a
        class={["xu-poster-more", sx.action]}
        href={bagua ? "#/explore/bagua" : "#/explore"}
      >
        {bagua ? "看后天八卦" : "看五行生克"} <ArrowRight size={17} />
      </a>
    </section>
  );
}

export default function XuPosters() {
  return (
    <>
      <Poster kind="five" />
      <Poster kind="bagua" />
    </>
  );
}
