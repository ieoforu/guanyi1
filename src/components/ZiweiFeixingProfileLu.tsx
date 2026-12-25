import { sx } from "./ZiweiFeixingProfileLu.stylex";
import { Group } from "../ui";
import { For, Show } from "solid-js";
import { derived } from "../state";
import { reviewFeixingProfileLu } from "../ziweiFeixingProfileLu.js";
import "./ZiweiFeixingProfileLu.css";
export default function ZiweiFeixingProfileLu(incoming: any = {}) {
  const props = incoming;
  const r = derived(() => reviewFeixingProfileLu(props.graph, props.profileId));
  const route = (e) =>
    `${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`;
  const roles = (e) =>
    e.from === "生年"
      ? "生年来源"
      : r.value.palaces.find((p) => p.name === e.from)?.roles.join("／") ||
        "范围外来源";

  return (
    <>
      <details
        data-s-ziweifeixingprofilelu=""
        class={["zf-profile-lu", sx.zfProfileLu]}
      >
        <summary data-s-ziweifeixingprofilelu="">
          {"按主题体用，分开核对禄与搭桥"}
        </summary>
        <Show
          when={r.value.status === "held"}
          fallback={
            <Group>
              <p data-s-ziweifeixingprofilelu="">
                {r.value.profile.profile.description}
              </p>
              <p data-s-ziweifeixingprofilelu="">
                {"本次体宫："}
                {r.value.profile.profile.body}
                {"。主用宫："}
                {r.value.profile.profile.uses.join("、")}
                {"。"}
              </p>
              <details data-s-ziweifeixingprofilelu="">
                <summary data-s-ziweifeixingprofilelu="">
                  {"论禄搭桥宫与主用宫的区别"}
                </summary>
                <ul
                  data-s-ziweifeixingprofilelu=""
                  class={["zf-profile-palaces", sx.zfProfilePalaces]}
                >
                  <For each={r.value.palaces}>
                    {(p) => (
                      <li data-s-ziweifeixingprofilelu="">
                        {p.name}
                        {"（"}
                        {p.stem}
                        {p.branch}
                        {"）："}
                        {p.roles.join("／")}
                        {"。"}
                      </li>
                    )}
                  </For>
                </ul>
                <Show when={props.profileId === "career-achievement"}>
                  <p data-s-ziweifeixingprofilelu="">
                    {
                      "原文事业搭桥名单含兄弟，与体宫重叠时保留两种角色；不另造一座宫，不把搭桥名单升级为全部主用宫。"
                    }
                  </p>
                </Show>
              </details>
              <Show when={r.value.natal.status !== "ready"}>
                <p data-s-ziweifeixingprofilelu="" role="status">
                  {r.value.natal.reason}
                </p>
              </Show>
              <For each={r.value.paths}>
                {(p) => (
                  <article data-s-ziweifeixingprofilelu="">
                    <h5 data-s-ziweifeixingprofilelu="">
                      {p.role}
                      {" · "}
                      {p.from}
                    </h5>
                    <p data-s-ziweifeixingprofilelu="">
                      {route(p.trace.initial)}
                      {"。"}
                    </p>
                    <details data-s-ziweifeixingprofilelu="">
                      <summary data-s-ziweifeixingprofilelu="">
                        {"展开这一主起点的范围内运输"}
                      </summary>
                      <For each={p.trace.initialPowers}>
                        {(e) => (
                          <p data-s-ziweifeixingprofilelu="">
                            {"起点同曜权："}
                            {route(e)}
                            {"。"}
                          </p>
                        )}
                      </For>
                      <For each={p.trace.steps}>
                        {(s, i) => (
                          <section data-s-ziweifeixingprofilelu="">
                            <p data-s-ziweifeixingprofilelu="">
                              {"第"}
                              {i() + 1}
                              {"步运输："}
                              {route(s.edge)}
                              {"。"}
                            </p>
                            <For each={s.donors}>
                              {(d) => (
                                <p data-s-ziweifeixingprofilelu="">
                                  {"同曜禄 · "}
                                  {roles(d.edge)}
                                  {"："}
                                  {route(d.edge)}
                                  {"。"}
                                  {d.reused ? "此前已见，保留原来源身份。" : ""}
                                </p>
                              )}
                            </For>
                            <For each={s.powers}>
                              {(e) => (
                                <p data-s-ziweifeixingprofilelu="">
                                  {"禄带同曜权："}
                                  {route(e)}
                                  {"。"}
                                </p>
                              )}
                            </For>
                            <For each={s.outsideLu}>
                              {(e) => (
                                <p data-s-ziweifeixingprofilelu="">
                                  {"范围外同曜禄，未借其延长路径："}
                                  {route(e)}
                                  {"。"}
                                </p>
                              )}
                            </For>
                            <Show when={s.excludedLu.length}>
                              <details data-s-ziweifeixingprofilelu="">
                                <summary data-s-ziweifeixingprofilelu="">
                                  {"同宫异曜禄为何未纳入"}
                                </summary>
                                <For each={s.excludedLu}>
                                  {(e) => (
                                    <p data-s-ziweifeixingprofilelu="">
                                      {route(e)}
                                      {"。承接星曜不同，不能替代本步的"}
                                      {s.edge.star}
                                      {"同曜条件。"}
                                    </p>
                                  )}
                                </For>
                              </details>
                            </Show>
                          </section>
                        )}
                      </For>
                      <p data-s-ziweifeixingprofilelu="">{p.trace.reason}</p>
                    </details>
                  </article>
                )}
              </For>
              <details data-s-ziweifeixingprofilelu="">
                <summary data-s-ziweifeixingprofilelu="">
                  {"主用宫与体宫的单独同曜承接"}
                </summary>
                <For each={r.value.contacts}>
                  {(c) => (
                    <article data-s-ziweifeixingprofilelu="">
                      <p data-s-ziweifeixingprofilelu="">
                        {c.from}
                        {"："}
                        {c.entries.length ? "已列出本项位置" : "本范围未列出"}
                        {"。"}
                      </p>
                      <For each={c.entries}>
                        {(e, i) => (
                          <p data-s-ziweifeixingprofilelu="">{e.text}</p>
                        )}
                      </For>
                      <Show when={c.state === "held"}>
                        <p data-s-ziweifeixingprofilelu="">
                          {"生年资料不足，完整范围仍待核。"}
                        </p>
                      </Show>
                    </article>
                  )}
                </For>
              </details>
              <p data-s-ziweifeixingprofilelu="" class="zf-note">
                {r.value.boundary}
              </p>
              <p data-s-ziweifeixingprofilelu="" class="zf-note">
                {"选宫依据："}
                <a
                  data-s-ziweifeixingprofilelu=""
                  href={r.value.profile.profile.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {r.value.profile.profile.source.title}
                </a>
                {" · "}
                {r.value.profile.profile.source.locator}
                {"。运输依据："}
                <a
                  data-s-ziweifeixingprofilelu=""
                  href={r.value.paths[0].trace.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {r.value.paths[0].trace.source.title}
                </a>
                {"。"}
              </p>
            </Group>
          }
        >
          <p data-s-ziweifeixingprofilelu="" role="status">
            {r.value.reason}
          </p>
        </Show>
      </details>
    </>
  );
}
