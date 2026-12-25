import {
  selectValue,
  cell,
  derived,
  observe,
  toNumber,
  toggleChoice,
} from "../state";
import { sx } from "./ZiweiFeixingRoles.stylex";
import { Group } from "../ui";
import { For, Show, merge } from "solid-js";

import { analyzeFeixingRoles } from "../ziweiFeixingRoles.js";
import ZiweiFeixingConfluence from "./ZiweiFeixingConfluence.tsx";
import ZiweiFeixingBacktrackExample from "./ZiweiFeixingBacktrackExample.tsx";
import ZiweiFeixingContactKinds from "./ZiweiFeixingContactKinds.tsx";
import ZiweiFeixingSourceTransfer from "./ZiweiFeixingSourceTransfer.tsx";
import ZiweiFeixingJiContinuation from "./ZiweiFeixingJiContinuation.tsx";
import ZiweiFeixingConditionalContact from "./ZiweiFeixingConditionalContact.tsx";
import {
  resolveFeixingRoleProfile,
  matchFeixingRoleProfile,
} from "../ziweiFeixingProfiles.js";
import "./ZiweiFeixingRoles.css";
export default function ZiweiFeixingRoles(incoming: any = {}) {
  const props = merge({ initialProfile: "family" }, incoming);
  const body = cell(null),
    uses = cell([]),
    selectedProfile = cell(props.initialProfile);
  const palaces = derived(() =>
    props.graph.edges
      .filter((e) => e.kind === "忌")
      .sort((a, b) => a.fromBranchIndex - b.fromBranchIndex),
  );
  const profileError = cell("");
  function preset(id = "family") {
    const p = resolveFeixingRoleProfile(props.graph, id);
    selectedProfile.value = id;
    profileError.value = p.status === "held" ? p.reason : "";
    body.value = p.bodyIndex;
    uses.value = [...p.useIndices];
  }
  observe(
    () => [props.graph, props.initialProfile],
    () => preset(props.initialProfile),
    {
      immediate: true,
    },
  );
  observe(body, (b) => {
    uses.value = uses.value.filter((i) => i !== b);
  });
  const report = derived(() =>
    analyzeFeixingRoles(props.graph, body.value, uses.value),
  );
  const matched = derived(() =>
    matchFeixingRoleProfile(
      props.graph,
      body.value,
      uses.value,
      selectedProfile.value,
    ),
  );
  const initialRoleProfile = derived(() =>
    resolveFeixingRoleProfile(props.graph, props.initialProfile),
  );
  const propertyProfile = derived(() =>
    resolveFeixingRoleProfile(props.graph, "property"),
  );
  const route = (e) =>
    `${e.from}（${e.fromBranch}）${e.stem}干 → ${e.star}化忌 → ${e.to}（${e.toBranch}）`;

  return (
    <>
      <details data-s-ziweifeixingroles="" class="zf-roles">
        <summary data-s-ziweifeixingroles="">
          {"体宫与用宫，哪些直接路径发生联系"}
        </summary>
        <p data-s-ziweifeixingroles="">
          {
            "体宫是本次观察的主体，用宫是一起检查的相关宫位。不同主题按各自出处配置；也可以手动改选。论禄搭桥另列，不自动加入下方主用宫。"
          }
        </p>
        <div
          data-s-ziweifeixingroles=""
          class={"zf-role-controls " + sx.zfRoleControls}
        >
          <label data-s-ziweifeixingroles="">
            {"本次体宫"}
            <select
              data-s-ziweifeixingroles=""
              ref={selectValue(() => body.value)}
              onChange={($event) => {
                body.value = toNumber($event.currentTarget.value);
              }}
            >
              <For each={palaces.value}>
                {(p) => (
                  <option data-s-ziweifeixingroles="" value={p.fromBranchIndex}>
                    {p.from}
                    {"（"}
                    {p.fromBranch}
                    {"）"}
                  </option>
                )}
              </For>
            </select>
          </label>
          <Show
            when={
              !["family", "property"].includes(props.initialProfile) &&
              initialRoleProfile.value.profile
            }
          >
            <button
              data-s-ziweifeixingroles=""
              type="button"
              onClick={() => {
                preset(props.initialProfile);
              }}
            >
              {"采用"}
              {initialRoleProfile.value.profile.label}
              {"选宫"}
            </button>
          </Show>
          <button
            data-s-ziweifeixingroles=""
            type="button"
            onClick={() => {
              preset("family");
            }}
          >
            {"采用家道示例选宫"}
          </button>
          <button
            data-s-ziweifeixingroles=""
            type="button"
            onClick={() => {
              preset("property");
            }}
          >
            {"采用置产资金选宫"}
          </button>
        </div>
        <fieldset data-s-ziweifeixingroles="">
          <legend data-s-ziweifeixingroles="">{"本次用宫（可多选）"}</legend>
          <For
            each={palaces.value.filter((p) => p.fromBranchIndex !== body.value)}
          >
            {(p) => (
              <label data-s-ziweifeixingroles="">
                <input
                  data-s-ziweifeixingroles=""
                  checked={uses.value.includes(p.fromBranchIndex)}
                  type="checkbox"
                  value={p.fromBranchIndex}
                  onChange={($event) => {
                    uses.value = toggleChoice(
                      uses.value,
                      p.fromBranchIndex,
                      $event.currentTarget.checked,
                    );
                  }}
                />
                {p.from}
              </label>
            )}
          </For>
        </fieldset>
        <Show when={profileError.value}>
          <p data-s-ziweifeixingroles="">{profileError.value}</p>
        </Show>
        <Show
          when={matched.value}
          fallback={
            <p data-s-ziweifeixingroles="" class="zf-role-note">
              {"当前为手动观察组合，未据此认定作者已核定该主题的选宫规则。"}
            </p>
          }
        >
          <p data-s-ziweifeixingroles="" class="zf-role-note">
            {matched.value.profile.description}
            <Show when={matched.value.added.length}>
              <Group>
                {"本次手动加看："}
                {matched.value.added.join("、")}
                {"。"}
              </Group>
            </Show>
          </p>
        </Show>
        <Show when={matched.value?.profile.id === "property"}>
          <details data-s-ziweifeixingroles="">
            <summary data-s-ziweifeixingroles="">
              {"置产还可参酌哪些宫位"}
            </summary>
            <p data-s-ziweifeixingroles="">
              {
                "原文将以下宫位列为可参酌，未要求每次全部纳入。需要时在上方用宫中手动勾选："
              }
              {propertyProfile.value.optionalPalaces
                .map((p) => p.name)
                .join("、")}
              {"。"}
            </p>
            <p data-s-ziweifeixingroles="">
              {
                "原文同时提醒资金来路可能不同；本节没有据盘面认定实际资金来源、置产结果或发生时间。"
              }
            </p>
          </details>
        </Show>
        <Show
          when={report.value.status === "held"}
          fallback={
            <Group>
              <details data-s-ziweifeixingroles="">
                <summary data-s-ziweifeixingroles="">
                  {"体宫"}
                  {report.value.body.name}
                  {"的直接路径"}
                </summary>
                <For each={report.value.bodyTrace.steps}>
                  {(s) => <p data-s-ziweifeixingroles="">{route(s.edge)}</p>}
                </For>
                <p data-s-ziweifeixingroles="">
                  {report.value.bodyTrace.reason}
                </p>
              </details>
              <For each={report.value.rows}>
                {(r) => (
                  <article data-s-ziweifeixingroles="">
                    <h5 data-s-ziweifeixingroles="">
                      {"用宫"}
                      {r.name}
                      {"（"}
                      {r.branch}
                      {"）→ 体宫"}
                      {report.value.body.name}
                    </h5>
                    <Show
                      when={r.status === "held"}
                      fallback={
                        <Show when={!r.hasContact}>
                          <p data-s-ziweifeixingroles="">
                            {
                              "本次直接路径未见下列联系；完整追忌可能引入其他关系，不能据此排除全部联系。"
                            }
                          </p>
                        </Show>
                      }
                    >
                      <p data-s-ziweifeixingroles="">
                        {
                          "路径资料不完整，已见部分保留，暂不判断是否存在完整联系。"
                        }
                      </p>
                    </Show>
                    <For each={r.into}>
                      {(e) => (
                        <p data-s-ziweifeixingroles="">
                          {"到达体宫："}
                          {route(e)}
                          {"。"}
                        </p>
                      )}
                    </For>
                    <For each={r.opposite}>
                      {(e) => (
                        <p data-s-ziweifeixingroles="">
                          {"到达体宫对宫："}
                          {route(e)}
                          {"。"}
                        </p>
                      )}
                    </For>
                    <Show
                      when={
                        r.meetings.length ||
                        r.opposed.length ||
                        r.sharedEdges.length
                      }
                    >
                      <details data-s-ziweifeixingroles="">
                        <summary data-s-ziweifeixingroles="">
                          {"展开与体宫路径的会入及共用部分"}
                        </summary>
                        <For each={r.meetings}>
                          {(m, i) => (
                            <p data-s-ziweifeixingroles="">
                              {"同一落点：用宫路径"}
                              {route(m.use)}
                              {"；体宫路径"}
                              {route(m.body)}
                              {"。"}
                            </p>
                          )}
                        </For>
                        <For each={r.opposed}>
                          {(m, i) => (
                            <p data-s-ziweifeixingroles="">
                              {"相对落点：用宫路径"}
                              {route(m.use)}
                              {"；体宫路径"}
                              {route(m.body)}
                              {"。"}
                            </p>
                          )}
                        </For>
                        <For each={r.sharedEdges}>
                          {(e) => (
                            <p data-s-ziweifeixingroles="">
                              {"共用同一条关系："}
                              {route(e)}
                              {"；保留一份位置事实。"}
                            </p>
                          )}
                        </For>
                      </details>
                    </Show>
                    <details data-s-ziweifeixingroles="">
                      <summary data-s-ziweifeixingroles="">
                        {"用宫"}
                        {r.name}
                        {"的完整直接路径及停止原因"}
                      </summary>
                      <For each={r.path.steps}>
                        {(s) => (
                          <p data-s-ziweifeixingroles="">{route(s.edge)}</p>
                        )}
                      </For>
                      <p data-s-ziweifeixingroles="">{r.path.reason}</p>
                    </details>
                  </article>
                )}
              </For>
              <ZiweiFeixingContactKinds
                graph={props.graph}
                roles={report.value}
              />
              <ZiweiFeixingSourceTransfer
                graph={props.graph}
                roles={report.value}
              />
              <ZiweiFeixingJiContinuation
                graph={props.graph}
                roles={report.value}
              />
              <ZiweiFeixingConditionalContact
                graph={props.graph}
                roles={report.value}
              />
              <ZiweiFeixingConfluence
                graph={props.graph}
                roles={report.value}
              />
              <ZiweiFeixingBacktrackExample
                graph={props.graph}
                roles={report.value}
              />
              <p data-s-ziweifeixingroles="" class="zf-role-note">
                {report.value.boundary}
              </p>
            </Group>
          }
        >
          <p data-s-ziweifeixingroles="">{report.value.reason}</p>
        </Show>
        <Show when={matched.value}>
          <p data-s-ziweifeixingroles="" class="zf-role-note">
            {"选宫依据："}
            <a
              data-s-ziweifeixingroles=""
              href={matched.value.profile.source.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {matched.value.profile.source.title}
            </a>
            {" · "}
            {matched.value.profile.source.locator}
            {"。网页署名及内容不等同于印本版次已核定。"}
          </p>
        </Show>
        <p data-s-ziweifeixingroles="" class="zf-role-note">
          {"路径依据："}
          <a
            data-s-ziweifeixingroles=""
            href={props.graph.sources[1].url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {"张世贤网页：体用选宫、直接串连及路径重叠"}
          </a>
          {"。位置联系核对不代表完整梁氏推断体系已核定。"}
        </p>
      </details>
    </>
  );
}
