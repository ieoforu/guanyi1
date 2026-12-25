import { sx } from "./ZiweiFeixingContactKinds.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import ZiweiFeixingOppositeSides from "./ZiweiFeixingOppositeSides.tsx";
import { reviewFeixingContactKinds } from "../ziweiFeixingContactKinds.js";
import "./ZiweiFeixingContactKinds.css";
export default function ZiweiFeixingContactKinds(incoming: any = {}) {
  const props = incoming;
  const report = derived(() =>
    reviewFeixingContactKinds(props.graph, props.roles),
  );
  const route = (e) => `${e.from} → ${e.star}化忌 → ${e.to}（${e.toBranch}）`;
  const sourceLabels = (ids) =>
    ids
      .map(
        (id) =>
          report.value.origins.find((o) => o.id === id)?.labels.join("／") ||
          id,
      )
      .join("；");
  const checkedPath = (p, k) =>
    p.edgeIds
      .map((id) => k.checkedEdges.find((e) => e.id === id))
      .filter(Boolean)
      .map(route)
      .join("；");

  return (
    <>
      <details
        data-s-ziweifeixingcontactkinds=""
        class={"zfc-kinds " + sx.zfcKinds}
      >
        <summary data-s-ziweifeixingcontactkinds="">
          {"先看图上位置与自化出口"}
        </summary>
        <Show
          when={report.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweifeixingcontactkinds="">
                {"体宫"}
                {report.value.body.name}
                {"（"}
                {report.value.body.branch}
                {"）；用宫"}
                {report.value.uses
                  .map((p) => p.name + "（" + p.branch + "）")
                  .join("、")}
                {"。选宫范围与来源身份分别保留。"}
              </p>
              <p data-s-ziweifeixingcontactkinds="">
                {
                  "以下先列图上直接路径的位置，尚未按再转门槛裁剪；本次条件允许的体用归属，请另展开“先停在条件允许处，再查体用归属”。"
                }
              </p>
              <For each={report.value.kinds}>
                {(k) => (
                  <article data-s-ziweifeixingcontactkinds="">
                    <h5 data-s-ziweifeixingcontactkinds="">
                      {k.title}{" "}
                      <span data-s-ziweifeixingcontactkinds="">
                        {k.state === "met"
                          ? "位置条件已列出"
                          : k.state === "held"
                            ? "资料待核"
                            : "本范围未列出"}
                      </span>
                    </h5>
                    <p data-s-ziweifeixingcontactkinds="">{k.explanation}</p>
                    <For each={k.matches}>
                      {(m) => (
                        <details data-s-ziweifeixingcontactkinds="">
                          <summary data-s-ziweifeixingcontactkinds="">
                            {m.text}
                          </summary>
                          <p data-s-ziweifeixingcontactkinds="">
                            {"保留的原始来源："}
                            {sourceLabels(m.originIds)}
                            {"。"}
                          </p>
                          <Show
                            when={m.condition.originArrivals}
                            fallback={
                              <Group>
                                <For each={m.edges}>
                                  {(e) => (
                                    <p data-s-ziweifeixingcontactkinds="">
                                      {route(e)}
                                      {"。"}
                                    </p>
                                  )}
                                </For>
                              </Group>
                            }
                          >
                            <ZiweiFeixingOppositeSides
                              match={m}
                              origins={report.value.origins}
                            />
                          </Show>
                        </details>
                      )}
                    </For>
                    <details data-s-ziweifeixingcontactkinds="">
                      <summary data-s-ziweifeixingcontactkinds="">
                        {"本项实际检查的路径"}
                      </summary>
                      <For each={k.coverage.paths}>
                        {(p) => (
                          <p data-s-ziweifeixingcontactkinds="">
                            {p.role}
                            {"："}
                            {checkedPath(p, k)}
                            {"。"}
                          </p>
                        )}
                      </For>
                      <Show when={k.coverage.natalStatus === "held"}>
                        <p data-s-ziweifeixingcontactkinds="">
                          {"生年来源不足，已核路径与待补部分分别保留。"}
                        </p>
                      </Show>
                      <Show when={typeof k.coverage.bodySelfExit === "boolean"}>
                        <p data-s-ziweifeixingcontactkinds="">
                          {"体宫自化出口："}
                          {k.coverage.bodySelfExit
                            ? "有此标记，出口不新增来源"
                            : "未见此标记"}
                          {"。"}
                        </p>
                      </Show>
                    </details>
                    <p data-s-ziweifeixingcontactkinds="" class="zfc-note">
                      {k.locator}
                    </p>
                  </article>
                )}
              </For>
              <Show when={report.value.initialOpposites.length}>
                <details data-s-ziweifeixingcontactkinds="">
                  <summary data-s-ziweifeixingcontactkinds="">
                    {"起始边直入对宫，是否另有坐忌"}
                  </summary>
                  <For each={report.value.initialOpposites}>
                    {(x) => (
                      <article data-s-ziweifeixingcontactkinds="">
                        <p data-s-ziweifeixingcontactkinds="">
                          {route(x.edge)}
                          {"。"}
                        </p>
                        <p data-s-ziweifeixingcontactkinds="">{x.text}</p>
                        <For each={x.seats}>
                          {(e) => (
                            <p data-s-ziweifeixingcontactkinds="">
                              {"起点已有入边："}
                              {route(e)}
                              {"。"}
                            </p>
                          )}
                        </For>
                      </article>
                    )}
                  </For>
                </details>
              </Show>
              <p data-s-ziweifeixingcontactkinds="" class="zfc-note">
                {report.value.boundary}
              </p>
              <For each={report.value.sources}>
                {(s) => (
                  <p data-s-ziweifeixingcontactkinds="" class="zfc-note">
                    {"来源："}
                    <a
                      data-s-ziweifeixingcontactkinds=""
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
            </Group>
          }
        >
          <p data-s-ziweifeixingcontactkinds="">{report.value.reason}</p>
        </Show>
      </details>
    </>
  );
}
