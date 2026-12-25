import { createSignal, onSettled } from "solid-js";
import type { JSX } from "@solidjs/web";
import { ScrollTrigger } from "gsap/ScrollTrigger";

type ScrollCopyProps = {
  class?: string;
  scope?: Record<string, string>;
  renderSlot: (slot: { readonly active: boolean }) => JSX.Element;
};

function smooth(a: number, b: number, p: number) {
  const u = Math.max(0, Math.min(1, (p - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

export default function ScrollCopy(incoming: ScrollCopyProps) {
  let root!: HTMLDivElement;
  const [active, setActive] = createSignal(false);
  const [opacity, setOpacity] = createSignal(0);
  onSettled(() => {
    const update = ({ progress }: ScrollTrigger) => {
      setActive(progress > 0.13 && progress < 0.94);
      setOpacity(
        smooth(0.08, 0.29, progress) * (1 - smooth(0.7, 0.97, progress)),
      );
    };
    const trigger = ScrollTrigger.create({
      trigger: root,
      start: "top bottom",
      end: "bottom top",
      onUpdate: update,
      onRefresh: update,
    });
    return () => {
      trigger.kill();
    };
  });
  return (
    <div
      {...incoming.scope}
      ref={(el) => {
        root = el;
      }}
      style={{ opacity: opacity() }}
      class={incoming.class}
    >
      {incoming.renderSlot({
        get active() {
          return active();
        },
      })}
    </div>
  );
}
