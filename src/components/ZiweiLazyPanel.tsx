import { sx } from "./ZiweiLazyPanel.stylex";
import { Group } from "../ui";
import { Dynamic } from "@solidjs/web";
import { Show } from "solid-js";
import {
  cell,
  observe,
  afterRender,
  onCleanup,
  markRaw,
  makeEmitter,
} from "../state";
import { loadZiweiPanel } from "../ziweiPanelLoaders.js";
import "./ZiweiLazyPanel.css";
export default function ZiweiLazyPanel(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);

  const component = cell(null),
    busy = cell(false),
    error = cell("");
  let token = 0,
    active = true,
    pending;
  async function load() {
    if (!active) return;
    const requested = props.kind,
      current = ++token;
    component.value = null;
    error.value = "";
    busy.value = true;
    try {
      const module = await loadZiweiPanel(requested);
      if (active && current === token && requested === props.kind) {
        if (!module?.default) throw new Error("没有可用面板。");
        component.value = markRaw(module.default);
        await afterRender();
        if (
          active &&
          current === token &&
          requested === props.kind &&
          component.value === module.default
        )
          emit("ready", {
            kind: requested,
          });
      }
    } catch {
      if (active && current === token) error.value = "内容暂未载入，请重试。";
    } finally {
      if (active && current === token) busy.value = false;
    }
  }
  observe(
    () => props.kind,
    () => {
      pending = load();
    },
    {
      immediate: true,
      flush: "sync",
    },
  );

  onCleanup(() => {
    active = false;
    token++;
    component.value = null;
    busy.value = false;
  });

  return (
    <>
      <Show
        when={component.value}
        fallback={
          <div
            data-s-ziweilazypanel=""
            aria-label={props.label + "载入状态"}
            class={"zlazy " + sx.zlazy}
          >
            <Show
              when={busy.value}
              fallback={
                <Show when={error.value}>
                  <Group>
                    <p data-s-ziweilazypanel="" role="alert">
                      {props.label}
                      {"："}
                      {error.value}
                    </p>
                    <button
                      data-s-ziweilazypanel=""
                      type="button"
                      onClick={() => {
                        pending = load();
                      }}
                    >
                      {"重试载入"}
                      {props.label}
                    </button>
                  </Group>
                </Show>
              }
            >
              <p data-s-ziweilazypanel="" role="status">
                {"正在载入"}
                {props.label}
                {"…"}
              </p>
            </Show>
          </div>
        }
      >
        <Dynamic component={component.value} {...props} />
      </Show>
    </>
  );
}
