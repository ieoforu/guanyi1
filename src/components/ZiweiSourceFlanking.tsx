import { sx } from "./ZiweiSourceFlanking.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewWangFlanking } from "../ziweiWangFlanking.js";
import "./ZiweiSourceFlanking.css";
export default function ZiweiSourceFlanking(incoming: any = {}) {
  const props = incoming;
  const report = derived(() =>
    reviewWangFlanking(props.chart, props.branchIndex),
  );
  const text = (members) =>
    members
      .map((s) => s.name + "在" + s.palace + "（" + s.branch + "）")
      .join("；");

  return (
    <>
      <details
        data-s-ziweisourceflanking=""
        aria-label="本命邻宫与相夹核对"
        class={"zw-flank " + sx.zwFlank}
      >
        <summary data-s-ziweisourceflanking="">
          {"两侧邻宫：哪些对星实际相夹"}
        </summary>
        <Show
          when={report.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweisourceflanking="">
                {"以"}
                {report.value.anchor.name}
                {"（"}
                {report.value.anchor.branch}
                {
                  "）为本宫，单独核对地支前后相邻两宫。这里的前后依地支顺序，随盘面排布不一定对应屏幕左右。"
                }
              </p>
              <Show when={report.value.status === "partial"}>
                <p data-s-ziweisourceflanking="">
                  {"部分星曜清单待核，已知位置如下，不把缺资料当作未见相夹。"}
                </p>
              </Show>
              <For each={report.value.sides}>
                {(s) => (
                  <article data-s-ziweisourceflanking="">
                    <h5 data-s-ziweisourceflanking="">
                      {s.label}
                      {" · "}
                      {s.name}
                      {"（"}
                      {s.branch}
                      {"）"}
                    </h5>
                    <p data-s-ziweisourceflanking="">
                      {s.stars.map((x) => x.name).join("、") ||
                        "本次清单未列星曜"}
                      {"。"}
                    </p>
                  </article>
                )}
              </For>
              <For each={report.value.matches}>
                {(r) => (
                  <article data-s-ziweisourceflanking="">
                    <h5 data-s-ziweisourceflanking="">
                      {r.stars.join("、")}
                      {"相夹"}
                    </h5>
                    <p data-s-ziweisourceflanking="">
                      {text(r.members)}
                      {"。"}
                      {r.reason}
                    </p>
                  </article>
                )}
              </For>
              <Show when={!report.value.matches.length}>
                <p data-s-ziweisourceflanking="">
                  {report.value.status === "ready"
                    ? "本次名录未见两星分居两侧邻宫；这不排除名录之外的其他星曜关系。"
                    : "名录相夹条件尚待核，不形成“全部未见”的结论。"}
                </p>
              </Show>
              <details data-s-ziweisourceflanking="">
                <summary data-s-ziweisourceflanking="">
                  {"逐对查看原位与未成夹条件"}
                </summary>
                <For each={report.value.rows}>
                  {(r) => (
                    <article data-s-ziweisourceflanking="">
                      <h5 data-s-ziweisourceflanking="">
                        {r.stars.join("、")}
                        {" · "}
                        {r.status === "matched"
                          ? "位置成立"
                          : r.status === "held"
                            ? "待核"
                            : "未成夹"}
                      </h5>
                      <p data-s-ziweisourceflanking="">
                        {text(r.members)}
                        {"。"}
                        {r.reason}
                      </p>
                    </article>
                  )}
                </For>
              </details>
            </Group>
          }
        >
          <p data-s-ziweisourceflanking="">{report.value.reason}</p>
        </Show>
        <p data-s-ziweisourceflanking="">{report.value.boundary}</p>
        <p data-s-ziweisourceflanking="">
          {"依据："}
          <a
            data-s-ziweisourceflanking=""
            href={report.value.source.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {report.value.source.title}
          </a>
          {
            "，PDF 第107—108页；筛查名录见第120—121页，网络重排本与印本版次对应未核。"
          }
        </p>
      </details>
    </>
  );
}
