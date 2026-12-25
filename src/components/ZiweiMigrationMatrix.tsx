import { sx } from "./ZiweiMigrationMatrix.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived, makeEmitter } from "../state";
import { buildZiweiMigrationMatrixView } from "../ziweiMigrationMatrixView.js";
import ZiweiCitationLink from "./ZiweiCitationLink.tsx";
import { ziweiMigrationOriginKey } from "../ziweiTopicPalaceNavigation.js";
import "./ZiweiMigrationMatrix.css";
export default function ZiweiMigrationMatrix(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const model = derived(() =>
    buildZiweiMigrationMatrixView(props.finding, props.review),
  );
  const relation = {
    本宫: "本宫原位同度",
    三合: "三合原位会照",
    对宫: "对宫原位拱照",
  };
  const difference = (s) =>
    s === "same"
      ? "承化星相同，来源仍分开"
      : s === "different"
        ? "承化星不同，分别保留"
        : "部分资料待核";
  const originRequest = (scope, kind, value) => ({
    navigationKind: "migration-origin",
    candidate: props.candidate,
    topicId: "move",
    date: props.finding.condition.query?.date,
    timeIndex: props.finding.condition.query?.timeIndex,
    frame: model.value.frame,
    sourceScope: scope.key,
    kind,
    table: value.table,
    star: value.star,
    branchIndex: value.origin?.branchIndex,
    palaceName: value.origin?.name,
    ganzhi: value.origin?.ganzhi,
  });

  return (
    <>
      <Show when={model.value}>
        <section
          data-s-ziweimigrationmatrix=""
          aria-label="分层四化与参照路径对照"
          class={"zmm " + sx.zmm}
        >
          <p data-s-ziweimigrationmatrix="" class="zmm-note">
            {
              "先选四化来源层，再比较两份表。原位与进入本组的路径分开；同一星曜经多条路径出现，不增加次数或强度。"
            }
          </p>
          <Show when={model.value.reason}>
            <p data-s-ziweimigrationmatrix="" role="status">
              {model.value.reason}
            </p>
          </Show>
          <For each={model.value.groups}>
            {(scope) => (
              <details
                data-s-ziweimigrationmatrix=""
                aria-label={scope.label + "四化来源的迁移对照"}
              >
                <summary data-s-ziweimigrationmatrix="">
                  {scope.label}
                  <Show when={scope.ganzhi}>
                    <span data-s-ziweimigrationmatrix="">
                      {" · "}
                      {scope.ganzhi}
                    </span>
                  </Show>
                  {" · "}
                  {scope.status === "not-started"
                    ? "尚未进入"
                    : scope.status === "ready"
                      ? "原位与路径已列"
                      : "部分资料待核"}
                </summary>
                <Show when={scope.reason}>
                  <p data-s-ziweimigrationmatrix="">{scope.reason}</p>
                </Show>
                <For each={scope.rows}>
                  {(row) => (
                    <div data-s-ziweimigrationmatrix="" class="zmm-row">
                      <h5 data-s-ziweimigrationmatrix="">
                        {"化"}
                        {row.kind}{" "}
                        <small data-s-ziweimigrationmatrix="">
                          {difference(row.status)}
                        </small>
                      </h5>
                      <div
                        data-s-ziweimigrationmatrix=""
                        class={"zmm-values " + sx.zmmValues}
                      >
                        <For each={row.values}>
                          {(value) => (
                            <div
                              data-s-ziweimigrationmatrix=""
                              class={"zmm-value " + sx.zmmValue}
                            >
                              <h6 data-s-ziweimigrationmatrix="">
                                {value.label}
                              </h6>
                              <Show
                                when={value.origin}
                                fallback={
                                  <p data-s-ziweimigrationmatrix="">
                                    {value.reason}
                                  </p>
                                }
                              >
                                <p data-s-ziweimigrationmatrix="">
                                  <strong data-s-ziweimigrationmatrix="">
                                    {value.star}
                                    {"化"}
                                    {row.kind}
                                  </strong>
                                  <br data-s-ziweimigrationmatrix="" />
                                  {"原在本命"}
                                  {value.origin.name}
                                  {"（"}
                                  {value.origin.ganzhi}
                                  {"）"}
                                </p>
                              </Show>
                              <Show
                                when={
                                  props.candidate &&
                                  value.origin &&
                                  props.finding.condition.query
                                }
                              >
                                <button
                                  data-s-ziweimigrationmatrix=""
                                  type="button"
                                  data-migration-origin={ziweiMigrationOriginKey(
                                    originRequest(scope, row.kind, value),
                                  )}
                                  aria-label={
                                    "查看" +
                                    value.star +
                                    "原位：本命" +
                                    value.origin.name +
                                    "（" +
                                    value.origin.ganzhi +
                                    "）"
                                  }
                                  onClick={() => {
                                    emit(
                                      "open-origin",
                                      originRequest(scope, row.kind, value),
                                    );
                                  }}
                                >
                                  {"查看本命"}
                                  {value.origin.name}
                                  {"原位"}
                                </button>
                              </Show>
                              <Show
                                when={value.readingState === "observed"}
                                fallback={
                                  <Show
                                    when={value.readingState === "outside"}
                                    fallback={
                                      <Show when={value.origin}>
                                        <p
                                          data-s-ziweimigrationmatrix=""
                                          class="zmm-held"
                                        >
                                          {"进入本组的完整路径仍待核。"}
                                        </p>
                                      </Show>
                                    }
                                  >
                                    <p data-s-ziweimigrationmatrix="">
                                      {"本组原位及已核参照范围之外"}
                                    </p>
                                  </Show>
                                }
                              >
                                <Group>
                                  <ul data-s-ziweimigrationmatrix="">
                                    <For each={value.routes}>
                                      {(path, index) => (
                                        <li data-s-ziweimigrationmatrix="">
                                          <Show
                                            when={path.kind === "direct"}
                                            fallback={
                                              <Group>
                                                {"经本命"}
                                                {path.target.name}
                                                {"（"}
                                                {path.target.ganzhi}
                                                {"）空宫，参照对宫本命"}
                                                {path.reference.name}
                                                {"（"}
                                                {path.reference.ganzhi}
                                                {"）；原星仍在来源宫。"}
                                              </Group>
                                            }
                                          >
                                            <Group>
                                              {relation[path.relation]}
                                            </Group>
                                          </Show>
                                        </li>
                                      )}
                                    </For>
                                  </ul>
                                </Group>
                              </Show>
                              <Show when={value.source}>
                                <ZiweiCitationLink source={value.source} />
                              </Show>
                              <Show when={value.source?.locator}>
                                <p
                                  data-s-ziweimigrationmatrix=""
                                  class="zmm-note"
                                >
                                  {value.source.locator}
                                </p>
                              </Show>
                            </div>
                          )}
                        </For>
                      </div>
                    </div>
                  )}
                </For>
              </details>
            )}
          </For>
          <Show when={props.candidate && props.finding.condition.query}>
            <p data-s-ziweimigrationmatrix="" class="zmm-note">
              {
                "原位入口打开本命宫位细读；四化标记继续按当前采用表显示。返回后可继续查看本篇参照，不因此更换表或查询层次。"
              }
            </p>
          </Show>
        </section>
      </Show>
    </>
  );
}
