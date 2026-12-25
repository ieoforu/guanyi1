import { sx } from "./ZiweiHomePortal.stylex";
import { Group } from "../ui";
import { makeEmitter } from "../state";
import ZiweiOrbit from "./ZiweiOrbit.tsx";
import ScrollCopy from "./ScrollCopy.tsx";
import InkText from "./InkText.tsx";
import "./ZiweiHomePortal.css";
export default function ZiweiHomePortal(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);

  return (
    <>
      <section
        data-s-ziweihomeportal=""
        aria-labelledby="ziwei-home-title"
        class={"zw-home-portal " + sx.zwHomePortal}
      >
        <ZiweiOrbit
          compact={true}
          class="zw-home-art"
          scope={{ "data-s-ziweihomeportal": "" }}
        />
        <ScrollCopy
          class="zw-home-copy"
          scope={{ "data-s-ziweihomeportal": "" }}
          renderSlot={(slot) => (
            <Group>
              <span
                data-s-ziweihomeportal=""
                class={"zw-home-eyebrow " + sx.zwHomeEyebrow}
              >
                {"紫微斗数 / 星河与人生"}
              </span>
              <h2 data-s-ziweihomeportal="" id="ziwei-home-title">
                <InkText
                  text={"观星河之序，\\n照人生之境。"}
                  active={slot.active}
                />
              </h2>
              <p data-s-ziweihomeportal="">
                {"以十二宫为镜，以星曜为象。"}
                <br data-s-ziweihomeportal="" />
                {"从天地的流转，回到与你有关的人生。"}
              </p>
              <button
                data-s-ziweihomeportal=""
                onClick={() => {
                  emit("enter");
                }}
              >
                {"探索紫微斗数"}
              </button>
              <small data-s-ziweihomeportal="">
                {"初篇 · 问题准备与星宫导览"}
              </small>
            </Group>
          )}
        />
      </section>
    </>
  );
}
