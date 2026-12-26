import { ArrowRight, ExternalLink } from "../icons";
export default function MethodGuide(props: { go: (path: string) => void }) {
  return (
    <>
      <section data-s-app="" class="paper-panel source-card">
        <span data-s-app="" class="source-no">
          05
        </span>
        <h2 data-s-app="">紫微的三种读法</h2>
        <p data-s-app="">
          从官禄宫看工作，可以先问「代班后我能决定什么」。三合与星系读法先看本宫实坐星，再对照对宫和两组三合方向的条件。空宫借看的星仍属对宫，不能当成本宫又有一颗。
        </p>
        <p data-s-app="">
          中州参考会看星系组合和条件。本站登记的王亭之《安星法及推断实例》为网络重排本，尚未核定印本。第
          49
          页所录的化科星在戊、庚、壬年与软件默认表不同。排盘依据列出所选表及差异。
        </p>
        <p data-s-app="">
          梁氏飞星参考另按张世贤教学表追踪起飞宫、宫干、化星与落宫。「官禄化权入命」可以提醒你核对实际授权。缺直接连线就停在这里，不能据此推定升职。教学表和原著分别看待。
        </p>
        <p data-s-app="">
          钦天相关课程还涉及来因宫、宫职转换等条件。本站只展示有规则依据的箭头与宫位关系，暂不据此作整派推断。
        </p>
        <a
          data-s-app=""
          class="text-button rust"
          href="https://zh.wikisource.org/w/index.php?oldid=850734"
          target="_blank"
          rel="noreferrer"
        >
          核对《紫微斗数全书》卷二转录 <ExternalLink size={14} />
        </a>
      </section>
      <section data-s-app="" class="paper-panel source-card">
        <span data-s-app="" class="source-no">
          06
        </span>
        <h2 data-s-app="">一件事怎样核实</h2>
        <p data-s-app="">
          例如，退租时房东说要扣清洁费。先看交接照片与租约，再问对方要明细。假设拿到签字确认的结算单，问题就从「扣费是否有依据」变成了「钱何时到账」。
        </p>
        <p data-s-app="">
          紫微用于观察长期习惯，奇门整理眼前条件，易经对照处境变化。同一个问题在三处出现，仍然只有一件事。涉及疾病、法律或资金风险，优先求助专业人士。
        </p>
        <p data-s-app="">
          案例馆里的结局都是教学设定。用自己的情况练习时，可以把初步判断写进「我的观易
          →
          复盘」。等有了实际进展，再记下一条与预想不同的事实。复盘只在当前浏览器单独保存，不随研习备份导出。
        </p>
        <button
          data-s-app=""
          class="text-button rust"
          onClick={() => props.go("cases")}
        >
          试一件生活案例 <ArrowRight size={14} />
        </button>
      </section>
    </>
  );
}
