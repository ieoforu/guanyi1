import { sx } from "./ZiweiOrbit.stylex";
import {
  For,
  Show,
  createEffect,
  createSignal,
  createUniqueId,
} from "solid-js";
import type { JSX } from "@solidjs/web";

import "./ZiweiOrbit.css";
type OrbitProps = {
  compact?: boolean;
  illuminate?: boolean;
  class?: JSX.ClassValue;
  scope?: Record<string, string>;
};
export default function ZiweiOrbit(props: OrbitProps) {
  let root!: HTMLDivElement;
  const [visible, setVisible] = createSignal(false);
  const glowId = "zw-polar-glow-" + createUniqueId();
  createEffect(
    () => props.illuminate,
    (enabled) => {
      if (!enabled) return;
      const observer = new IntersectionObserver(
        ([entry]) => setVisible(entry.isIntersecting),
        { threshold: 0.15 },
      );
      observer.observe(root);
      return () => observer.disconnect();
    },
  );
  const stars = Array.from(
    {
      length: 56,
    },
    (_, i) => ({
      left: ((i * 37 + 13) % 101) + "%",
      top: ((i * 53 + 7) % 101) + "%",
      delay: -(i % 11) + "s",
      size: i % 9 === 0 ? "3px" : "1px",
    }),
  );
  const points = [
    [215, 116],
    [234, 183],
    [284, 230],
    [255, 305],
    [317, 359],
    [355, 437],
    [412, 475],
  ];

  return (
    <>
      <div
        data-s-ziweiorbit=""
        {...props.scope}
        ref={(el) => {
          root = el;
        }}
        role="img"
        aria-label={
          props.illuminate ? "紫微垣：七颗星依次点亮，最后一同亮起" : undefined
        }
        aria-hidden={props.illuminate ? undefined : "true"}
        class={[
          props.class,
          "zw-orbit-art",
          {
            "is-compact": props.compact,
            "is-seven-sequence": props.illuminate,
            "is-illuminating": props.illuminate && visible(),
          },
        ]}
      >
        <div data-s-ziweiorbit="" class={["zw-nebula", sx.zwNebula]} />
        <For each={stars}>
          {(s, i) => (
            <i
              data-s-ziweiorbit=""
              style={{
                left: s.left,
                top: s.top,
                "animation-delay": s.delay,
                width: s.size,
                height: s.size,
              }}
              class={["zw-star", sx.zwStar]}
            />
          )}
        </For>
        <div data-s-ziweiorbit="" class={["zw-armillary", sx.zwArmillary]}>
          <div data-s-ziweiorbit="" class="zw-orbital zw-orbital-one" />
          <div data-s-ziweiorbit="" class="zw-orbital zw-orbital-two" />
          <div data-s-ziweiorbit="" class="zw-orbital zw-orbital-three" />
          <div data-s-ziweiorbit="" class="zw-equator" />
        </div>
        <svg
          data-s-ziweiorbit=""
          viewBox="0 0 600 600"
          class={["zw-constellation", sx.zwConstellation]}
        >
          <defs data-s-ziweiorbit="">
            <radialGradient data-s-ziweiorbit="" id={glowId}>
              <stop
                data-s-ziweiorbit=""
                stop-color="#f6e5b9"
                stop-opacity=".8"
              />
              <stop
                data-s-ziweiorbit=""
                offset="1"
                stop-color="#b98ae8"
                stop-opacity="0"
              />
            </radialGradient>
          </defs>
          <circle
            data-s-ziweiorbit=""
            cx="300"
            cy="300"
            r="238"
            fill="none"
            stroke="#a88bb2"
            stroke-opacity=".14"
          />
          <circle
            data-s-ziweiorbit=""
            cx="300"
            cy="300"
            r="212"
            fill="none"
            stroke="#d9b780"
            stroke-opacity=".28"
            stroke-dasharray="1 10"
          />
          <path
            data-s-ziweiorbit=""
            d={"M" + points.map((p) => p.join(",")).join(" L")}
            fill="none"
            stroke="#ddc8a1"
            stroke-opacity=".7"
            stroke-width=".8"
          />
          <For each={points}>
            {([x, y], i) => (
              <g data-s-ziweiorbit="" class="zw-seven-point">
                <circle
                  data-s-ziweiorbit=""
                  cx={x}
                  cy={y}
                  r={i() === 2 ? 30 : 17}
                  fill={`url(#${glowId})`}
                />
                <circle
                  data-s-ziweiorbit=""
                  cx={x}
                  cy={y}
                  r={i() === 2 ? 3.3 : 2.2}
                  fill="#f0d5a6"
                />
              </g>
            )}
          </For>
          <Show when={props.illuminate}>
            <g data-s-ziweiorbit="" class="zw-seven-lights">
              <For each={points}>
                {([x, y], i) => (
                  <g
                    data-s-ziweiorbit=""
                    style={{
                      "--star-delay": `${i() * 0.85 + 0.4}s`,
                    }}
                    class="zw-seven-solo"
                  >
                    <circle
                      data-s-ziweiorbit=""
                      cx={x}
                      cy={y}
                      r={i() === 2 ? 42 : 30}
                      fill={`url(#${glowId})`}
                    />
                    <circle
                      data-s-ziweiorbit=""
                      cx={x}
                      cy={y}
                      r={i() === 2 ? 4 : 3}
                      fill="#fff1cf"
                    />
                  </g>
                )}
              </For>
              <g data-s-ziweiorbit="" class="zw-seven-together">
                <For each={points}>
                  {([x, y], i) => (
                    <g data-s-ziweiorbit="">
                      <circle
                        data-s-ziweiorbit=""
                        cx={x}
                        cy={y}
                        r={i() === 2 ? 45 : 32}
                        fill={`url(#${glowId})`}
                      />
                      <circle
                        data-s-ziweiorbit=""
                        cx={x}
                        cy={y}
                        r={i() === 2 ? 4 : 3}
                        fill="#fff1cf"
                      />
                    </g>
                  )}
                </For>
              </g>
            </g>
          </Show>
          <path
            data-s-ziweiorbit=""
            d="M284 230L300 300"
            stroke="#c7a6d3"
            stroke-opacity=".25"
            stroke-dasharray="3 7"
          />
          <circle
            data-s-ziweiorbit=""
            cx="300"
            cy="300"
            r="65"
            fill={`url(#${glowId})`}
            opacity=".2"
          />
          <circle data-s-ziweiorbit="" cx="300" cy="300" r="4" fill="#f7dfba" />
          <circle
            data-s-ziweiorbit=""
            cx="300"
            cy="300"
            r="11"
            fill="none"
            stroke="#c1a78f"
            stroke-opacity=".5"
          />
        </svg>
        <span data-s-ziweiorbit="" class={["zw-polar-label", sx.zwPolarLabel]}>
          {"紫微垣"}
        </span>
        <span
          data-s-ziweiorbit=""
          class={["zw-orbit-caption", sx.zwOrbitCaption]}
        >
          {"星象意境 · 非个人命盘"}
        </span>
      </div>
    </>
  );
}
