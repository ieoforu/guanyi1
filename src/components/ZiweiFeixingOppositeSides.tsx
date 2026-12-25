import { Group } from "../ui";
import { For, Show } from "solid-js";

import "./ZiweiFeixingOppositeSides.css";
export default function ZiweiFeixingOppositeSides(incoming: any = {}) {
  const props = incoming;
  const label = (id) =>
    props.origins.find((o) => o.id === id)?.labels.join("／") || id;
  const edge = (id) => props.match.edges.find((e) => e.id === id);
  const route = (id) => {
    const e = edge(id);
    return `${e.from}${e.stem}干 → ${e.star}化忌 → ${e.to}（${e.toBranch}）`;
  };

  return (
    <>
      <section
        data-s-ziweifeixingoppositesides=""
        aria-label="对宫两侧的逐来源核对"
        class="zfo-sides"
      >
        <h6 data-s-ziweifeixingoppositesides="">
          {"逐来源看两侧，身份只保留一份"}
        </h6>
        <For each={props.match.condition.originArrivals}>
          {(r) => (
            <article data-s-ziweifeixingoppositesides="">
              <h6 data-s-ziweifeixingoppositesides="">{label(r.originId)}</h6>
              <p data-s-ziweifeixingoppositesides="">
                {"原始关系："}
                {route(r.originId)}
                {"。"}
              </p>
              <Show when={r.left.length && r.right.length}>
                <p data-s-ziweifeixingoppositesides="">
                  {"此原始来源先后到达两侧；不是两份新增来源。"}
                </p>
              </Show>
              <For each={["left", "right"]}>
                {(key, i) => (
                  <div data-s-ziweifeixingoppositesides="">
                    <p data-s-ziweifeixingoppositesides="">
                      {props.match.condition.sides[i()].name}
                      {"（"}
                      {props.match.condition.sides[i()].branch}
                      {"）侧："}
                      <Show when={!r[key].length}>
                        <Group>{"本来源在已核路径中未到达此侧。"}</Group>
                      </Show>
                    </p>
                    <For each={r[key]}>
                      {(a) => (
                        <details data-s-ziweifeixingoppositesides="">
                          <summary data-s-ziweifeixingoppositesides="">
                            {"实际入边："}
                            {route(a.entryId)}
                          </summary>
                          <For each={a.prefix}>
                            {(id) => (
                              <p data-s-ziweifeixingoppositesides="">
                                {route(id)}
                                {"。"}
                              </p>
                            )}
                          </For>
                        </details>
                      )}
                    </For>
                  </div>
                )}
              </For>
            </article>
          )}
        </For>
        <details data-s-ziweifeixingoppositesides="">
          <summary data-s-ziweifeixingoppositesides="">
            {"两侧入边是否已经共路"}
          </summary>
          <Show when={props.match.condition.independentPairs.length}>
            <p data-s-ziweifeixingoppositesides="">
              {
                "以下不同来源在本次两侧到达之前尚未共用路段；不表示完整路径以后永不合流。"
              }
            </p>
          </Show>
          <For each={props.match.condition.independentPairs}>
            {(pair) => (
              <p data-s-ziweifeixingoppositesides="">
                {pair.map((id) => "「" + label(id) + "」").join(" 与 ")}
                {"。"}
              </p>
            )}
          </For>
          <Show when={!props.match.condition.independentPairs.length}>
            <p data-s-ziweifeixingoppositesides="">
              {
                "本组没有列出尚未共路的不同来源入边；同源先后到达与已共路来源分别保留。"
              }
            </p>
          </Show>
          <Show when={props.match.condition.sharedEdgeIds.length}>
            <p data-s-ziweifeixingoppositesides="">
              {"两侧到达前缀共用以下实际边，每条仍是一份物理关系："}
            </p>
          </Show>
          <For each={props.match.condition.sharedEdgeIds}>
            {(id) => (
              <p data-s-ziweifeixingoppositesides="">
                {route(id)}
                {"。"}
              </p>
            )}
          </For>
          <Show when={!props.match.condition.sharedEdgeIds.length}>
            <p data-s-ziweifeixingoppositesides="">
              {"本组两侧到达前缀没有共用同一条边。"}
            </p>
          </Show>
        </details>
        <p data-s-ziweifeixingoppositesides="" class="zfo-boundary">
          {
            "这里只核对已纳入本次体用联系的两侧到达；未到达的一侧不补造入边。两侧合并后的运输方向、回溯取舍及事件仍需另核，不以来源数或路段数评分。"
          }
        </p>
      </section>
    </>
  );
}
