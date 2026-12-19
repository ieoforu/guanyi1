<script setup>
import ZiweiBlindReview from './ZiweiBlindReview.vue';
import audit from '../data/ziweiRankAudit.json';
import replication from '../data/ziweiRankReplication.json';
import {evaluatePersonalEvidence} from '../ziweiBlindReview.js';
import {computed,ref,watch,onMounted,onBeforeUnmount} from 'vue';
import {BASIS_LABELS,PROFESSIONAL_VERSION} from '../ziweiProfessionalChart.js';
import {experiments,experiment,relationTo,forecastDirection,FORECAST_RULE,MAX_FILE_BYTES,shanghaiDay,nextWindow,
  registerForecast,canRegister,recordKey,followUp,exportRegister,importRegister,summarizeRegister} from '../ziweiForecast.js';

const props=defineProps({candidate:Object,candidateCount:Number,incomplete:Boolean,demo:Boolean,topic:String,requestedEvents:Array,records:{type:Array,default:()=>[]}});
const emit=defineEmits(['update-records']);
const requested=props.requestedEvents?.length===1?props.requestedEvents[0].id:'';
const initial=experiments.find(e=>e.id===requested)?.id||(props.topic==='money'?'payment':'offer');
const day=ref(shanghaiDay()),event=ref(initial),confirmed=ref(false),baseline=ref('');
const busy=ref(false),error=ref(''),notice=ref(''),answers=ref({});
const spec=computed(()=>experiment(event.value));
const masked=ref(false);
const groups=computed(()=>summarizeRegister(props.records,day.value).map(g=>({...g,assessment:evaluatePersonalEvidence(g)})));
function mergeAnswers(records){
 answers.value={};
 reset();
 emit('update-records',records);
}
const ordered=computed(()=>[...props.records].sort((a,b)=>b.start.localeCompare(a.start)));
const windowDates=computed(()=>{try{return nextWindow(day.value);}catch{return null;}});
const blocked=computed(()=>{
 try{canRegister({...props,event:event.value,today:day.value});return '';}
 catch(e){return e.message;}
});
const labels={yes:'发生',no:'未发生',unknown:'资料不足',abstain:'弃判'};
const label=p=>[p.version,p.engine,BASIS_LABELS[p.basis],p.algorithm==='zhongzhou'?'中州':'通行',p.table==='software'?'通行四化':'补注四化',
  p.yearDivide==='normal'?'正月换年':'立春换年',p.horoscopeDivide==='normal'?'农历月':'节气月',
  p.dayDivide==='forward'?'23 点换日':'0 点换日',p.fixLeap?'闰月分段':'整月同名',
  p.ageDivide==='normal'?'正月加岁':'生日次日加岁'].join(' · ');
let generation=0,timer;
function reset(){
 generation++;confirmed.value=false;baseline.value='';busy.value=false;error.value='';notice.value='';
}
function refresh(){day.value=shanghaiDay();}
watch([event,day,()=>props.candidate,()=>props.candidateCount,()=>props.incomplete,()=>props.demo],reset,{flush:'sync'});
onMounted(()=>{timer=setInterval(refresh,60000);});
onBeforeUnmount(()=>{generation++;clearInterval(timer);});
function start(){
 error.value='';notice.value='';busy.value=true;return ++generation;
}
function commit(records,message){
 emit('update-records',records);
 baseline.value='';confirmed.value=false;notice.value=message;
}
async function register(){
 if(busy.value)return;
 const token=start();
 try{
  if(day.value!==shanghaiDay()){refresh();error.value='日期已变，请重新确认观察期。';return;}
  const record=await registerForecast({...props,event:event.value,confirmed:confirmed.value,baseline:baseline.value},{cancelled:()=>token!==generation});
  if(token===generation)commit([...props.records,record],'已登记。请导出记录，在整个观察期结束后导入回访。');
 }catch(e){if(token===generation)error.value=e.message;}
 finally{if(token===generation)busy.value=false;}
}
function review(r){
 error.value='';notice.value='';
 try{
  const key=recordKey(r),draft=answers.value[key]||{};
  const next=followUp(r,{...draft,occurred:draft.answer==='yes'?draft.occurred:''});
  commit(props.records.map(item=>item===r?next:item),'回访已记入本页，请重新导出更新后的记录。');
  delete answers.value[key];
 }catch(e){error.value=e.message;}
}
watch(()=>props.records,records=>{
 for(const r of records)if(!r.result)answers.value[recordKey(r)]??={answer:'',occurred:'',checked:false};
},{immediate:true});
const draft=r=>answers.value[recordKey(r)];
function download(){
 const url=URL.createObjectURL(new Blob([exportRegister(props.records)],{type:'application/json'}));
 const link=document.createElement('a');link.href=url;link.download='guanyi-check-'+day.value+'.json';link.click();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function restore(e){
 const file=e.target.files?.[0];e.target.value='';
 if(!file||busy.value)return;
 const token=start();
 try{
  if(file.size>MAX_FILE_BYTES)throw new Error('文件超过 2 MB。');
  const text=await file.text();
  if(token!==generation)return;
  const merged=importRegister(text,props.records);
  answers.value={};commit(merged,'已核对并合并文件，重复记录只保留一次。');
 }catch(err){if(token===generation)error.value=err.message;}
 finally{if(token===generation)busy.value=false;}
}
</script>

<template>
 <section class="zverify" aria-label="前瞻检验">
  <header>
   <small>个人记录 · {{FORECAST_RULE}} · {{PROFESSIONAL_VERSION}}</small>
   <h3>盘面能比现实判断多告诉你什么？</h3>
   <p>先按已知事实判断，再登记盘面假设。期满后只用事先约定的材料核对两种判断。这套实验规则尚无独立验证，请勿据此作职业或财务决定。</p>
  </header>
  <details v-if="!masked" class="audit">
   <summary>历史对照 · 为什么没有采用无时辰的排名判断</summary>
   <p>六期日本相扑榜单共 {{audit.strict.total}} 人，均缺少可靠出生时辰。逐一比较全天可能的出生时段，要求方向一致时，{{audit.strict.abstain}} 人都无法判断。没有可评分案例，不能计算命中率。</p>
   <p>放宽到超过半天同向，有 {{audit.sensitivity.scored}} 人可判断。盘面全部猜未升，猜中 {{audit.sensitivity.hits}} 人，漏掉 {{audit.sensitivity.missed}} 名升位者。同一批人只按上期胜场判断，猜中 {{audit.sensitivity.baselineHits}} 人。</p>
   <p>另取未参加首批对照的 {{replication.strict.total}} 人复核，严格条件下仍全部弃判。放宽后能判断 {{replication.sensitivity.scored}} 人，盘面猜中 {{replication.sensitivity.hits}} 人，上期战绩猜中 {{replication.sensitivity.baselineHits}} 人。</p>
   <p>该规则未通过检验。职业排名与职级晋升是不同结果。以上历史资料不计入你的个人记录。</p>
   <a href="https://github.com/ieoforu/guanyi1/blob/main/docs/ziwei-rank-audit.md" target="_blank" rel="noopener noreferrer">查看资料来源、方法和完整结果</a>
  </details>
  <div v-if="!masked" class="tools">
   <button type="button" @click="download" :disabled="!records.length||busy">导出记录（{{records.length}}）</button>
   <label class="upload">导入回访文件<input type="file" accept=".json,application/json" :disabled="busy" @change="restore"></label>
  </div>
  <p class="note">每份文件仅供一人使用，请勿合并不同人的记录。刷新、离开或换人前请导出，换人时请清空资料。文件含观察日期、口径、局部星位和回访结果，不含生辰、问题原文或姓名。请自行保管。</p>
  <p v-if="error" class="error" role="alert">{{error}}</p><p v-if="notice" class="notice" role="status">{{notice}}</p>
  <ZiweiBlindReview :records="records" :day="day" :disabled="busy" @mask="masked=$event" @update-records="mergeAnswers"/>
  <form v-if="!masked" class="register" @submit.prevent="register">
   <div class="rule">
    <h4>一　选定观察对象</h4>
    <p v-if="windowDates" class="gold">{{windowDates.start}} 至 {{windowDates.end}}</p>
    <label>要核对的结果<select v-model="event" :disabled="busy"><option v-for="item in experiments" :key="item.id" :value="item.id">{{item.title}}</option></select></label>
    <p>{{spec.eligible}}</p><p><b>怎么算发生</b>　{{spec.outcome}}</p>
    <details><summary>查看盘面假设与弃判条件</summary>
     <p>以登记日的上海日期为准，固定下一个完整公历月，按日取午时。运限浏览日期不参与。沿用当前排盘设置，把流月化{{spec.kind}}的星曜定位到本命原宫。</p>
     <p>全月每天都在{{spec.palace}}的三方四正（本宫、两处三合、对宫）内，实验记为预计发生。全月都在范围外，记为预计未发生。中途内外变化则弃判。缺资料不登记。</p>
     <p>这是为比较而预先约定的二分类假设，包含“范围外预计未发生”这一待检验假设。传统象意本身不能证明有无事件。</p>
    </details>
   </div>
   <div>
    <h4>二　先写下现实判断</h4>
    <p>只根据目前已有的通知、进度和约定判断。请连续记录符合条件的月份，别只挑有把握的个案。</p>
    <p v-if="blocked" class="notice">{{blocked}}</p>
    <template v-else>
     <label class="tick"><input v-model="confirmed" type="checkbox" :disabled="busy">我已按上述条件确定唯一对象，尚不知道结果。</label>
     <fieldset :disabled="busy"><legend>按现实情况预计下月</legend>
      <label v-for="key in ['yes','no']" :key="key"><input v-model="baseline" type="radio" name="baseline" :value="key">{{labels[key]}}</label>
     </fieldset>
     <button type="submit" class="primary" :disabled="!confirmed||!baseline||busy">{{busy?'正在核对逐日盘面…':'登记并查看实验判断'}}</button>
     <p class="note">同一份记录每月每类只能登记一次。登记后不能改方向。</p>
    </template>
   </div>
  </form>
  <section v-if="!masked&&records.length" aria-label="到期回访">
   <h4>三　到期回访</h4>
   <article v-for="r in ordered" :key="recordKey(r)" class="entry">
    <header><b>{{experiment(r.event).title}} · {{r.start}} 至 {{r.end}}</b><small>{{r.registered}} 登记</small></header>
    <p>现实判断 · {{labels[r.baseline]}}　　盘面实验 · {{labels[forecastDirection(r)]}}</p>
    <details><summary>当时的条件与流月依据</summary>
     <p>{{experiment(r.event).eligible}}{{experiment(r.event).outcome}}</p>
     <p class="note">{{label(r.profile)}}</p>
     <p v-for="s in r.spans" :key="s.from">{{s.from}} 至 {{s.to}} · {{s.stem}}{{s.branch}}月 · {{s.star}}化{{experiment(r.event).kind}}在本命{{s.palace}}（{{experiment(r.event).palace}}的{{relationTo(experiment(r.event).palace,s.palace)}}）</p>
    </details>
    <p v-if="r.result" class="notice">{{r.result.reviewed}} {{r.result.method==='masked'?'盲核回执':'本人核对'}} · {{labels[r.result.answer]}} {{r.result.occurred}}</p>
    <p v-else-if="day<=r.end" class="note">等待完整观察期结束。{{r.end}} 之后可核对。</p>
    <form v-else class="feedback" @submit.prevent="review(r)">
     <p>{{experiment(r.event).outcome}}</p>
     <label>实际结果<select v-model="draft(r).answer" required><option value="" disabled>请选择</option><option value="yes">发生</option><option value="no">未发生</option><option value="unknown">资料不足，无法核对</option></select></label>
     <label v-if="draft(r).answer==='yes'">实际发生日期<input type="date" v-model="draft(r).occurred" :min="r.start" :max="r.end" required></label>
     <label class="tick"><input type="checkbox" v-model="draft(r).checked" required>我已核对整段时间的{{experiment(r.event).proof}}，材料不全时选“资料不足”。</label>
     <button type="submit" :disabled="busy||!draft(r).answer||!draft(r).checked">确认回访，不能修改</button>
    </form>
   </article>
   <h4>同一批结果的比较</h4>
   <p class="note">仅比较已有明确结果且未弃判的记录。按事件和口径分组，弃判与回访进度分别统计。这里的比例只描述个人记录，文件可编辑，无法证明登记时间或样本独立性。</p>
   <article v-for="g in groups" :key="g.key" class="entry">
    <b>{{experiment(g.event).title}} · 共 {{g.total}} 条</b>
    <p class="note">{{label(g.profile)}}</p>
    <p>判断覆盖　给出方向 {{g.total-g.abstain}}　弃判 {{g.abstain}}</p>
    <p>回访进度　未到期 {{g.pending}}　逾期待核 {{g.overdue}}　资料不足 {{g.unknown}}　结果明确 {{g.total-g.pending-g.overdue-g.unknown}}</p>
    <p>两种判断均可评分 {{g.scored}} / {{g.total}} 条</p>
    <div v-if="g.scored" class="stats">
     <p v-for="(n,k) of {'盘面命中':g.hits,'现实命中':g.baselineHits,'全部猜未发生':g.scored-g.occurred,'全部猜发生':g.occurred}" :key="k"><small>{{k}}</small><b>{{n}} / {{g.scored}}</b><span>{{(100*n/g.scored).toFixed(1)}}%</span></p>
    </div>
    <p v-if="g.scored">盘面误报 {{g.falsePositive}} 次，漏报 {{g.missed}} 次。<template v-if="g.onlyForecast+g.onlyBaseline">两种判断不同的 {{g.onlyForecast+g.onlyBaseline}} 次中，盘面判断对了 {{g.onlyForecast}} 次，现实判断对了 {{g.onlyBaseline}} 次。</template><template v-else>两种判断完全相同，无法区分表现。</template></p>
    <p v-else>尚无可同时评分的结果。</p>
    <p v-if="g.masked" class="note">其中盲核回执 {{g.masked}} 条，{{g.maskedScored}} 条可评分。<template v-if="g.maskedScored">这批记录中盘面命中 {{g.maskedHits}} 次，现实判断命中 {{g.maskedBaseline}} 次。</template></p>
    <p class="notice"><b>是否值得继续</b>　{{g.assessment.text}}</p>
    <details><summary>查看个人检验的判断条件</summary>
     <p>已到期 {{g.assessment.due}} 条，有明确结果 {{g.assessment.known}} 条，给出方向的比例 {{g.assessment.coverage===null?'暂无':g.assessment.coverage+'%'}}。同批可评分记录中判断分歧 {{g.assessment.disagree}} 次。</p>
     <p>先等 12 条到期。若过半弃判，建议暂停。否则要求至少八成回访有明确结果、12 条可评分、6 次分歧。命中次数没有超过现实判断和两项固定猜测中的最好结果时，建议停用。本页仅作个人筛查，不能证明统计显著性或因果关系。</p>
    </details>
   </article>
  </section>
 </section>
</template>
<style scoped>
.zverify{margin:28px 0;overflow-wrap:anywhere;line-height:1.85;font-size:15px;color:#e4d8e7}
.zverify h3{font-size:clamp(22px,3vw,30px);line-height:1.5;color:#f0d8ab;font-weight:500;margin:8px 0}
.zverify h4{font-size:19px;font-weight:500;color:#ebcda1;margin:24px 0 10px}
.zverify p{margin:.7em 0;max-width:57em}.zverify small,.note{color:#cbb6d6;font-size:14px}
.zverify b,.gold,.zverify summary{font-weight:500;color:#e6c080}
.audit{margin:12px 0 22px;border-left:2px solid #a9865e;padding:0 16px}
.audit a{color:#edcf96;text-underline-offset:4px}
.register,.stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
.register,.entry{padding:22px;margin:20px 0;border:1px solid #b495b34f;background:#21182888;border-radius:10px}
.register h4,.stats p{margin:0 0 10px}.entry header,.tools,.feedback{display:flex;gap:10px 16px;flex-wrap:wrap;align-items:center}
.entry header{justify-content:space-between}
.zverify label{display:block;min-width:0}.zverify select,.zverify input[type=date]{display:block;background:#16111f;color:#f0e5f0;border:1px solid #987da686;border-radius:6px;padding:9px 14px;max-width:100%;width:100%;min-height:44px;margin:6px 0;color-scheme:dark}
.zverify button,.upload{position:relative;cursor:pointer;background:#36253e;border:1px solid #977da9;border-radius:6px;color:#f2dfc2;min-height:44px;padding:8px 16px}
.upload{overflow:hidden}.upload input{position:absolute;inset:0;opacity:0;width:100%;cursor:pointer}
.zverify button.primary{background:#e5c490;color:#261b2a;border-color:transparent}
.zverify button:disabled{opacity:.55;cursor:default}
.zverify fieldset{border:0;padding:0;margin:14px 0;min-width:0}.zverify fieldset label{display:inline-flex;align-items:center;margin-right:1.6em;min-height:44px;cursor:pointer}
.zverify .tick{display:flex;align-items:baseline;width:100%;cursor:pointer;min-height:38px}
.zverify input[type=checkbox],.zverify input[type=radio]{width:16px;height:16px;margin:0 10px 0 0;flex:0 0 auto;accent-color:#c8aa7d}
.zverify summary{min-height:44px;cursor:pointer;line-height:1.8;padding:8px 0}
.zverify :focus-visible,.upload:focus-within{outline:2px solid #f6d4a0;outline-offset:3px}
.error,.notice{border-left:2px solid #e7827c;padding-left:14px}.notice{border-color:#d1ae72}
.stats{grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.stats p{display:grid;gap:0;padding:10px 12px;background:#19131f}.stats b{font-size:21px}
@media(max-width:720px){.register{grid-template-columns:minmax(0,1fr)}.register,.entry{padding:16px}.stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
</style>
