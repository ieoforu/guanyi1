import { sx } from "./ZiweiFeixingChildhood.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewFeixingChildhood } from "../ziweiFeixingChildhood.js";
import "./ZiweiFeixingChildhood.css";
export default function ZiweiFeixingChildhood(incoming: any = {}) {
  const props = incoming;
  const report = derived(() =>
    reviewFeixingChildhood(
      props.candidate,
      props.date,
      props.timeIndex,
      props.periods,
    ),
  );

  return (
    <>
      <details
        data-s-ziweifeixingchildhood=""
        aria-label="飞星少小限条件核对"
        class={["zfc-child", sx.zfcChild]}
      >
        <summary data-s-ziweifeixingchildhood="">
          {"少小限：夫妻原位与父母观察起点"}
        </summary>
        <Show
          when={report.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweifeixingchildhood="">{report.value.reason}</p>
              <p data-s-ziweifeixingchildhood="">
                {report.value.scope.date}
                {"采用"}
                {report.value.scope.effectiveDate}
                {"；"}
                {report.value.scope.dayNote}
              </p>
              <p data-s-ziweifeixingchildhood="">
                {"本次年龄核对："}
                {report.value.basis.age.formula}
                {"。"}
                {report.value.basis.age.rule}
              </p>
              <p data-s-ziweifeixingchildhood="">
                {"采用当前候选"}
                {report.value.scope.bureau}
                {"，首限"}
                {report.value.scope.firstRange.join("—")}
                {"岁，第二限"}
                {report.value.scope.secondRange.join("—")}
                {"岁；"}
                {report.value.scope.directionText}
                {"。这些年龄前提与作者少小限的观察宫位分开。"}
              </p>
              <Show when={report.value.status === "ready"}>
                <Group>
                  <h5 data-s-ziweifeixingchildhood="">
                    {"本节少小限：本命夫妻（"}
                    {report.value.spouse.ganzhi}
                    {"）"}
                  </h5>
                  <p data-s-ziweifeixingchildhood="">
                    {"观察起点：本命父母（"}
                    {report.value.parent.ganzhi}
                    {
                      "）。父母宫不因本节成为孩子的命宫，夫妻原位也不表示正在讨论婚姻事件。"
                    }
                  </p>
                  <For each={report.value.flights}>
                    {(e) => (
                      <p data-s-ziweifeixingchildhood="">
                        {"夫妻"}
                        {e.stem}
                        {"干："}
                        {e.star}
                        {"化"}
                        {e.kind}
                        {" → 本命"}
                        {e.to}
                        {"（"}
                        {e.toBranch}
                        {"）。"}
                      </p>
                    )}
                  </For>
                  <h5 data-s-ziweifeixingchildhood="">
                    {"软件当前"}
                    {report.value.software.name || "阶段"}
                    {"另列"}
                  </h5>
                  <Show
                    when={report.value.software.status === "held"}
                    fallback={
                      <Group>
                        <p data-s-ziweifeixingchildhood="">
                          {"软件命宫在本命"}
                          {report.value.software.palace.name}
                          {"（"}
                          {report.value.software.palace.ganzhi}
                          {"）；"}
                          {report.value.software.samePalace
                            ? "原位恰好相同，范围及观察起点仍分开。"
                            : "两份观察原位不同，分别保留。"}
                        </p>
                        <For each={report.value.software.rows}>
                          {(e) => (
                            <p data-s-ziweifeixingchildhood="">
                              {e.star}
                              {"化"}
                              {e.kind}
                              {" → 本命"}
                              {e.natal.name}
                              {"（"}
                              {e.natal.branch}
                              {"）。"}
                            </p>
                          )}
                        </For>
                      </Group>
                    }
                  >
                    <p data-s-ziweifeixingchildhood="" role="status">
                      {report.value.software.reason}
                    </p>
                  </Show>
                </Group>
              </Show>
            </Group>
          }
        >
          <p data-s-ziweifeixingchildhood="" role="status">
            {report.value.reason}
          </p>
        </Show>
        <p data-s-ziweifeixingchildhood="" class="zfc-note">
          {report.value.boundary}
        </p>
        <For each={report.value.sources}>
          {(s) => (
            <p data-s-ziweifeixingchildhood="" class="zfc-note">
              {"依据："}
              <a
                data-s-ziweifeixingchildhood=""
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
