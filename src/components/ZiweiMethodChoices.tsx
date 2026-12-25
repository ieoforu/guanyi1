import { sx } from "./ZiweiMethodChoices.stylex";
import { For, Show } from "solid-js";

import "./ZiweiMethodChoices.css";
export default function ZiweiMethodChoices(incoming: any = {}) {
  const props = incoming;
  const state = (r) =>
    r.status === "different"
      ? "承化星不同"
      : r.status === "same"
        ? "本次查表相同"
        : r.hasDifferences
          ? "已知差异，另有待核"
          : "资料待核";
  const position = (v) =>
    v.status === "ready"
      ? v.star +
        "在本命" +
        v.position.palace +
        "（" +
        (v.position.ganzhi || v.position.branch) +
        "）"
      : (v.star ? v.star + "：" : "") + v.reason;

  return (
    <>
      <Show when={props.review}>
        <section
          data-s-ziweimethodchoices=""
          aria-label="本次体系采用与冲突"
          class={"zmc " + sx.zmc}
        >
          <h5 data-s-ziweimethodchoices="">{"先说明本次采用哪张表"}</h5>
          <p data-s-ziweimethodchoices="">{props.review.summary}</p>
          <p data-s-ziweimethodchoices="">{props.review.adopted}</p>
          <For each={props.review.rows.filter((r) => r.status !== "same")}>
            {(r) => (
              <details data-s-ziweimethodchoices="">
                <summary data-s-ziweimethodchoices="">
                  {r.label}
                  {r.stem ? " · " + r.stem + "干" : ""}
                  {r.kind ? "化" + r.kind : ""}
                  {" · "}
                  {state(r)}
                </summary>
                <p data-s-ziweimethodchoices="">{r.reason}</p>
                <Show when={r.values.length}>
                  <ul data-s-ziweimethodchoices="">
                    <For each={r.values}>
                      {(v) => (
                        <li data-s-ziweimethodchoices="">
                          {v.title}
                          {"："}
                          {position(v)}
                          <Show when={v.source}>
                            <a
                              data-s-ziweimethodchoices=""
                              href={v.source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {v.source.title}
                            </a>
                          </Show>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>
              </details>
            )}
          </For>
          <For each={props.review.notStarted}>
            {(r) => (
              <p data-s-ziweimethodchoices="">
                {r.label}
                {"："}
                {r.reason}
              </p>
            )}
          </For>
          <Show when={props.review.rows.some((r) => r.status === "same")}>
            <details data-s-ziweimethodchoices="">
              <summary data-s-ziweimethodchoices="">
                {"查看本次承化星相同的表项"}
              </summary>
              <ul data-s-ziweimethodchoices="">
                <For
                  each={props.review.rows.filter((r) => r.status === "same")}
                >
                  {(r) => (
                    <li data-s-ziweimethodchoices="">
                      {r.label}
                      {" · "}
                      {r.stem}
                      {"干化"}
                      {r.kind}
                      {"："}
                      {r.values[0].star}
                      {"。仅此查表项相同。"}
                    </li>
                  )}
                </For>
              </ul>
            </details>
          </Show>
          <p data-s-ziweimethodchoices="">{props.review.timeNote}</p>
          <p data-s-ziweimethodchoices="">
            <strong data-s-ziweimethodchoices="">{"本次取舍："}</strong>
            {props.review.decision}
          </p>
          <p data-s-ziweimethodchoices="" class="zca-note">
            {props.review.boundary}
          </p>
        </section>
      </Show>
    </>
  );
}
