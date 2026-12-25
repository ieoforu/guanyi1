import { sx } from "./ZiweiStarNoteBasis.stylex";
import { Group } from "../ui";
import { Show } from "solid-js";
import ZiweiCitationLink from "./ZiweiCitationLink.tsx";
import "./ZiweiStarNoteBasis.css";
export default function ZiweiStarNoteBasis(incoming: any = {}) {
  const props = incoming;

  return (
    <>
      <details
        data-s-ziweistarnotebasis=""
        aria-label={props.note.name + "的基础象意依据与本命状态"}
        class={["zsnb", sx.zsnb]}
      >
        <summary data-s-ziweistarnotebasis="">{"象意依据与本命状态"}</summary>
        <p data-s-ziweistarnotebasis="">
          {"本命原位："}
          {props.note.origin?.name || "宫位待核"}
          {"（"}
          {props.note.origin?.ganzhi || props.note.origin?.branch || "干支待核"}
          {"）。"}
          <Show
            when={props.note.brightness}
            fallback={<Group>{"庙旺状态未列。"}</Group>}
          >
            <Group>
              {"所用表的庙旺状态："}
              {props.note.brightness}
              {"。"}
            </Group>
          </Show>
          <Show
            when={props.note.mutagen}
            fallback={<Group>{"本条未列生年四化。"}</Group>}
          >
            <Group>
              {"生年化"}
              {props.note.mutagen}
              {"。"}
            </Group>
          </Show>
        </p>
        <Show
          when={props.note.basisStatus === "listed" && props.note.source}
          fallback={
            <p data-s-ziweistarnotebasis="" role="status">
              {"本星尚无已登记的象意参考；当前只保留已列位置与状态。"}
            </p>
          }
        >
          <Group>
            <p data-s-ziweistarnotebasis="">
              {"基础象意由观易概述，参读 "}
              <ZiweiCitationLink source={props.note.source} />
              {"，"}
              {props.note.source.locator}
              {"。"}
            </p>
            <Show when={props.note.source.checkedOn}>
              <p data-s-ziweistarnotebasis="">
                {"网页条目核对日："}
                {props.note.source.checkedOn}
                <Show when={props.note.source.siteLabel}>
                  <Group>
                    {"；当时站点标示 "}
                    {props.note.source.siteLabel}
                  </Group>
                </Show>
                {"。"}
              </p>
            </Show>
            <p data-s-ziweistarnotebasis="">{props.note.source.identity}</p>
            <p data-s-ziweistarnotebasis="">{props.note.source.scope}</p>
          </Group>
        </Show>
        <p data-s-ziweistarnotebasis="">
          {
            "位置、庙旺与生年四化来自本次本命清单；逐星基础象意不据此自动细化为事件或年月结论。若当前正在浏览运限，这里仍核对本命原位。"
          }
        </p>
      </details>
    </>
  );
}
