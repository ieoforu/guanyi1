import { sx } from "./ZiweiTalentSourceReading.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { cell, derived, observe } from "../state";
import { buildFeixingGraph } from "../ziweiFeixing.js";
import {
  reviewFeixingTalent,
  FEIXING_TALENT_BODIES,
} from "../ziweiTalentSynthesis.js";
import "./ZiweiTalentSourceReading.css";
export default function ZiweiTalentSourceReading(incoming: any = {}) {
  const props = incoming;
  const report = derived(() =>
      reviewFeixingTalent(buildFeixingGraph(props.candidate)),
    ),
    selected = cell("福德");
  observe(
    () => props.candidate,
    () => {
      selected.value = "福德";
    },
  );
  const body = derived(() =>
    report.value.bodies.find((b) => b.name === selected.value),
  );
  const route = (e) =>
    `${e.from}${e.stem}干 → ${e.star}化忌 → ${e.to}（${e.toBranch}）`;

  return (
    <>
      <details
        data-s-ziweitalentsourcereading=""
        aria-label="自我主题的三体两用核对"
        class={"zt-source " + sx.ztSource}
      >
        <summary data-s-ziweitalentsourcereading="">
          {"福德、迁移、子女三体，分别在哪里"}
        </summary>
        <Show when={report.value.basis}>
          <p data-s-ziweitalentsourcereading="">{report.value.basis}</p>
        </Show>
        <p data-s-ziweitalentsourcereading="">{report.value.boundary}</p>
        <Show
          when={report.value.status === "held"}
          fallback={
            <Group>
              <ul data-s-ziweitalentsourcereading="">
                <For each={report.value.palaces}>
                  {(p) => (
                    <li data-s-ziweitalentsourcereading="">
                      {p.role}
                      {p.name}
                      {" · "}
                      {p.ganzhi}
                    </li>
                  )}
                </For>
              </ul>
              <div
                data-s-ziweitalentsourcereading=""
                role="group"
                aria-label="根器才华的体宫视图"
                class={"zt-bodies " + sx.ztBodies}
              >
                <For each={FEIXING_TALENT_BODIES}>
                  {(name) => (
                    <button
                      data-s-ziweitalentsourcereading=""
                      type="button"
                      aria-pressed={selected.value === name ? "true" : "false"}
                      onClick={() => {
                        selected.value = name;
                      }}
                    >
                      {name}
                      {"为体"}
                    </button>
                  )}
                </For>
              </div>
              <Show when={body.value}>
                <section
                  data-s-ziweitalentsourcereading=""
                  aria-label={body.value.name + "体宫的直接路径"}
                >
                  <h4 data-s-ziweitalentsourcereading="">
                    {body.value.name}
                    {"（"}
                    {body.value.ganzhi}
                    {"）为体"}
                  </h4>
                  <details data-s-ziweitalentsourcereading="">
                    <summary data-s-ziweitalentsourcereading="">
                      {"体宫本身的直接转忌"}
                    </summary>
                    <For each={body.value.review.bodyTrace.steps}>
                      {(s) => (
                        <p data-s-ziweitalentsourcereading="">
                          {route(s.edge)}
                        </p>
                      )}
                    </For>
                    <p data-s-ziweitalentsourcereading="">
                      {body.value.review.bodyTrace.reason}
                    </p>
                  </details>
                  <For each={body.value.review.rows}>
                    {(r) => (
                      <article data-s-ziweitalentsourcereading="">
                        <h5 data-s-ziweitalentsourcereading="">
                          {"用宫"}
                          {r.name}
                          {"，对照体宫"}
                          {body.value.name}
                        </h5>
                        <p data-s-ziweitalentsourcereading="">
                          {r.hasContact
                            ? "已核到下列直接位置联系。"
                            : "本次直接路径未见所列联系，不能据此排除完整串连。"}
                        </p>
                        <For each={r.into}>
                          {(e) => (
                            <p data-s-ziweitalentsourcereading="">
                              {"入体："}
                              {route(e)}
                              {"。"}
                            </p>
                          )}
                        </For>
                        <For each={r.opposite}>
                          {(e) => (
                            <p data-s-ziweitalentsourcereading="">
                              {"入体对宫："}
                              {route(e)}
                              {"。"}
                            </p>
                          )}
                        </For>
                        <details data-s-ziweitalentsourcereading="">
                          <summary data-s-ziweitalentsourcereading="">
                            {r.name}
                            {"的路径、共用边和停止位置"}
                          </summary>
                          <For each={r.path.steps}>
                            {(s) => (
                              <p data-s-ziweitalentsourcereading="">
                                {route(s.edge)}
                              </p>
                            )}
                          </For>
                          <p data-s-ziweitalentsourcereading="">
                            {r.path.reason}
                          </p>
                          <For each={r.meetings}>
                            {(m) => (
                              <p data-s-ziweitalentsourcereading="">
                                {"同落点入边："}
                                {route(m.use)}
                                {"；"}
                                {route(m.body)}
                                {"。"}
                              </p>
                            )}
                          </For>
                          <For each={r.opposed}>
                            {(m) => (
                              <p data-s-ziweitalentsourcereading="">
                                {"相对落点入边："}
                                {route(m.use)}
                                {"；"}
                                {route(m.body)}
                                {"。"}
                              </p>
                            )}
                          </For>
                          <For each={r.sharedEdges}>
                            {(e) => (
                              <p data-s-ziweitalentsourcereading="">
                                {"共用同一条边："}
                                {route(e)}
                                {"；保留一份原始关系。"}
                              </p>
                            )}
                          </For>
                        </details>
                      </article>
                    )}
                  </For>
                </section>
              </Show>
              <p data-s-ziweitalentsourcereading="">
                {
                  "三体联合取舍与具体解释仍待核；当前切换不产生能力等级或个人结论。"
                }
              </p>
              <p data-s-ziweitalentsourcereading="" class="zt-note">
                {"直接路径另据："}
                <a
                  data-s-ziweitalentsourcereading=""
                  href={report.value.pathSource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {report.value.pathSource.title}
                </a>
                {"。"}
              </p>
            </Group>
          }
        >
          <p data-s-ziweitalentsourcereading="">{report.value.reason}</p>
        </Show>
        <p data-s-ziweitalentsourcereading="" class="zt-note">
          {"选宫出处："}
          <a
            data-s-ziweitalentsourcereading=""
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
