import { sx } from "./ZiweiCandidateFacet.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import "./ZiweiCandidateFacet.css";
export default function ZiweiCandidateFacet(incoming: any = {}) {
  const props = incoming;
  const caption = (f) =>
    f.status === "held"
      ? f.hasDifferences
        ? "部分待核，已核事实有差异"
        : "资料不足"
      : f.status === "same"
        ? "一致"
        : "存在差异";
  const label = (id) => {
    const index = props.facet.values.findIndex((v) => v.candidateId === id);
    return index < 0 ? "候选身份待核" : `候选${index + 1}`;
  };

  return (
    <>
      <details
        data-s-ziweicandidatefacet=""
        aria-label={props.palaceName + props.facet.name + "的候选比较"}
        class={"zcf " + sx.zcf}
      >
        <summary data-s-ziweicandidatefacet="">
          {props.facet.name}
          {" · "}
          {caption(props.facet)}
        </summary>
        <Show
          when={props.facet.status === "held" && props.facet.hasDifferences}
        >
          <Group>
            <p data-s-ziweicandidatefacet="" class="zcf-note">
              {"部分候选的已列事实存在差异；其他候选仍待核，不概括为整组一致。"}
            </p>
            <details data-s-ziweicandidatefacet="" class="zcf-pairs">
              <summary data-s-ziweicandidatefacet="">
                {"已核差异对应哪些候选"}
              </summary>
              <ul data-s-ziweicandidatefacet="">
                <For each={props.facet.differencePairs}>
                  {(pair) => (
                    <li data-s-ziweicandidatefacet="">
                      {label(pair.leftId)}
                      {"与"}
                      {label(pair.rightId)}
                      {"：所列事实存在差异，原位依据分别保留在下方。"}
                    </li>
                  )}
                </For>
              </ul>
            </details>
          </Group>
        </Show>
        <For each={props.facet.values}>
          {(v, i) => (
            <p data-s-ziweicandidatefacet="">
              {"候选"}
              {i() + 1}
              {"："}
              {v.text}
            </p>
          )}
        </For>
      </details>
    </>
  );
}
