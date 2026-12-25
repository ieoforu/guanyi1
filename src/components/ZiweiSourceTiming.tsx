import { sx } from "./ZiweiSourceTiming.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewWangTiming } from "../ziweiWangTiming.js";
import "./ZiweiSourceTiming.css";
export default function ZiweiSourceTiming(incoming: any = {}) {
  const props = incoming;
  const sourcePages = (s) =>
    Array.isArray(s?.reviewedPages)
      ? s.reviewedPages
      : Array.isArray(s?.pages)
        ? s.pages
        : [];
  const review = derived<Record<string, any>>(() => {
    try {
      return reviewWangTiming(
        props.candidate,
        props.date,
        props.timeIndex,
        props.periods,
      );
    } catch (e) {
      return {
        status: "held",
        reason: e.message,
        rows: [],
      };
    }
  });

  return (
    <>
      <details data-s-ziweisourcetiming="" class={"zw-source " + sx.zwSource}>
        <summary data-s-ziweisourcetiming="">
          {"核对指定文献的运限位置公式"}
        </summary>
        <p data-s-ziweisourcetiming="">
          {
            "已查阅指定网络重排本的PDF第81—87页，涉及流昌流曲、小限、太岁、斗君及流月日时。出版版次、流时起点和闰月流日累计仍有待核部分；下方分别列出可算结果与限制。软件额外显示的流马、流鸾、流喜等不在本项核验范围；童限流曜未列为本节已核结果。"
          }
        </p>
        <Show when={review.value.reason}>
          <p data-s-ziweisourcetiming="" class="zw-source-note">
            {review.value.reason}
          </p>
        </Show>
        <Show when={review.value.calendarNote}>
          <p data-s-ziweisourcetiming="" class="zw-source-note">
            {review.value.calendarNote}
          </p>
        </Show>
        <Show when={review.value.status === "review"}>
          <Group>
            <p data-s-ziweisourcetiming="">
              {review.value.scope.effectiveDate}
              {" · "}
              {review.value.scope.lunar}
              {"。"}
              {review.value.scope.yearBoundary}
              {"；当年斗君在"}
              {review.value.scope.doujun}
              {"。"}
            </p>
            <table data-s-ziweisourcetiming="">
              <thead data-s-ziweisourcetiming="">
                <tr data-s-ziweisourcetiming="">
                  <th data-s-ziweisourcetiming="" scope="col">
                    {"层次"}
                  </th>
                  <th data-s-ziweisourcetiming="" scope="col">
                    {"本节公式"}
                  </th>
                  <th data-s-ziweisourcetiming="" scope="col">
                    {"当前软件"}
                  </th>
                  <th data-s-ziweisourcetiming="" scope="col">
                    {"对照"}
                  </th>
                </tr>
              </thead>
              <tbody data-s-ziweisourcetiming="">
                <For each={review.value.rows}>
                  {(r) => (
                    <tr data-s-ziweisourcetiming="">
                      <th data-s-ziweisourcetiming="" scope="row">
                        {r.label}
                      </th>
                      <td data-s-ziweisourcetiming="">
                        {r.referenceStatus === "held"
                          ? "候选 " + r.branch
                          : r.branch}
                      </td>
                      <td data-s-ziweisourcetiming="">
                        {r.softwareBranch || "无结果"}
                      </td>
                      <td data-s-ziweisourcetiming="">
                        {r.referenceStatus === "held"
                          ? "文献选法待核"
                          : r.agrees === null
                            ? "对照待核"
                            : r.agrees
                              ? "位置相同"
                              : "存在差异"}
                      </td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
            <For each={review.value.rows}>
              {(r) => (
                <div data-s-ziweisourcetiming="">
                  <p data-s-ziweisourcetiming="">
                    {r.label}
                    {"："}
                    {r.rule}
                  </p>
                  <Show when={r.softwareStatus === "held"}>
                    <p data-s-ziweisourcetiming="" class="zw-source-note">
                      {r.softwareReason}
                    </p>
                  </Show>
                  <Show when={r.alternatives}>
                    <Group>
                      <p data-s-ziweisourcetiming="">{r.reason}</p>
                      <For each={r.alternatives}>
                        {(a) => (
                          <p data-s-ziweisourcetiming="">
                            {a.text}
                            {"："}
                            {a.branch}
                            {"宫。"}
                          </p>
                        )}
                      </For>
                      <For each={r.sources}>
                        {(s) => (
                          <p data-s-ziweisourcetiming="">
                            {"待核选法的对照出处："}
                            <a
                              data-s-ziweisourcetiming=""
                              href={s.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {s.title}
                            </a>
                            {" · 文件页 "}
                            {sourcePages(s).join("、")}
                            {"。"}
                          </p>
                        )}
                      </For>
                    </Group>
                  </Show>
                </div>
              )}
            </For>
            <details data-s-ziweisourcetiming="">
              <summary data-s-ziweisourcetiming="">
                {"各层流昌、流曲按天干对照"}
              </summary>
              <For each={review.value.flowRows.filter((r) => r.star === "昌")}>
                {(s) => (
                  <article data-s-ziweisourcetiming="">
                    <h5 data-s-ziweisourcetiming="">
                      {s.scope}
                      {s.stem === "待核" ? "天干待核" : "采用" + s.stem + "干"}
                      <Show when={s.referenceGanzhi}>
                        <Group>
                          {"（"}
                          {s.referenceGanzhi}
                          {"）"}
                        </Group>
                      </Show>
                      {"；软件"}
                      {s.softwareStem || "待核"}
                      {"干"}
                    </h5>
                    <p data-s-ziweisourcetiming="">{s.stemRule}</p>
                    <Show when={s.stemSource}>
                      <p data-s-ziweisourcetiming="">
                        {"天干计算依据："}
                        <a
                          data-s-ziweisourcetiming=""
                          href={s.stemSource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {s.stemSource.title}
                        </a>
                        {" · 文件页 "}
                        {sourcePages(s.stemSource).join("、")}
                        {"。"}
                      </p>
                    </Show>
                    <Show when={s.reason}>
                      <p data-s-ziweisourcetiming="" class="zw-source-note">
                        {s.reason}
                      </p>
                    </Show>
                    <div
                      data-s-ziweisourcetiming=""
                      class={"zw-source-flow " + sx.zwSourceFlow}
                    >
                      <For
                        each={review.value.flowRows.filter(
                          (r) => r.scope === s.scope,
                        )}
                      >
                        {(r) => (
                          <span data-s-ziweisourcetiming="">
                            {r.scope}
                            {r.stem === "待核" ? "天干待核" : r.stem + "干"}
                            {" · "}
                            {r.star}
                            {"在"}
                            {r.branch || "待核"}
                            {"／软件"}
                            {r.softwareBranch || "无结果"}
                            {" · "}
                            {r.agrees === null
                              ? "对照待核"
                              : r.agrees
                                ? "相同"
                                : "有差异"}
                          </span>
                        )}
                      </For>
                    </div>
                  </article>
                )}
              </For>
            </details>
            <p data-s-ziweisourcetiming="">{review.value.boundary}</p>
            <p data-s-ziweisourcetiming="">
              {"宫位公式及昌曲表来源："}
              <a
                data-s-ziweisourcetiming=""
                href={review.value.source.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {review.value.source.title}
              </a>
              {"，PDF物理页81—87。未分发原文件。"}
            </p>
          </Group>
        </Show>
      </details>
    </>
  );
}
