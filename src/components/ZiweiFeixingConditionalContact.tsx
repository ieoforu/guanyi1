import { sx } from "./ZiweiFeixingConditionalContact.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import {
  reviewFeixingConditionalContact,
  conditionalContactText,
} from "../ziweiFeixingConditionalContact.js";
import "./ZiweiFeixingConditionalContact.css";
export default function ZiweiFeixingConditionalContact(incoming: any = {}) {
  const props = incoming;
  const report = derived(() =>
    reviewFeixingConditionalContact(props.graph, props.roles),
  );
  const route = (e) =>
    `${e.from}${e.stem}干 → ${e.star}化忌 → ${e.to}（${e.toBranch}）`;
  const state = (s) =>
    ({
      met: "实际路段有位置联系",
      held: "完整范围待核",
      "shared-only": "共用路段另列",
      "not-seen": "本范围未列出归属位置",
    })[s] || "待核对";

  return (
    <>
      <details
        data-s-ziweifeixingconditionalcontact=""
        aria-label="继续条件下的体用归属核对"
        class={"zfc-contact " + sx.zfcContact}
      >
        <summary data-s-ziweifeixingconditionalcontact="">
          {"先停在条件允许处，再查体用归属"}
        </summary>
        <p data-s-ziweifeixingconditionalcontact="">{report.value.reason}</p>
        <Show when={report.value.status !== "held"}>
          <Group>
            <details data-s-ziweifeixingconditionalcontact="">
              <summary data-s-ziweifeixingconditionalcontact="">
                {"体宫"}
                {report.value.body.name}
                {"本次采用哪些路段"}
              </summary>
              <For each={report.value.bodyPath.edges}>
                {(e) => (
                  <p data-s-ziweifeixingconditionalcontact="">
                    {route(e)}
                    <Show when={e.self}>
                      <Group>{" · 自化只列停止出口"}</Group>
                    </Show>
                    {"。"}
                  </p>
                )}
              </For>
              <p data-s-ziweifeixingconditionalcontact="">
                {report.value.bodyPath.reason}
              </p>
              <Show when={report.value.bodyPath.unadopted.length}>
                <p data-s-ziweifeixingconditionalcontact="">
                  {"体宫图上另有后段，未通过本次继续条件，不用于下列联系。"}
                </p>
              </Show>
            </details>
            <For each={report.value.rows}>
              {(row) => (
                <details data-s-ziweifeixingconditionalcontact="">
                  <summary data-s-ziweifeixingconditionalcontact="">
                    {"用宫"}
                    {row.name}
                    {" · "}
                    {state(row.state)}
                  </summary>
                  <p data-s-ziweifeixingconditionalcontact="">{row.reason}</p>
                  <For each={row.matches}>
                    {(c) => (
                      <p data-s-ziweifeixingconditionalcontact="">
                        {conditionalContactText(c)}
                      </p>
                    )}
                  </For>
                  <details data-s-ziweifeixingconditionalcontact="">
                    <summary data-s-ziweifeixingconditionalcontact="">
                      {"本起点实际路段与停止位置"}
                    </summary>
                    <For each={row.path.edges}>
                      {(e) => (
                        <p data-s-ziweifeixingconditionalcontact="">
                          {route(e)}
                          <Show when={e.self}>
                            <Group>{" · 自化只列停止出口"}</Group>
                          </Show>
                          {"。"}
                        </p>
                      )}
                    </For>
                    <p data-s-ziweifeixingconditionalcontact="">
                      {row.path.reason}
                    </p>
                  </details>
                  <Show when={row.sharedEdges.length}>
                    <details data-s-ziweifeixingconditionalcontact="">
                      <summary data-s-ziweifeixingconditionalcontact="">
                        {"体用共用的同一物理关系"}
                      </summary>
                      <For each={row.sharedEdges}>
                        {(e) => (
                          <p data-s-ziweifeixingconditionalcontact="">
                            {route(e)}
                            {"；同一条关系不新增来源。"}
                          </p>
                        )}
                      </For>
                    </details>
                  </Show>
                  <Show
                    when={
                      row.unadoptedMatches.length || row.path.unadopted.length
                    }
                  >
                    <details data-s-ziweifeixingconditionalcontact="">
                      <summary data-s-ziweifeixingconditionalcontact="">
                        {"为什么图上后段没有参与归属"}
                      </summary>
                      <p data-s-ziweifeixingconditionalcontact="">
                        {
                          "以下是未采用的图上关系或位置，不补回本次路径；若体宫路径本身也已停止，同样不借其后段形成体用联系。"
                        }
                      </p>
                      <For each={row.path.unadopted}>
                        {(e) => (
                          <p data-s-ziweifeixingconditionalcontact="">
                            {"未采用关系："}
                            {route(e)}
                            {"。"}
                          </p>
                        )}
                      </For>
                      <For each={row.unadoptedMatches}>
                        {(c) => (
                          <p data-s-ziweifeixingconditionalcontact="">
                            {"未采用后段的位置："}
                            {conditionalContactText(c, false)}
                          </p>
                        )}
                      </For>
                    </details>
                  </Show>
                </details>
              )}
            </For>
          </Group>
        </Show>
        <p data-s-ziweifeixingconditionalcontact="" class="zfc-note">
          {report.value.boundary}
        </p>
        <For each={report.value.sources}>
          {(s) => (
            <p data-s-ziweifeixingconditionalcontact="" class="zfc-note">
              {"依据："}
              <a
                data-s-ziweifeixingconditionalcontact=""
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {s.title}
              </a>
              {" · "}
              {s.locator}
              {"。"}
              {s.identity}
            </p>
          )}
        </For>
      </details>
    </>
  );
}
