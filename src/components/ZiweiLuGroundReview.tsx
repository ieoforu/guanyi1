import { sx } from "./ZiweiLuGroundReview.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived, classes } from "../state";
import { reviewLuGround } from "../ziweiLuGround.js";
import "./ZiweiLuGroundReview.css";
export default function ZiweiLuGroundReview(incoming: any = {}) {
  const props = incoming;
  const result = derived(() => reviewLuGround(props.candidate));

  return (
    <>
      <details
        data-s-ziweilugroundreview=""
        aria-label="陆著王注地盘主星对照"
        class="zlg"
      >
        <summary data-s-ziweilugroundreview="">
          {"另核陆氏地盘：以身宫纳音排十四主星"}
        </summary>
        <p data-s-ziweilugroundreview="" class="zlg-note">
          {result.value.source.identity}
        </p>
        <p data-s-ziweilugroundreview="" class="zlg-note">
          {result.value.source.distinction}
        </p>
        <Show
          when={result.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweilugroundreview="">{result.value.basis}</p>
              <dl
                data-s-ziweilugroundreview=""
                class={"zlg-basis " + sx.zlgBasis}
              >
                <div data-s-ziweilugroundreview="">
                  <dt data-s-ziweilugroundreview="">{"当前本命五行局"}</dt>
                  <dd data-s-ziweilugroundreview="">
                    {result.value.natalBureau}
                  </dd>
                </div>
                <div data-s-ziweilugroundreview="">
                  <dt data-s-ziweilugroundreview="">{"本节身宫干支与纳音"}</dt>
                  <dd data-s-ziweilugroundreview="">
                    {result.value.ground.bureau.ganzhi}
                    {" · "}
                    {result.value.ground.bureau.nayin}
                    {" · "}
                    {result.value.ground.bureau.label}
                  </dd>
                </div>
                <div data-s-ziweilugroundreview="">
                  <dt data-s-ziweilugroundreview="">{"农历日与紫微位置"}</dt>
                  <dd data-s-ziweilugroundreview="">
                    {result.value.ground.lunarDay}
                    {"日 · 紫微在"}
                    {result.value.ground.position.branch}
                  </dd>
                </div>
              </dl>
              <p data-s-ziweilugroundreview="" class="zlg-note">
                {result.value.formulaNote}
              </p>
              <p data-s-ziweilugroundreview="" class="zlg-note">
                {"以下只比较主星原位，不把位置差异换算成吉凶、强度或预测。"}
              </p>
              <div
                data-s-ziweilugroundreview=""
                class={"zlg-rows " + sx.zlgRows}
              >
                <For each={result.value.rows}>
                  {(r) => (
                    <article
                      data-s-ziweilugroundreview=""
                      class={classes({
                        "zlg-different": r.different,
                      })}
                    >
                      <h5 data-s-ziweilugroundreview="">
                        {r.name}
                        {" · "}
                        {r.ganzhi}
                        <small data-s-ziweilugroundreview="">
                          {r.different ? "主星位置不同" : "本格相同"}
                        </small>
                      </h5>
                      <p data-s-ziweilugroundreview="">
                        {"当前本命："}
                        {r.current.join("、") || "无十四主星"}
                      </p>
                      <p data-s-ziweilugroundreview="">
                        {"陆氏地盘："}
                        {r.reference.join("、") || "无十四主星"}
                      </p>
                    </article>
                  )}
                </For>
              </div>
              <p data-s-ziweilugroundreview="" class="zlg-note">
                {result.value.boundary}
              </p>
            </Group>
          }
        >
          <p data-s-ziweilugroundreview="" role="status">
            {result.value.reason}
          </p>
        </Show>
        <p data-s-ziweilugroundreview="" class="zlg-note">
          {"出处："}
          <a
            data-s-ziweilugroundreview=""
            href={result.value.source.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {result.value.source.title}
          </a>
          {" · "}
          {result.value.source.locator}
          {"。"}
        </p>
      </details>
    </>
  );
}
