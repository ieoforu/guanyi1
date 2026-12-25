import { sx } from "./ZiweiRangeCoverage.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewZiweiRangeCoverage } from "../ziweiRangeCoverage.js";
import "./ZiweiRangeCoverage.css";
export default function ZiweiRangeCoverage(incoming: any = {}) {
  const props = incoming;
  const coverage = derived(() => props.packet?.rangeCoverage),
    segments = derived(() => coverage.value?.clockSegments);
  const review = derived(() =>
    reviewZiweiRangeCoverage(
      coverage.value,
      props.packet?.input?.rangeEnd
        ? {
            start:
              props.packet.input.wallTime ||
              props.packet.input.date + "T" + props.packet.input.time,
            end: props.packet.input.rangeEnd,
          }
        : undefined,
    ),
  );
  const complete = derived(() => review.value.status === "ready");
  const count = (kind) =>
    segments.value
      .filter((s) => s.kind === kind)
      .reduce((n, s) => n + s.samples, 0);
  const label = (kind) =>
    ({
      single: "单一钟表对应",
      multiple: "重复钟表对应",
      gap: "无对应钟表时刻",
    })[kind];
  const fmt = (s) => (typeof s === "string" ? s.replace("T", " ") : "—");

  return (
    <>
      <Show when={coverage.value}>
        <details
          data-s-ziweirangecoverage=""
          aria-label="出生钟表范围的采样覆盖"
          class={"zrc " + sx.zrc}
        >
          <summary data-s-ziweirangecoverage="">
            {"核对原钟表范围的采样覆盖 · "}
            {coverage.value.samples}
            {"个采样点"}
          </summary>
          <p data-s-ziweirangecoverage="">
            {"原记录范围："}
            {fmt(coverage.value.start)}
            {" 至 "}
            {fmt(coverage.value.end)}
            {"。以下只核钟表时间对应关系；换日与安星产生的出生候选另行列出。"}
          </p>
          <Show
            when={complete.value}
            fallback={
              <p data-s-ziweirangecoverage="" role="status">
                {"本次"}
                {review.value.reason}
              </p>
            }
          >
            <Group>
              <p data-s-ziweirangecoverage="">
                {"单一对应 "}
                {count("single")}
                {" 点；重复对应 "}
                {count("multiple")}
                {" 点；无对应时刻 "}
                {count("gap")}
                {
                  " 点。重复对应的同一个采样点保留两个绝对时刻，不计作两个采样点。"
                }
              </p>
              <ol data-s-ziweirangecoverage="">
                <For each={segments.value}>
                  {(s) => (
                    <li data-s-ziweirangecoverage="">
                      <strong data-s-ziweirangecoverage="">
                        {label(s.kind)}
                      </strong>
                      <p data-s-ziweirangecoverage="">
                        {fmt(s.start)}
                        <Show when={s.end !== s.start}>
                          <Group>
                            {" 至 "}
                            {fmt(s.end)}
                          </Group>
                        </Show>
                        {" · "}
                        {s.samples}
                        {"个采样点"}
                      </p>
                      <Show
                        when={s.recordOffsets.length}
                        fallback={
                          <p data-s-ziweirangecoverage="">
                            {"这些采样点未生成候选盘，请核实原钟表记录。"}
                          </p>
                        }
                      >
                        <p data-s-ziweirangecoverage="">
                          {"记录偏移："}
                          {s.recordOffsets.map((o) => "UTC" + o).join("、")}
                        </p>
                      </Show>
                    </li>
                  )}
                </For>
              </ol>
            </Group>
          </Show>
          <p data-s-ziweirangecoverage="">
            {
              "采样通常每分钟一次，并额外核对范围末端；上列起止是实际被检查的采样点，不表示逐秒覆盖。数量不是出生概率，也不能用候选数量确认真实出生时刻。"
            }
          </p>
        </details>
      </Show>
    </>
  );
}
