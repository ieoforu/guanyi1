<script setup>
import {ref,computed,watch,onBeforeUnmount,onMounted,nextTick} from 'vue';
import {ArrowUpRight,ArrowLeft,Download,Upload,Check,ChevronDown} from 'lucide-vue-next';
import InkText from './InkText.vue';
import {QIMEN_CAST_ENABLED,QIMEN_PAUSED_MESSAGE,assertQimenCastingEnabled} from '../availability.js';
import QimenEvidence from './QimenEvidence.vue';
import QimenModernStudy from './QimenModernStudy.vue';
import QimenQuestionReading from './QimenQuestionReading.vue';
import QimenLifeForm from './QimenLifeForm.vue';
import QimenLifeReport from './QimenLifeReport.vue';
import QimenPlainReport from './QimenPlainReport.vue';
import QimenQuestionFeedback from './QimenQuestionFeedback.vue';
import QimenPartnerQuestionCheck from './QimenPartnerQuestionCheck.vue';
import {feedbackDraft} from '../qimenQuestionResults.js';
import QimenIndependentReadings from './QimenIndependentReadings.vue';
import QimenRuleAssessmentReview from './QimenRuleAssessmentReview.vue';
import {prepareIndependentImport} from '../qimenIndependent.js';
import {MODERN_CASES} from '../data/qimenModernStudy.js';
import {QIMEN_NATAL_GANZHI} from '../qimenNatal.js';
import {parseQimenQuestions} from '../data/qimenProtocols.js';
import {qimenEventFingerprint,questionCriteriaChanged} from '../qimenQuestionCriteria.js';
import {validateQimenDeadline} from '../qimenDeadline.js';
import {sealQimenRecord,verifyQimenRecord,appendQimenFeedback} from '../qimenAudit';
import {qimenMarkdown} from '../qimenExport';
import {prepareQimenImport,buildResultMaskedPacket,reviewReadiness} from '../qimenValidation';
import {buildValidationInventory} from '../qimenValidationInventory.js';
import {scrollTo} from '../motion';
import {QIMEN_PROFILE as profile,QIMEN_SOURCES as sources,GRID,PALACES,castQimen,makeQimenReport,explainPalace} from '../qimen';
const emit=defineEmits(['home','cast','ready']);
onMounted(()=>emit('ready'));
const guided=ref(true), lifeForm=ref(null);
const tab=ref('ask'),selected=ref(5),chart=ref(null),report=ref(null),error=ref(''),notice=ref(''),currentId=ref(null);
const busy=ref(false),auditState=ref(null),importFile=ref(null),readingFile=ref(null);
let openRequest=0;
function chooseTab(value){const request=++openRequest;tab.value=value;nextTick(()=>{if(request===openRequest)scrollTo('.qm-tabs',{offset:-90,immediate:true});});}
onBeforeUnmount(()=>{openRequest++;});
const storageKey='guanyi.qimen.records.v1';
const load=()=>{try{return JSON.parse(localStorage.getItem(storageKey)||'[]').filter(x=>x?.report?.chart&&x?.id);}catch{return [];}};
const records=ref(load());
const currentRecord=computed(()=>records.value.find(r=>r.id===currentId.value)||null);
const now=()=>{const d=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());return d.replace(' ','T');};
const form=ref({asker:'自己',subject:'',purpose:'研习记录',category:'回款',methodCase:'',natalGz:'',questions:'',questionCriteria:[],situation:'',date:now(),deadline:'',success:'',progressChanged:false,progressNote:''});
const timePrecision=ref('minute');
watch(timePrecision,value=>{form.value.date=value==='minute'?form.value.date.slice(0,16):form.value.date.length===16?form.value.date+':00':form.value.date;});
const formQuestions=computed(()=>parseQimenQuestions(form.value.questions));
watch(formQuestions,questions=>{form.value.questionCriteria=questions.slice(0,8).map((question,i)=>({index:i+1,question,success:form.value.questionCriteria.find(r=>r.index===i+1&&r.question===question)?.success||''}));});
const methodCases=computed(()=>MODERN_CASES.filter(x=>x.category===form.value.category));
const formPrompts=computed(()=>{
 if(form.value.methodCase==='debt-collection')return {questions:'这笔借款能否追回？\n能否全额追回这笔借款？\n何时实际到账？',situation:'例如：借款已到期，对方提出还款安排，目前尚未到账。',success:'例如：至少有部分借款实际收回；或全部借款到账。',hint:'部分回收和全额回收是不同目标，请填写实际要核对的标准。'};
 if(form.value.category==='求职')return {questions:'能否取得这份文职工作？\n何时取得这份工作？\n能否收到书面录用？',situation:'例如：正在应聘所问岗位，目前进行到第二轮沟通，尚无明确结果。',success:'例如：取得所问的这份文职工作。',hint:'取得工作、收到书面通知、实际入职请分别界定。'};
 if(form.value.category==='合作')return {questions:'合伙经营对我方有利吗？\n这次经营能否让我获利？\n能否签订合作合同？',situation:'例如：已明确双方投入和分工，尚未开始实际经营。',success:'例如：本次合作实际获得利润，收入超过成本。',hint:'签约、交付、收款与经营利润是不同目标。'};
 if(form.value.category==='回款')return {questions:'这笔货款能否到账？\n能否在本月内到账？\n能否全额到账？',situation:'例如：已验收，对方承诺月底付款，尚未到账。',success:'例如：截止日期前，全部货款实际到账。',hint:'请区分货款、借款等款项类型，并按真实目标说明部分或全额。'};
 return {questions:'要核实的具体事件能否发生？',situation:'记录目前已知的事实和进展，避免把已有结果当作预测。',success:'说明什么实际发生的结果才算达成。',hint:'按真实目标填写，并逐项保留原问题。'};
});
watch(()=>form.value.category,()=>{form.value.methodCase='';});
watch(()=>form.value.methodCase,value=>{if(value!=='civil-job-self')form.value.natalGz='';});
const feedback=ref({result:'未到期',actual:'',actualDate:'',timing:'未核实'});
const currentCell=computed(()=>chart.value?.cells[selected.value]);
const palaceReading=computed(()=>currentCell.value?explainPalace(currentCell.value):null);
const professional=ref(null);
async function locatePalace(number){
 if(!professional.value || !GRID.includes(number))return;
 professional.value.open=true;
 selected.value=number;
 await nextTick();
 const target=professional.value?.querySelector('.qm-nine-grid button.chosen');
 if(target){
  target.focus({preventScroll:true});
  scrollTo('.qm-chart-layout',{offset:-95,immediate:true});
 }
}
const stats=computed(()=>({total:records.value.length,feedback:records.value.filter(r=>r.feedback?.actual).length,awaiting:records.value.filter(r=>!r.feedback?.actual).length}));
const categoryPrompts={回款:'实际到账、全额或部分、截止时间分别确认；付款意愿不等于到账。',求职:'面试、书面录用、背调与实际入职分别确认。',合作:'意向、签约、履约、验收与最终收益分别确认。',其他:'把结果、期限与成功条件写清楚，每行只放一个问题。'};
function selectionName(kind){const s=report.value.selection,identity=s[kind+'Identity'],label=kind==='day'?'日干':'时干';return identity?label+' '+identity.real+(identity.real!==identity.position?'（以'+identity.position+'定位）':''):label+'取用干 '+s[kind+'Stem'];}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(records.value));return true;}catch{notice.value='浏览器未能保存，当前报告仍可导出。';return false;}}
async function build(input){
 if(!QIMEN_CAST_ENABLED){error.value=QIMEN_PAUSED_MESSAGE;return;}
 assertQimenCastingEnabled();
 if(busy.value)return;busy.value=true;error.value='';notice.value='';
 const request=++openRequest;
 try{
  if(!globalThis.crypto?.subtle||!globalThis.crypto?.randomUUID)throw new Error('请通过 HTTPS 或 localhost 打开观易，当前浏览器无法安全保存报告。');
  if(!input.asker.trim())throw new Error('请填写求测人。');
  if(!input.questions.trim())throw new Error('请至少写下一个要回答的问题。');
  if(input.questions.split(/\n/).filter(s=>s.trim()).length>8)throw new Error('一次最多记录八个问题，请按同一事件拆分。');
  if(input.progressChanged&&!input.progressNote.trim())throw new Error('请说明实质进展或需要更正的资料。');
  validateQimenDeadline(input.deadline,input.date.slice(0,10));
  const fingerprint=qimenEventFingerprint(input),old=records.value.find(r=>qimenEventFingerprint(r.report.caseInfo)===fingerprint);
  if(old&&!input.progressChanged){
   const changed=(old.report.caseInfo.situation||'')!==(input.situation||'')||
    Boolean(input.life)!==Boolean(old.report.life)||(old.report.caseInfo.natalGz||'')!==(input.natalGz||'')||(old.report.caseInfo.methodCase||'')!==(input.methodCase||'')||
    questionCriteriaChanged(old.report.caseInfo,input);
   if(await openRecord(old))notice.value=changed?'已打开该事项已有记录；本次资料有变化，未覆盖旧档。如需更正，请返回提问，勾选另存并说明变化。':'已打开同一问题的已有记录，保留该记录的盘面、时间和规则。';
   return;
  }
  const date=input.timePrecision==='minute'?input.date.slice(0,16):input.date.length===16?input.date+':00':input.date;
  const nextChart=castQimen(date),nextReport=makeQimenReport(nextChart,{...input,date,timePrecision:input.timePrecision});
  const record=await sealQimenRecord({id:crypto.randomUUID(),fingerprint,parentId:old?.id||null,report:nextReport,feedback:{result:'未到期',actual:'',actualDate:'',timing:'未核实'}});
  records.value.unshift(record);
  save();
  if(input.life)lifeForm.value?.resetProgress();
  else if(form.value.progressChanged===nextReport.caseInfo.progressChanged&&form.value.progressNote===nextReport.caseInfo.progressNote){
   form.value.progressChanged=false;form.value.progressNote='';
  }
  if(request===openRequest)await openRecord(record);
 }catch(e){error.value=e.message;}finally{busy.value=false;}
}
async function openRecord(record){
 const request=++openRequest;
 try{const audit=await verifyQimenRecord(record);if(request!==openRequest)return false;auditState.value=audit;if(audit.status==='invalid'){notice.value='档案校验未通过：'+audit.reason+' 可导出全部档案核查，不覆盖原记录。';return false;}
 report.value=record.report;chart.value=record.report.chart;currentId.value=record.id;feedback.value=feedbackDraft(record);selected.value=chart.value.chief.starTarget;tab.value='chart';await nextTick();if(request!==openRequest)return false;scrollTo('#qimen-output',{offset:-90,immediate:true});return true;
 }catch(e){if(request===openRequest)notice.value='无法打开此记录：'+e.message;return false;}
}
async function saveFeedback(){
 if(busy.value)return;busy.value=true;
 const id=currentId.value,request=openRequest,draft=JSON.parse(JSON.stringify(feedback.value));
 try{const record=records.value.find(r=>r.id===id);if(!record)return;const next=await appendQimenFeedback(record,draft);const index=records.value.findIndex(r=>r.id===id);if(index<0)return;records.value[index]=next;
 const audit=await verifyQimenRecord(next);if(currentId.value===id&&request===openRequest){if(JSON.stringify(feedback.value)===JSON.stringify(draft))feedback.value=feedbackDraft(next);auditState.value=audit;}
 if(!save())return;notice.value='回访已追加到历史；原问题和报告未改写。保存后继续编辑的内容仍为未提交草稿。';
 }catch(e){notice.value=e.message;}finally{busy.value=false;}
}
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function exportReport(){if(!report.value)return;const record=records.value.find(r=>r.id===currentId.value);download('观易-奇门-'+report.value.chart.input.slice(0,10)+'.md',qimenMarkdown(report.value,record),'text/markdown;charset=utf-8');}
function exportArchive(){download('观易-奇门原始档案.json',JSON.stringify({schema:3,exportedAt:new Date().toISOString(),runningProfile:profile.id,records:records.value},null,2),'application/json');}
async function importArchive(e){if(busy.value)return;const file=e.target.files?.[0];if(!file)return;busy.value=true;try{if(file.size>30_000_000)throw new Error('档案超过30MB，请分批导入。');const next=await prepareQimenImport(await file.text(),records.value);records.value=next.records;if(!save())return;notice.value=`导入${next.added}条，跳过完全相同的${next.duplicates}条${next.legacy?'；其中'+next.legacy+'条为旧版未封存记录':''}。原始版本与历史保留。`;}catch(e){notice.value=e.message;}finally{busy.value=false;e.target.value='';}}
async function exportMasked(){if(busy.value)return;busy.value=true;try{const packet=await buildResultMaskedPacket(records.value);download('观易-无回访结果研读包.json',JSON.stringify(packet,null,2),'application/json');notice.value=`已导出${packet.cases.length}条研读资料，排除${packet.excludedTests}条界面测试；回访结果未附入。`;}catch(e){notice.value=e.message;}finally{busy.value=false;}}
async function exportValidationInventory(){if(busy.value)return;busy.value=true;try{const packet=await buildValidationInventory(records.value);download('观易-验证分组清单.json',JSON.stringify(packet,null,2),'application/json');const d=packet.dispositions,dates=packet.deadlineReview,dateIssues=dates.invalidDeadlineRecords+dates.invalidChartDateRecords+dates.beforeChartRecords,chronologyIssues=packet.registrationChronology.withIssuesRecords,sealIssues=packet.firstSealChronology.withIssuesRecords;notice.value=`已导出验证清单：前瞻用途声明${d.prospectiveDeclared}条、${packet.prospectiveQuestions}题；排除测试${d.tests}条，旧版或补封存${d.legacy}条，非前瞻${d.nonProspective}条，校验未通过${d.invalid}条。${dateIssues?'其中期限需复核'+dateIssues+'条。':''}${chronologyIssues?'前瞻时序需复核'+chronologyIssues+'条。':''}${sealIssues?'首次封存时序需复核'+sealIssues+'条。':''}未计算准确率。`;}catch(e){notice.value=e.message;}finally{busy.value=false;}}
async function importReading(e){if(busy.value)return;const file=e.target.files?.[0];if(!file)return;busy.value=true;try{if(file.size>10_000_000)throw new Error('独立解读文件超过10MB。');const next=await prepareIndependentImport(await file.text(),records.value);records.value=next.records;if(!save())return;const id=currentId.value;if(currentRecord.value){const audit=await verifyQimenRecord(currentRecord.value);if(currentId.value===id)auditState.value=audit;}notice.value=`独立解读已追加${next.added}条，跳过相同的${next.duplicates}条；原报告保留，不自动计准确率。`;}catch(e){notice.value=e.message;}finally{busy.value=false;e.target.value='';}}
</script>

<template>
 <div class="qimen-workbench" data-page-shell>
  <header class="qm-heading"><span class="origin-eyebrow">TIME / SPACE / EVIDENCE</span><h1>奇门遁甲<span>。</span></h1><p><InkText text="先定其问，后观其局。" /></p><span class="qm-profile-pill">{{ profile.name }} <i></i> 生活解读</span></header>
  <nav class="qm-tabs" aria-label="奇门工作区"><button @click="chooseTab('ask')" :class="{active:tab==='ask'}">一 · 定其问</button><button @click="chooseTab('chart')" :class="{active:tab==='chart'}" :disabled="!chart">二 · 观其局</button><button @click="chooseTab('rules')" :class="{active:tab==='rules'}">规则与验证</button><button @click="chooseTab('records')" :class="{active:tab==='records'}">研习档案 <span>{{ records.length }}</span></button></nav>
  <p v-if="!QIMEN_CAST_ENABLED" class="qm-notice" role="status">{{ QIMEN_PAUSED_MESSAGE }} <button class="origin-link" @click="chooseTab('records')">查看历史档案</button></p>
  <p v-if="notice" class="qm-notice" role="status">{{ notice }}</p>
  <section v-if="tab==='ask'&&!QIMEN_CAST_ENABLED" class="qm-casting-paused" aria-labelledby="qm-paused-title"><span class="origin-eyebrow">奇门研习</span><h2 id="qm-paused-title">起卦暂时关闭。</h2><p>已有档案、原始报告与规则资料仍可查阅。</p><div><button class="origin-gold-button" @click="chooseTab('records')">查看历史档案</button><button class="origin-link" @click="chooseTab('rules')">查看规则与验证</button></div></section>
  <div v-if="QIMEN_CAST_ENABLED" v-show="tab==='ask'">
   <div class="qm-modes" role="group" aria-label="提问方式">
    <button type="button" :disabled="busy" :aria-pressed="guided" @click="guided=true;error=notice=''">生活解读</button>
    <button type="button" :disabled="busy" :aria-pressed="!guided" @click="guided=false;error=notice=''">自定义研习</button>
   </div>
   <QimenLifeForm v-show="guided" ref="lifeForm" :now="now" :busy="busy" :error="error" @edit="error=''" @submit="build" />
  <section v-show="!guided" class="qm-ask">
   <div class="qm-form-intro"><span class="origin-eyebrow">01 / 确认同一件事</span><h2>你问的，<br>就是要回答的。</h2><p>谁问、问谁、什么事、何时为限。<br>每一个问题，都保留原来的意思。</p><div class="qm-honest-note"><b>当前开放范围</b><p>可查看基础盘、刑支与三奇入墓等条件、固定版本原文和外部核对结果。原始报告封存，回访追加；限定求职及借贷追讨组合可给待验证倾向，具体日期与其余综合判断仍待核。</p><button class="origin-link" @click="chooseTab('rules')">查看已实现的规则 <ArrowUpRight :size="14"/></button></div></div>
   <form class="qm-case-form" @submit.prevent="build({...form,timePrecision})">
    <div class="qm-form-row"><label>求测人<input v-model="form.asker" maxlength="60" required placeholder="本人或明确的求测角色"/></label><label>相关方<span>选填</span><input v-model="form.subject" maxlength="100" placeholder="对方公司、招聘方等角色"/></label></div>
    <label>记录用途<select v-model="form.purpose"><option>研习记录</option><option>前瞻观察</option><option>回顾研读</option><option>界面测试</option></select><span>前瞻观察须在结果未知时记录；测试例不纳入后续验证。</span></label>
    <label>所问事项<select v-model="form.category"><option>回款</option><option>求职</option><option>合作</option><option>其他</option></select></label><p class="qm-field-hint">{{ categoryPrompts[form.category] }}</p>
    <label v-if="methodCases.length">具体事项类型<select v-model="form.methodCase"><option value="">尚未明确，或属于其他类型</option><option v-for="m in methodCases" :key="m.id" :value="m.id">{{ m.label }}</option></select><span>匹配时可查看教材取用与宫位关系；不同业务环节不自动套用。</span></label>
    <label v-if="form.methodCase==='civil-job-self'">本人出生年干支<span>选填</span><select v-model="form.natalGz"><option value="">不确定或暂不提供</option><option v-for="gz in QIMEN_NATAL_GANZHI" :key="gz" :value="gz">{{gz}}</option></select><span>已知时填写，用于年命观察路径；与日干观察同一人。不确定可留空，不按生肖猜填。</span></label>
    <label>逐项问题<span>每行一个，最多八项</span><textarea v-model="form.questions" maxlength="1600" rows="4" required :placeholder="formPrompts.questions"></textarea></label>
    <QimenPartnerQuestionCheck v-if="form.methodCase==='joint-business'" :questions="formQuestions"/>
    <label>当前进展与已知事实<span>选填；作为背景记录，不计入预测命中</span><textarea v-model="form.situation" maxlength="1600" rows="2" :placeholder="formPrompts.situation"></textarea></label>
    <label>起局时间精度<select v-model="timePrecision"><option value="minute">只确定到分钟</option><option value="second">已核实到秒</option></select></label>
    <div class="qm-form-row"><label>起局时间 · 北京时间<input v-model="form.date" type="datetime-local" :step="timePrecision==='second'?1:60" min="1901-01-01T00:00" max="2099-12-31T23:59:59" required/></label><label>判断截止日期<input v-model="form.deadline" type="date" required/></label></div>
    <p class="qm-method-scope">只知分钟时不必补猜秒数；若这一分钟内交节，会保留暂定盘并提示核实。</p>
    <label>怎样算成功？<input v-model="form.success" maxlength="240" required :placeholder="formPrompts.success" aria-describedby="qm-success-hint"/></label><p id="qm-success-hint" class="qm-field-hint">{{formPrompts.hint}}</p>
    <details v-if="formQuestions.length>1" class="qm-criteria"><summary>逐题成功标准（可选）</summary><p class="qm-field-hint">留空沿用上面的共用标准。部分回收、全额回收等目标不同时，请分别填写。修改题目或顺序后，请重新核对对应标准。</p><label v-for="row in form.questionCriteria" :key="row.index">第{{row.index}}题成功标准<span>{{row.question}}</span><input v-model="row.success" maxlength="240" placeholder="留空沿用共用标准"/></label></details>
    <label class="qm-checkbox"><input v-model="form.progressChanged" type="checkbox"/>同一事项有实质进展或资料更正，需要另立记录</label><label v-if="form.progressChanged">新进展或更正说明<input v-model="form.progressNote" maxlength="500" required placeholder="说明新事实或更正内容，原始记录仍保留。"/></label>
    <details class="qm-inline-rules"><summary>{{ profile.name }} · {{ profile.zone }} <ChevronDown :size="13"/></summary><p>{{ profile.dayBoundary }}；交节按实际时刻；符头分元；{{ profile.center }}。本版不混用飞盘、置闰或茅山定局。</p></details>
    <p v-if="error" class="qm-error" role="alert">{{ error }}</p><button class="origin-gold-button" type="submit" :disabled="busy">{{ busy ? '正在封存' : '确认问题，起局' }} <ArrowUpRight :size="17"/></button><p class="qm-field-hint">在本机计算与保存；可导出原问题、完整盘面、版本和回访。</p>
   </form>
  </section>
  </div>
  <section v-if="tab==='chart'&&chart" id="qimen-output" class="qm-output">
   <QimenLifeReport v-if="report.life" @locate="locatePalace" :report="report" @export="exportReport" @again="chooseTab('ask')"/>
   <QimenPlainReport v-else :report="report" @export="exportReport"/>
   <details :key="currentId" ref="professional" class="qm-professional-report" :open="!report.questions.some(q=>q.plainAnswer)"><summary>查看排盘、规则与逐项专业依据</summary>
   <p v-if="report.caseInfo.natalGz" class="qm-tiny">本人出生年干支：{{report.caseInfo.natalGz}} · 年命与日干观察同一求职者。</p>
   <QimenEvidence :chart="chart" :report="report" :audit="auditState" :record="currentRecord"/>
   <p v-if="chart.starFuyin||chart.doorFuyin" class="qm-state-line">{{ [chart.starFuyin?'九星伏吟':'',chart.doorFuyin?'八门伏吟':''].filter(Boolean).join(' · ') }} · 位置状态，不单独判断成败</p>
   <div class="qm-result-heading"><div><span class="origin-eyebrow">02 / 可复核的盘面</span><h2>{{ chart.dun }}遁{{ chart.ju }}局 <span>{{ chart.term }} · {{ chart.yuan }}元</span></h2><p>{{ chart.input.replace('T',' ') }} 北京时间 · {{ chart.yearGz }} {{ chart.monthGz }} {{ chart.dayGz }} {{ chart.hourGz }}</p></div><button class="origin-link" @click="exportReport"><Download :size="15"/> 导出本局</button></div>
   <div class="qm-chart-layout"><div><div class="qm-chart-caption"><span>上南 · 下北 · 左东 · 右西</span><span>时旬空 {{ chart.voids }}</span></div><div class="qm-nine-grid"><button v-for="n in GRID" :key="n" @click="selected=n" :class="{chosen:selected===n,central:n===5,chief:chart.chief.starTarget===n}" :aria-label="chart.cells[n].name+'宫'" :aria-pressed="selected===n"><span class="qm-cell-top"><span>{{ chart.cells[n].spirit||'中宫' }}</span><small>{{ chart.cells[n].name }}</small></span><template v-if="n!==5"><strong>{{ chart.cells[n].star }}<small v-if="chart.cells[n].companion">· 禽</small></strong><span class="qm-cell-door">{{ chart.cells[n].door }}门</span><span class="qm-cell-stems"><span><i>天</i>{{ chart.cells[n].heaven }}<small v-if="chart.cells[n].heavenExtra">{{ chart.cells[n].heavenExtra }}寄</small></span><span><i>地</i>{{ chart.cells[n].earth }}<small v-if="chart.cells[n].earthExtra">{{ chart.cells[n].earthExtra }}寄</small></span></span><span class="qm-cell-flags">{{ chart.cells[n].flags.join(' · ')||'—' }}</span></template><template v-else><strong>五</strong><span class="qm-cell-door">地 {{ chart.earth[5] }}</span><small>天禽随芮 · 中五寄坤</small></template></button></div><div class="qm-chief-strip"><span>值符 {{ chart.chief.star }} → {{ PALACES[chart.chief.starTarget].name }}</span><span>值使 {{ chart.chief.door }}门 → {{ PALACES[chart.chief.doorTarget].name }}</span></div></div>
   <aside class="qm-palace-reading"><span class="origin-eyebrow">点击九宫，逐层查看</span><h3>{{ currentCell.name }}宫<span>{{ currentCell.direction }} · {{ currentCell.element }}</span></h3><h4>盘面事实</h4><p>{{ palaceReading.facts }}</p><h4>星门结构</h4><p>{{ palaceReading.structure }}</p><h4>需要一并检查</h4><p>{{ palaceReading.caution }}</p><p class="qm-tiny">星门五行及本位解释属于传统符号阅读，不能据此确认现实事件。</p></aside></div>
   <details class="qm-calculation"><summary>起局过程与规则出处 <ChevronDown :size="15"/></summary><ol><li v-for="(step,i) in chart.steps" :key="i"><span>0{{ i+1 }}</span><p>{{ step.text }} <a :href="sources.find(s=>s.id===step.id)?.url" target="_blank" rel="noopener noreferrer">[{{ step.id }}]</a></p></li></ol><p class="qm-tiny">规则版本 {{ chart.profile }} · {{ chart.calendarVersion }}；交节与日界需与同口径排盘交叉复核。</p></details>
   <div v-if="report" class="qm-report"><header><span class="origin-eyebrow">03 / 按原问题逐项回答</span><h2>所问不变，依据分明。</h2></header><div class="qm-case-confirm"><span>求测人：{{ report.caseInfo.asker }}</span><span>相关方：{{ report.caseInfo.subject||'未提供' }}</span><span>期限：{{ report.caseInfo.deadline }}</span><p>成功标准：{{ report.caseInfo.success }}</p><p v-if="report.caseInfo.situation">已知事实：{{ report.caseInfo.situation }}</p></div><article v-for="item in report.questions" :key="item.index" class="qm-answer"><span class="origin-eyebrow">问题 0{{ item.index }}</span><h3>{{ item.question }}</h3><p v-if="item.successCriterion">本题成功标准：{{item.successCriterion}}</p><b>{{ item.conclusion }}</b><p>{{ item.answer }}</p><p class="qm-tiny">{{ item.timing }}</p><QimenQuestionReading v-if="item.reasoning" :reading="item.reasoning" :assessment="item.ruleAssessment"/></article>
    <div class="qm-report-columns"><section><h3>起局与取用</h3><p>{{ selectionName('day') }}：{{ report.selection.dayPalaces.map(n=>PALACES[n].name+'宫').join('、') }}；{{ selectionName('hour') }}：{{ report.selection.hourPalaces.map(n=>PALACES[n].name+'宫').join('、') }}。</p><p>{{ report.selection.note }}</p></section><section><h3>结构与相反信息</h3><p>{{ report.relation }}相生相克本身不等于成功或失败。</p><p>{{ report.contrary.length?report.contrary.join('；'):'基础观察宫未触发本版已实现的位置标记；这不代表已覆盖全部条件。' }}</p></section></div>
    <QimenModernStudy v-if="report.modernStudy" :study="report.modernStudy"/><QimenIndependentReadings :record="currentRecord"/><QimenRuleAssessmentReview :record="currentRecord"/>
    <section class="qm-action-note"><h3>应期、条件与行动参考</h3><p>{{ categoryPrompts[report.caseInfo.category] }}</p><p>先以现实凭证核对以上成功标准。当前尚未核齐应期方法的采用条件，不硬报日期，也不将未回答的问题算作命中。</p><p class="qm-tiny">{{ report.boundary }}</p></section>
   </div>
   </details>
    <section class="qm-feedback"><div><span class="origin-eyebrow">04 / 结果发生后，再回看</span><h3>把真实结果留下来。</h3><p>结果和时间分开记录。{{ report.questions.some(q=>q.ruleAssessment?.issued)?'本报告含待验证的传统规则倾向，真实事前记录与结果仍需独立核实。':'本报告未形成已登记的事件预测。' }}独立解读另行封存核验，不自动计算准确率。</p></div><div><div class="qm-form-row"><label>事项实际结果<select v-model="feedback.result"><option>未到期</option><option>按期全部达成</option><option>部分达成</option><option>未达成</option><option>无法核实</option></select></label><label>时间结果<select v-model="feedback.timing"><option>未核实</option><option>期限内</option><option>超过期限</option><option>尚未发生</option></select></label></div><label>实际发生日期<input v-model="feedback.actualDate" type="date"/></label><label>实际结果与凭证摘要<textarea v-model="feedback.actual" maxlength="2000" rows="3" placeholder="记录实际到账、书面通知等；背景中已知的信息不计命中。"></textarea></label><QimenQuestionFeedback :results="feedback.questionResults" :questions="report.questions"/><button class="origin-link" :disabled="busy" @click="saveFeedback"><Check :size="16"/> 保存回访</button></div></section>
  </section>
  <QimenEvidence v-if="tab==='rules'" mode="rules"/>
  <section v-if="tab==='records'" class="qm-records"><div class="qm-result-heading"><div><span class="origin-eyebrow">原问题 / 原始盘面 / 版本 / 后续反馈</span><h2>研习档案。</h2></div></div><div class="qm-archive-actions"><button class="origin-link" @click="exportArchive"><Download :size="15"/> 导出全部档案</button><button class="origin-link" :disabled="busy" @click="importFile.click()"><Upload :size="15"/> 导入并核验</button><button class="origin-link" :disabled="busy||!records.length" @click="exportMasked"><Download :size="15"/> 导出无结果研读包</button><input ref="importFile" type="file" accept=".json,application/json" hidden @change="importArchive"/><button class="origin-link" :disabled="busy||!records.length" @click="readingFile.click()"><Upload :size="15"/> 导入独立解读</button><input ref="readingFile" type="file" accept=".json,application/json" hidden @change="importReading"/></div><details class="qm-validation-tools"><summary>验证准备清单</summary><p>按保存的方法、版本、目标和逐题标准分组，列出未判断与资料缺项；测试记录排除。清单只供核验准备，不计算命中率。</p><button class="origin-link" :disabled="busy||!records.length" @click="exportValidationInventory"><Download :size="15"/> 导出验证分组清单</button></details><p class="qm-tiny">导入前逐条核验摘要与追加历史，同编号冲突不覆盖。研读包隐藏回访结果；是否为真实前瞻记录，仍需独立核验。</p><div class="qm-record-stats"><span><b>{{ stats.total }}</b>原始记录</span><span><b>{{ stats.awaiting }}</b>待回访</span><span><b>{{ stats.feedback }}</b>已记录实际结果</span><span><b>—</b>预测准确率 · 未验证</span></div><p v-if="!records.length" class="qm-empty">{{QIMEN_CAST_ENABLED?'先确认一个问题，完成第一份起局记录。':'当前浏览器没有历史档案。可导入已导出的档案查看。'}}</p><button v-for="r in records" :key="r.id" class="qm-record" @click="openRecord(r)"><span>{{ r.report.chart.input.replace('T',' ') }} · {{ reviewReadiness(r).purpose }}</span><h3>{{ r.report.life ? r.report.caseInfo.subject + " · " : "" }}{{ r.report.questions[0]?.question }}</h3><small>{{ r.report.reportVersion||'旧版未记录报告版本' }} · {{ r.report.profile }} · {{ r.report.chart.dun }}遁{{ r.report.chart.ju }}局</small><small>求测人：{{ r.report.caseInfo.asker }} · {{ r.feedback?.result||'待回访' }}{{ r.parentId?' · 有前序记录':'' }}</small><small class="qm-record-readiness">{{ reviewReadiness(r).state }}</small><ArrowUpRight :size="16"/></button></section>
  <button class="origin-link qm-return" @click="$emit('home')"><ArrowLeft :size="15"/> 返回观易</button>
 </div>
</template>

<style scoped>
.qm-modes{display:flex;gap:6px;margin:0 0 30px;border-bottom:1px solid #a1824438}
.qm-modes button{padding:12px 20px;min-height:44px;color:#b8a98e;background:none;font:16px var(--serif)}
.qm-modes button[aria-pressed=true]{color:#e7c788;border-bottom:2px solid #d9b87d;background:#ba965315}
.qm-casting-paused{padding:60px 0 100px;max-width:760px}.qm-casting-paused h2{font:400 clamp(28px,5vw,44px)/1.6 var(--serif);color:#e1d1b2;margin:20px 0}.qm-casting-paused p{font-size:16px;color:#aa9e89;line-height:2}.qm-casting-paused>div{display:flex;gap:28px;align-items:center;flex-wrap:wrap;margin-top:30px}.qm-casting-paused button{min-height:44px}
</style>

<style scoped>
.qm-validation-tools{border-top:1px solid #a1824438;margin:20px 0;padding-top:10px;min-width:0}.qm-validation-tools summary{font-size:12px;color:#baa06e;cursor:pointer;line-height:2;min-height:44px;display:list-item;padding:10px 0}.qm-validation-tools p{font-size:12px;line-height:2;color:#a99b81;max-width:760px;overflow-wrap:anywhere}.qm-validation-tools button{margin:8px 0 16px}
.qm-professional-report{border:0;border-top:1px solid #a1824438;margin:28px 0;padding:18px 0 0;min-width:0}.qm-professional-report>summary{color:#baa06e;font-size:13px;line-height:2;cursor:pointer;padding:12px 0;min-height:44px}.qm-professional-report[open]>summary{margin-bottom:28px}
</style>
