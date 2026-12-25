import { sx } from "./ZiweiFeixingSourceTransfer.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewFeixingSourceTransfer } from "../ziweiFeixingSourceTransfer.js";
import "./ZiweiFeixingSourceTransfer.css";
export default function ZiweiFeixingSourceTransfer(incoming: any = {}) {
  const props = incoming;
  const report = derived(() =>
    reviewFeixingSourceTransfer(props.graph, props.roles),
  );
  const route = (e) =>
    `${e.from}${e.stem}干 → ${e.star}化忌 → ${e.to}（${e.toBranch}）`;
  const labels = (ids) =>
    ids
      .map(
        (id) =>
          report.value.origins.find((o) => o.id === id)?.labels.join("／") ||
          id,
      )
      .join("；");
  const edge = (id) => report.value.checkedEdges.find((e) => e.id === id);

  return (
    <>
      <details
        data-s-ziweifeixingsourcetransfer=""
        aria-label="同宫承接来源与运输核对"
        class={"zf-transfer " + sx.zfTransfer}
      >
        <summary data-s-ziweifeixingsourcetransfer="">
          {"同宫承接后，来源怎样继续运输"}
        </summary>
        <Show
          when={report.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweifeixingsourcetransfer="">
                {"本次体宫"}
                {report.value.body.name}
                {"；用宫"}
                {report.value.uses.map((p) => p.name).join("、")}
                {"。只核已纳入这些直接联系的来源，入边不限定同星曜。"}
              </p>
              <p data-s-ziweifeixingsourcetransfer="">{report.value.reason}</p>
              <For each={report.value.transfers}>
                {(t) => (
                  <details data-s-ziweifeixingsourcetransfer="">
                    <summary data-s-ziweifeixingsourcetransfer="">
                      {t.name}
                      {"（"}
                      {t.branch}
                      {"） · "}
                      {t.stop === "self"
                        ? "自化出口停止"
                        : t.stop === "reused"
                          ? "已走过的运输停止"
                          : "共同运输到" + t.carrier.to}
                    </summary>
                    <p data-s-ziweifeixingsourcetransfer="">{t.text}</p>
                    <For each={t.arrivals}>
                      {(a) => (
                        <article data-s-ziweifeixingsourcetransfer="">
                          <h5 data-s-ziweifeixingsourcetransfer="">
                            {a.labels.join("／")}
                          </h5>
                          <p data-s-ziweifeixingsourcetransfer="">
                            {"原始来源："}
                            {route(a.initial)}
                            {"。"}
                          </p>
                          <p data-s-ziweifeixingsourcetransfer="">
                            {"到达本宫的入边："}
                            {route(a.entry)}
                            {"。"}
                          </p>
                          <Show
                            when={a.alreadyTransported}
                            fallback={
                              <Show
                                when={t.stop === "self"}
                                fallback={
                                  <p data-s-ziweifeixingsourcetransfer="">
                                    {
                                      "此来源尚未走过下方运输边，继续保留原始身份。"
                                    }
                                  </p>
                                }
                              >
                                <p data-s-ziweifeixingsourcetransfer="">
                                  {"到达身份保留在本出口，停止运输。"}
                                </p>
                              </Show>
                            }
                          >
                            <p data-s-ziweifeixingsourcetransfer="">
                              {"此来源已走过下方运输边，不重复延长。"}
                            </p>
                          </Show>
                          <details data-s-ziweifeixingsourcetransfer="">
                            <summary data-s-ziweifeixingsourcetransfer="">
                              {"回看到达前的实际路段"}
                            </summary>
                            <For each={a.prefix}>
                              {(id) => (
                                <p data-s-ziweifeixingsourcetransfer="">
                                  {route(edge(id))}
                                  {"。"}
                                </p>
                              )}
                            </For>
                          </details>
                        </article>
                      )}
                    </For>
                    <Show
                      when={t.stop === "self"}
                      fallback={
                        <p data-s-ziweifeixingsourcetransfer="">
                          {"共同运输边只列一次："}
                          {route(t.carrier)}
                          {"。"}
                        </p>
                      }
                    >
                      <p data-s-ziweifeixingsourcetransfer="">
                        {"本宫出口："}
                        {route(t.carrier)}
                        {"；不新增独立来源。"}
                      </p>
                    </Show>
                    <Show when={t.outgoingOriginIds.length}>
                      <p data-s-ziweifeixingsourcetransfer="">
                        {"本次继续保留："}
                        {labels(t.outgoingOriginIds)}
                        {"。"}
                      </p>
                    </Show>
                    <Show when={t.exitOriginIds.length}>
                      <p data-s-ziweifeixingsourcetransfer="">
                        {"出口保留的到达身份："}
                        {labels(t.exitOriginIds)}
                        {"。"}
                      </p>
                    </Show>
                    <Show when={t.repeatedOriginIds.length}>
                      <p data-s-ziweifeixingsourcetransfer="">
                        {"已走过本条边、不再推进："}
                        {labels(t.repeatedOriginIds)}
                        {"。"}
                      </p>
                    </Show>
                  </details>
                )}
              </For>
              <details data-s-ziweifeixingsourcetransfer="">
                <summary data-s-ziweifeixingsourcetransfer="">
                  {"本项实际检查的来源与路径范围"}
                </summary>
                <For each={report.value.scope.paths}>
                  {(p) => (
                    <p data-s-ziweifeixingsourcetransfer="">
                      {p.role}
                      {"："}
                      {p.edgeIds.map((id) => route(edge(id))).join("；")}
                      {"。"}
                    </p>
                  )}
                </For>
                <Show when={report.value.scope.natalStatus === "held"}>
                  <p data-s-ziweifeixingsourcetransfer="">
                    {"生年来源不足；已核宫干关系与待补范围分开。"}
                  </p>
                </Show>
              </details>
            </Group>
          }
        >
          <p data-s-ziweifeixingsourcetransfer="" role="status">
            {report.value.reason}
          </p>
        </Show>
        <p data-s-ziweifeixingsourcetransfer="" class="zf-transfer-note">
          {report.value.boundary}
        </p>
        <For each={report.value.sources}>
          {(s) => (
            <p data-s-ziweifeixingsourcetransfer="" class="zf-transfer-note">
              {"依据："}
              <a
                data-s-ziweifeixingsourcetransfer=""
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
