<script setup>
import {computed,ref,watch} from 'vue';
import {ziweiQuestionPeriodComparisonTargets,selectZiweiPeriodComparisonTarget} from '../ziweiQuestionPeriodComparisonTargets.js';
import ZiweiQuestionPeriodComparison from './ZiweiQuestionPeriodComparison.vue';
const props=defineProps({packet:Object,interpretation:Object,topicId:String,date:String,timeIndex:Number,mode:{type:String,default:'candidate'}});
const timeBases=computed(()=>props.mode==='time-basis');
const targets=computed(()=>ziweiQuestionPeriodComparisonTargets(props.packet,props.interpretation,props.topicId,props.date));
const selected=ref(''),year=ref(null),target=computed(()=>targets.value.find(t=>t.id===selected.value)),yearChoice=computed(()=>year.value==='all'?'all':Number(year.value));
// Browsing another day must not reset a still-valid event/year selection.
// Packet, question and range edits still invalidate the child computation.
watch([targets,selected],()=>{const next=selectZiweiPeriodComparisonTarget(targets.value,selected.value,year.value);selected.value=next.id;year.value=next.year;},{immediate:true});
</script>
<template>
 <details v-if="timeBases||packet?.candidates.length>1" class="ztp" :aria-label="timeBases?'不同时间基准的事件期限比较':'出生候选的事件期限比较'">
  <summary>{{timeBases?'把不同时间基准放回所问期限':'逐候选核对所问期限'}}</summary>
  <template v-if="targets.length">
   <p>本次问题：{{interpretation.inquiryText}}</p>
   <p v-if="timeBases">沿用“主题解读”中的问题、发生标准与提问参考日期；每种基准独立还原出生资料，再在同一事件或阶段内逐日计算。</p>
   <p v-else>比较范围独立于上方的单份阅读。先按全部候选选择事件与年份，再逐份核对；当前选中盘的缺项不隐藏其他候选可计算的日期。</p>
   <label>候选比较：核对哪个事件或阶段<select v-model="selected"><option v-for="t in targets" :key="t.id" :value="t.id">{{t.label}}{{t.status==='held'?' · 待核':''}}</option></select></label>
   <p v-if="target?.status==='held'">{{target.reason}}</p>
   <template v-else-if="target">
    <label>候选比较：共同核对的范围<select v-model="year"><option v-if="target.years.length>1" value="all">整个所问期限（全部可计算年份）</option><option v-for="y in target.years" :key="y" :value="y">{{y}}年</option></select></label>
    <p>年份入口取各候选可计算范围的并集；每份候选仍按自身出生日期和排盘界限裁切，不把其他候选可算的日期补给它。</p>
   </template>
   <details v-if="target"><summary>逐候选核对本项可计算范围</summary><p v-for="c in target.candidates" :key="c.candidateId">{{c.label}}：{{c.status==='ready'?c.ranges.map(r=>r.from+' 至 '+r.to).join('；'):'待核，'+c.reason}}。</p></details>
   <ZiweiQuestionPeriodComparison :packet="packet" :interpretation="interpretation" :topic-id="topicId" :target-id="selected" :year="yearChoice" :time-index="timeIndex" :date="date" :enabled="target?.status==='ready'"/>
   <p>{{timeBases?'比较保留每种基准与换日候选的身份；盘面分组相同也逐份计算。所列一致、差异或持续不用于选择一种时间基准，不构成事件结果或发生窗口。':'各候选的完整、部分待核与缺覆盖日期分别保留；不以所列一致或差异选择出生时刻，也不据此确定事件结果或发生窗口。'}}</p>
  </template>
  <p v-else>要比较具体期限，请先在“主题解读”填写所问事件、起止时间和发生标准；现实选择、他人动机与未明确的期限不自动生成时间段。</p>
 </details>
</template>
<style scoped>
.ztp{min-width:0;border-top:1px solid #ae8dbe30;margin-top:24px;padding-top:9px}.ztp summary{font-size:14px;line-height:1.9;min-height:44px;padding:9px 0;color:#d2b7dd;cursor:pointer;overflow-wrap:anywhere}.ztp p{font-size:13px;line-height:2;color:#bda5c9;overflow-wrap:anywhere}.ztp label{display:grid;gap:8px;margin:16px 0;font-size:14px;color:#d1b5dc}.ztp select{width:100%;max-width:100%;min-width:0;min-height:44px;font:inherit;padding:9px;background:#1b1422;color:#d9c3e2;border:1px solid #ac8fbc4a;border-radius:4px}.ztp details{min-width:0}
</style>
