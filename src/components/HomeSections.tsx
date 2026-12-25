import { Group } from "../ui";
import { For } from "solid-js";
import { makeEmitter } from "../state";
import { ArrowRight, ArrowUpRight, RotateCcw } from "../icons";
import InkText from "./InkText.tsx";
import ScrollCopy from "./ScrollCopy.tsx";
import FiveElementsFlow from "./FiveElementsFlow.tsx";
import LaterHeavenBagua from "./LaterHeavenBagua.tsx";
import ZiweiHomePortal from "./ZiweiHomePortal.tsx";
import { QIMEN_CAST_ENABLED } from "../availability.js";
export default function HomeSections(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);

  return (
    <>
      <FiveElementsFlow />
      <LaterHeavenBagua />
      <section aria-labelledby="qimen-home-title" class="origin-qimen">
        <div aria-hidden="true" class="qimen-art">
          <div class="qimen-orbit orbit-one" />
          <div class="qimen-orbit orbit-two" />
          <div class="qimen-grid">
            <For each={["巽", "离", "坤", "震", "中", "兑", "艮", "坎", "乾"]}>
              {(v) => <span>{v}</span>}
            </For>
          </div>
          <span class="qimen-axis axis-top">{"天"}</span>
          <span class="qimen-axis axis-bottom">{"地"}</span>
        </div>
        <ScrollCopy
          class="qimen-home-copy"
          renderSlot={(slot) => (
            <Group>
              <span class="origin-eyebrow">
                {"BEYOND THE VISIBLE / 奇门遁甲"}
              </span>
              <h2 id="qimen-home-title">
                <InkText
                  text={"观天地之变，\\n察进退之机。"}
                  active={slot.active}
                />
              </h2>
              <p>
                {"以九宫为地，以时间为序。"}
                <br />
                {"在天、地、人、神的交织中，认识另一种观察世界的方式。"}
              </p>
              <button
                class="origin-explore"
                onClick={() => {
                  emit("qimen");
                }}
              >
                {"探索奇门遁甲 "}
                <span>
                  <ArrowUpRight size={16} />
                </span>
              </button>
            </Group>
          )}
        />
      </section>
      <section class="origin-question">
        <ScrollCopy
          renderSlot={(slot) => (
            <Group>
              <span class="origin-eyebrow">{"从观天地，到观自己"}</span>
              <h2>
                <InkText text="此刻，你想问什么？" active={slot.active} />
              </h2>
              <div class="origin-question-actions">
                <button
                  class="origin-gold-button"
                  onClick={() => {
                    emit("qimen");
                  }}
                >
                  {QIMEN_CAST_ENABLED ? "奇门起局" : "奇门研习"}{" "}
                  <ArrowUpRight size={17} />
                </button>
                <button
                  class="origin-link"
                  onClick={() => {
                    emit("library");
                  }}
                >
                  {"先读一卦 "}
                  <ArrowRight size={16} />
                </button>
              </div>
              <button
                class="origin-replay"
                onClick={() => {
                  emit("replay");
                }}
              >
                <RotateCcw size={13} />
                {" 再观一次天地初生"}
              </button>
            </Group>
          )}
        />
      </section>
      <ZiweiHomePortal
        onEnter={() => {
          emit("ziwei");
        }}
      />
    </>
  );
}
