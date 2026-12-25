import { sx } from "./ZiweiMigrationOriginContext.stylex";
import { Show } from "solid-js";
import { makeEmitter } from "../state";
import ZiweiCitationLink from "./ZiweiCitationLink.tsx";
import "./ZiweiMigrationOriginContext.css";
export default function ZiweiMigrationOriginContext(incoming: any = {}) {
  const props = incoming;
  const emit = makeEmitter(props);

  return (
    <>
      <Show when={props.context}>
        <section
          data-s-ziweimigrationorigincontext=""
          data-origin-context=""
          tabindex="-1"
          aria-label="本次原位核对"
          class={"zmoc " + sx.zmoc}
        >
          <h4 data-s-ziweimigrationorigincontext="">
            {"正在核对："}
            {props.context.star}
          </h4>
          <p data-s-ziweimigrationorigincontext="">
            {"原位：本命"}
            {props.context.palaceName}
            {"（"}
            {props.context.ganzhi}
            {"） · "}
            {props.context.category}
            {"。"}
          </p>
          <dl data-s-ziweimigrationorigincontext="">
            <dt data-s-ziweimigrationorigincontext="">{"从哪一组观察进入"}</dt>
            <dd data-s-ziweimigrationorigincontext="">
              {props.context.frameLabel}
              {" · 查询日 "}
              {props.context.date}
            </dd>
            <dt data-s-ziweimigrationorigincontext="">{"入口中的四化身份"}</dt>
            <dd data-s-ziweimigrationorigincontext="">
              {props.context.sourceScopeLabel}
              {props.context.transformationGanzhi}
              {" · "}
              {props.context.star}
              {"化"}
              {props.context.kind}
              {" · "}
              {props.context.tableLabel}
            </dd>
            <dt data-s-ziweimigrationorigincontext="">
              {"当前本命清单的标记"}
            </dt>
            <Show
              when={props.context.natalStatus === "listed"}
              fallback={
                <Show
                  when={props.context.natalStatus === "unlisted"}
                  fallback={
                    <dd data-s-ziweimigrationorigincontext="">
                      {"本星生年四化标记待核"}
                    </dd>
                  }
                >
                  <dd data-s-ziweimigrationorigincontext="">
                    {props.context.star}
                    {"未列生年四化"}
                  </dd>
                </Show>
              }
            >
              <dd data-s-ziweimigrationorigincontext="">
                {props.context.star}
                {"生年化"}
                {props.context.natalMutagen}
              </dd>
            </Show>
          </dl>
          <p data-s-ziweimigrationorigincontext="" class="zmoc-note">
            {
              "入口四化与本命标记分别核对。查看原位不更换所采用的表，也不把大限、流年或参照表的四化写成本命标记。"
            }
          </p>
          <p data-s-ziweimigrationorigincontext="" class="zmoc-note">
            {"入口依据："}
            <ZiweiCitationLink source={props.context.transformationSource} />
            <Show when={props.context.transformationSource.locator}>
              <span data-s-ziweimigrationorigincontext="">
                {" · "}
                {props.context.transformationSource.locator}
              </span>
            </Show>
          </p>
          <button
            data-s-ziweimigrationorigincontext=""
            type="button"
            onClick={() => {
              emit("locate-star");
            }}
          >
            {"查看"}
            {props.context.star}
            {"的象意依据与本命状态"}
          </button>
        </section>
      </Show>
    </>
  );
}
