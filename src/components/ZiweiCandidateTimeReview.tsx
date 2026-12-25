import { sx } from "./ZiweiCandidateTimeReview.stylex";
import { Group } from "../ui";
import { Show } from "solid-js";
import { derived } from "../state";
import { reviewZiweiCandidateTime } from "../ziweiCandidateTimeReview.js";
import ZiweiCitationLink from "./ZiweiCitationLink.tsx";
import "./ZiweiCandidateTimeReview.css";
export default function ZiweiCandidateTimeReview(incoming: any = {}) {
  const props = incoming;
  const review = derived(() =>
    reviewZiweiCandidateTime(props.candidate, props.input),
  );
  const fmt = (value) =>
    typeof value === "string" ? value.replace("T", " ") : "资料待核";
  const utc = (value) => fmt(value).replace(/\.000Z$/, " UTC");
  const minutes = (value) => value.toFixed(2) + " 分钟";

  return (
    <>
      <section
        data-s-ziweicandidatetimereview=""
        aria-label={props.label + "出生时间明细"}
        class={["zctr", sx.zctr]}
      >
        <Show
          when={review.value.status !== "ready"}
          fallback={
            <Group>
              <dl data-s-ziweicandidatetimereview="" class="zctr-key">
                <div data-s-ziweicandidatetimereview="">
                  <dt data-s-ziweicandidatetimereview="">
                    {"候选钟表采样范围"}
                  </dt>
                  <dd data-s-ziweicandidatetimereview="">
                    {fmt(review.value.recordStart)}
                    <Show
                      when={review.value.recordEnd !== review.value.recordStart}
                    >
                      <Group>
                        {" 至 "}
                        {fmt(review.value.recordEnd)}
                      </Group>
                    </Show>
                  </dd>
                </div>
                <div data-s-ziweicandidatetimereview="">
                  <dt data-s-ziweicandidatetimereview="">{"原记录偏移"}</dt>
                  <dd data-s-ziweicandidatetimereview="" class="zctr-offset">
                    {review.value.offset}
                  </dd>
                </div>
                <div data-s-ziweicandidatetimereview="">
                  <dt data-s-ziweicandidatetimereview="">{"排盘采用时间"}</dt>
                  <dd data-s-ziweicandidatetimereview="">
                    {fmt(review.value.calculationTime)}
                    {" · "}
                    {review.value.hour}
                  </dd>
                  <dd data-s-ziweicandidatetimereview="">
                    {review.value.basis}
                    {" · "}
                    {review.value.policy}
                  </dd>
                </div>
              </dl>
              <details data-s-ziweicandidatetimereview="">
                <summary data-s-ziweicandidatetimereview="">
                  {"展开"}
                  {props.label}
                  {"的时间校正明细"}
                </summary>
                <dl data-s-ziweicandidatetimereview="">
                  <div data-s-ziweicandidatetimereview="">
                    <dt data-s-ziweicandidatetimereview="">{"记录钟表口径"}</dt>
                    <dd data-s-ziweicandidatetimereview="">
                      {review.value.recordBasis}
                    </dd>
                  </div>
                  <div data-s-ziweicandidatetimereview="">
                    <dt data-s-ziweicandidatetimereview="">
                      {"输入的地区时区"}
                    </dt>
                    <dd data-s-ziweicandidatetimereview="">
                      {review.value.recordTimeZone}
                    </dd>
                  </div>
                  <Show when={review.value.calendar}>
                    <div data-s-ziweicandidatetimereview="">
                      <dt data-s-ziweicandidatetimereview="">
                        {"原输入农历与钟表时间"}
                      </dt>
                      <dd data-s-ziweicandidatetimereview="">
                        {review.value.calendar.inputLabel}
                      </dd>
                    </div>
                  </Show>
                  <div data-s-ziweicandidatetimereview="">
                    <dt data-s-ziweicandidatetimereview="">
                      {review.value.calendar
                        ? "折合公历的提交记录"
                        : "提交的公历钟表范围"}
                    </dt>
                    <dd data-s-ziweicandidatetimereview="">
                      {fmt(review.value.inputStart)}
                      <Show
                        when={review.value.inputEnd !== review.value.inputStart}
                      >
                        <Group>
                          {" 至 "}
                          {fmt(review.value.inputEnd)}
                        </Group>
                      </Show>
                    </dd>
                  </div>
                  <div data-s-ziweicandidatetimereview="">
                    <dt data-s-ziweicandidatetimereview="">
                      {"起始采样对应的绝对时刻"}
                    </dt>
                    <dd data-s-ziweicandidatetimereview="">
                      {utc(review.value.instant)}
                    </dd>
                  </div>
                  <div data-s-ziweicandidatetimereview="">
                    <dt data-s-ziweicandidatetimereview="">
                      {"起始采样还原的北京时间"}
                    </dt>
                    <dd data-s-ziweicandidatetimereview="">
                      {fmt(review.value.standardTime)}
                    </dd>
                  </div>
                  <Show when={review.value.solar}>
                    <Group>
                      <div data-s-ziweicandidatetimereview="">
                        <dt data-s-ziweicandidatetimereview="">
                          {"本次出生地经度（东正西负）"}
                        </dt>
                        <dd data-s-ziweicandidatetimereview="">
                          {review.value.solar.longitude}
                          {"°"}
                        </dd>
                      </div>
                      <div data-s-ziweicandidatetimereview="">
                        <dt data-s-ziweicandidatetimereview="">
                          {"经度校正（相对东经120°）"}
                        </dt>
                        <dd data-s-ziweicandidatetimereview="">
                          {minutes(
                            review.value.solar.longitudeCorrectionMinutes,
                          )}
                        </dd>
                      </div>
                      <div data-s-ziweicandidatetimereview="">
                        <dt data-s-ziweicandidatetimereview="">
                          {"起始采样当日均时差"}
                        </dt>
                        <dd data-s-ziweicandidatetimereview="">
                          {minutes(review.value.solar.equationOfTimeMinutes)}
                        </dd>
                      </div>
                      <div data-s-ziweicandidatetimereview="">
                        <dt data-s-ziweicandidatetimereview="">
                          {"地方平太阳时"}
                        </dt>
                        <dd data-s-ziweicandidatetimereview="">
                          {fmt(review.value.solar.meanSolarTime)}
                        </dd>
                      </div>
                      <div data-s-ziweicandidatetimereview="">
                        <dt data-s-ziweicandidatetimereview="">{"真太阳时"}</dt>
                        <dd data-s-ziweicandidatetimereview="">
                          {fmt(review.value.solar.trueSolarTime)}
                        </dd>
                      </div>
                    </Group>
                  </Show>
                  <div data-s-ziweicandidatetimereview="">
                    <dt data-s-ziweicandidatetimereview="">
                      {"软件清单所列农历日期"}
                    </dt>
                    <dd data-s-ziweicandidatetimereview="">
                      {review.value.lunar}
                    </dd>
                  </div>
                </dl>
                <Show
                  when={review.value.solar}
                  fallback={
                    <p data-s-ziweicandidatetimereview="">
                      {
                        "本次没有列出太阳时校正量，不以零分钟代替缺少的经度资料。"
                      }
                    </p>
                  }
                >
                  <p data-s-ziweicandidatetimereview="">
                    {"太阳时列作校正对照，本盘采用基准仍为"}
                    {review.value.basis}
                    {"。计算参考："}
                    <ZiweiCitationLink
                      source={{
                        title: "NOAA 太阳时计算说明",
                        url: review.value.solar.source,
                      }}
                    />
                    {"。"}
                  </p>
                </Show>
                <p data-s-ziweicandidatetimereview="">
                  {
                    "UTC 时刻与校正量对应候选范围的起始采样；起止记录不表示逐秒核查，也不能用候选数量或显示到秒确认真实出生时刻。先校正时间，再应用所选换日等排盘口径；软件农历日期分别保留。"
                  }
                </p>
              </details>
            </Group>
          }
        >
          <p data-s-ziweicandidatetimereview="" role="status">
            {props.label}
            {"时间明细待核："}
            {review.value.reason}
            {"请重新核对输入并排盘。"}
          </p>
        </Show>
      </section>
    </>
  );
}
