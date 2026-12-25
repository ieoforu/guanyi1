import { sx } from "./ZiweiEmptyPalaceReading.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { readZiweiEmptyPalace } from "../ziweiEmptyPalaceReading.js";
import ZiweiStarNoteBasis from "./ZiweiStarNoteBasis.tsx";
import "./ZiweiEmptyPalaceReading.css";
export default function ZiweiEmptyPalaceReading(incoming: any = {}) {
  const props = incoming;
  const result = derived(
    () => props.reading || readZiweiEmptyPalace(props.chart, props.branchIndex),
  );
  const text = (rows) =>
    rows
      .map(
        (s) =>
          s.name +
          (s.mutagen ? "化" + s.mutagen : "") +
          (s.brightness ? "〔" + s.brightness + "〕" : ""),
      )
      .join("、") || "本清单未列";

  return (
    <>
      <Show when={result.value.status !== "not-applicable"}>
        <section
          data-s-ziweiemptypalacereading=""
          aria-label="空宫的本宫与对宫阅读"
          class={["zep", sx.zep]}
        >
          <h4 data-s-ziweiemptypalacereading="">
            {"空宫：连起本宫与对宫星系"}
          </h4>
          <Show when={result.value.reason}>
            <p data-s-ziweiemptypalacereading="" role="status">
              {result.value.reason}
            </p>
          </Show>
          <Show
            when={result.value.status === "held"}
            fallback={
              <Group>
                <p data-s-ziweiemptypalacereading="">
                  {result.value.readingAngle}
                </p>
                <p data-s-ziweiemptypalacereading="">
                  {"本宫已有辅杂曜："}
                  {text(result.value.own)}
                  {"。"}
                </p>
                <p data-s-ziweiemptypalacereading="" class="zep-origin">
                  {"参照主星仍在"}
                  {result.value.reference.name}
                  {"（"}
                  {result.value.reference.ganzhi}
                  {"）："}
                  {text(
                    result.value.borrowed.filter((s) => s.group === "main"),
                  )}
                  {"。"}
                </p>
                <p data-s-ziweiemptypalacereading="">
                  {result.value.combinationNote}
                </p>
                <For each={result.value.combinations}>
                  {(c) => (
                    <article data-s-ziweiemptypalacereading="">
                      <h5 data-s-ziweiemptypalacereading="">
                        {"对宫星系 · "}
                        {c.name}
                      </h5>
                      <p data-s-ziweiemptypalacereading="">
                        {c.interpretation}
                      </p>
                      <p data-s-ziweiemptypalacereading="" class="zep-note">
                        {"原位"}
                        {c.origin.name}
                        {"（"}
                        {c.origin.ganzhi}
                        {"），只提供参照星系的基础说明。"}
                      </p>
                    </article>
                  )}
                </For>
                <details data-s-ziweiemptypalacereading="">
                  <summary data-s-ziweiemptypalacereading="">
                    {"逐星查看本宫条件与对宫参照"}
                  </summary>
                  <h5 data-s-ziweiemptypalacereading="">
                    {"本宫辅星的基础象意"}
                  </h5>
                  <For each={result.value.ownSupportNotes}>
                    {(s) => (
                      <article data-s-ziweiemptypalacereading="">
                        <h6 data-s-ziweiemptypalacereading="">
                          {s.name}
                          {" · 原在本宫"}
                          {s.origin.name}
                          {"（"}
                          {s.origin.ganzhi}
                          {"）"}
                        </h6>
                        <p data-s-ziweiemptypalacereading="">{s.text}</p>
                        <ZiweiStarNoteBasis note={s} />
                      </article>
                    )}
                  </For>
                  <Show when={!result.value.ownSupportNotes.length}>
                    <p data-s-ziweiemptypalacereading="">
                      {"本清单未列本宫十四辅星，其他已排杂曜仍如上保留。"}
                    </p>
                  </Show>
                  <h5 data-s-ziweiemptypalacereading="">
                    {"对宫主星的基础象意"}
                  </h5>
                  <For each={result.value.referenceStarNotes}>
                    {(s) => (
                      <article data-s-ziweiemptypalacereading="">
                        <h6 data-s-ziweiemptypalacereading="">
                          {s.name}
                          {" · 原在"}
                          {s.origin.name}
                          {"（"}
                          {s.origin.ganzhi}
                          {"）"}
                        </h6>
                        <p data-s-ziweiemptypalacereading="">{s.text}</p>
                        <ZiweiStarNoteBasis note={s} />
                      </article>
                    )}
                  </For>
                  <h5 data-s-ziweiemptypalacereading="">
                    {"随对宫星系参照的辅星"}
                  </h5>
                  <For each={result.value.referenceSupportNotes}>
                    {(s) => (
                      <article data-s-ziweiemptypalacereading="">
                        <h6 data-s-ziweiemptypalacereading="">
                          {s.name}
                          {" · 原在"}
                          {s.origin.name}
                          {"（"}
                          {s.origin.ganzhi}
                          {"）"}
                        </h6>
                        <p data-s-ziweiemptypalacereading="">{s.text}</p>
                        <ZiweiStarNoteBasis note={s} />
                      </article>
                    )}
                  </For>
                  <Show when={!result.value.referenceSupportNotes.length}>
                    <p data-s-ziweiemptypalacereading="">
                      {"本清单未列对宫十四辅星。"}
                    </p>
                  </Show>
                  <p data-s-ziweiemptypalacereading="">
                    {"对宫其他已排星曜："}
                    {text(
                      result.value.borrowed.filter((s) => s.group === "other"),
                    )}
                    {"；仅保留原位，未补写未登记的杂曜组合解释。"}
                  </p>
                  <p data-s-ziweiemptypalacereading="">
                    {"主星基础象意参考"}
                    <a
                      data-s-ziweiemptypalacereading=""
                      href={result.value.majorSource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {result.value.majorSource.title}
                    </a>
                    {"；辅星基础象意参考"}
                    <a
                      data-s-ziweiemptypalacereading=""
                      href={result.value.supportSource.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {result.value.supportSource.title}
                    </a>
                    {"。同宫星系说明为观易的基础象意组织。"}
                  </p>
                </details>
              </Group>
            }
          >
            <Group>
              <For each={result.value.known}>
                {(p) => (
                  <p data-s-ziweiemptypalacereading="">
                    {"已知原位"}
                    {p.name}
                    {"（"}
                    {p.ganzhi}
                    {"）："}
                    {p.stars.join("、") || "本清单未列"}
                    {"。本段尚未采用完整借星阅读。"}
                  </p>
                )}
              </For>
            </Group>
          </Show>
          <p data-s-ziweiemptypalacereading="" class="zep-note">
            {result.value.boundary}
          </p>
          <p data-s-ziweiemptypalacereading="" class="zep-note">
            {"参照方式："}
            <a
              data-s-ziweiemptypalacereading=""
              href={result.value.source.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {result.value.source.title}
            </a>
            {"，PDF 第116—118页；网络重排本与印本版次对应未核。"}
          </p>
        </section>
      </Show>
    </>
  );
}
