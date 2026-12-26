import FiveElementsFlow from "./FiveElementsFlow.tsx";
import LaterHeavenBagua from "./LaterHeavenBagua.tsx";
import ZiweiHomePortal from "./ZiweiHomePortal.tsx";
import PalaceAtlas from "./PalaceAtlas.tsx";
import { RotateCcw } from "../icons";

export default function HomeSections(props: {
  onReplay: () => void;
  onNavigate: (to: string) => void;
}) {
  return (
    <div class="journey-more">
      <div id="atlas-five">
        <FiveElementsFlow />
      </div>
      <LaterHeavenBagua onLibrary={() => props.onNavigate("library")} />
      <PalaceAtlas onQimen={() => props.onNavigate("qimen")} />
      <ZiweiHomePortal onEnter={() => props.onNavigate("ziwei")} />
      <footer class="atlas-index">
        <button onClick={props.onReplay}>
          <RotateCcw size={14} />
          重看易之演化
        </button>
        <a href="#/sources">典籍与方法</a>
        <button onClick={() => props.onNavigate("home")}>回到首页 ↑</button>
      </footer>
    </div>
  );
}
