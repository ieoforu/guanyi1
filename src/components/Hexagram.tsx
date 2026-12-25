import { For, Show, merge } from "solid-js";

export default function Hexagram(incoming: any = {}) {
  const props = merge({ moving: (() => [])(), size: "normal" }, incoming);

  return (
    <>
      <div
        role="img"
        aria-label={
          "卦画，自下而上：" +
          props.bits.map((b) => (b ? "阳" : "阴")).join("、")
        }
        class={["hexagram", props.size]}
      >
        <For each={[5, 4, 3, 2, 1, 0]}>
          {(i) => (
            <div
              class={[
                "hex-line",
                {
                  yin: !props.bits[i],
                  changing: props.moving.includes(i),
                },
              ]}
            >
              <i />
              <Show when={!props.bits[i]}>
                <i />
              </Show>
              <Show when={props.moving.includes(i)}>
                <b>{props.bits[i] ? "○" : "×"}</b>
              </Show>
            </div>
          )}
        </For>
      </div>
    </>
  );
}
