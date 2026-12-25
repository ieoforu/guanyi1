import { Group } from "../ui";
import {
  cell,
  onMount,
  onCleanup,
  classes,
  nodeRef,
  cssValues,
} from "../state";
import { ScrollTrigger } from "gsap/ScrollTrigger";
export default function ScrollCopy(incoming: any = {}) {
  const props = incoming;
  const root = cell(null),
    active = cell(false),
    opacity = cell(0);
  let trigger;
  const smooth = (a, b, p) => {
    const u = Math.max(0, Math.min(1, (p - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  onMount(() => {
    trigger = ScrollTrigger.create({
      trigger: root.value,
      start: "top bottom",
      end: "bottom top",
      onUpdate: (self) => {
        active.value = self.progress > 0.13 && self.progress < 0.94;
        opacity.value =
          smooth(0.08, 0.29, self.progress) *
          (1 - smooth(0.7, 0.97, self.progress));
      },
    });
  });
  onCleanup(() => trigger?.kill());

  return (
    <>
      <div
        {...props.scope}
        ref={nodeRef(root)}
        style={cssValues({
          opacity: opacity.value,
        })}
        class={classes(props.class)}
      >
        <Group>
          {props.renderSlot({
            get active() {
              return active.value;
            },
          })}
        </Group>
      </div>
    </>
  );
}
