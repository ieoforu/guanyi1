<script setup>
import {computed,ref,watch} from 'vue';
import {lifeTopics} from '../data/qimenLife.js';
import {lifeCase,evidenceOptions} from '../qimenLife.js';

const props=defineProps({busy:Boolean,error:String,now:Function});
const emit=defineEmits(['submit','edit']);
const topic=ref(lifeTopics[0]), step=ref(topic.value.steps[0]);
const evidence=ref('unknown');
const subject=ref(''),notes=ref(''),deadline=ref(''),correction=ref('');
const seconds=ref(false);
const date=ref(props.now()), manual=ref(false), changed=ref(false);
const day=computed(()=>date.value.slice(0,10));
function pick(next){
  if(topic.value.id===next.id)return;
  topic.value=next;
  step.value=next.steps[0];
  subject.value=notes.value=deadline.value=correction.value='';
  changed.value=false;
}
watch(seconds,value=>{if(!value)date.value=date.value.slice(0,16);});
watch(manual,()=>{date.value=props.now();seconds.value=false;});
watch(step,()=>{evidence.value='unknown';changed.value=false;correction.value='';});
watch([topic,step,evidence,subject,notes,deadline,date,manual,changed,correction],()=>emit('edit'));
function setDays(days){
  if(!manual.value)date.value=props.now();
  const target=new Date(day.value+'T00:00:00Z');
  target.setUTCDate(target.getUTCDate()+days);
  deadline.value=target.toISOString().slice(0,10);
}
function submit(){
  const input=manual.value?date.value:props.now();
  emit('submit',{...lifeCase(topic.value.id,step.value.id,subject.value,notes.value,evidence.value),
    deadline:deadline.value,date:input,timePrecision:manual.value&&seconds.value?'second':'minute',
    progressChanged:changed.value,progressNote:changed.value?correction.value.trim():''});
}
function resetProgress(){ changed.value=false; correction.value=''; }
defineExpose({resetProgress});
</script>
<template>
  <section class="qm-ask life">
    <div class="qm-form-intro">
      <span class="origin-eyebrow">01 / 选择一件事</span>
      <h2>最近在等什么？</h2>
      <div class="topics" role="group" aria-label="生活场景">
        <button v-for="item in lifeTopics" :key="item.id" type="button" :aria-pressed="topic.id===item.id"
          @click="pick(item)" :disabled="busy">{{item.title}}</button>
      </div>
      <p>每次看一个进展。切换场景会清空这件事的填写内容。想自己写问题或同时问几件事，可用上方「自定义研习」。</p>
    </div>
    <form class="qm-case-form" @submit.prevent="submit">
      <label>现在走到哪一步了？
        <select v-model="step"><option v-for="item in topic.steps" :key="item.id" :value="item">{{item.stage}}</option></select>
      </label>
      <div class="goal" aria-live="polite"><h3>{{step.question}}</h3><p>回看标准 · {{step.success}}</p></div>
      <label>给这件事起个代称
        <input v-model="subject" required maxlength="100" pattern=".*\S.*" :placeholder="'例如：'+topic.example" />
      </label>
      <label>关于下一步，已经收到什么答复？
        <select v-model="evidence"><option v-for="(label,key) in evidenceOptions" :value="key" :key="key">{{label}}</option></select>
      </label>
      <label>已知情况（选填，仅作记录）
        <textarea v-model="notes" maxlength="800" rows="2" placeholder="上次沟通确认了什么？避免填写姓名、账号等隐私信息。"></textarea>
      </label>
      <label>哪天回来核对进展？
        <input type="date" v-model="deadline" :min="day" required />
      </label>
      <div class="days"><button type="button" v-for="n in [3,7,30]" :key="n" :disabled="!day" @click="setDays(n)">{{n}} 天后</button></div>
      <label class="qm-checkbox"><input type="checkbox" v-model="manual" />指定起局时间（默认提交时的北京时间）</label>
      <label v-if="manual" class="qm-checkbox"><input type="checkbox" v-model="seconds" />已核实到秒（含整分 00 秒）</label>
      <label v-if="manual">起局时间 · 北京时间
        <input type="datetime-local" v-model="date" min="1901-01-01T00:00" max="2099-12-31T23:59:59" :step="seconds?1:60" required />
      </label>
      <label class="qm-checkbox"><input type="checkbox" v-model="changed" />同一事项有新进展或更正，另存一份</label>
      <label v-if="changed">进展或更正说明<input required maxlength="500" v-model="correction" /></label>
      <p v-if="error" class="qm-error" role="alert">{{error}}</p>
      <button class="origin-gold-button" type="submit" :disabled="busy">{{busy?'正在起局':'起局看解读'}} ↗</button>
      <p>记录保存在当前浏览器。解读用于梳理选择，不预测成败或具体日期。</p>
    </form>
  </section>
</template>
<style scoped>
.life{column-gap:7%}.life>*{min-width:0}.topics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:18px 0}
.life button:not(.origin-gold-button){background:transparent;border:1px solid #aa936042;border-radius:3px;padding:10px;color:#c4b79e;font-size:14px;min-height:44px}
.life button[aria-pressed=true],.life button:not(.origin-gold-button):hover{background:#bc9e5a18;border-color:#c6a766;color:#efd297}
.life p{font-size:13px;line-height:1.9;color:#ada28e}.life .goal{border-left:2px solid #cba969;padding:5px 0 5px 18px}
.life h3{font:400 clamp(21px,2.4vw,29px)/1.65 var(--serif);color:#e3c889;margin:0 0 8px}
.life label,.life input,.life textarea,.life select{font-size:14px;line-height:1.65}
.life .days{margin-top:-16px;display:flex;gap:10px}.life .days button{font-size:13px;flex:1}
.life .qm-error{color:#efab97}
@media(max-width:760px){.life{gap:28px}.topics{grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.life .topics button{font-size:13px;padding:6px 2px}.life input,.life textarea,.life select{font-size:16px}}
</style>
