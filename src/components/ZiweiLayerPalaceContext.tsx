import { sx } from "./ZiweiLayerPalaceContext.stylex";
import { Show } from "solid-js";

import "./ZiweiLayerPalaceContext.css";
export default function ZiweiLayerPalaceContext(incoming: any = {}) {
  const props = incoming;

  return (
    <>
      <Show when={props.context}>
        <section
          data-s-ziweilayerpalacecontext=""
          aria-label="本次运限宫位原位核对"
          class={"zlpc " + sx.zlpc}
        >
          <h4 data-s-ziweilayerpalacecontext="">
            {props.context.layerName}
            {props.context.layerPalace}
            {" → 本命"}
            {props.context.palaceName}
          </h4>
          <Show when={props.boardLayerName}>
            <p data-s-ziweilayerpalacecontext="">
              {"主盘仍显示"}
              {props.boardLayerName}
              {"；本次入口为"}
              {props.context.layerName}
              {props.context.layerPalace}
              {"。"}
            </p>
          </Show>
          <p data-s-ziweilayerpalacecontext="">
            {"本层命宫干支："}
            {props.context.layerGanzhi}
            {"。原位：本命"}
            {props.context.palaceName}
            {"（"}
            {props.context.ganzhi}
            {"）。"}
          </p>
          <p data-s-ziweilayerpalacecontext="">
            {"查询 "}
            {props.context.date}
            {" · "}
            {props.context.hour}
            {"；采用日 "}
            {props.context.effectiveDate}
            {"。"}
          </p>
          <p data-s-ziweilayerpalacecontext="">
            {
              "以下按这座本命宫位展开星曜与基础象意；运限宫名与本命宫名分别保留。叠宫位置不自动成为本层事件判断，也不更换当前命盘层次或四化表。"
            }
          </p>
        </section>
      </Show>
    </>
  );
}
