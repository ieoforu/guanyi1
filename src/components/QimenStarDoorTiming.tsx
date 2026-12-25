import type { Timing } from "./qimenReportTypes";
import { sx } from "./QimenStarDoorTiming.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";

import "./QimenStarDoorTiming.css";

export default function QimenStarDoorTiming(props: {
  starDoor?: Timing["starDoorTiming"];
}) {
  const status = (met: boolean | null) =>
    met === true
      ? "前序已通过，仍未采用"
      : met === false
        ? "前序未通过"
        : "前序待核";

  return (
    <>
      <Show when={props.starDoor}>
        <details
          data-s-qimenstardoortiming=""
          class={["qm-star-door-timing", sx.qmStarDoorTiming]}
        >
          <summary data-s-qimenstardoortiming="">
            {"星门五行比较 · 后续取法的对象"}
          </summary>
          <p data-s-qimenstardoortiming="">{props.starDoor.summary}</p>
          <p data-s-qimenstardoortiming="">
            {
              "这里比较星、门本身的五行与宫位五行，不把“落在同一宫”直接算成五行比和。"
            }
          </p>
          <For each={props.starDoor.objects}>
            {(o) => (
              <article data-s-qimenstardoortiming="">
                <h4 data-s-qimenstardoortiming="">
                  {o.xun}
                  {" · "}
                  {o.instrument}
                  {o.hosted ? "（随禽寄干）" : ""}
                  {" · "}
                  {o.palaceName}
                  {"宫"}
                </h4>
                <p data-s-qimenstardoortiming="">
                  {status(o.prerequisite.met)}
                </p>
                <For each={o.prerequisite.reasons}>
                  {(r) => <p data-s-qimenstardoortiming="">{r}</p>}
                </For>
                <dl data-s-qimenstardoortiming="">
                  <For each={o.comparisons}>
                    {(c) => (
                      <Group>
                        <dt data-s-qimenstardoortiming="">{c.label}</dt>
                        <dd data-s-qimenstardoortiming="">
                          {c.text}
                          {"；未选作应期。"}
                        </dd>
                      </Group>
                    )}
                  </For>
                </dl>
              </article>
            )}
          </For>
          <h4 data-s-qimenstardoortiming="">{"还缺哪些依据"}</h4>
          <For each={props.starDoor.unresolved}>
            {(s) => <p data-s-qimenstardoortiming="">{s}</p>}
          </For>
          <p data-s-qimenstardoortiming="">{props.starDoor.boundary}</p>
          <small data-s-qimenstardoortiming="">
            {props.starDoor.version}
            {" · "}
            {props.starDoor.source.id}
            {" · 正文"}
            {props.starDoor.source.printedPages.join("、")}
            {"页 / PDF"}
            {props.starDoor.source.pdfPages.join("、")}
            {"页"}
          </small>
        </details>
      </Show>
    </>
  );
}
