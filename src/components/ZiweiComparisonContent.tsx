import { makeEmitter } from "../state";
import {
  ENGINE_VERSION,
  PROFESSIONAL_VERSION,
} from "../ziweiProfessionalChart.js";
import locations from "../data/ziweiLocations.json";
import ZiweiMethodComparison from "./ZiweiMethodComparison.tsx";
import ZiweiMethodPeriodComparison from "./ZiweiMethodPeriodComparison.tsx";
import ZiweiTimeBasisComparison from "./ZiweiTimeBasisComparison.tsx";
import ZiweiLuMutagenReview from "./ZiweiLuMutagenReview.tsx";
import ZiweiLuBrightnessReview from "./ZiweiLuBrightnessReview.tsx";
import ZiweiLuGroundReview from "./ZiweiLuGroundReview.tsx";
import "./ZiweiComparisonContent.css";
export default function ZiweiComparisonContent(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);

  return (
    <>
      <ZiweiMethodComparison candidate={props.candidate} />
      <ZiweiMethodPeriodComparison
        candidate={props.candidate}
        date={props.date}
        timeIndex={Number(props.timeIndex)}
      />
      <ZiweiTimeBasisComparison
        interpretation={props.interpretation}
        packet={props.packet}
        topicId={props.topicId}
        date={props.date}
        timeIndex={Number(props.timeIndex)}
        onSelectTopic={($event) => {
          emit("select-topic", $event);
        }}
      />
      <ZiweiLuMutagenReview candidate={props.candidate} />
      <ZiweiLuBrightnessReview candidate={props.candidate} />
      <ZiweiLuGroundReview candidate={props.candidate} />
      <p data-s-ziweicomparisoncontent="">
        {
          "四化表在戊、庚、壬干的化科星有已登记差异。需要比较时，可在上方“排盘口径”切换并重新排盘，生年、宫干与运限四化一起采用同一张表。"
        }
      </p>
      <details data-s-ziweicomparisoncontent="">
        <summary data-s-ziweicomparisoncontent="">
          {"本次采用的规则与来源"}
        </summary>
        <dl data-s-ziweicomparisoncontent="" class="zp-config">
          <div data-s-ziweicomparisoncontent="">
            <dt data-s-ziweicomparisoncontent="">{"计算引擎"}</dt>
            <dd data-s-ziweicomparisoncontent="">
              {ENGINE_VERSION}
              {" · "}
              {PROFESSIONAL_VERSION}
            </dd>
          </div>
          <div data-s-ziweicomparisoncontent="">
            <dt data-s-ziweicomparisoncontent="">{"安星算法"}</dt>
            <dd data-s-ziweicomparisoncontent="">
              {props.candidate.options.config.algorithm}
            </dd>
          </div>
          <div data-s-ziweicomparisoncontent="">
            <dt data-s-ziweicomparisoncontent="">{"闰月"}</dt>
            <dd data-s-ziweicomparisoncontent="">
              {props.candidate.options.fixLeap
                ? "十五日前后分月"
                : "整月作同名月份"}
            </dd>
          </div>
          <div data-s-ziweicomparisoncontent="">
            <dt data-s-ziweicomparisoncontent="">{"本命年界"}</dt>
            <dd data-s-ziweicomparisoncontent="">
              {props.candidate.options.config.yearDivide === "normal"
                ? "农历正月初一"
                : "立春"}
            </dd>
          </div>
          <div data-s-ziweicomparisoncontent="">
            <dt data-s-ziweicomparisoncontent="">{"运限年月界"}</dt>
            <dd data-s-ziweicomparisoncontent="">
              {props.candidate.options.config.horoscopeDivide === "normal"
                ? "农历年月"
                : "立春与节气月"}
            </dd>
          </div>
          <div data-s-ziweicomparisoncontent="">
            <dt data-s-ziweicomparisoncontent="">{"四化表"}</dt>
            <dd data-s-ziweicomparisoncontent="">
              {props.packet.input.transformationTable === "transcription"
                ? "王氏补注采用表（指定扫描页）"
                : "iztro 通行表（与陆氏正文表相同）"}
            </dd>
          </div>
        </dl>
        <p data-s-ziweicomparisoncontent="">
          <a
            data-s-ziweicomparisoncontent=""
            href="https://docs.iztro.com/posts/config-n-plugin"
            target="_blank"
            rel="noopener noreferrer"
          >
            {"安星与口径配置说明"}
          </a>
          {" · "}
          <a
            data-s-ziweicomparisoncontent=""
            href="https://docs.iztro.com/posts/horoscope"
            target="_blank"
            rel="noopener noreferrer"
          >
            {"运限计算说明"}
          </a>
          {" · "}
          <a
            data-s-ziweicomparisoncontent=""
            href="https://gml.noaa.gov/grad/solcalc/calcdetails.html"
            target="_blank"
            rel="noopener noreferrer"
          >
            {"太阳时计算依据"}
          </a>
          {" · "}
          <a
            data-s-ziweicomparisoncontent=""
            href={locations.source}
            target="_blank"
            rel="noopener noreferrer"
          >
            {"地区代表坐标"}
          </a>
        </p>
        <p data-s-ziweicomparisoncontent="">
          {
            "中州选项指该计算库的中州安星算法。宫干飞化展示计算关系，尚不等于已实现梁若瑜等作者完整的事件推断体系。"
          }
        </p>
      </details>
    </>
  );
}
