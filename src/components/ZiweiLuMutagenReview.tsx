import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewLuMutagens } from "../ziweiLuMutagens.js";
import "./ZiweiLuMutagenReview.css";
export default function ZiweiLuMutagenReview(incoming: any = {}) {
  const props = incoming;
  const r = derived(() => reviewLuMutagens(props.candidate));
  const text = (s) => `${s.star} · 本命${s.palace} ${s.ganzhi}`;

  return (
    <>
      <details
        data-s-ziweilumutagenreview=""
        aria-label="陆氏正文与王氏补注四化"
        class="zlm"
      >
        <summary data-s-ziweilumutagenreview="">
          {"同一本书，正文与补注的四化有何不同"}
        </summary>
        <p data-s-ziweilumutagenreview="">{r.value.sources.body.identity}</p>
        <Show
          when={r.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweilumutagenreview="">
                {"本候选采用"}
                {r.value.stem}
                {"年干。当前完整十干表"}
                {r.value.activeMatchesBody
                  ? "与陆氏正文表相同"
                  : r.value.activeMatchesAnnotation
                    ? "与王氏补注采用表相同"
                    : "与这两张资料表未完全对应"}
                {"。"}
              </p>
              <For each={r.value.rows}>
                {(row) => (
                  <article data-s-ziweilumutagenreview="">
                    <h5 data-s-ziweilumutagenreview="">
                      {"化"}
                      {row.kind}
                      {" · "}
                      {row.different
                        ? "正文与补注承星不同"
                        : "正文与补注承星相同"}
                    </h5>
                    <p data-s-ziweilumutagenreview="">
                      {"陆氏正文："}
                      {text(row.body)}
                      <br data-s-ziweilumutagenreview="" />
                      {"王氏补注："}
                      {text(row.annotation)}
                      <br data-s-ziweilumutagenreview="" />
                      {"当前采用："}
                      {text(row.active)}
                    </p>
                  </article>
                )}
              </For>
              <details data-s-ziweilumutagenreview="">
                <summary data-s-ziweilumutagenreview="">
                  {"十干完整表与推导范围（禄、权、科、忌）"}
                </summary>
                <For each={r.value.tableRows}>
                  {(row) => (
                    <p data-s-ziweilumutagenreview="">
                      {row.stem}
                      {"干"}
                      <br data-s-ziweilumutagenreview="" />
                      {"正文："}
                      {row.body.join("、")}
                      <br data-s-ziweilumutagenreview="" />
                      {"补注采用："}
                      {row.annotation.join("、")}
                    </p>
                  )}
                </For>
                <p data-s-ziweilumutagenreview="">
                  {r.value.sources.annotation.distinction}
                </p>
              </details>
              <p data-s-ziweilumutagenreview="">{r.value.boundary}</p>
            </Group>
          }
        >
          <p data-s-ziweilumutagenreview="" role="status">
            {r.value.reason}
          </p>
        </Show>
        <For each={Object.values(r.value.sources)}>
          {(s) => (
            <p data-s-ziweilumutagenreview="">
              {"来源："}
              <a
                data-s-ziweilumutagenreview=""
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {s.title}
              </a>
              {" · "}
              {s.locator}
              {"。"}
            </p>
          )}
        </For>
      </details>
    </>
  );
}
