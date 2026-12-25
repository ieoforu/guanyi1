import { sx } from "./QimenLifeReport.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived, makeEmitter } from "../state";

import "./QimenLifeReport.css";
export default function QimenLifeReport(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const life = derived(() => props.report.life);
  const r = derived(() => life.value.reading);
  const info = derived(() => props.report.caseInfo);

  return (
    <>
      <article
        data-s-qimenlifereport=""
        aria-label="生活解读"
        class={"life-report " + sx.lifeReport}
      >
        <header data-s-qimenlifereport="">
          <span data-s-qimenlifereport="" class="origin-eyebrow">
            {life.value.title}
            {" / "}
            {life.value.stage}
          </span>
          <button
            data-s-qimenlifereport=""
            type="button"
            class="origin-link"
            onClick={() => {
              emit("export");
            }}
          >
            {"导出报告 ↗"}
          </button>
        </header>
        <h2 data-s-qimenlifereport="">{info.value.questions}</h2>
        <p data-s-qimenlifereport="" class="context">
          {info.value.subject}
          {" · "}
          {props.report.chart.input.replace("T", " ")}
          {" 北京时间 · "}
          {props.report.chart.dun}
          {"遁"}
          {props.report.chart.ju}
          {"局"}
        </p>
        <Show
          when={r.value.paused}
          fallback={
            <p data-s-qimenlifereport="" class={"lead " + sx.lead}>
              {life.value.checkpoint}
            </p>
          }
        >
          <p data-s-qimenlifereport="" role="status" class={"lead " + sx.lead}>
            {r.value.paused}
          </p>
        </Show>
        <p data-s-qimenlifereport="" class="boundary">
          {life.value.boundary}
        </p>
        <div data-s-qimenlifereport="" class={"columns " + sx.columns}>
          <Show when={!r.value.paused}>
            <section data-s-qimenlifereport="">
              <h3 data-s-qimenlifereport="">{"从盘面看"}</h3>
              <h4 data-s-qimenlifereport="">{r.value.theme}</h4>
              <p data-s-qimenlifereport="">{r.value.lens}</p>
              <h4 data-s-qimenlifereport="">{"人和事的关系"}</h4>
              <p data-s-qimenlifereport="">
                {r.value.day}
                {r.value.hour}
                {r.value.relation}
              </p>
              <p data-s-qimenlifereport="">{r.value.meaning}</p>
              <div
                data-s-qimenlifereport=""
                class={"positions " + sx.positions}
              >
                <button
                  data-s-qimenlifereport=""
                  type="button"
                  class="origin-link"
                  onClick={() => {
                    emit("locate", r.value.dayPalace);
                  }}
                >
                  {"在九宫看日干 ↗"}
                </button>
                <button
                  data-s-qimenlifereport=""
                  type="button"
                  class="origin-link"
                  onClick={() => {
                    emit("locate", r.value.hourPalace);
                  }}
                >
                  {"在九宫看时干 ↗"}
                </button>
              </div>
              <h4 data-s-qimenlifereport="">{"借星与神问自己"}</h4>
              <For each={r.value.prompts}>
                {(prompt) => <p data-s-qimenlifereport="">{prompt}</p>}
              </For>
              <Show when={r.value.notes.length}>
                <Group>
                  <h4 data-s-qimenlifereport="">{"还要留意"}</h4>
                  <For each={r.value.notes}>
                    {(note) => <p data-s-qimenlifereport="">{note}</p>}
                  </For>
                </Group>
              </Show>
            </section>
          </Show>
          <section data-s-qimenlifereport="">
            <h3 data-s-qimenlifereport="">{"回到现实"}</h3>
            <h4 data-s-qimenlifereport="">{"根据你的记录"}</h4>
            <p data-s-qimenlifereport="">{info.value.situation}</p>
            <p data-s-qimenlifereport="">{life.value.evidenceNote}</p>
            <For each={life.value.actions}>
              {(item) => (
                <div data-s-qimenlifereport="">
                  <h4 data-s-qimenlifereport="">
                    {item.label}{" "}
                    <Show when={item.id === r.value.first}>
                      <small data-s-qimenlifereport="">
                        {"· 本局优先关注"}
                      </small>
                    </Show>
                  </h4>
                  <p data-s-qimenlifereport="">{item.text}</p>
                </div>
              )}
            </For>
          </section>
        </div>
        <footer data-s-qimenlifereport="">
          <h4 data-s-qimenlifereport="">
            {info.value.deadline}
            {" · 回看标准"}
          </h4>
          <p data-s-qimenlifereport="">
            {info.value.success}
            {"。这是你选的核对日期，盘面没有推算发生时间。"}
          </p>
          <button
            data-s-qimenlifereport=""
            type="button"
            class="origin-link"
            onClick={() => {
              emit("again");
            }}
          >
            {"返回提问 ↗"}
          </button>
        </footer>
      </article>
    </>
  );
}
