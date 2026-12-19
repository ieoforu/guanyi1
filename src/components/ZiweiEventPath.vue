<script setup>
import {computed,ref,watch} from 'vue';
import {eventsFor,eventReading,reconcileEvent} from '../ziweiEventPath.js';
const props=defineProps({candidate:Object,topic:Object,guide:Object,interpretation:Object,date:String,timeIndex:Number});
const options=computed(()=>eventsFor(props.topic.id));
const choice=ref(''),basis=ref(false),material=ref(''),comparison=ref('');
const selected=computed(()=>props.guide.event?.id||choice.value);
const detail=computed(()=>eventReading({chart:props.candidate.chart,topic:props.topic,id:selected.value,interpretation:props.interpretation}));
const result=computed(()=>detail.value&&reconcileEvent(detail.value,{basis:basis.value,material:material.value,comparison:comparison.value}));
const editable=computed(()=>!props.guide.event&&!props.interpretation?.text&&!props.guide.boundary);
function clear(){basis.value=false;material.value='';comparison.value='';}
watch([()=>props.candidate,()=>props.topic.id,()=>props.interpretation,()=>props.date,()=>props.timeIndex],()=>{choice.value='';clear();},{flush:'sync'});
watch(selected,clear,{flush:'sync'});
watch(basis,()=>{material.value='';comparison.value='';},{flush:'sync'});
watch(material,()=>{comparison.value='';},{flush:'sync'});
</script>
<template>
 <section v-if="options.length&&(editable||guide.event)" class="path" aria-label="现实事件核对">
  <header>
   <h5>{{detail?(detail.stage||detail.name)+' · 现实核对':'核对一件具体的事'}}</h5>
   <label v-if="editable">选择事件
    <select v-model="choice" aria-label="选择核对事件">
     <option value="">查看核对清单</option>
     <option v-for="e in options" :key="e.id" :value="e.id">{{e.name}}</option>
    </select>
   </label>
  </header>
  <template v-if="detail">
   <p class="note">宫位关系以本命{{detail.anchor}}为起点。下面两宫补充事件背景，不改变运限的主宫。</p>
   <p v-for="room in [detail.main,detail.related]" :key="room.name">
    <b>{{room.name}} · {{room.subject}}</b>　{{room.role}}，{{room.stars}}<span v-if="room.marks.length">，{{room.marks.join('、')}}</span>
   </p>
   <dl>
    <dt>先固定</dt><dd>{{detail.basis}}</dd>
    <dt>过程信号</dt><dd>{{detail.signal}}</dd>
    <dt>结果凭据</dt><dd>{{detail.proof}}</dd>
   </dl>
   <p v-if="!guide.event">{{detail.counter}}</p>
   <details>
    <summary>按已知材料逐项核对</summary>
    <p class="note">只在本页选择材料状态。无需上传凭证或他人信息。过程信号若正是提问的阶段，就以该阶段的材料为准。</p>
    <label><input type="checkbox" v-model="basis"> 已明确对象、期限和发生标准</label>
    <label v-if="basis">目前的材料
     <select v-model="material">
      <option value="">尚无或资料不足</option><option value="signal">只有过程信号</option><option value="record">有对应阶段的记录</option>
     </select>
    </label>
    <label v-if="basis&&material==='record'">与原问题对照
     <select v-model="comparison">
      <option value="">尚待确认</option><option value="same">三项都符合</option>
      <option value="different">结果未达标准</option><option value="outside">对象或日期不符</option>
     </select>
    </label>
    <p role="status" class="outcome">{{result.text}}</p>
   </details>
  </template>
 </section>
</template>

<style scoped>
.path{border:1px solid #a081554f;background:#2d241f47;padding:16px 20px;margin:20px 0;border-radius:8px;font-size:15px;color:#dfd4e4;line-height:1.85;overflow-wrap:anywhere}
.path header,.path label{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.path header{justify-content:space-between}
.path h5{margin:0;font-size:18px;font-weight:500;color:#efd39d}
.path label{min-height:44px;font-size:14px}.path select{color:#eee0c7;background:#1e1723;font:inherit;max-width:100%;border-radius:6px;border:1px solid #c8a06e6b;min-height:42px;padding:6px 12px}
.path input{accent-color:#d4ba8d;width:17px;height:17px}
.path p{margin:8px 0}.path .note{font-size:14px;color:#c5b3cb}.path dl{display:grid;grid-template-columns:4.5em 1fr;gap:6px 12px;margin:14px 0}
.path dd{margin:0}.path b,.path dt,.path summary{font-weight:500;color:#e4c794}
.path details{border-top:1px solid #b3947844;margin-top:12px;padding:0}
.path summary{cursor:pointer;min-height:42px;padding:9px 0}
.outcome{border-left:2px solid #d6ae79;padding:4px 12px}.path :focus-visible{outline:2px solid #eec995}
@media(max-width:620px){.path{padding:14px}.path label{margin:6px 0}}
</style>
