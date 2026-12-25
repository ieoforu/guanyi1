import { sx } from "./ZiweiWangPairedContrast.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewWangPairedContrast } from "../ziweiWangPairedContrast.js";
import "./ZiweiWangPairedContrast.css";
export default function ZiweiWangPairedContrast(incoming: any = {}) {
  const props = incoming;
  const report = derived(() => reviewWangPairedContrast(props.candidate));

  return (
    <>
      <details
        data-s-ziweiwangpairedcontrast=""
        aria-label="命福四化对照"
        class={["zw-paired", sx.zwPaired]}
      >
        <summary data-s-ziweiwangpairedcontrast="">
          {"命福两组四化，逐项对照"}
        </summary>
        <p data-s-ziweiwangpairedcontrast="">
          {"以下是观易按文献观察顺序整理的对照提示，原文没有将它命名为格局。"}
        </p>
        <Show
          when={report.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweiwangpairedcontrast="">
                {report.value.explanation}
              </p>
              <For each={report.value.groups}>
                {(g) => (
                  <article data-s-ziweiwangpairedcontrast="">
                    <h5 data-s-ziweiwangpairedcontrast="">
                      {g.name}
                      {"三方四正"}
                    </h5>
                    <p data-s-ziweiwangpairedcontrast="">
                      {g.palaces
                        .map((p) => p.name + "（" + p.branch + "）")
                        .join("、")}
                      {"。"}
                    </p>
                    <p data-s-ziweiwangpairedcontrast="">
                      {"本命四化在此范围："}
                      {g.kinds.join("、") || "未落入本组"}
                      {"。"}
                    </p>
                  </article>
                )}
              </For>
              <h5 data-s-ziweiwangpairedcontrast="">
                {"四化原位每颗只列一次"}
              </h5>
              <For each={report.value.rows}>
                {(r) => (
                  <p data-s-ziweiwangpairedcontrast="">
                    {r.star}
                    {"化"}
                    {r.kind}
                    {" · 本命"}
                    {r.natal.name}
                    {"（"}
                    {r.natal.ganzhi}
                    {"）"}
                    <br data-s-ziweiwangpairedcontrast="" />
                    {r.memberships.length
                      ? r.memberships.map((n) => n + "四正").join("／")
                      : "所列两组范围之外"}
                    <Show when={report.value.sharedIds.includes(r.id)}>
                      <span data-s-ziweiwangpairedcontrast="">
                        {"；两组共用一个原位。"}
                      </span>
                    </Show>
                  </p>
                )}
              </For>
              <p data-s-ziweiwangpairedcontrast="">
                {"本节采用当前"}
                {report.value.yearStem}
                {"生年干与所选四化表；没有叠加大限、流年或宫干四化。"}
              </p>
            </Group>
          }
        >
          <p data-s-ziweiwangpairedcontrast="" role="status">
            {report.value.reason}
          </p>
        </Show>
        <p data-s-ziweiwangpairedcontrast="" class="zw-paired-note">
          {report.value.boundary}
        </p>
        <p data-s-ziweiwangpairedcontrast="" class="zw-paired-note">
          {"观察原则："}
          <a
            data-s-ziweiwangpairedcontrast=""
            href={report.value.source.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {report.value.source.title}
          </a>
          {" · PDF文件页"}
          {report.value.source.pages.join("、")}
          {"。"}
          {report.value.source.identity}
        </p>
        <p data-s-ziweiwangpairedcontrast="" class="zw-paired-note">
          {"计算位置："}
          <a
            data-s-ziweiwangpairedcontrast=""
            href={report.value.calculationSource.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {report.value.calculationSource.title}
          </a>
          {"。"}
          {report.value.calculationSource.identity}
        </p>
      </details>
    </>
  );
}
