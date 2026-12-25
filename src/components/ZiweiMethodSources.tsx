import { sx } from "./ZiweiMethodSources.stylex";
import { For, Show } from "solid-js";
import { derived, makeEmitter } from "../state";
import ZiweiDocumentIdentityReview from "./ZiweiDocumentIdentityReview.tsx";
import "./ZiweiMethodSources.css";
export default function ZiweiMethodSources(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  const roleLabel = (roles) =>
    roles.includes("finding")
      ? roles.includes("evidence")
        ? "条目与依据出处"
        : "条目出处"
      : "依据出处";
  // One button per reading, while retaining all evidence references in the model.
  const uses = (citation) => {
    const rows = new Map();
    for (const use of citation.uses) {
      if (!rows.has(use.findingId))
        rows.set(use.findingId, {
          ...use,
          roles: [],
          ambiguous: false,
        });
      const row = rows.get(use.findingId);
      if (!row.roles.includes(use.via)) row.roles.push(use.via);
      row.ambiguous ||= use.ambiguous;
    }
    return [...rows.values()];
  };
  const missing = derived(() => props.method.missingSources || []);

  return (
    <>
      <Show when={props.method.sources?.length}>
        <details
          data-s-ziweimethodsources=""
          aria-label="本次实际引用的资料"
          class={"zms " + sx.zms}
        >
          <summary data-s-ziweimethodsources="">{"本次实际引用的资料"}</summary>
          <p data-s-ziweimethodsources="">{props.method.sourceInventoryNote}</p>
          <p data-s-ziweimethodsources="" class="zms-note">
            {
              "展开条目定位，可查看这段出处用于哪些阅读，并返回对应阅读核对条件。用于阅读不代表专属事件规则已经齐备。"
            }
          </p>
          <ul data-s-ziweimethodsources="" class="zms-documents">
            <For each={props.method.sources}>
              {(document) => (
                <li data-s-ziweimethodsources="">
                  <Show
                    when={document.safeUrl}
                    fallback={
                      <span data-s-ziweimethodsources="">{document.title}</span>
                    }
                  >
                    <a
                      data-s-ziweimethodsources=""
                      href={document.safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {document.title}
                    </a>
                  </Show>
                  <small data-s-ziweimethodsources="">
                    {roleLabel(document.roles)}
                    {" · "}
                    {document.identityNote}
                  </small>
                  <Show when={document.sha256}>
                    <small data-s-ziweimethodsources="">
                      {"已登记 SHA-256："}
                      {document.sha256}
                    </small>
                  </Show>
                  <Show when={document.version}>
                    <small data-s-ziweimethodsources="">
                      {"已登记版本："}
                      {document.version}
                    </small>
                  </Show>
                  <Show when={document.issues.length}>
                    <ul data-s-ziweimethodsources="">
                      <For each={document.issues}>
                        {(issue) => (
                          <li data-s-ziweimethodsources="">{issue}</li>
                        )}
                      </For>
                    </ul>
                  </Show>
                  <ZiweiDocumentIdentityReview source={document} />
                  <details data-s-ziweimethodsources="">
                    <summary data-s-ziweimethodsources="">
                      {"本资料的条目与定位"}
                    </summary>
                    <ul data-s-ziweimethodsources="" class="zms-citations">
                      <For each={document.citations}>
                        {(citation, index) => (
                          <li data-s-ziweimethodsources="">
                            {citation.title}
                            <Show when={citation.locator}>
                              <span data-s-ziweimethodsources="">
                                {" · "}
                                {citation.locator}
                              </span>
                            </Show>
                            <Show when={citation.pages.length}>
                              <span data-s-ziweimethodsources="">
                                {" · PDF 文件页 "}
                                {citation.pages.join("、")}
                              </span>
                            </Show>
                            <Show when={citation.identity}>
                              <small data-s-ziweimethodsources="">
                                {citation.identity}
                              </small>
                            </Show>
                            <ul
                              data-s-ziweimethodsources=""
                              aria-label="这段出处用于哪些阅读"
                              class="zms-uses"
                            >
                              <For each={uses(citation)}>
                                {(use) => (
                                  <li data-s-ziweimethodsources="">
                                    <button
                                      data-s-ziweimethodsources=""
                                      type="button"
                                      data-finding-id={use.findingId}
                                      onClick={($event) => {
                                        emit("locate", {
                                          findingId: use.findingId,
                                          returnElement: $event.currentTarget,
                                        });
                                      }}
                                    >
                                      {"查看阅读："}
                                      {use.title}
                                    </button>
                                    <small data-s-ziweimethodsources="">
                                      {roleLabel(use.roles)}
                                      <Show when={use.productOrganization}>
                                        <span data-s-ziweimethodsources="">
                                          {" · 观易衔接整理，非作者规则"}
                                        </span>
                                      </Show>
                                      <Show when={use.status !== "ready"}>
                                        <span data-s-ziweimethodsources="">
                                          {" · "}
                                          {use.status === "not-started"
                                            ? "尚未进入"
                                            : "条件待核"}
                                        </span>
                                      </Show>
                                      <Show when={use.ambiguous}>
                                        <span data-s-ziweimethodsources="">
                                          {" · 依据标识重复，来源对应待核"}
                                        </span>
                                      </Show>
                                    </small>
                                  </li>
                                )}
                              </For>
                            </ul>
                          </li>
                        )}
                      </For>
                    </ul>
                  </details>
                </li>
              )}
            </For>
          </ul>
        </details>
      </Show>
      <For each={missing.value}>
        {(row, index) => (
          <p data-s-ziweimethodsources="" class="zms-missing">
            {row.title || "引用条目"}
            {"："}
            {row.reason}
          </p>
        )}
      </For>
    </>
  );
}
