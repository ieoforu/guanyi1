import { sx } from "./QimenReadingComparison.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import {
  buildReadingComparison,
  COMPARISON_LABELS,
} from "../qimenReadingComparison.js";
import "./QimenReadingComparison.css";
export default function QimenReadingComparison(incoming: any = {}) {
  const props = incoming;
  const comparison = derived(() => buildReadingComparison(props.record));

  return (
    <>
      <Show when={comparison.value.readings.length}>
        <details
          data-s-qimenreadingcomparison=""
          class={"qm-reading-comparison " + sx.qmReadingComparison}
        >
          <summary data-s-qimenreadingcomparison="">
            {"独立解读与逐题实际结果核对"}
          </summary>
          <p data-s-qimenreadingcomparison="">
            {
              "这里只核对保存的记录值，不是预测命中率。凭证与实际先后顺序仍需独立审核；请同时查看本档案的封存核验结果。"
            }
          </p>
          <For each={comparison.value.readings}>
            {(r) => (
              <article data-s-qimenreadingcomparison="">
                <h4 data-s-qimenreadingcomparison="">
                  {r.reader}
                  {" · "}
                  {r.id}
                </h4>
                <For each={r.gates}>
                  {(g) => <p data-s-qimenreadingcomparison="">{g.message}</p>}
                </For>
                <For each={r.answers}>
                  {(a) => (
                    <section data-s-qimenreadingcomparison="">
                      <h4 data-s-qimenreadingcomparison="">
                        {a.index}
                        {". "}
                        {a.question}
                      </h4>
                      <p data-s-qimenreadingcomparison="">
                        {"独立判断："}
                        {a.prediction}
                        {"；实际记录："}
                        {a.actual}
                        {"。"}
                        <br data-s-qimenreadingcomparison="" />
                        {COMPARISON_LABELS[a.resultComparison]}
                      </p>
                      <p data-s-qimenreadingcomparison="">
                        {"现实信息基线："}
                        {a.baseline}
                        {"。"}
                        {COMPARISON_LABELS[a.baselineComparison]}
                      </p>
                      <p data-s-qimenreadingcomparison="">
                        {"时间核对："}
                        {COMPARISON_LABELS[a.timingComparison]}
                        <Show when={a.window}>
                          <br data-s-qimenreadingcomparison="" />
                        </Show>
                        <Show when={a.window}>
                          <Group>
                            {"所报窗口"}
                            {a.window.from}
                            {"至"}
                            {a.window.to}
                            {"。"}
                          </Group>
                        </Show>
                        <Show when={a.occurredOn}>
                          <Group>
                            {"实际发生"}
                            {a.occurredOn}
                            {"。"}
                          </Group>
                        </Show>
                      </p>
                      <Show when={a.observedOn}>
                        <p data-s-qimenreadingcomparison="">
                          {"核实日期："}
                          {a.observedOn}
                          {"；本题已有"}
                          {a.feedbackRevisions}
                          {"次非空逐题回访。"}
                        </p>
                      </Show>
                      <Show when={a.evidence}>
                        <p data-s-qimenreadingcomparison="">
                          {"凭证说明："}
                          {a.evidence}
                        </p>
                      </Show>
                      <For each={a.gates}>
                        {(g) => (
                          <p data-s-qimenreadingcomparison="">{g.message}</p>
                        )}
                      </For>
                      <p data-s-qimenreadingcomparison="">
                        {"行动改变："}
                        {a.actionChange.status}
                        <Show when={a.actionChange.note}>
                          <Group>
                            {"。"}
                            {a.actionChange.note.replace(/[；。]+$/, "")}
                          </Group>
                        </Show>
                        {"。尚未由此评定预测效果。"}
                      </p>
                    </section>
                  )}
                </For>
              </article>
            )}
          </For>
          <p data-s-qimenreadingcomparison="">{comparison.value.boundary}</p>
          <small data-s-qimenreadingcomparison="">
            {comparison.value.version}
          </small>
        </details>
      </Show>
    </>
  );
}
