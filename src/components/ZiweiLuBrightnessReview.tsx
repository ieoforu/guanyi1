import { sx } from "./ZiweiLuBrightnessReview.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewLuMajorBrightness } from "../ziweiLuBrightness.js";
import "./ZiweiLuBrightnessReview.css";
export default function ZiweiLuBrightnessReview(incoming: any = {}) {
  const props = incoming;
  const r = derived(() => reviewLuMajorBrightness(props.candidate));

  return (
    <>
      <details
        data-s-ziweilubrightnessreview=""
        aria-label="主星庙旺来源对照"
        class="zlb"
      >
        <summary data-s-ziweilubrightnessreview="">
          {"主星的庙旺，从哪张表来"}
        </summary>
        <p data-s-ziweilubrightnessreview="">{r.value.source.identity}</p>
        <p data-s-ziweilubrightnessreview="">{r.value.source.distinction}</p>
        <Show
          when={r.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweilubrightnessreview="">
                {"当前盘面采用 iztro@2.6.5 状态表；本节另列陆氏正文第一表。"}
                {r.value.basis}
              </p>
              <div
                data-s-ziweilubrightnessreview=""
                class={"zlb-rows " + sx.zlbRows}
              >
                <For each={r.value.rows}>
                  {(row) => (
                    <article data-s-ziweilubrightnessreview="">
                      <h5 data-s-ziweilubrightnessreview="">
                        {row.name}
                        {" · 本命"}
                        {row.palace} {row.ganzhi}
                      </h5>
                      <p data-s-ziweilubrightnessreview="">
                        {"当前软件："}
                        {row.current || "状态未标示"}
                        <br data-s-ziweilubrightnessreview="" />
                        {"扫描原表："}
                        {row.reference.original}
                        {row.reference.original === "閑" ? "（闲）" : ""}
                      </p>
                      <small data-s-ziweilubrightnessreview="">
                        {row.status === "held"
                          ? "资料或标记含义待核"
                          : row.status === "same-label"
                            ? "两表字面标记相同"
                            : "两表标记不同，分别保留"}
                      </small>
                      <Show when={row.reference.note}>
                        <p data-s-ziweilubrightnessreview="">
                          {row.reference.note}
                        </p>
                      </Show>
                    </article>
                  )}
                </For>
              </div>
              <p data-s-ziweilubrightnessreview="">{r.value.boundary}</p>
            </Group>
          }
        >
          <p data-s-ziweilubrightnessreview="" role="status">
            {r.value.reason}
          </p>
        </Show>
        <p data-s-ziweilubrightnessreview="">
          {"来源："}
          <a
            data-s-ziweilubrightnessreview=""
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
