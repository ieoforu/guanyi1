<script setup>
import {computed,onBeforeUnmount,ref,shallowRef,watch} from 'vue';
import {observationRequest,traceObservationWindow} from '../ziweiObservationWindow.js';
import {ZIWEI_QUERY_HOURS} from '../ziweiQueryNavigation.js';

const props=defineProps({candidate:Object,guide:Object,interpretation:Object,topicId:String,date:String,timeIndex:Number});
const emit=defineEmits(['select-date']);
const request=computed(()=>observationRequest(props));
const reading=shallowRef(null),busy=ref(false),progress=ref(''),problem=ref('');
let revision=0;
function stop(){
 revision++;
 busy.value=false;reading.value=null;problem.value='';progress.value='';
}
watch([()=>props.candidate,()=>props.interpretation,()=>props.timeIndex,()=>props.topicId,
 ()=>JSON.stringify(request.value)],stop,{flush:'sync'});
onBeforeUnmount(stop);
async function compare(){
 stop();busy.value=true;
 const key=revision;
 try{
  const result=await traceObservationWindow({...props},{cancelled:()=>key!==revision,progress:t=>{if(revision===key)progress.value=t;}});
  if(revision!==key)return;
  if(result.status==='ready')reading.value=result;
  else if(result.status!=='cancelled')problem.value=result.reason;
 }catch(e){if(revision===key)problem.value=e.message||'无法核实整段，请重新排盘。';}
 finally{if(revision===key)busy.value=false;}
}
function go(row){
 if(!reading.value?.segments.includes(row)||request.value.status!=='ready')return;
 emit('select-date',{date:row.from,scope:'monthly'});
}
const within=row=>props.date>=row.from&&props.date<=row.to;
const print=band=>band.direct.map(r=>r.star+'化'+r.kind).join('、')||'未直接落入';
</script>

<template>
 <section v-if="guide.plan.canTime" class="observation" aria-label="应期分段">
  <h5>应期分段 · {{guide.focus.name}}</h5>
  <p v-if="request.status!=='ready'" role="status">{{request.reason}}</p>
  <template v-else>
   <p>{{request.from}} 至 {{request.to}} · {{ZIWEI_QUERY_HOURS[timeIndex]}} · {{request.source}}</p>
   <p class="muted">大限看阶段背景，流年看当年，流月看细节。逐段比较承化星的本命原位，保留没有直接联系的时段。分界日期只表示运限变化。</p>
   <button type="button" v-if="!reading&&!busy" @click="compare">比较整段 {{request.days}} 天</button>
   <button type="button" v-if="busy||reading" @click="stop">{{busy?'取消计算':'收起分段'}}</button>
   <span v-if="busy" role="status">　{{progress}}</span>
   <p v-if="problem" role="alert">{{problem}}</p>
   <div v-if="reading" class="segments">
    <p>共 {{reading.segments.length}} 段 · 生年四化在本命{{reading.anchor}}<span>　{{print(reading.segments[0].bands[0])}}</span></p>
    <details v-for="row in reading.segments" :key="row.from" :class="{current:within(row)}" :open="within(row)">
     <summary><span>{{row.from}} 至 {{row.to}}</span><small>{{row.summary}}{{within(row)?' · 当前':''}}</small></summary>
     <p class="muted">{{row.label}} · {{row.caption}}。{{row.mixed?'分别核对实际进展和付出的代价，不能直接断作成败。':''}}</p>
     <div class="bands">
      <div v-for="band in row.bands.slice(1)" :key="band.key">
       <small>{{band.name}} · {{band.ganzhi}}</small><b>{{print(band)}}</b>
       <span v-if="band.moving.length">{{band.name}}{{reading.anchor}}另见{{band.moving.join('、')}}</span>
      </div>
     </div>
     <p v-if="row.repeated.length" class="muted">{{row.repeated.join('、')}}跨层重复，仍属同一星位。</p>
     <button type="button" @click="go(row)">查看 {{row.from}} 流月盘</button>
    </details>
   </div>
  </template>
 </section>
</template>

<style scoped>
.observation{margin:18px 0;padding:18px 20px;border:1px solid #b296b04d;border-radius:8px;background:#241b2b66;line-height:1.8;color:#e3d9e9;overflow-wrap:anywhere;font-size:15px}
.observation h5{font-size:18px;color:#eacb99;margin:0;font-weight:500}
.observation p{margin:8px 0}.muted,.observation small,.bands span{font-size:14px;color:#c6b6ce}
.observation button{font:inherit;font-size:14px;cursor:pointer;min-height:42px;max-width:100%;padding:6px 15px;border-radius:6px;border:1px solid #b19365a6;background:#34293d;color:#f0d5a2}
.observation details{border-top:1px solid #9a88a440;padding:0}.observation details[open]{padding-bottom:14px}
.observation summary{padding:11px 0;min-height:44px;cursor:pointer}.observation summary small{display:inline-block;margin-left:12px}
.observation .current summary,.current summary small{color:#f1ce97}.observation :focus-visible{outline:2px solid #ebc886}
.bands{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:14px 0}.bands div{display:grid;align-content:start;padding-left:12px;border-left:2px solid #967b53}.bands b{font-weight:500}
@media(max-width:650px){.bands{grid-template-columns:1fr}.observation{padding:14px}.observation summary small{display:block;margin:4px 0 0 18px}}
</style>
