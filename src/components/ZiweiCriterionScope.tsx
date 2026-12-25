import { sx } from "./ZiweiCriterionScope.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import "./ZiweiCriterionScope.css";
export default function ZiweiCriterionScope(incoming: any = {}) {
  const props = incoming;

  return (
    <>
      <Show when={props.scope}>
        <details
          data-s-ziweicriterionscope=""
          class={"zq-criterion-scope " + sx.zqCriterionScope}
        >
          <summary data-s-ziweicriterionscope="">
            {props.scope.targetLabel}
            {"：本条标准的文字依据"}
          </summary>
          <Show when={props.scope.targetFragments.length}>
            <Group>
              <p data-s-ziweicriterionscope="">
                {"本条正向标准中的目标动作文字："}
              </p>
              <ul data-s-ziweicriterionscope="">
                <For each={props.scope.targetFragments}>
                  {(s, i) => <li data-s-ziweicriterionscope="">{s}</li>}
                </For>
              </ul>
            </Group>
          </Show>
          <Show when={props.scope.nonActualFragments.length}>
            <Group>
              <p data-s-ziweicriterionscope="">
                {"计划、准备或未完成状态的文字："}
              </p>
              <ul data-s-ziweicriterionscope="">
                <For each={props.scope.nonActualFragments}>
                  {(s, i) => <li data-s-ziweicriterionscope="">{s}</li>}
                </For>
              </ul>
            </Group>
          </Show>
          <Show when={props.scope.pendingFragments.length}>
            <Group>
              <p data-s-ziweicriterionscope="">
                {"仍需明确对象、时点与完成关系的附加文字："}
              </p>
              <ul data-s-ziweicriterionscope="">
                <For each={props.scope.pendingFragments}>
                  {(s, i) => <li data-s-ziweicriterionscope="">{s}</li>}
                </For>
              </ul>
            </Group>
          </Show>
          <p data-s-ziweicriterionscope="">{props.scope.boundary}</p>
        </details>
      </Show>
    </>
  );
}
