import { sx } from "./ZiweiLayerStarContext.stylex";
import { Show } from "solid-js";
import { makeEmitter } from "../state";

import "./ZiweiLayerStarContext.css";
export default function ZiweiLayerStarContext(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);

  return (
    <>
      <Show when={props.context}>
        <section
          data-s-ziweilayerstarcontext=""
          aria-label="本次时间四化原星核对"
          class={"zlsc " + sx.zlsc}
        >
          <h4 data-s-ziweilayerstarcontext="">
            {props.context.layerName}
            {props.context.star}
            {"化"}
            {props.context.kind}
            {" → 本命"}
            {props.context.palaceName}
          </h4>
          <p data-s-ziweilayerstarcontext="">
            {"主盘仍显示"}
            {props.boardLayerName}
            {"；此处核对本次入口的"}
            {props.context.categoryLabel}
            {"原位（"}
            {props.context.ganzhi}
            {"）。"}
          </p>
          <Show
            when={props.context.layerKey !== "origin"}
            fallback={
              <p data-s-ziweilayerstarcontext="">
                {"本命生年四化沿本候选出生设置核对，不由当前运限日期改写。"}
              </p>
            }
          >
            <p data-s-ziweilayerstarcontext="">
              {"查询 "}
              {props.context.date}
              {" · "}
              {props.context.hour}
              {"；采用日 "}
              {props.context.effectiveDate}
              {"。"}
            </p>
          </Show>
          <dl data-s-ziweilayerstarcontext="">
            <dt data-s-ziweilayerstarcontext="">{"入口采用的四化表"}</dt>
            <dd data-s-ziweilayerstarcontext="">
              {props.context.tableLabel}
              {" · "}
              {props.context.layerGanzhi}
              <br data-s-ziweilayerstarcontext="" />
              {props.context.tableStem}
              {"干依次禄、权、科、忌："}
              {props.context.tableRow.join("、")}
            </dd>
            <dt data-s-ziweilayerstarcontext="">{"本星实际生年标记"}</dt>
            <Show
              when={props.context.natalStatus === "listed"}
              fallback={
                <Show
                  when={props.context.natalStatus === "unlisted"}
                  fallback={
                    <dd data-s-ziweilayerstarcontext="">
                      {"本星生年标记待核"}
                    </dd>
                  }
                >
                  <dd data-s-ziweilayerstarcontext="">
                    {props.context.star}
                    {"未列生年四化"}
                  </dd>
                </Show>
              }
            >
              <dd data-s-ziweilayerstarcontext="">
                {props.context.star}
                {"生年化"}
                {props.context.natalMutagen}
              </dd>
            </Show>
          </dl>
          <p data-s-ziweilayerstarcontext="">
            {
              "入口的四化与本命标记分别保留；查看原位不把运限四化写成本命标记。下方为本命星曜的已有基础象意，不据此补成该层事件判断。"
            }
          </p>
          <button
            data-s-ziweilayerstarcontext=""
            type="button"
            onClick={() => {
              emit("locate-star");
            }}
          >
            {"展开"}
            {props.context.star}
            {"的本命依据与状态"}
          </button>
        </section>
      </Show>
    </>
  );
}
