import { sx } from "./QimenRouteState.stylex";
import { For, Show, merge } from "solid-js";

import "./QimenRouteState.css";
export default function QimenRouteState(incoming: {
  name?: string;
  error?: unknown;
}) {
  const props = merge({ error: null, name: "奇门工作区" }, incoming);
  const reload = () => window.location.reload();

  return (
    <>
      <section
        data-s-qimenroutestate=""
        data-page-shell=""
        aria-busy={!props.error ? "true" : "false"}
        class={["qm-route-state", sx.qmRouteState]}
      >
        <div
          data-s-qimenroutestate=""
          aria-hidden="true"
          class={[
            "qm-route-grid",
            sx.qmRouteGrid,
            {
              "is-loading": !props.error,
            },
          ]}
        >
          <For each={Array.from({ length: 9 }, (_, i) => i + 1)}>
            {(n) => (
              <i
                data-s-qimenroutestate=""
                style={{
                  "--cell": n,
                }}
              />
            )}
          </For>
        </div>
        <div data-s-qimenroutestate="" role="status" aria-live="polite">
          <p
            data-s-qimenroutestate=""
            class={["qm-route-caption", sx.qmRouteCaption]}
          >
            {"观易 · "}
            {props.name}
          </p>
          <h1 data-s-qimenroutestate="">
            {props.error
              ? "暂时无法打开" + props.name
              : "正在打开" + props.name}
          </h1>
          <p data-s-qimenroutestate="">
            {props.error
              ? "加载未完成，请重新加载后继续。"
              : "静候片刻，即将展开。"}
          </p>
        </div>
        <Show when={props.error}>
          <div
            data-s-qimenroutestate=""
            class={["qm-route-actions", sx.qmRouteActions]}
          >
            <button data-s-qimenroutestate="" type="button" onClick={reload}>
              {"重新加载"}
            </button>
            <a data-s-qimenroutestate="" href="#/home">
              {"返回观易"}
            </a>
          </div>
        </Show>
      </section>
    </>
  );
}
