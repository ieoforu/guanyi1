import {
  selectValue,
  cell,
  draft as mutableCell,
  derived,
  onMount,
  onCleanup,
  classes,
  makeEmitter,
  nodeRef,
} from "../state";
import "./privateDesk.css";
import { Group } from "../ui";
import { For, Show, merge } from "solid-js";
import { Portal } from "@solidjs/web";

import {
  startAuthentication,
  startRegistration,
} from "@simplewebauthn/browser";
import { X, KeyRound, ArrowLeft, Copy } from "../icons";
import { liangTopics, lifeStages } from "../ziweiReadingPreferences.js";
import NavSigil from "./NavSigil.tsx";
import { account, api, setUser } from "../privateAccess.js";
export default function PrivateDesk(incoming: any = {}) {
  const props = merge({ initialRegistration: false }, incoming);
  const emit = makeEmitter(props);
  const school = cell("观易综合"),
    focus = cell("随提问"),
    stage = cell("不指定");
  const hasFlight = (facts) =>
    facts?.includes("【梁氏飞星参考 · 张世贤教学表 v2 · 本命宫干】");
  const pure = derived(() => school.value === "梁氏飞星参考");
  const requestChart = derived(() => {
    if (!props.chart || !hasFlight(props.chart.facts)) return props.chart;
    const chosen =
      pure.value && focus.value === "随提问" ? "全盘" : focus.value;
    const base =
      school.value === "中州参考"
        ? props.chart.facts.split("\n【梁氏飞星参考")[0]
        : props.chart.facts;
    const modeLine = school.value + "｜" + chosen + "｜" + stage.value;
    const suffix =
      school.value === "观易综合" && chosen === "随提问"
        ? ""
        : " · " + school.value + " · " + chosen;
    return {
      title: (pure.value ? "本命" : props.chart.title) + suffix,
      facts: base + "\n【解读选择】" + modeLine,
    };
  });
  const dialog = cell(),
    mode = cell(props.chart ? "ask" : "desk"),
    busy = cell(false),
    error = cell("");
  const inviteUrl = new URL("/invite.html", location.origin).href;
  const registering = cell(props.initialRegistration),
    code = cell(""),
    invite = cell(""),
    name = cell(""),
    members = cell([]),
    history = cell([]);
  const editing = cell(false),
    title = cell("");
  const question = cell(""),
    current = mutableCell(null),
    stream = cell(""),
    excerpt = cell(""),
    link = cell(""),
    copied = cell(false);
  const showCareer = derived(() => {
    const facts =
      mode.value === "ask" ? requestChart.value?.facts : current.value?.facts;
    const selected = facts?.split("【解读选择】")[1]?.split("｜")[1];
    return (
      hasFlight(facts) &&
      ["随提问", "全盘", "事业与职业", "财富与收入"].includes(
        selected || "随提问",
      )
    );
  });
  const profile = derived(() => account.value?.user);
  const budget = derived(() => account.value?.budget);
  const labels = {
    desk: "私人工作台",
    ask: "AI 深度解盘",
    read: "解盘档案",
    share: "只读分享",
    admin: "成员管理",
  };
  const fmt = (t) => new Date(t * 1000).toLocaleDateString("zh-CN");
  const money = (n) => "¥" + (n / 1e6).toFixed(3);
  const controller = new AbortController();
  const call = (path, data = undefined, stream = false) =>
    api(path, data, stream, controller.signal);
  function go(view) {
    mode.value = view;
    editing.value = false;
    error.value = "";
    invite.value = "";
    link.value = "";
    copied.value = false;
    dialog.value.scrollTop = 0;
  }
  function close() {
    dialog.value.close();
  }
  function memberChanged() {
    try {
      localStorage.setItem("guanyi.account-change", String(Date.now()));
    } catch {}
  }
  onCleanup(() => controller.abort());
  async function run(task) {
    if (busy.value) return;
    busy.value = true;
    error.value = "";
    try {
      await task();
    } catch (e) {
      if (e.name === "NotAllowedError" || e.name === "AbortError")
        error.value = "已取消或验证超时，可以再试一次。";
      else if (e.name === "InvalidStateError")
        error.value = "此设备已有通行密钥，请直接登录。";
      else if (e.name === "TypeError")
        error.value = "服务连接失败，请稍后重试。";
      else error.value = e.message || "操作失败，请重试。";
    } finally {
      busy.value = false;
    }
  }
  async function desk() {
    go("desk");
    current.value = null;
    stream.value = "";
    question.value = "";
    members.value = [];
    history.value = [];
    setUser(await call("me"));
    history.value = await call("readings");
  }
  async function authenticate() {
    if (!window.isSecureContext || !window.PublicKeyCredential)
      throw Error("请用支持通行密钥的系统浏览器打开 HTTPS 站点。");
    const register = registering.value;
    const options = await call("auth/start", {
      code: register ? code.value.trim() : "",
    });
    const credential = await (
      register ? startRegistration : startAuthentication
    )({
      optionsJSON: options.publicKey,
    });
    await call("auth/finish", credential);
    memberChanged();
    code.value = "";
    registering.value = false;
    await desk();
  }
  async function logout() {
    await call("logout", {});
    setUser(null);
    memberChanged();
    close();
  }
  async function admin() {
    members.value = await call("admin/users");
    go("admin");
  }
  async function issue() {
    const data = await call("admin/invite", {
      name: name.value,
    });
    name.value = "";
    invite.value = data.code;
    copied.value = false;
    members.value = await call("admin/users");
  }
  async function disable(m) {
    if (
      !confirm("停用「" + m.name + "」？登录、邀请码和所有分享链接将立即失效。")
    )
      return;
    await call("admin/disable", {
      id: m.id,
    });
    await admin();
  }
  async function copy(str) {
    try {
      await navigator.clipboard.writeText(str);
      copied.value = true;
    } catch {
      error.value = "请选中上方内容，手动复制。";
    }
  }
  async function read(id) {
    current.value = await call("readings/" + id);
    stream.value = "";
    question.value = "";
    go("read");
  }
  async function rename() {
    await call("readings/" + current.value.id + "/title", {
      title: title.value,
    });
    current.value.title = title.value.trim();
    editing.value = false;
  }
  async function remove() {
    if (!confirm("永久删除本次解盘和追问？分享链接也将失效。")) return;
    await call("readings/" + current.value.id + "/remove", {});
    await desk();
  }
  function editShare() {
    excerpt.value = current.value.conversation.at(-1).content;
    go("share");
  }
  async function share(revoke) {
    const res = await call("readings/" + current.value.id + "/share", {
      revoke,
      text: revoke ? "" : excerpt.value,
    });
    current.value.until = res.until;
    current.value.excerpt = revoke ? "" : excerpt.value;
    if (revoke) {
      go("read");
      return;
    }
    link.value = location.origin + "/#/s/" + res.token;
    copied.value = false;
  }
  async function ask() {
    const q = question.value.trim();
    if (
      mode.value === "ask" &&
      new TextEncoder().encode(requestChart.value.facts).length > 18000
    )
      throw new Error("摘要超过上限，请缩小查询范围后再试。");
    const payload =
      mode.value === "ask"
        ? {
            ...requestChart.value,
            question:
              q || "请按所选范围解读，说明主要依据、制约条件和实际生活情景。",
          }
        : {
            id: current.value.id,
            question: q,
          };
    stream.value = "";
    const body = await call("readings", payload, true);
    const reader = body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = "",
      id = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += value;
      const parts = buffer.split("\n\n");
      buffer = parts.pop();
      for (const part of parts) {
        if (!part.startsWith("data: ")) continue;
        const frame = JSON.parse(part.slice(6));
        if (frame.error) {
          stream.value = "";
          throw Error(frame.error);
        }
        if (frame.delta) stream.value += frame.delta;
        if (frame.id) id = frame.id;
      }
    }
    if (!id) throw Error("连接中断，请在工作台查看是否已保存。");
    await read(id);
  }
  onMount(() => {
    dialog.value.showModal();
    if (account.value)
      run(() => (props.chart ? call("me").then(setUser) : desk()));
  });

  return (
    <>
      <Portal>
        <dialog
          data-s-privatedesk=""
          ref={nodeRef(dialog)}
          data-lenis-prevent=""
          aria-labelledby="desk-title"
          class="gy-desk"
          onClose={() => {
            emit("close");
          }}
        >
          <div data-s-privatedesk="" class="gy-head">
            <Show
              when={profile.value && mode.value !== "desk"}
              fallback={
                <span data-s-privatedesk="" class="gy-overline">
                  {"观 易　 /　私 人 空 间"}
                </span>
              }
            >
              <button
                data-s-privatedesk=""
                type="button"
                disabled={busy.value}
                aria-label="返回"
                class="gy-icon"
                onClick={() => {
                  mode.value === "share" ? go("read") : run(desk);
                }}
              >
                <ArrowLeft scope={{ "data-s-privatedesk": "" }} size={19} />
              </button>
            </Show>
            <button
              data-s-privatedesk=""
              type="button"
              aria-label="关闭工作台"
              class="gy-icon"
              onClick={close}
            >
              <X scope={{ "data-s-privatedesk": "" }} size={19} />
            </button>
          </div>
          <Show
            when={!profile.value}
            fallback={
              <Group>
                <h2 data-s-privatedesk="" id="desk-title">
                  {labels[mode.value]}
                </h2>
                <fieldset data-s-privatedesk="" disabled={busy.value}>
                  <Show when={mode.value === "desk"}>
                    <Group>
                      <div data-s-privatedesk="" class="gy-row">
                        <b data-s-privatedesk="">{profile.value.name}</b>
                        <button
                          data-s-privatedesk=""
                          onClick={() => {
                            run(logout);
                          }}
                        >
                          {"退出登录"}
                        </button>
                      </div>
                      <Show when={budget.value}>
                        <div data-s-privatedesk="" class="gy-block">
                          <small data-s-privatedesk="">
                            {"全站估算用量 · 含预扣"}
                          </small>
                          <p data-s-privatedesk="">
                            {" 今日 "}
                            {money(budget.value.today)}
                            {" / "}
                            {money(budget.value.dayLimit)}
                            <br data-s-privatedesk="" />
                            {"累计 "}
                            {money(budget.value.total)}
                            {" / "}
                            {money(budget.value.limit)}
                          </p>
                          <button
                            data-s-privatedesk=""
                            onClick={() => {
                              run(admin);
                            }}
                          >
                            {"成员管理"}
                          </button>
                        </div>
                      </Show>
                      <h3 data-s-privatedesk="">{"我的解盘"}</h3>
                      <Show
                        when={!account.value.ai}
                        fallback={
                          <p data-s-privatedesk="">
                            {
                              "打开紫微斗数，在本命、大限或流年解读上方选择「AI 深度解盘」。"
                            }
                          </p>
                        }
                      >
                        <p data-s-privatedesk="">
                          {"尚未启用 DeepSeek。你可以继续使用公开排盘。"}
                        </p>
                      </Show>
                      <For each={history.value}>
                        {(item) => (
                          <button
                            data-s-privatedesk=""
                            class="gy-row gy-item"
                            onClick={() => {
                              run(() => read(item.id));
                            }}
                          >
                            <span data-s-privatedesk="">{item.title}</span>
                            <small data-s-privatedesk="">
                              {item.until > Date.now() / 1000
                                ? "分享中 · "
                                : ""}
                              {fmt(item.created)}
                              {" ↗"}
                            </small>
                          </button>
                        )}
                      </For>
                      <Show when={!history.value.length}>
                        <p data-s-privatedesk="">
                          <small data-s-privatedesk="">
                            {"还没有保存的 AI 解读。"}
                          </small>
                        </p>
                      </Show>
                    </Group>
                  </Show>
                  <Show when={mode.value === "admin"}>
                    <Group>
                      <form
                        data-s-privatedesk=""
                        class="gy-block"
                        onSubmit={($event) => {
                          $event.preventDefault();
                          {
                            run(issue);
                          }
                        }}
                      >
                        <label data-s-privatedesk="">
                          {"邀请一位成员"}
                          <input
                            data-s-privatedesk=""
                            value={name.value}
                            maxlength="24"
                            required={true}
                            placeholder="称呼，仅用于识别成员"
                            onInput={($event) => {
                              name.value = $event.currentTarget.value;
                            }}
                          />
                        </label>
                        <button
                          data-s-privatedesk=""
                          disabled={!name.value.trim()}
                          class="gy-gold"
                        >
                          {"生成一次性邀请码"}
                        </button>
                        <Show when={invite.value}>
                          <Group>
                            <p data-s-privatedesk="">
                              {
                                "请把下方网址和邀请码私发给朋友。邀请码 15 分钟内有效，离开本页后不再显示。"
                              }
                            </p>
                            <p data-s-privatedesk="">{inviteUrl}</p>
                            <code data-s-privatedesk="">{invite.value}</code>
                            <button
                              data-s-privatedesk=""
                              type="button"
                              onClick={() => {
                                copy(invite.value);
                              }}
                            >
                              <Copy
                                scope={{ "data-s-privatedesk": "" }}
                                size={14}
                              />
                              {copied.value ? "已复制" : "复制邀请码"}
                            </button>
                          </Group>
                        </Show>
                      </form>
                      <For each={members.value}>
                        {(m) => (
                          <div data-s-privatedesk="" class="gy-row gy-item">
                            <span data-s-privatedesk="">
                              {m.name}
                              {" · "}
                              {m.state}
                            </span>
                            <Show when={["待激活", "已激活"].includes(m.state)}>
                              <button
                                data-s-privatedesk=""
                                onClick={() => {
                                  run(() => disable(m));
                                }}
                              >
                                {" 停用 "}
                              </button>
                            </Show>
                          </div>
                        )}
                      </For>
                    </Group>
                  </Show>
                  <Show when={mode.value === "ask" || mode.value === "read"}>
                    <Group>
                      <h3 data-s-privatedesk="">
                        {mode.value === "ask"
                          ? requestChart.value.title
                          : current.value.title}
                      </h3>
                      <Show when={mode.value === "read"}>
                        <Group>
                          <Show
                            when={!editing.value}
                            fallback={
                              <form
                                data-s-privatedesk=""
                                onSubmit={($event) => {
                                  $event.preventDefault();
                                  {
                                    run(rename);
                                  }
                                }}
                              >
                                <label data-s-privatedesk="">
                                  {"档案名称 · 仅自己可见"}
                                  <input
                                    data-s-privatedesk=""
                                    value={title.value}
                                    maxlength="48"
                                    required={true}
                                    onInput={($event) => {
                                      title.value = $event.currentTarget.value;
                                    }}
                                  />
                                </label>
                                <button
                                  data-s-privatedesk=""
                                  disabled={!title.value.trim()}
                                >
                                  {"保存名称"}
                                </button>
                              </form>
                            }
                          >
                            <button
                              data-s-privatedesk=""
                              onClick={() => {
                                title.value = current.value.title;
                                editing.value = true;
                              }}
                            >
                              {" 修改档案名称 "}
                            </button>
                          </Show>
                        </Group>
                      </Show>
                      <Show
                        when={
                          mode.value === "ask" && hasFlight(props.chart.facts)
                        }
                      >
                        <Group>
                          <div data-s-privatedesk="" class="gy-choices">
                            <label data-s-privatedesk="">
                              {"解盘方式 "}
                              <select
                                data-s-privatedesk=""
                                ref={selectValue(() => school.value)}
                                disabled={busy.value}
                                onChange={($event) => {
                                  school.value = $event.currentTarget.value;
                                  {
                                    focus.value = pure.value
                                      ? "全盘"
                                      : "随提问";
                                  }
                                }}
                              >
                                <option data-s-privatedesk="">
                                  {"观易综合"}
                                </option>
                                <option data-s-privatedesk="">
                                  {"中州参考"}
                                </option>
                                <option data-s-privatedesk="">
                                  {"梁氏飞星参考"}
                                </option>
                              </select>
                            </label>
                            <label data-s-privatedesk="">
                              {"专题 "}
                              <select
                                data-s-privatedesk=""
                                ref={selectValue(() => focus.value)}
                                disabled={busy.value}
                                onChange={($event) => {
                                  focus.value = $event.currentTarget.value;
                                }}
                              >
                                <Show when={!pure.value}>
                                  <option data-s-privatedesk="">
                                    {"随提问"}
                                  </option>
                                </Show>
                                <option data-s-privatedesk="">{"全盘"}</option>
                                <For each={liangTopics}>
                                  {(t) => (
                                    <option data-s-privatedesk="">
                                      {t.name}
                                    </option>
                                  )}
                                </For>
                              </select>
                            </label>
                            <label data-s-privatedesk="">
                              {"举例情境 "}
                              <select
                                data-s-privatedesk=""
                                ref={selectValue(() => stage.value)}
                                disabled={busy.value}
                                onChange={($event) => {
                                  stage.value = $event.currentTarget.value;
                                }}
                              >
                                <For each={Object.keys(lifeStages)}>
                                  {(s) => (
                                    <option data-s-privatedesk="">{s}</option>
                                  )}
                                </For>
                              </select>
                            </label>
                          </div>
                          <Show
                            when={pure.value}
                            fallback={
                              <Show
                                when={school.value === "中州参考"}
                                fallback={
                                  <small data-s-privatedesk="">
                                    {
                                      "随提问时仅在职责与报酬问题补充飞星。选全盘或专题可作交叉对照。"
                                    }
                                  </small>
                                }
                              >
                                <small data-s-privatedesk="">
                                  {
                                    "使用现行盘的星系、三方四正与格局，不加入飞星参考。"
                                  }
                                </small>
                              </Show>
                            }
                          >
                            <small data-s-privatedesk="">
                              {
                                "仅用本命宫干参考，沿当前盘安星，按张世贤教学表取证。原著安法待核，暂不推应期。"
                              }
                            </small>
                          </Show>
                        </Group>
                      </Show>
                      <details data-s-privatedesk="">
                        <summary data-s-privatedesk="">
                          {"查看命盘摘要"}
                        </summary>
                        <p data-s-privatedesk="" class="gy-text">
                          {mode.value === "ask"
                            ? requestChart.value.facts
                            : current.value.facts}
                        </p>
                      </details>
                      <Show when={mode.value === "read"}>
                        <Group>
                          <For each={current.value.conversation}>
                            {(msg, i) => (
                              <article
                                data-s-privatedesk=""
                                class={classes({
                                  "gy-block": msg.role === "user",
                                })}
                              >
                                <small data-s-privatedesk="">
                                  {msg.role === "user"
                                    ? "我的问题"
                                    : "观易 · DeepSeek"}
                                </small>
                                <p data-s-privatedesk="" class="gy-text">
                                  {msg.content}
                                </p>
                              </article>
                            )}
                          </For>
                          <div data-s-privatedesk="" class="gy-row">
                            <button data-s-privatedesk="" onClick={editShare}>
                              {"分享最近一条解读"}
                            </button>
                            <button
                              data-s-privatedesk=""
                              onClick={() => {
                                run(remove);
                              }}
                            >
                              {"删除档案"}
                            </button>
                          </div>
                          <Show when={current.value.until > Date.now() / 1000}>
                            <button
                              data-s-privatedesk=""
                              onClick={() => {
                                run(() => share(true));
                              }}
                            >
                              {" 撤销分享 · "}
                              {fmt(current.value.until)}
                              {" 到期 "}
                            </button>
                          </Show>
                        </Group>
                      </Show>
                      <Show when={stream.value}>
                        <p data-s-privatedesk="" class="gy-text">
                          {stream.value}
                        </p>
                      </Show>
                      <Show
                        when={account.value.ai}
                        fallback={
                          <p data-s-privatedesk="">{"AI 服务尚未启用。"}</p>
                        }
                      >
                        <form
                          data-s-privatedesk=""
                          onSubmit={($event) => {
                            $event.preventDefault();
                            {
                              run(ask);
                            }
                          }}
                        >
                          <Show when={showCareer.value}>
                            <div data-s-privatedesk="" class="gy-row">
                              <button
                                data-s-privatedesk=""
                                type="button"
                                onClick={() => {
                                  question.value =
                                    "升职后，哪些变化说明我有了实际决策权？";
                                }}
                              >
                                {"看岗位职责"}
                              </button>
                              <button
                                data-s-privatedesk=""
                                type="button"
                                onClick={() => {
                                  question.value =
                                    "岗位调整后，怎样判断加薪能否兑现？";
                                }}
                              >
                                {"看薪酬兑现"}
                              </button>
                            </div>
                          </Show>
                          <textarea
                            data-s-privatedesk=""
                            value={question.value}
                            aria-label="问题"
                            rows="3"
                            required={mode.value === "read"}
                            maxlength="500"
                            placeholder={
                              mode.value === "ask"
                                ? "想了解什么？留空将按所选范围解读。"
                                : "继续追问这份命盘…"
                            }
                            onInput={($event) => {
                              question.value = $event.currentTarget.value;
                            }}
                          />
                          <p data-s-privatedesk="">
                            <small data-s-privatedesk="">
                              {
                                "发送后，服务端按所选方式整理依据，将相关资料、问题和对话交给 DeepSeek 并保存到私人档案。请勿填写姓名、联系方式等隐私。AI 解读可能有误，仅供参考。"
                              }
                            </small>
                          </p>
                          <button
                            data-s-privatedesk=""
                            disabled={
                              mode.value === "read" && !question.value.trim()
                            }
                            class="gy-gold"
                          >
                            {busy.value
                              ? "正在处理…"
                              : mode.value === "ask"
                                ? "同意并生成解读"
                                : "发送追问"}
                          </button>
                        </form>
                      </Show>
                    </Group>
                  </Show>
                  <Show when={mode.value === "share"}>
                    <Group>
                      <p data-s-privatedesk="">
                        {
                          " 只分享下方文字。请先删去隐私，持有链接的人可阅读及转发。链接 7 天有效，重新生成会使旧链接失效。 "
                        }
                      </p>
                      <textarea
                        data-s-privatedesk=""
                        value={excerpt.value}
                        rows="10"
                        maxlength="10000"
                        aria-label="分享正文"
                        readonly={!!link.value}
                        onInput={($event) => {
                          excerpt.value = $event.currentTarget.value;
                        }}
                      />
                      <Show
                        when={link.value}
                        fallback={
                          <button
                            data-s-privatedesk=""
                            disabled={!excerpt.value.trim()}
                            class="gy-gold"
                            onClick={() => {
                              run(() => share(false));
                            }}
                          >
                            {" 确认文字并生成链接 "}
                          </button>
                        }
                      >
                        <Group>
                          <code data-s-privatedesk="">{link.value}</code>
                          <button
                            data-s-privatedesk=""
                            onClick={() => {
                              copy(link.value);
                            }}
                          >
                            {copied.value ? "已复制" : "复制只读链接"}
                          </button>
                        </Group>
                      </Show>
                    </Group>
                  </Show>
                </fieldset>
              </Group>
            }
          >
            <div data-s-privatedesk="" class="gy-lock">
              <div data-s-privatedesk="" class="gy-seal">
                <NavSigil kind="home" />
              </div>
              <h2 data-s-privatedesk="" id="desk-title">
                {registering.value ? "激活通行密钥" : "解锁观易"}
              </h2>
              <p data-s-privatedesk="">
                {registering.value
                  ? "请用 Safari 或 Chrome 打开，粘贴朋友发来的一次性邀请码。"
                  : "使用面容、指纹或设备密码验证身份。"}
              </p>
              <form
                data-s-privatedesk=""
                onSubmit={($event) => {
                  $event.preventDefault();
                  {
                    run(authenticate);
                  }
                }}
              >
                <Show when={registering.value}>
                  <input
                    data-s-privatedesk=""
                    value={code.value}
                    aria-label="一次性邀请码"
                    placeholder="粘贴一次性邀请码"
                    autocapitalize="none"
                    spellcheck={false}
                    autocomplete="off"
                    disabled={busy.value}
                    required={true}
                    onInput={($event) => {
                      code.value = $event.currentTarget.value;
                    }}
                  />
                </Show>
                <button
                  data-s-privatedesk=""
                  disabled={
                    busy.value || (registering.value && !code.value.trim())
                  }
                  class="gy-gold"
                >
                  <KeyRound scope={{ "data-s-privatedesk": "" }} size={16} />
                  {busy.value
                    ? "正在验证…"
                    : registering.value
                      ? "创建通行密钥"
                      : "使用通行密钥"}
                </button>
              </form>
              <button
                data-s-privatedesk=""
                disabled={busy.value}
                class="gy-quiet"
                onClick={() => {
                  registering.value = !registering.value;
                  error.value = "";
                  code.value = "";
                }}
              >
                {registering.value
                  ? "已有密钥，直接登录"
                  : "首次使用 · 输入邀请码"}
              </button>
            </div>
          </Show>
          <Show when={error.value}>
            <p data-s-privatedesk="" role="alert" class="gy-error">
              {error.value}
            </p>
          </Show>
        </dialog>
      </Portal>
    </>
  );
}
