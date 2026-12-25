import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewWangReading } from "../ziweiWangReading.js";
import ZiweiWangPairedContrast from "./ZiweiWangPairedContrast.tsx";
import "./ZiweiSourceReading.css";
export default function ZiweiSourceReading(incoming: any = {}) {
  const props = incoming;
  const review = derived(() =>
    reviewWangReading(props.candidate, props.topic, props.periods, {
      date: props.date,
      timeIndex: props.timeIndex,
    }),
  );
  const starText = (p) =>
    p.stars.length
      ? p.stars
          .map(
            (s) =>
              s.name +
              (s.mutagen ? "化" + s.mutagen : "") +
              "（" +
              s.brightness +
              "）",
          )
          .join("、")
      : "无十四主星，另参照对宫；星曜位置保持原位";

  return (
    <>
      <details data-s-ziweisourcereading="" class="zw-reading">
        <summary data-s-ziweisourcereading="">
          {"按文献顺序，展开全盘交叉核对"}
        </summary>
        <p data-s-ziweisourcereading="" class="zw-reading-note">
          {review.value.source.identity}
          {" 以下列出当前盘事实，供逐步核对。"}
        </p>
        <Show
          when={review.value.status === "held"}
          fallback={
            <Group>
              <For each={review.value.steps}>
                {(step) => (
                  <section data-s-ziweisourcereading="">
                    <header data-s-ziweisourcereading="">
                      <h4 data-s-ziweisourcereading="">{step.title}</h4>
                      <small data-s-ziweisourcereading="">{step.pages}</small>
                    </header>
                    <p data-s-ziweisourcereading="">{step.note}</p>
                    <Show when={step.id === "context"}>
                      <dl data-s-ziweisourcereading="">
                        <For each={review.value.context}>
                          {(p) => (
                            <div data-s-ziweisourcereading="">
                              <dt data-s-ziweisourcereading="">
                                {p.name}
                                {" · "}
                                {p.ganzhi}
                              </dt>
                              <dd data-s-ziweisourcereading="">
                                {starText(p)}
                                <Show when={p.constraints.length}>
                                  <span data-s-ziweisourcereading="">
                                    {"；同宫制约星："}
                                    {p.constraints.join("、")}
                                  </span>
                                </Show>
                              </dd>
                            </div>
                          )}
                        </For>
                      </dl>
                    </Show>
                    <Show when={step.id === "paired"}>
                      <Group>
                        <For each={review.value.paired}>
                          {(group) => (
                            <article data-s-ziweisourcereading="">
                              <h5 data-s-ziweisourcereading="">
                                {group.name}
                                {"三方四正"}
                              </h5>
                              <dl data-s-ziweisourcereading="">
                                <For each={group.palaces}>
                                  {(p) => (
                                    <div data-s-ziweisourcereading="">
                                      <dt data-s-ziweisourcereading="">
                                        {p.relation}
                                        {" · "}
                                        {p.name} {p.ganzhi}
                                      </dt>
                                      <dd data-s-ziweisourcereading="">
                                        {starText(p)}
                                        <Show when={p.constraints.length}>
                                          <span data-s-ziweisourcereading="">
                                            {"；同宫制约星："}
                                            {p.constraints.join("、")}
                                          </span>
                                        </Show>
                                      </dd>
                                    </div>
                                  )}
                                </For>
                              </dl>
                            </article>
                          )}
                        </For>
                      </Group>
                    </Show>
                    <Show when={step.id === "focus"}>
                      <dl data-s-ziweisourcereading="">
                        <For each={review.value.focus.palaces}>
                          {(p) => (
                            <div data-s-ziweisourcereading="">
                              <dt data-s-ziweisourcereading="">
                                {p.relation}
                                {" · "}
                                {p.name} {p.ganzhi}
                              </dt>
                              <dd data-s-ziweisourcereading="">
                                {starText(p)}
                              </dd>
                            </div>
                          )}
                        </For>
                      </dl>
                    </Show>
                    <Show when={step.id === "layers"}>
                      <Group>
                        <For each={review.value.layers}>
                          {(l) => (
                            <article data-s-ziweisourcereading="">
                              <h5 data-s-ziweisourcereading="">
                                {l.name} {l.ganzhi}
                              </h5>
                              <Show
                                when={l.status === "held"}
                                fallback={
                                  <Group>
                                    <Show when={!l.transformsComplete}>
                                      <p data-s-ziweisourcereading="">
                                        {l.transformsReason ||
                                          "本层四化资料不足，暂不据此作完整交叉核对。"}
                                      </p>
                                    </Show>
                                    <For each={l.targets}>
                                      {(t) => (
                                        <details data-s-ziweisourcereading="">
                                          <summary data-s-ziweisourcereading="">
                                            {l.name}
                                            {t.name}
                                            {" → 本命"}
                                            {t.landing.name}
                                            {"（"}
                                            {t.landing.ganzhi}
                                            {"）"}
                                          </summary>
                                          <p data-s-ziweisourcereading="">
                                            {starText(t.landing)}
                                          </p>
                                          <p data-s-ziweisourcereading="">
                                            {"对应本命三方四正："}
                                            {t.surrounding
                                              .map(
                                                (p) =>
                                                  p.name +
                                                  "（" +
                                                  p.branch +
                                                  "）",
                                              )
                                              .join("、")}
                                            {"。"}
                                          </p>
                                          <Show
                                            when={t.transforms.length}
                                            fallback={
                                              <Show
                                                when={l.transformsComplete}
                                                fallback={
                                                  <p data-s-ziweisourcereading="">
                                                    {
                                                      "四化资料不足，暂不判断是否落入上述范围。"
                                                    }
                                                  </p>
                                                }
                                              >
                                                <p data-s-ziweisourcereading="">
                                                  {
                                                    "本层四化未见落入上述范围，仍需结合其他宫位与现实条件。"
                                                  }
                                                </p>
                                              </Show>
                                            }
                                          >
                                            <p data-s-ziweisourcereading="">
                                              {"本层四化在此范围："}
                                              {t.transforms
                                                .map(
                                                  (r) =>
                                                    r.star +
                                                    "化" +
                                                    r.kind +
                                                    "在本命" +
                                                    r.palace,
                                                )
                                                .join("；")}
                                              {"。"}
                                            </p>
                                          </Show>
                                        </details>
                                      )}
                                    </For>
                                  </Group>
                                }
                              >
                                <p data-s-ziweisourcereading="">{l.reason}</p>
                              </Show>
                            </article>
                          )}
                        </For>
                      </Group>
                    </Show>
                  </section>
                )}
              </For>
              <ZiweiWangPairedContrast candidate={props.candidate} />
              <p data-s-ziweisourcereading="" class="zw-reading-note">
                {review.value.boundary}
              </p>
            </Group>
          }
        >
          <p data-s-ziweisourcereading="">{review.value.reason}</p>
        </Show>
        <p data-s-ziweisourcereading="" class="zw-reading-note">
          {"同名出版物："}
          <a
            data-s-ziweisourcereading=""
            href={review.value.source.catalogue.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {"2013年馆藏书目"}
          </a>
          {"，ISBN "}
          {review.value.source.catalogue.isbn}
          {"。"}
          {review.value.source.catalogue.boundary}
        </p>
        <p data-s-ziweisourcereading="" class="zw-reading-note">
          {"来源："}
          <a
            data-s-ziweisourcereading=""
            href={review.value.source.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {review.value.source.title}
          </a>
          {
            "，PDF文件页码第109—113页。星曜位置及四化沿用本盘所选口径；此处没有将其等同于作者完整体系。"
          }
        </p>
      </details>
    </>
  );
}
