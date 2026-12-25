import { sx } from "./ZiweiSourcePairs.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewWangPairs } from "../ziweiWangPairs.js";
import {
  reviewWangReferencedPairs,
  wangReferencedPairMemberText,
} from "../ziweiWangReferencedPairs.js";
import "./ZiweiSourcePairs.css";
export default function ZiweiSourcePairs(incoming: any = {}) {
  const props = incoming;
  const report = derived(() => reviewWangPairs(props.chart, props.branchIndex));
  const referenced = derived(() =>
    reviewWangReferencedPairs(props.chart, props.branchIndex),
  );
  const text = (members) =>
    members
      .map((s) => s.name + "在" + s.palace + "（" + s.branch + "）")
      .join("；");

  return (
    <>
      <details data-s-ziweisourcepairs="" class={["zw-pairs", sx.zwPairs]}>
        <summary data-s-ziweisourcepairs="">
          {"对星是否一起出现：逐对核对位置"}
        </summary>
        <Show
          when={report.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweisourcepairs="">
                {"以"}
                {report.value.anchor}
                {"（"}
                {report.value.branch}
                {
                  "）为本宫，检查文献列出的17组对星。原位同宫、互照与会合分别呈现，不把“成对”换成分数。"
                }
              </p>
              <p data-s-ziweisourcepairs="">{report.value.nameBasis.note}</p>
              <Show
                when={report.value.matches.some(
                  (r) => r.relation === "anchor-trine",
                )}
              >
                <p data-s-ziweisourcepairs="">
                  {report.value.anchorTrineBasis.note}
                </p>
              </Show>
              <For each={report.value.matches}>
                {(r) => (
                  <article data-s-ziweisourcepairs="">
                    <h5 data-s-ziweisourcepairs="">
                      {r.stars.join("、")}{" "}
                      <small data-s-ziweisourcepairs="">{r.label}</small>
                    </h5>
                    <p data-s-ziweisourcepairs="">
                      {text(r.members)}
                      {"。"}
                    </p>
                  </article>
                )}
              </For>
              <Show when={!report.value.matches.length}>
                <p data-s-ziweisourcepairs="">
                  {
                    "本次未见符合已核位置关系的对星；其他位置和单星联系仍分别保留。"
                  }
                </p>
              </Show>
              <details data-s-ziweisourcepairs="">
                <summary data-s-ziweisourcepairs="">
                  {"查看其余对星与未成立条件"}
                </summary>
                <For
                  each={report.value.rows.filter((r) => r.status !== "matched")}
                >
                  {(r) => (
                    <article data-s-ziweisourcepairs="">
                      <h5 data-s-ziweisourcepairs="">{r.stars.join("、")}</h5>
                      <p data-s-ziweisourcepairs="">
                        {text(r.members)}
                        {r.members.length ? "。" : ""}
                        {r.reason}
                      </p>
                    </article>
                  )}
                </For>
              </details>
              <p data-s-ziweisourcepairs="">{report.value.boundary}</p>
            </Group>
          }
        >
          <p data-s-ziweisourcepairs="">{report.value.reason}</p>
        </Show>
        <p data-s-ziweisourcepairs="" class="zw-pairs-source">
          {"依据："}
          <a
            data-s-ziweisourcepairs=""
            href={report.value.source.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {report.value.source.title}
          </a>
          {"，PDF 第120—122页；出版版本仍待核。"}
        </p>
        <details data-s-ziweisourcepairs="">
          <summary data-s-ziweisourcepairs="">
            {"借星参照后，哪些对星进入同一范围"}
          </summary>
          <Show
            when={referenced.value.status === "held"}
            fallback={
              <Group>
                <p data-s-ziweisourcepairs="">
                  {
                    "沿用本宫及三方四正，空宫逐宫参照对宫完整星系，再查看两颗星各自怎样进入。第124页例题着重查看辅弼、昌曲、三台八座、龙池凤阁及台辅封诰；这里不把五对齐全单独认作百官朝拱。"
                  }
                </p>
                <Show when={!referenced.value.complete}>
                  <p data-s-ziweisourcepairs="">
                    {"部分成员或参照条件待核；以下保留已知位置与路径。"}
                  </p>
                </Show>
                <For each={referenced.value.present}>
                  {(r) => (
                    <article data-s-ziweisourcepairs="">
                      <h5 data-s-ziweisourcepairs="">
                        {r.stars.join("、")}{" "}
                        <small data-s-ziweisourcepairs="">
                          {r.requiresReference
                            ? "经空宫参照进入"
                            : "两星本有原位进入"}
                          {r.exampleListed ? " · 源例列及" : ""}
                        </small>
                      </h5>
                      <For each={r.members}>
                        {(s) => (
                          <p data-s-ziweisourcepairs="">
                            {wangReferencedPairMemberText(s)}
                            {"。"}
                          </p>
                        )}
                      </For>
                      <p data-s-ziweisourcepairs="">
                        {r.nativeLabel
                          ? "相对当前本宫的原位关系：" + r.nativeLabel + "。"
                          : "本项未列入上方以当前本宫为起点的已核原位关系；两颗星在来源宫的位置仍如上保留。"}
                      </p>
                    </article>
                  )}
                </For>
                <Show when={!referenced.value.present.length}>
                  <p data-s-ziweisourcepairs="">
                    {"尚无两星都已明确进入的项目，其他原位与未齐条件继续保留。"}
                  </p>
                </Show>
                <details data-s-ziweisourcepairs="">
                  <summary data-s-ziweisourcepairs="">
                    {"查看参照后仍在范围之外及待核项目"}
                  </summary>
                  <For
                    each={referenced.value.rows.filter(
                      (r) => r.status !== "present",
                    )}
                  >
                    {(r) => (
                      <article data-s-ziweisourcepairs="">
                        <h5 data-s-ziweisourcepairs="">{r.stars.join("、")}</h5>
                        <p data-s-ziweisourcepairs="">
                          {r.members
                            .map(wangReferencedPairMemberText)
                            .join("；")}
                          {"。"}
                          {r.reason}
                        </p>
                      </article>
                    )}
                  </For>
                </details>
                <p data-s-ziweisourcepairs="">{referenced.value.boundary}</p>
              </Group>
            }
          >
            <p data-s-ziweisourcepairs="">{referenced.value.reason}</p>
          </Show>
          <p data-s-ziweisourcepairs="" class="zw-pairs-source">
            {"依据："}
            <a
              data-s-ziweisourcepairs=""
              href={referenced.value.source.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {referenced.value.source.title}
            </a>
            {"，PDF 第116—118、120—122、124页。"}
          </p>
        </details>
      </details>
    </>
  );
}
