import { sx } from "./ZiweiFeixingChain.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewFeixingChainRelations } from "../ziweiFeixingChainRelations.js";
import "./ZiweiFeixingChain.css";
export default function ZiweiFeixingChain(incoming: any = {}) {
  const props = incoming;
  const report = derived(() =>
    reviewFeixingChainRelations(props.graph, props.branchIndex),
  );

  return (
    <>
      <details
        data-s-ziweifeixingchain=""
        aria-label="两段转忌的四种关系核对"
        class={"zf-chain " + sx.zfChain}
      >
        <summary data-s-ziweifeixingchain="">
          {"两段转忌，分成四种关系视角"}
        </summary>
        <Show
          when={report.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweifeixingchain="">
                {"当前起点："}
                {report.value.start.name}
                {"。以下把连续两条宫干边分别列为直接关系与经由联系。"}
              </p>
              <For each={report.value.pairs}>
                {(p) => (
                  <details data-s-ziweifeixingchain="">
                    <summary data-s-ziweifeixingchain="">
                      {"第"}
                      {p.step}
                      {"段 · "}
                      {p.a.name}
                      {" → "}
                      {p.b.name}
                      {" → "}
                      {p.c.name}
                    </summary>
                    <For each={p.views}>
                      {(v) => (
                        <article data-s-ziweifeixingchain="">
                          <h5 data-s-ziweifeixingchain="">
                            {v.title}
                            {" · "}
                            {v.basisType === "direct"
                              ? "原始宫干边"
                              : "两边推得的关系"}
                          </h5>
                          <p data-s-ziweifeixingchain="">{v.text}</p>
                          <Show when={v.caveat}>
                            <p
                              data-s-ziweifeixingchain=""
                              class="zf-chain-note"
                            >
                              {v.caveat}
                            </p>
                          </Show>
                        </article>
                      )}
                    </For>
                    <Show when={p.returnsToStart}>
                      <p data-s-ziweifeixingchain="" class="zf-chain-note">
                        {
                          "此两段返回起点，仍是已列宫干路径；不将它称作作者的串连回溯。"
                        }
                      </p>
                    </Show>
                  </details>
                )}
              </For>
              <Show when={report.value.terminal}>
                <p data-s-ziweifeixingchain="" role="status">
                  {report.value.terminal.text}
                </p>
              </Show>
              <p data-s-ziweifeixingchain="">{report.value.stopReason}</p>
            </Group>
          }
        >
          <p data-s-ziweifeixingchain="" role="status">
            {report.value.reason}
          </p>
        </Show>
        <p data-s-ziweifeixingchain="" class="zf-chain-note">
          {report.value.boundary}
        </p>
        <p data-s-ziweifeixingchain="" class="zf-chain-note">
          {"依据："}
          <a
            data-s-ziweifeixingchain=""
            href={report.value.source.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {report.value.source.title}
          </a>
          {" · "}
          {report.value.source.locator}
          {"。"}
          {report.value.source.identity}
        </p>
      </details>
    </>
  );
}
