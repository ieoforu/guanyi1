import { sx } from "./ZiweiComparisonContext.stylex";
import { For, Show } from "solid-js";

import "./ZiweiComparisonContext.css";
export default function ZiweiComparisonContext(incoming: any = {}) {
  const props = incoming;

  return (
    <>
      <Show when={props.context}>
        <details
          data-s-ziweicomparisoncontext=""
          aria-label="本次比较的候选与查询点"
          class={["zcc", sx.zcc]}
        >
          <summary data-s-ziweicomparisoncontext="">
            {"候选序号对应哪份盘 · "}
            {props.context.candidates.length}
            {" 份"}
          </summary>
          <p data-s-ziweicomparisoncontext="">
            {"本次查询："}
            {props.context.date}
            {" · "}
            {props.context.hour}
            {
              "。下方对照的候选序号按本次提交顺序对应，不随资料或状态筛选重新编号。"
            }
          </p>
          <ol data-s-ziweicomparisoncontext="">
            <For each={props.context.candidates}>
              {(c, i) => (
                <li data-s-ziweicomparisoncontext="">
                  <h5 data-s-ziweicomparisoncontext="">
                    {c.label}
                    {" · "}
                    {c.basis}
                    {" · "}
                    {c.hour}
                    {" · "}
                    {c.policy}
                  </h5>
                  <dl data-s-ziweicomparisoncontext="">
                    <div data-s-ziweicomparisoncontext="">
                      <dt data-s-ziweicomparisoncontext="">
                        {"原始钟表记录起止"}
                      </dt>
                      <dd data-s-ziweicomparisoncontext="">
                        {c.recordRange}
                        {" · "}
                        {c.offset}
                      </dd>
                    </div>
                    <div data-s-ziweicomparisoncontext="">
                      <dt data-s-ziweicomparisoncontext="">{"本盘采用时间"}</dt>
                      <dd data-s-ziweicomparisoncontext="">
                        {c.calculationTime}
                      </dd>
                    </div>
                  </dl>
                </li>
              )}
            </For>
          </ol>
          <p data-s-ziweicomparisoncontext="">
            {
              "起止记录沿本次排盘生成的候选范围展示，不表示逐秒核查。查询日期及时辰沿用当前软件输入，各候选再按自己的换日口径取得采用日；各文献公式及待核仍分别查看。"
            }
          </p>
        </details>
      </Show>
    </>
  );
}
