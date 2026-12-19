<script setup>
import {computed,ref,watch,onUnmounted} from 'vue';
import {createZiweiDecisionDraft,createZiweiDecisionOption,reviewZiweiDecisionComparison} from '../ziweiDecisionComparison.js';
const props=defineProps({question:String,realContext:String});
const emit=defineEmits(['context-ready']);
const draft=ref(createZiweiDecisionDraft());
let optionSerial=2,conditionSerial=1;
watch(()=>props.question,()=>{draft.value=createZiweiDecisionDraft();optionSerial=2;conditionSerial=1;});
// A declaration belongs to the wording that was checked. Keep the user's
// basis for review, but never transfer its met/unmet status to a new condition.
watch(()=>draft.value.constraints.map(c=>({id:c.id,text:c.text.trim()})),(current,previous)=>{
 const before=new Map(previous.map(c=>[c.id,c.text]));
 for(const c of current)if(before.has(c.id)&&before.get(c.id)!==c.text)for(const o of draft.value.options){
  const a=o.assessments[c.id];
  if(a){a.recheck=a.recheck||{condition:before.get(c.id)};a.status='unknown';}
 }
},{flush:'sync'});
const review=computed(()=>reviewZiweiDecisionComparison(draft.value));
const fields=[{key:'benefits',label:'已知条件与希望获得的结果',placeholder:'分别写清已承诺的条件与个人期待。'},{key:'costs',label:'成本与需要投入的资源',placeholder:'例如时间、支出、通勤、搬迁与退出成本。'},{key:'deadline',label:'期限、承诺与可调整余地',placeholder:'例如回复期限、开始日期、合同约束及能否延期。'},{key:'verification',label:'还要核实什么、向谁确认',placeholder:'例如由对方书面确认待遇、地点或实际职责。'}];
const statusText=s=>({'condition-unmet':'有必要条件标注不符合','conditions-missing':'尚未列出必要条件','conditions-unconfirmed':'必要条件尚待核对','conditions-reported-met':'所列必要条件均已标注符合'}[s]||'待整理');
const checkText=s=>({'reported-unmet':'你标注不符合','reported-met':'你标注符合，并填写了依据','basis-missing':'已标注符合，依据尚未填写','unknown':'待核实'}[s]||'待核实');
watch(()=>review.value.status==='ready'&&review.value.options.every(o=>o.named&&o.fields.some(f=>f.text)),value=>emit('context-ready',value),{immediate:true});
onUnmounted(()=>emit('context-ready',false));
function setAssessment(o,id,key,value){if(!o.assessments[id])o.assessments[id]={status:'unknown',basis:''};o.assessments[id][key]=value;if(key==='status'&&['met','unmet'].includes(value))delete o.assessments[id].recheck;}
function addCondition(){if(draft.value.constraints.length<6)draft.value.constraints.push({id:'condition-'+(++conditionSerial),text:''});}
function removeCondition(id){draft.value.constraints=draft.value.constraints.filter(c=>c.id!==id);for(const o of draft.value.options)delete o.assessments[id];}
function addOption(){if(draft.value.options.length<4)draft.value.options.push(createZiweiDecisionOption('option-'+(++optionSerial)));}
</script>
<template>
 <section class="zdc" aria-label="现实选项逐项比较">
  <h4>把现实选项放在一起比较</h4>
  <p>先写每个选择的已知条件，再核必要条件和还缺的资料。此处只使用你填写的信息。</p>
  <details v-if="realContext?.trim()"><summary>对照上方补充的现实资料</summary><p class="zdc-quote">{{realContext}}</p><p class="zdc-note">原文保留供对照，尚未自动归入任何选项，也未核实其中内容。</p></details>
  <fieldset class="zdc-conditions"><legend>哪些条件必须满足</legend><p class="zdc-note">逐条填写，例如地点、开始日期或可承受的投入。未填写的行不参与核对。</p><div v-for="(c,i) in draft.constraints" :key="c.id" class="zdc-condition"><label :for="'zdc-'+c.id">必要条件{{i+1}}</label><div><input :id="'zdc-'+c.id" v-model="c.text" maxlength="240" placeholder="写清可核实的必要条件"><button type="button" :aria-label="'移除必要条件'+(i+1)" @click="removeCondition(c.id)">移除</button></div></div><button type="button" :disabled="draft.constraints.length>=6" @click="addCondition">添加必要条件</button></fieldset>
  <p v-if="review.duplicateNames?.length" role="status">有选项使用相同名称，请改成便于区分的名称。</p>
  <div class="zdc-options"><article v-for="(o,i) in draft.options" :key="o.id" :aria-label="'现实选项'+(i+1)"><header><h5>选项{{i+1}}</h5><button v-if="draft.options.length>2" type="button" :aria-label="'移除选项'+(i+1)" @click="draft.options=draft.options.filter(x=>x.id!==o.id)">移除</button></header><label>选项{{i+1}}名称<input v-model="o.name" maxlength="100" placeholder="例如现岗位、A公司、B公司"></label><label v-for="f in fields" :key="f.key">{{f.label}}<textarea v-model="o[f.key]" rows="2" maxlength="1600" :placeholder="f.placeholder"/></label><fieldset v-for="c in review.constraints" :key="c.id" class="zdc-check"><legend>{{c.text}}</legend><p v-if="o.assessments[c.id]?.recheck" class="zdc-note">必要条件已更改，请重新核对并标注。原条件：{{o.assessments[c.id].recheck.condition||"未填写"}}；原依据保留供复核。</p><label>核对状态<select :value="o.assessments[c.id]?.status||'unknown'" @change="setAssessment(o,c.id,'status',$event.target.value)"><option value="unknown">待核实</option><option value="met">符合（本人标注）</option><option value="unmet">不符合（本人标注）</option></select></label><label>{{o.assessments[c.id]?.recheck?'原填写依据（供复核）':'依据与信息来源'}}<textarea :value="o.assessments[c.id]?.basis||''" @input="setAssessment(o,c.id,'basis',$event.target.value)" rows="2" maxlength="800" placeholder="写清谁提供、哪份说明或仍缺哪项确认。"/></label></fieldset></article></div>
  <button type="button" :disabled="draft.options.length>=4" @click="addOption">添加比较选项</button>
  <section class="zdc-review" aria-label="现实条件比较结果" aria-live="polite"><h5>当前核对到哪一步</h5><p v-if="review.status==='held'">{{review.reason}}</p><article v-for="o in review.options" :key="o.id"><h6>{{o.name}}</h6><p>{{statusText(o.status)}}。</p><p v-if="o.status==='condition-unmet'">先确认能否调整这项必要条件或选项本身；其他优势与盘面联系不能替代它。</p><p v-if="o.status==='conditions-reported-met'">这只说明所列必要条件的填写状态；仍需核实资料、比较实际取舍，不能据此认定它优于其他选项。</p><ul v-if="o.checks.length"><li v-for="c in o.checks" :key="c.id">{{c.text}}：{{checkText(c.status)}}<span v-if="c.recheck">。必要条件已更改，原条件为“{{c.recheck.condition||"未填写"}}”，请重新核对并标注</span><span v-if="c.basis">。{{c.recheck?'原依据（供复核）':'依据'}}：{{c.basis}}</span></li></ul><details><summary>对照已填资料与空缺</summary><dl><div v-for="f in o.fields" :key="f.key"><dt>{{fields.find(x=>x.key===f.key).label}}</dt><dd>{{f.text||'尚未填写'}}</dd></div></dl><p class="zdc-note">{{o.provenance}}</p></details></article><p class="zdc-note">{{review.boundary}}</p></section>
  <p class="zdc-note">仅供本次问题使用；更换问题、离开主题页签或清空资料后清空，不保存、不上传。</p>
 </section>
</template>
<style scoped>
.zdc{margin:28px 0;padding:24px 0;border-block:1px solid #b799c338;min-width:0}.zdc h4{font-size:18px;color:#e0c28f}.zdc h5,.zdc h6{font-size:16px;color:#d8bfdf;font-weight:500;margin:0}.zdc h6{color:#e0c28f}.zdc p{font-size:14px;color:#bfa7ca;line-height:1.95;overflow-wrap:anywhere}.zdc fieldset{min-width:0;border:1px solid #af8cba35;border-radius:6px;padding:18px;margin:18px 0}.zdc legend{font-size:14px;color:#d3b9dc;max-width:100%;overflow-wrap:anywhere;padding:0 7px}.zdc label{font-size:14px;display:grid;gap:8px;color:#c7b4d2;margin:15px 0;min-width:0;overflow-wrap:anywhere}.zdc input,.zdc textarea,.zdc select{box-sizing:border-box;min-width:0;width:100%;font:inherit;font-size:16px;background:#0c0b12;color:#ede5f0;border:1px solid #a88db23d;border-radius:5px;padding:10px 12px;min-height:46px;color-scheme:dark}.zdc textarea{resize:vertical}.zdc button{min-height:44px;max-width:100%;padding:8px 12px;font:inherit;font-size:14px;color:#d7c0df;background:#302137;border:1px solid #b49cc83c;border-radius:4px;cursor:pointer}.zdc button:disabled{opacity:.45;cursor:default}.zdc button:focus-visible,.zdc input:focus,.zdc select:focus,.zdc textarea:focus{outline:2px solid #d1acd4;outline-offset:2px}.zdc-condition>div{display:flex;align-items:start;gap:10px}.zdc-condition button{flex:0 0 auto}.zdc-options{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin:22px 0}.zdc-options>article{min-width:0;border:1px solid #b49cc82d;border-radius:6px;padding:20px}.zdc-options header{display:flex;justify-content:space-between;align-items:center;gap:12px}.zdc-review{margin-top:26px}.zdc-review>article{border-top:1px solid #ae8dbe25;padding:20px 0}.zdc-review li{font-size:14px;color:#bfa7ca;line-height:1.9;overflow-wrap:anywhere;margin:10px 0}.zdc-review ul{padding-left:22px}.zdc summary{font-size:14px;min-height:44px;padding:9px 0;cursor:pointer;color:#cdb2d8}.zdc dl{margin:10px 0}.zdc dt{font-size:13px;color:#a990b5}.zdc dd{margin:6px 0 16px;font-size:14px;line-height:1.9;white-space:pre-wrap;overflow-wrap:anywhere;color:#c7b4d2}.zdc .zdc-note{font-size:13px;color:#a78bb6}.zdc-quote{white-space:pre-wrap}@media(max-width:700px){.zdc-options{grid-template-columns:1fr;gap:18px}.zdc-options>article{padding:16px}.zdc fieldset{padding:14px}.zdc-condition>div{flex-wrap:wrap}.zdc-condition input{flex-basis:100%}}
</style>
