import { sx } from "./ZiweiLeapMonthBasis.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewZiweiLeapMonthBasis } from "../ziweiLeapMonthBasis.js";
import "./ZiweiLeapMonthBasis.css";
export default function ZiweiLeapMonthBasis(incoming: any = {}) {
  const props = incoming;
  const review = derived(() => reviewZiweiLeapMonthBasis(props.candidate));

  return (
    <>
      <details
        data-s-ziweileapmonthbasis=""
        aria-label="农历日期与软件用月核对"
        class={"zlb " + sx.zlb}
      >
        <summary data-s-ziweileapmonthbasis="">
          {"农历日期与安星月序：分别核对"}
        </summary>
        <Show
          when={review.value.status !== "ready"}
          fallback={
            <Group>
              <dl data-s-ziweileapmonthbasis="">
                <div data-s-ziweileapmonthbasis="">
                  <dt data-s-ziweileapmonthbasis="">{"本盘采用日"}</dt>
                  <dd data-s-ziweileapmonthbasis="">
                    {review.value.effectiveDate}
                    {" · "}
                    {review.value.lunarDate}
                  </dd>
                </div>
                <div data-s-ziweileapmonthbasis="">
                  <dt data-s-ziweileapmonthbasis="">{"换日设置"}</dt>
                  <dd data-s-ziweileapmonthbasis="">
                    {review.value.policy}
                    <Show when={review.value.late}>
                      <span data-s-ziweileapmonthbasis="">
                        {"；晚子时已推进一日，以下不再重复进日。"}
                      </span>
                    </Show>
                  </dd>
                </div>
                <div data-s-ziweileapmonthbasis="">
                  <dt data-s-ziweileapmonthbasis="">{"本命安星用月"}</dt>
                  <dd data-s-ziweileapmonthbasis="">
                    {"第"}
                    {review.value.natalMonth}
                    {"月序（排盘计数）"}
                  </dd>
                </div>
              </dl>
              <p data-s-ziweileapmonthbasis="">{review.value.natalReason}</p>
              <dl data-s-ziweileapmonthbasis="">
                <div data-s-ziweileapmonthbasis="">
                  <dt data-s-ziweileapmonthbasis="">{"流月公式的出生月数"}</dt>
                  <dd data-s-ziweileapmonthbasis="">
                    {review.value.flowBirthMonth}
                    {"（公式中间量）"}
                  </dd>
                </div>
              </dl>
              <p data-s-ziweileapmonthbasis="">
                {review.value.flowReason}
                {"查询月另按查询日期取数，具体流月位置在运限处核对。"}
              </p>
              <Show when={review.value.different}>
                <p data-s-ziweileapmonthbasis="" class="zlb-difference">
                  {
                    "本命月序与流月公式的出生月数在本盘不同，按各自软件方法分别保留；不由其中一项替换另一项。"
                  }
                </p>
              </Show>
            </Group>
          }
        >
          <p data-s-ziweileapmonthbasis="">
            {"本项待核："}
            {review.value.reason}
          </p>
        </Show>
        <p data-s-ziweileapmonthbasis="">{review.value.boundary}</p>
        <details data-s-ziweileapmonthbasis="">
          <summary data-s-ziweileapmonthbasis="">
            {"本节核对的软件实现与范围"}
          </summary>
          <p data-s-ziweileapmonthbasis="">
            {review.value.source.version}
            {"；"}
            <a
              data-s-ziweileapmonthbasis=""
              href={review.value.source.natalUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {"本命排盘 API"}
            </a>
            {"、"}
            <a
              data-s-ziweileapmonthbasis=""
              href={review.value.source.periodUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {"运限 API"}
            </a>
            {
              "。网页为接口说明，下列方法定位与文件身份对应本次本地安装的固定实现；软件依据与文献依据分别保留。"
            }
          </p>
          <ul data-s-ziweileapmonthbasis="">
            <For each={review.value.source.files}>
              {(s) => (
                <li data-s-ziweileapmonthbasis="">
                  {s.role}
                  {"："}
                  {s.file}
                  {" · "}
                  {s.method}
                  <small data-s-ziweileapmonthbasis="">
                    {"文件 SHA-256："}
                    {s.sha256}
                  </small>
                </li>
              )}
            </For>
          </ul>
        </details>
      </details>
    </>
  );
}
