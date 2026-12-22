<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { X, KeyRound, ArrowLeft, Copy } from 'lucide-vue-next';
import { liangTopics, lifeStages } from '../ziweiReadingPreferences.js';
import NavSigil from './NavSigil.vue';
import { account, api, setUser } from '../privateAccess.js';

const props = defineProps({ chart: Object, initialRegistration: Boolean });
const school = ref('观易综合'), focus = ref('随提问'), stage = ref('不指定');
const hasFlight = facts => facts?.includes('【梁氏飞星参考 · 张世贤教学表 v2 · 本命宫干】');
const pure = computed(()=>school.value==='梁氏飞星参考');
const requestChart = computed(()=>{
  if (!props.chart || !hasFlight(props.chart.facts)) return props.chart;
  const chosen = pure.value && focus.value==='随提问' ? '全盘' : focus.value;
  const base = school.value==='中州参考' ? props.chart.facts.split('\n【梁氏飞星参考')[0] : props.chart.facts;
  const modeLine = school.value+'｜'+chosen+'｜'+stage.value;
  const suffix = school.value==='观易综合' && chosen==='随提问' ? '' : ' · '+school.value+' · '+chosen;
  return { title: (pure.value?'本命':props.chart.title)+suffix, facts: base+'\n【解读选择】'+modeLine };
});
const showCareer = computed(()=>{
  const facts=mode.value==='ask'?requestChart.value?.facts:current.value?.facts;
  const selected=facts?.split('【解读选择】')[1]?.split('｜')[1];
  return hasFlight(facts) && ['随提问','全盘','事业与职业','财富与收入'].includes(selected||'随提问');
});
const emit = defineEmits(['close']);
const dialog = ref(),
  mode = ref(props.chart ? 'ask' : 'desk'),
  busy = ref(false),
  error = ref('');
const inviteUrl = new URL('/invite.html', location.origin).href;
const registering = ref(props.initialRegistration),
  code = ref(''),
  invite = ref(''),
  name = ref(''),
  members = ref([]),
  history = ref([]);
const editing = ref(false),
  title = ref('');
const question = ref(''),
  current = ref(null),
  stream = ref(''),
  excerpt = ref(''),
  link = ref(''),
  copied = ref(false);
const profile = computed(() => account.value?.user);
const budget = computed(() => account.value?.budget);
const labels = {
  desk: '私人工作台',
  ask: 'AI 深度解盘',
  read: '解盘档案',
  share: '只读分享',
  admin: '成员管理',
};
const fmt = (t) => new Date(t * 1000).toLocaleDateString('zh-CN');
const money = (n) => '¥' + (n / 1e6).toFixed(3);
const controller = new AbortController();
const call = (path, data, stream) => api(path, data, stream, controller.signal);
function go(view) {
  mode.value = view;
  editing.value = false;
  error.value = '';
  invite.value = '';
  link.value = '';
  copied.value = false;
  dialog.value.scrollTop = 0;
}
function close() {
  dialog.value.close();
}
function memberChanged() {
  try {
    localStorage.setItem('guanyi.account-change', String(Date.now()));
  } catch {}
}
onBeforeUnmount(() => controller.abort());
async function run(task) {
  if (busy.value) return;
  busy.value = true;
  error.value = '';
  try {
    await task();
  } catch (e) {
    if (e.name === 'NotAllowedError' || e.name === 'AbortError')
      error.value = '已取消或验证超时，可以再试一次。';
    else if (e.name === 'InvalidStateError') error.value = '此设备已有通行密钥，请直接登录。';
    else if (e.name === 'TypeError') error.value = '服务连接失败，请稍后重试。';
    else error.value = e.message || '操作失败，请重试。';
  } finally {
    busy.value = false;
  }
}
async function desk() {
  go('desk');
  current.value = null;
  stream.value = '';
  question.value = '';
  members.value = [];
  history.value = [];
  setUser(await call('me'));
  history.value = await call('readings');
}
async function authenticate() {
  if (!window.isSecureContext || !window.PublicKeyCredential)
    throw Error('请用支持通行密钥的系统浏览器打开 HTTPS 站点。');
  const register = registering.value;
  const options = await call('auth/start', { code: register ? code.value.trim() : '' });
  const credential = await (register ? startRegistration : startAuthentication)({
    optionsJSON: options.publicKey,
  });
  await call('auth/finish', credential);
  memberChanged();
  code.value = '';
  registering.value = false;
  await desk();
}
async function logout() {
  await call('logout', {});
  setUser(null);
  memberChanged();
  close();
}
async function admin() {
  members.value = await call('admin/users');
  go('admin');
}
async function issue() {
  const data = await call('admin/invite', { name: name.value });
  name.value = '';
  invite.value = data.code;
  copied.value = false;
  members.value = await call('admin/users');
}
async function disable(m) {
  if (!confirm('停用「' + m.name + '」？登录、邀请码和所有分享链接将立即失效。')) return;
  await call('admin/disable', { id: m.id });
  await admin();
}
async function copy(str) {
  try {
    await navigator.clipboard.writeText(str);
    copied.value = true;
  } catch {
    error.value = '请选中上方内容，手动复制。';
  }
}
async function read(id) {
  current.value = await call('readings/' + id);
  stream.value = '';
  question.value = '';
  go('read');
}
async function rename() {
  await call('readings/' + current.value.id + '/title', { title: title.value });
  current.value.title = title.value.trim();
  editing.value = false;
}
async function remove() {
  if (!confirm('永久删除本次解盘和追问？分享链接也将失效。')) return;
  await call('readings/' + current.value.id + '/remove', {});
  await desk();
}
function editShare() {
  excerpt.value = current.value.conversation.at(-1).content;
  go('share');
}
async function share(revoke) {
  const res = await call('readings/' + current.value.id + '/share', {
    revoke,
    text: revoke ? '' : excerpt.value,
  });
  current.value.until = res.until;
  current.value.excerpt = revoke ? '' : excerpt.value;
  if (revoke) {
    go('read');
    return;
  }
  link.value = location.origin + '/#/s/' + res.token;
  copied.value = false;
}
async function ask() {
  const q = question.value.trim();
  if (mode.value==='ask' && new TextEncoder().encode(requestChart.value.facts).length>18000)
    throw new Error('摘要超过上限，请缩小查询范围后再试。');
  const payload =
    mode.value === 'ask'
      ? {
          ...requestChart.value,
          question: q || '请按所选范围解读，说明主要依据、制约条件和实际生活情景。',
        }
      : { id: current.value.id, question: q };
  stream.value = '';
  const body = await call('readings', payload, true);
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = '',
    id = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += value;
    const parts = buffer.split('\n\n');
    buffer = parts.pop();
    for (const part of parts) {
      if (!part.startsWith('data: ')) continue;
      const frame = JSON.parse(part.slice(6));
      if (frame.error) {
        stream.value = '';
        throw Error(frame.error);
      }
      if (frame.delta) stream.value += frame.delta;
      if (frame.id) id = frame.id;
    }
  }
  if (!id) throw Error('连接中断，请在工作台查看是否已保存。');
  await read(id);
}
onMounted(() => {
  dialog.value.showModal();
  if (account.value) run(() => (props.chart ? call('me').then(setUser) : desk()));
});
</script>
<template>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="gy-desk"
      data-lenis-prevent
      aria-labelledby="desk-title"
      @close="emit('close')"
    >
      <div class="gy-head">
        <button
          v-if="profile && mode !== 'desk'"
          type="button"
          class="gy-icon"
          :disabled="busy"
          aria-label="返回"
          @click="mode === 'share' ? go('read') : run(desk)"
        >
          <ArrowLeft :size="19" />
        </button>
        <span v-else class="gy-overline">观 易　 /　私 人 空 间</span>
        <button type="button" class="gy-icon" aria-label="关闭工作台" @click="close">
          <X :size="19" />
        </button>
      </div>
      <div v-if="!profile" class="gy-lock">
        <div class="gy-seal"><NavSigil kind="home" /></div>
        <h2 id="desk-title">{{ registering ? '激活通行密钥' : '解锁观易' }}</h2>
        <p>
          {{
            registering
              ? '请用 Safari 或 Chrome 打开，粘贴朋友发来的一次性邀请码。'
              : '使用面容、指纹或设备密码验证身份。'
          }}
        </p>
        <form @submit.prevent="run(authenticate)">
          <input
            v-if="registering"
            v-model="code"
            aria-label="一次性邀请码"
            placeholder="粘贴一次性邀请码"
            autocapitalize="none"
            :spellcheck="false"
            autocomplete="off"
            :disabled="busy"
            required
          />
          <button class="gy-gold" :disabled="busy || (registering && !code.trim())">
            <KeyRound :size="16" />{{
              busy ? '正在验证…' : registering ? '创建通行密钥' : '使用通行密钥'
            }}
          </button>
        </form>
        <button
          class="gy-quiet"
          :disabled="busy"
          @click="
            registering = !registering;
            error = '';
            code = '';
          "
        >
          {{ registering ? '已有密钥，直接登录' : '首次使用 · 输入邀请码' }}
        </button>
      </div>
      <template v-else>
        <h2 id="desk-title">{{ labels[mode] }}</h2>
        <fieldset :disabled="busy">
          <template v-if="mode === 'desk'">
            <div class="gy-row">
              <b>{{ profile.name }}</b
              ><button @click="run(logout)">退出登录</button>
            </div>
            <div v-if="budget" class="gy-block">
              <small>全站估算用量 · 含预扣</small>
              <p>
                今日 {{ money(budget.today) }} / {{ money(budget.dayLimit) }}<br />累计
                {{ money(budget.total) }} / {{ money(budget.limit) }}
              </p>
              <button @click="run(admin)">成员管理</button>
            </div>
            <h3>我的解盘</h3>
            <p v-if="!account.ai">尚未启用 DeepSeek。你可以继续使用公开排盘。</p>
            <p v-else>打开紫微斗数，在本命、大限或流年解读上方选择「AI 深度解盘」。</p>
            <button
              v-for="item in history"
              :key="item.id"
              class="gy-row gy-item"
              @click="run(() => read(item.id))"
            >
              <span>{{ item.title }}</span
              ><small
                >{{ item.until > Date.now() / 1000 ? '分享中 · ' : '' }}{{ fmt(item.created) }} ↗</small
              >
            </button>
            <p v-if="!history.length"><small>还没有保存的 AI 解读。</small></p>
          </template>
          <template v-if="mode === 'admin'">
            <form class="gy-block" @submit.prevent="run(issue)">
              <label
                >邀请一位成员<input
                  v-model="name"
                  maxlength="24"
                  required
                  placeholder="称呼，仅用于识别成员"
              /></label>
              <button class="gy-gold" :disabled="!name.trim()">生成一次性邀请码</button>
              <template v-if="invite"
                ><p>请把下方网址和邀请码私发给朋友。邀请码 15 分钟内有效，离开本页后不再显示。</p>
                <p>{{ inviteUrl }}</p>
                <code>{{ invite }}</code
                ><button @click="copy(invite)" type="button">
                  <Copy :size="14" />{{ copied ? '已复制' : '复制邀请码' }}
                </button></template
              >
            </form>
            <div v-for="m in members" :key="m.id" class="gy-row gy-item">
              <span>{{ m.name }} · {{ m.state }}</span
              ><button v-if="['待激活', '已激活'].includes(m.state)" @click="run(() => disable(m))">
                停用
              </button>
            </div>
          </template>
          <template v-if="mode === 'ask' || mode === 'read'">
            <h3>{{ mode === 'ask' ? requestChart.title : current.title }}</h3>
            <template v-if="mode === 'read'">
              <button
                v-if="!editing"
                @click="
                  title = current.title;
                  editing = true;
                "
              >
                修改档案名称
              </button>
              <form v-else @submit.prevent="run(rename)">
                <label>档案名称 · 仅自己可见<input v-model="title" maxlength="48" required /></label>
                <button :disabled="!title.trim()">保存名称</button>
              </form>
            </template>
            <template v-if="mode==='ask' && hasFlight(chart.facts)">
              <div class="gy-choices">
                <label>解盘方式
                  <select v-model="school" :disabled="busy" @change="focus=pure?'全盘':'随提问'">
                    <option>观易综合</option><option>中州参考</option><option>梁氏飞星参考</option>
                  </select>
                </label>
                <label>专题
                  <select v-model="focus" :disabled="busy">
                    <option v-if="!pure">随提问</option><option>全盘</option>
                    <option v-for="t in liangTopics" :key="t.name">{{ t.name }}</option>
                  </select>
                </label>
                <label>举例情境
                  <select v-model="stage" :disabled="busy">
                    <option v-for="s in Object.keys(lifeStages)" :key="s">{{ s }}</option>
                  </select>
                </label>
              </div>
              <small v-if="pure">仅用本命宫干参考，沿当前盘安星，按张世贤教学表取证。原著安法待核，暂不推应期。</small>
              <small v-else-if="school==='中州参考'">使用现行盘的星系、三方四正与格局，不加入飞星参考。</small>
              <small v-else>随提问时仅在职责与报酬问题补充飞星。选全盘或专题可作交叉对照。</small>
            </template>
            <details>
              <summary>查看命盘摘要</summary>
              <p class="gy-text">{{ mode === 'ask' ? requestChart.facts : current.facts }}</p>
            </details>
            <template v-if="mode === 'read'">
              <article
                v-for="(msg, i) in current.conversation"
                :key="i"
                :class="{ 'gy-block': msg.role === 'user' }"
              >
                <small>{{ msg.role === 'user' ? '我的问题' : '观易 · DeepSeek' }}</small>
                <p class="gy-text">{{ msg.content }}</p>
              </article>
              <div class="gy-row">
                <button @click="editShare">分享最近一条解读</button
                ><button @click="run(remove)">删除档案</button>
              </div>
              <button v-if="current.until > Date.now() / 1000" @click="run(() => share(true))">
                撤销分享 · {{ fmt(current.until) }} 到期
              </button>
            </template>
            <p v-if="stream" class="gy-text">{{ stream }}</p>
            <form v-if="account.ai" @submit.prevent="run(ask)">
              <div v-if="showCareer" class="gy-row">
                <button type="button" @click="question = '升职后，哪些变化说明我有了实际决策权？'">看岗位职责</button>
                <button type="button" @click="question = '岗位调整后，怎样判断加薪能否兑现？'">看薪酬兑现</button>
              </div>
              <textarea
                v-model="question"
                aria-label="问题"
                rows="3"
                :required="mode === 'read'"
                maxlength="500"
                :placeholder="mode === 'ask' ? '想了解什么？留空将按所选范围解读。' : '继续追问这份命盘…'"
              ></textarea>
              <p>
                <small
                  >发送后，服务端按所选方式整理依据，将相关资料、问题和对话交给 DeepSeek
                  并保存到私人档案。请勿填写姓名、联系方式等隐私。AI 解读可能有误，仅供参考。</small
                >
              </p>
              <button class="gy-gold" :disabled="mode === 'read' && !question.trim()">
                {{ busy ? '正在处理…' : mode === 'ask' ? '同意并生成解读' : '发送追问' }}
              </button>
            </form>
            <p v-else>AI 服务尚未启用。</p>
          </template>
          <template v-if="mode === 'share'">
            <p>
              只分享下方文字。请先删去隐私，持有链接的人可阅读及转发。链接 7
              天有效，重新生成会使旧链接失效。
            </p>
            <textarea
              v-model="excerpt"
              rows="10"
              maxlength="10000"
              aria-label="分享正文"
              :readonly="!!link"
            ></textarea>
            <template v-if="link"
              ><code>{{ link }}</code
              ><button @click="copy(link)">{{ copied ? '已复制' : '复制只读链接' }}</button></template
            >
            <button v-else class="gy-gold" :disabled="!excerpt.trim()" @click="run(() => share(false))">
              确认文字并生成链接
            </button>
          </template>
        </fieldset>
      </template>
      <p v-if="error" class="gy-error" role="alert">{{ error }}</p>
    </dialog>
  </Teleport>
</template>
<style scoped src="./privateDesk.css"></style>
