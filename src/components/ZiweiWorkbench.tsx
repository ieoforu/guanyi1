import { sx } from "./ZiweiWorkbench.stylex";
import { onMount, makeEmitter } from "../state";
import InkText from "./InkText.tsx";
import ZiweiOrbit from "./ZiweiOrbit.tsx";
import ZiweiChart from "./ZiweiReader.tsx";
import { scrollTo } from "../motion";
import "./ZiweiWorkbench.css";
export default function ZiweiWorkbench(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);
  onMount(() => emit("ready"));
  function enterChart() {
    scrollTo("#zw-chart", {
      offset: -90,
    });
  }

  return (
    <>
      <div
        data-s-ziweiworkbench=""
        data-page-shell=""
        class={"zw-page " + sx.zwPage}
      >
        <section
          data-s-ziweiworkbench=""
          aria-labelledby="zw-title"
          class={"zw-hero " + sx.zwHero}
        >
          <div data-s-ziweiworkbench="" class={"zw-hero-copy " + sx.zwHeroCopy}>
            <p data-s-ziweiworkbench="" class={"zw-eyebrow " + sx.zwEyebrow}>
              {"观易 / 紫微斗数"}
            </p>
            <h1 data-s-ziweiworkbench="" id="zw-title">
              {"星河有序，"}
              <br data-s-ziweiworkbench="" />
              <span data-s-ziweiworkbench="">{"观照人生。"}</span>
            </h1>
            <p data-s-ziweiworkbench="" class={"zw-lead " + sx.zwLead}>
              <InkText text="以星为象，以人为本。" speed={100} />
            </p>
            <p
              data-s-ziweiworkbench=""
              class={"zw-hero-description " + sx.zwHeroDescription}
            >
              {"从十二宫，看见人生的不同侧面。"}
              <br data-s-ziweiworkbench="" />
              {"循着星曜的落点，走近自己的内在世界。"}
            </p>
            <button
              data-s-ziweiworkbench=""
              type="button"
              class={"zw-enter " + sx.zwEnter}
              onClick={enterChart}
            >
              {"开启你的命盘 "}
              <span data-s-ziweiworkbench="" aria-hidden="true">
                {"↗"}
              </span>
            </button>
            <p
              data-s-ziweiworkbench=""
              class={"zw-hero-footnote " + sx.zwHeroFootnote}
            >
              {"星河为序，人生由你。"}
            </p>
          </div>
          <ZiweiOrbit
            illuminate={true}
            class={"zw-hero-art " + sx.zwHeroArt}
            scope={{ "data-s-ziweiworkbench": "" }}
          />
          <button
            data-s-ziweiworkbench=""
            type="button"
            aria-label="下滑查看紫微排盘"
            class={"zw-scroll " + sx.zwScroll}
            onClick={enterChart}
          >
            <span data-s-ziweiworkbench="">{"向下，入盘"}</span>
            <i data-s-ziweiworkbench="" aria-hidden="true">
              {"↓"}
            </i>
          </button>
        </section>
        <ZiweiChart />
      </div>
    </>
  );
}
