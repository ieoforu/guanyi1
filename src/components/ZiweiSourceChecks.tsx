import { sx } from "./ZiweiSourceChecks.stylex";
import { For, Show } from "solid-js";
import { derived } from "../state";

import "./ZiweiSourceChecks.css";
export default function ZiweiSourceChecks(incoming: any = {}) {
  const props = incoming;
  const rows = derived(() => {
    const groups = new Map();
    for (const c of props.checks || []) {
      const key = JSON.stringify([c.via, c.title, c.issues]);
      if (!groups.has(key)) groups.set(key, c);
    }
    return [...groups.values()];
  });

  return (
    <>
      <Show when={rows.value.length}>
        <details
          data-s-ziweisourcechecks=""
          aria-label="本条引用的来源身份待核"
          class={"zsc " + sx.zsc}
        >
          <summary data-s-ziweisourcechecks="">
            {"本条引用的来源身份待核"}
          </summary>
          <p data-s-ziweisourcechecks="">
            {
              "已列原位继续保留；以下出处问题未核清前，不将本条引用视为齐备，也不借其他资料补成同一版本。"
            }
          </p>
          <ul data-s-ziweisourcechecks="">
            <For each={rows.value}>
              {(c, index) => (
                <li data-s-ziweisourcechecks="">
                  {c.via === "finding" ? "条目出处" : "依据出处"}
                  {"："}
                  {c.title}
                  <ul data-s-ziweisourcechecks="">
                    <For each={c.issues}>
                      {(issue) => <li data-s-ziweisourcechecks="">{issue}</li>}
                    </For>
                  </ul>
                </li>
              )}
            </For>
          </ul>
        </details>
      </Show>
    </>
  );
}
