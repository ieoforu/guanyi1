<script setup>
import {ref,watch,onBeforeUnmount,markRaw} from 'vue';
import {compareZiweiTimeBases} from '../ziweiTimeBasisComparison.js';
import {PROFESSIONAL_TOPICS} from '../ziweiTopicCatalog.js';
import {BASIS_LABELS} from '../ziweiProfessionalChart.js';
import ZiweiSynthesisSensitivity from './ZiweiSynthesisSensitivity.vue';
import ZiweiTimeBasisPeriodComparison from './ZiweiTimeBasisPeriodComparison.vue';
import ZiweiNatalPairComparison from './ZiweiNatalPairComparison.vue';
import ZiweiTimeBasisCoverage from './ZiweiTimeBasisCoverage.vue';
const props=defineProps({packet:Object,interpretation:Object,topicId:String,date:String,timeIndex:Number});
defineEmits(['select-topic']);
const result=ref(null),busy=ref(false),progress=ref(''),error=ref('');let token=0;
function reset(){token++;busy.value=false;progress.value='';result.value=null;error.value='';}
watch(()=>props.packet,reset);onBeforeUnmount(reset);
async function compare(){
 const current=++token;busy.value=true;result.value=null;error.value='';
 try{const r=await compareZiweiTimeBases(props.packet.input,{shouldCancel:()=>current!==token,onProgress:p=>{if(current===token)progress.value=`${p.done}/${p.total}`;},onDetail:p=>{if(current===token)progress.value=`${p.label} · ${p.phase==='samples'?'时间样本':'候选盘'} ${p.processed}/${p.total}`;}});if(current===token&&r.status!=='cancelled')result.value=markRaw(r);}catch(e){if(current===token)error.value=e.message;}finally{if(current===token){busy.value=false;progress.value='';}}
}
const fmt=s=>s?.replace('T',' ')||'—';
</script>
<template>
 <section class="ztb" aria-label="出生时间基准对照"><h4>北京时间换成真太阳时，盘面有变化吗</h4><p>使用本次已提交的出生记录，分别按北京时间、当地钟表时、地方平太阳时和真太阳时排盘。安星、四化表、年界、闰月及换日规则保持不变。</p><p>本盘采用：{{BASIS_LABELS[packet.input.calculationBasis]}}。这里的对照不会替换当前命盘。</p><button type="button" :disabled="busy" @click="compare">{{busy?'正在核对时间基准 '+progress:'比较四种时间基准'}}</button><button v-if="busy" type="button" @click="reset">取消时间基准比较</button><p v-if="error" role="alert">{{error}}</p>
 <template v-if="result"><ZiweiTimeBasisCoverage :input="packet.input" :groups="result.groups"/><div class="ztb-groups"><article v-for="g in result.groups" :key="g.basis" :aria-label="g.label+'排盘结果'"><h5>{{g.label}}<small v-if="g.basis===packet.input.calculationBasis">本盘所选</small></h5><p v-if="g.status==='held'">暂缓：{{g.reason}}</p><template v-else><section v-for="c in g.candidates" :key="c.id"><p class="ztb-time">{{fmt(c.time.calculationTime)}} · {{c.time.hour}} · {{c.time.policyLabel}}</p><p>命宫{{c.chart.life}} · 身宫{{c.chart.body}} · {{c.chart.fiveElementsClass}}</p><details><summary>核对这份候选的原记录与校正量</summary><p>原记录：{{fmt(c.recordRangeStart)}}<template v-if="c.recordRangeStart!==c.recordRangeEnd"> 至 {{fmt(c.recordRangeEnd)}}</template>；UTC{{c.time.recordOffset}}。</p><p>还原北京时间：{{fmt(c.time.standardTime)}}。</p><p v-if="c.time.solar">经度校正 {{c.time.solar.longitudeCorrectionMinutes.toFixed(2)}} 分钟；当日均时差 {{c.time.solar.equationOfTimeMinutes.toFixed(2)}} 分钟。地方平太阳时采用经度校正；真太阳时在此基础上再加当日均时差。</p><p v-else>出生经度未提供，未计算太阳时。</p></details></section></template></article></div>
 <p v-if="result.natalGroups.length">所列本命盘面共 {{result.natalGroups.length}} 组。日期与钟表记录仍逐候选保留；盘面相同也要分别计算运限和主题依据。</p><details v-for="(g,i) in result.natalGroups" :key="g.id"><summary>盘面第{{i+1}}组 · {{i?'与第一组逐宫对照':'查看对应的时间基准与候选'}}</summary><ul><li v-for="m in g.members" :key="m.id">{{m.label}}</li></ul><template v-if="i"><p>对照第一组：{{g.referenceLabel}}；本组代表：{{g.label}}。</p><p v-for="d in g.differences.summary" :key="d.key">{{d.label}}：第一组 {{d.left}}；本组 {{d.right}}。</p><article v-for="d in g.differences.palaces" :key="d.branch"><h5>{{d.branch}}宫</h5><p>第一组：{{d.left}}</p><p>本组：{{d.right}}</p></article></template></details>
 <ZiweiNatalPairComparison v-if="result.packet.candidates.length>1" :packet="result.packet"/>
 <div v-if="result.packet.candidates.length>1" class="ztb-reading"><label>继续比较哪一主题<select :value="topicId" @change="$emit('select-topic',$event.target.value)"><option v-for="t in PROFESSIONAL_TOPICS" :key="t.id" :value="t.id">{{t.name}}</option></select></label><p>以下按当前查询 {{date}}、{{['早子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥','晚子'][timeIndex]}}时，逐份独立计算这 {{result.packet.candidates.length}} 份候选的主题依据；待核口径不纳入已核比较。查询日期和时辰沿页面设置，不另作太阳时校正。</p><ZiweiSynthesisSensitivity :packet="result.packet" :topic-id="topicId" :date="date" :time-index="timeIndex"/></div><ZiweiTimeBasisPeriodComparison :packet="result.packet" :interpretation="interpretation" :topic-id="topicId" :date="date" :time-index="timeIndex"/><p>{{result.boundary}}</p></template>
 </section>
</template>
<style scoped>
.ztb{margin:26px 0;padding-top:22px;border-top:1px solid #ae8dbe35;min-width:0}.ztb h4{font-size:17px;font-weight:500;color:#dfc28f;line-height:1.9}.ztb h5{font-size:15px;font-weight:500;color:#d4b9df;line-height:1.9;margin:0}.ztb p,.ztb li{font-size:13px;line-height:2;color:#bda5c9;overflow-wrap:anywhere}.ztb button{font:inherit;font-size:14px;min-height:44px;border:1px solid #a98db54a;border-radius:4px;background:#2c2034;color:#dec6e6;padding:8px 15px;margin:5px 12px 5px 0;cursor:pointer}.ztb button:disabled{opacity:.5}.ztb-groups{display:grid;grid-template-columns:1fr 1fr;gap:16px 28px;margin-top:22px}.ztb article,.ztb section section{min-width:0;border-top:1px solid #ae8dbe25;padding-top:12px;margin-top:12px}.ztb small{display:block;font-size:12px;color:#d7b787}.ztb summary{font-size:14px;line-height:1.9;min-height:44px;padding:10px 0;color:#d2b7dd;cursor:pointer;overflow-wrap:anywhere}.ztb details{min-width:0}.ztb .ztb-time{color:#dfc28f}.ztb-reading{margin-top:26px}.ztb label{max-width:360px;display:grid;gap:10px;font-size:14px;color:#d1b5dc}.ztb select{width:100%;min-width:0;font:inherit;min-height:44px;padding:9px;background:#1b1422;color:#d9c3e2;border:1px solid #ac8fbc4a;border-radius:4px}.ztb ul{padding-left:20px}@media(max-width:600px){.ztb-groups{grid-template-columns:1fr}.ztb h4{font-size:16px}}
</style>
