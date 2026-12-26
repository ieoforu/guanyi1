import { For, Show } from "solid-js";
import { type Viewpoint, type Visit, perspectives } from "../perspectives.ts";
import { ArrowUpRight } from "../icons";
import NavSigil from "./NavSigil.tsx";
import { sx } from "./Perspectives.stylex";
import "./Perspectives.css";

const choices: Viewpoint[] = ["qimen", "ziwei", "library"];
export default function Perspectives(props: {
  from: Viewpoint;
  visit: Visit;
  hexName: string;
  onFollow: (to: Viewpoint, visit: Visit) => void;
}) {
  const item = () => perspectives[props.visit.subject];
  const titles = () => ({
    qimen: props.visit.recordId ? "回到原局" : "问这件事",
    ziwei: "从命盘看自己",
    library: "读" + props.hexName,
  });
  return (
    <Show when={item()}>
      <aside class={["gy-lenses", sx.frame]} aria-label="同一件事的另两个视角">
        <div>
          <span class={sx.caption}>
            {item().name} ·{" "}
            {props.from === "library" ? "带着这件事读" : "换个角度看"}
          </span>
          <Show when={props.visit.question}>
            <p>{props.visit.question}</p>
          </Show>
          <Show when={props.from === "library" || !props.visit.question}>
            <p>{props.from === "library" ? item().practice : item().reflect}</p>
          </Show>
        </div>
        <div class={sx.links}>
          <For each={choices.filter((v) => v !== props.from)}>
            {(v) => (
              <button
                type="button"
                class={sx.action}
                onClick={() => props.onFollow(v, props.visit)}
              >
                <NavSigil kind={v} />
                {titles()[v]}
                <ArrowUpRight size={14} />
              </button>
            )}
          </For>
        </div>
      </aside>
    </Show>
  );
}
