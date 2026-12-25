import { sx } from "./ZiweiFeixingBacktrackExample.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewFeixingBacktrackExample } from "../ziweiFeixingBacktrackExample.js";
import "./ZiweiFeixingBacktrackExample.css";
export default function ZiweiFeixingBacktrackExample(incoming: any = {}) {
  const props = incoming;
  const r = derived(() =>
    reviewFeixingBacktrackExample(props.graph, props.roles),
  );
  const route = (e) =>
    `${e.from}${e.stem}干 → ${e.star}忌 → ${e.to}（${e.toBranch}）`;
  const origins = (ids) =>
    ids
      .map((id) => r.value.origins.find((e) => e.id === id))
      .filter(Boolean)
      .map((e) => (e.from === "生年" ? "生年忌" : e.from + "宫干忌"))
      .join("、");

  return (
    <>
      <details
        data-s-ziweifeixingbacktrackexample=""
        aria-label="指定课件回溯结构复核"
        class={"zfb " + sx.zfb}
      >
        <summary data-s-ziweifeixingbacktrackexample="">
          {"回溯例题：逐项条件与来源传递"}
        </summary>
        <p data-s-ziweifeixingbacktrackexample="">{r.value.source.identity}</p>
        <Show when={r.value.reason}>
          <p data-s-ziweifeixingbacktrackexample="" role="status">
            {r.value.reason}
          </p>
        </Show>
        <Show when={r.value.conditions.length}>
          <details data-s-ziweifeixingbacktrackexample="">
            <summary data-s-ziweifeixingbacktrackexample="">
              {"本例的条件是否齐备"}
            </summary>
            <For each={r.value.conditions}>
              {(c) => (
                <p data-s-ziweifeixingbacktrackexample="">
                  {c.state === "met"
                    ? "已对应"
                    : c.state === "held"
                      ? "资料待核"
                      : "尚不对应"}
                  {" · "}
                  {c.label}
                  <br data-s-ziweifeixingbacktrackexample="" />
                  <Show when={c.fact}>
                    <Group>
                      {"当前："}
                      {route(c.fact)}
                    </Group>
                  </Show>
                </p>
              )}
            </For>
          </details>
        </Show>
        <Show when={r.value.status === "matched"}>
          <Group>
            <p data-s-ziweifeixingbacktrackexample="">
              {
                "已列条件与课件结构相合。下面只复核指定实例的关系，不采用其现实断语。"
              }
            </p>
            <For each={r.value.steps}>
              {(step) => (
                <article data-s-ziweifeixingbacktrackexample="">
                  <h5 data-s-ziweifeixingbacktrackexample="">{step.title}</h5>
                  <p data-s-ziweifeixingbacktrackexample="">{step.text}</p>
                  <details data-s-ziweifeixingbacktrackexample="">
                    <summary data-s-ziweifeixingbacktrackexample="">
                      {"展开本步关系与原始来源"}
                    </summary>
                    <For each={step.edges}>
                      {(e) => (
                        <p data-s-ziweifeixingbacktrackexample="">
                          {route(e)}
                          {"。"}
                        </p>
                      )}
                    </For>
                    <p data-s-ziweifeixingbacktrackexample="">
                      {"保留的原始身份："}
                      {origins(step.originIds)}
                      {"。"}
                    </p>
                  </details>
                </article>
              )}
            </For>
            <p data-s-ziweifeixingbacktrackexample="">{r.value.boundary}</p>
          </Group>
        </Show>
        <p data-s-ziweifeixingbacktrackexample="">
          {"来源："}
          <a
            data-s-ziweifeixingbacktrackexample=""
            href={r.value.source.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {r.value.source.title}
          </a>
          {" · "}
          {r.value.source.locator}
          {"。"}
        </p>
      </details>
    </>
  );
}
