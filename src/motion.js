import Lenis from "lenis";
import "lenis/dist/lenis.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

let lenis;
let refreshFrame;
// A workbench can mount between two frames, just after the long atlas
// is removed. Refreshing an empty set of triggers then restores the
// previous frame's cached scroll offset over the new page's position.
function refreshTriggers() {
  if (ScrollTrigger.getAll().length) ScrollTrigger.refresh();
}
function scheduleRefresh() {
  cancelAnimationFrame(refreshFrame);
  refreshFrame = requestAnimationFrame(refreshTriggers);
}

export const reduce = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function scrollTo(target, options = {}) {
  const immediate = options.immediate || reduce();
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(target, {
      duration: 1.65,
      offset: 0,
      ...options,
      immediate,
    });
    return;
  }
  const element =
    typeof target === "string" ? document.querySelector(target) : null;
  if (element)
    element.scrollIntoView({
      behavior: immediate ? "instant" : "smooth",
      block: "start",
    });
  else if (typeof target === "number")
    window.scrollTo({
      top: target,
      behavior: immediate ? "instant" : "smooth",
    });
}

export function animatePage(container = document.querySelector("main")) {
  if (!container || reduce()) return;
  const active = [...container.children].find(
    (node) =>
      (node.matches(".page,.cosmos-page") ||
        node.hasAttribute("data-page-shell")) &&
      getComputedStyle(node).display !== "none",
  );
  if (!active) return;
  gsap.killTweensOf(active);
  gsap.fromTo(
    active,
    { autoAlpha: 0, y: 22, filter: "blur(5px)" },
    {
      autoAlpha: 1,
      y: 0,
      filter: "blur(0px)",
      duration: 0.72,
      ease: "power3.out",
      clearProps: "filter,transform,opacity,visibility",
    },
  );
  scheduleRefresh();
}

export function refreshMotion() {
  lenis?.resize();
  refreshTriggers();
}

export function startMotion() {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const init = () => {
    lenis?.destroy();
    lenis = null;
    if (!media.matches) {
      lenis = new Lenis({
        autoRaf: true,
        lerp: 0.085,
        smoothWheel: true,
        syncTouch: false,
        wheelMultiplier: 0.9,
        prevent: (node) =>
          !!node.closest?.("textarea,[data-lenis-prevent],.chart-scroll"),
        easing: (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
      });
      lenis.on("scroll", ScrollTrigger.update);
    }
    ScrollTrigger.config({ ignoreMobileResize: true });
    scheduleRefresh();
  };
  init();
  media.addEventListener("change", init);
  return () => {
    media.removeEventListener("change", init);
    lenis?.destroy();
    lenis = null;
    cancelAnimationFrame(refreshFrame);
    observer?.disconnect();
    observer = undefined;
  };
}

let observer;
export const reveal = {
  mounted(el) {
    if (!("IntersectionObserver" in window) || reduce()) return;
    observer ??= new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer?.unobserve(entry.target);
          }
      },
      { rootMargin: "0px 0px -32px 0px", threshold: 0.05 },
    );
    el.classList.add("reveal-item");
    observer.observe(el);
  },
  unmounted(el) {
    if (el) observer?.unobserve(el);
  },
};
