import { For, Show } from "solid-js";
import ZiweiCitationLink from "./ZiweiCitationLink.tsx";
import "./ZiweiSynthesisComparisonRow.css";
export default function ZiweiSynthesisComparisonRow(incoming: any = {}) {
  const props = incoming;
  const status = (row) =>
    row.status === "held"
      ? row.hasDifferences
        ? "部分待核，已核依据有差异"
        : "资料待核"
      : row.status === "same"
        ? "所列条件与依据一致"
        : "条件或依据存在差异";
  const sourceRows = (v) => [
    ...new Map(
      [v.source, ...v.evidence.map((e) => e.source)]
        .filter((s) => s && (s.sha256 !== undefined || s.version !== undefined))
        .map((s) => [JSON.stringify([s.url, s.sha256, s.version]), s]),
    ).values(),
  ];

  return (
    <>
      <details data-s-ziweisynthesiscomparisonrow="" class="zsr">
        <summary data-s-ziweisynthesiscomparisonrow="">
          {props.row.methodName}
          {" · "}
          {props.row.title}
          <Show when={props.row.hasProductOrganization}>
            <span data-s-ziweisynthesiscomparisonrow="">
              {" · 含观易衔接整理"}
            </span>
          </Show>
          {" · "}
          {status(props.row)}
        </summary>
        <Show when={props.row.hasProductOrganization}>
          <p data-s-ziweisynthesiscomparisonrow="">
            {
              "观易衔接整理不计作者规则；这里比较其引用事实与阅读身份，不把相同衔接文字当作作者条件成立。"
            }
          </p>
        </Show>
        <Show when={props.row.status === "held"}>
          <p data-s-ziweisynthesiscomparisonrow="">
            {
              "整项仍待核。以下只比较双方已有明确对应的事实，缺失部分不视为差异；没有列出差异也不等于整项一致。"
            }
          </p>
        </Show>
        <Show when={props.row.knownDifferences.length}>
          <details data-s-ziweisynthesiscomparisonrow="">
            <summary data-s-ziweisynthesiscomparisonrow="">
              {"待核项中，哪些已知事实确有差异"}
            </summary>
            <For each={props.row.knownDifferences}>
              {(d) => (
                <article data-s-ziweisynthesiscomparisonrow="">
                  <p data-s-ziweisynthesiscomparisonrow="">
                    {d.left.label}
                    {"："}
                    {d.left.text}
                    <small data-s-ziweisynthesiscomparisonrow="">
                      {d.left.roles.join("／")}
                    </small>
                  </p>
                  <p data-s-ziweisynthesiscomparisonrow="">
                    {d.right.label}
                    {"："}
                    {d.right.text}
                    <small data-s-ziweisynthesiscomparisonrow="">
                      {d.right.roles.join("／")}
                    </small>
                  </p>
                  <p data-s-ziweisynthesiscomparisonrow="">
                    {
                      "两份盘均已提供本条事实与引用角色，所列原位、条件或出处有差异；未据此选择出生时间或判断事件。"
                    }
                  </p>
                </article>
              )}
            </For>
          </details>
        </Show>
        <Show when={props.row.sourceDifferences?.length}>
          <p data-s-ziweisynthesiscomparisonrow="" class="zsr-known">
            {
              "条目所采用的来源链接、文件或已登记版本存在已知差异；这是文献依据的差异，不单独证明出生时辰或事件结果不同。"
            }
          </p>
        </Show>
        <For each={props.row.values}>
          {(v) => (
            <article data-s-ziweisynthesiscomparisonrow="">
              <h5 data-s-ziweisynthesiscomparisonrow="">{v.label}</h5>
              <Show when={v.productOrganization}>
                <p data-s-ziweisynthesiscomparisonrow="" class="zsr-known">
                  {"本候选条目：观易衔接整理 · 非作者规则。"}
                </p>
              </Show>
              <p data-s-ziweisynthesiscomparisonrow="">
                {v.available
                  ? v.state === "not-present"
                    ? "已核未见该结构"
                    : v.state === "not-started"
                      ? "明确尚未进入本层"
                      : "本项依据可核对"
                  : "本项资料待核"}
                {"。"}
                {v.text}
              </p>
              <Show when={v.evidence.length}>
                <ul data-s-ziweisynthesiscomparisonrow="">
                  <For each={v.evidence}>
                    {(e) => (
                      <li data-s-ziweisynthesiscomparisonrow="">
                        {e.text}
                        <Show when={v.knownDifferenceIds.includes(e.id)}>
                          <small
                            data-s-ziweisynthesiscomparisonrow=""
                            class="zsr-known"
                          >
                            {"已核对照项有差异"}
                          </small>
                        </Show>
                        <small data-s-ziweisynthesiscomparisonrow="">
                          {e.roles.join("／")}
                        </small>
                        <ZiweiCitationLink source={e.source} />
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
              <Show when={v.checks?.length}>
                <details data-s-ziweisynthesiscomparisonrow="">
                  <summary data-s-ziweisynthesiscomparisonrow="">
                    {"逐项位置与状态"}
                  </summary>
                  <ul data-s-ziweisynthesiscomparisonrow="">
                    <For each={v.checks}>
                      {(c) => (
                        <li data-s-ziweisynthesiscomparisonrow="">{c.text}</li>
                      )}
                    </For>
                  </ul>
                </details>
              </Show>
              <For each={v.referenceChecks || []}>
                {(issue) => (
                  <p data-s-ziweisynthesiscomparisonrow="" class="zsr-known">
                    {issue}
                  </p>
                )}
              </For>
              <Show when={v.pending?.length}>
                <ul data-s-ziweisynthesiscomparisonrow="">
                  <For each={v.pending}>
                    {(p) => (
                      <li data-s-ziweisynthesiscomparisonrow="">
                        {"本条仍待核："}
                        {p.text}
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
              <For each={v.sourceChecks || []}>
                {(issue) => (
                  <p data-s-ziweisynthesiscomparisonrow="" class="zsr-known">
                    {issue}
                  </p>
                )}
              </For>
              <Show when={sourceRows(v).length}>
                <details data-s-ziweisynthesiscomparisonrow="">
                  <summary data-s-ziweisynthesiscomparisonrow="">
                    {"核对本候选引用的文件与版本"}
                  </summary>
                  <ul data-s-ziweisynthesiscomparisonrow="">
                    <For each={sourceRows(v)}>
                      {(s) => (
                        <li data-s-ziweisynthesiscomparisonrow="">
                          <ZiweiCitationLink source={s} />
                          <Show when={s.sha256 !== undefined}>
                            <small data-s-ziweisynthesiscomparisonrow="">
                              {"文件 SHA-256："}
                              {s.sha256}
                            </small>
                          </Show>
                          <Show when={s.version !== undefined}>
                            <small data-s-ziweisynthesiscomparisonrow="">
                              {"已登记版本："}
                              {s.version}
                            </small>
                          </Show>
                        </li>
                      )}
                    </For>
                  </ul>
                  <p data-s-ziweisynthesiscomparisonrow="">
                    {
                      "这些信息用于区分当前引用的文件内容及已登记版本；不据此确认尚未核定的印本版次或完整作者体系。"
                    }
                  </p>
                </details>
              </Show>
              <p data-s-ziweisynthesiscomparisonrow="">{v.qualification}</p>
            </article>
          )}
        </For>
      </details>
    </>
  );
}
