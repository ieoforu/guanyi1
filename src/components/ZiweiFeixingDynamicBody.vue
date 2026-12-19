<script setup>
import {ref,computed,watch} from 'vue';
import {reviewFeixingDynamicBody,FEIXING_SELF_PALACES} from '../ziweiFeixingDynamicBody.js';
const props=defineProps({candidate:Object,date:String,timeIndex:Number,periods:Object,topicId:String});
const layer=ref('yearly'),finance=ref(false),selectedName=ref('命宫');
watch(()=>props.topicId,id=>{finance.value=['money','home'].includes(id);},{immediate:true});
watch(()=>[props.candidate,props.date,props.timeIndex,layer.value],()=>{selectedName.value='命宫';});
const report=computed(()=>reviewFeixingDynamicBody(props.candidate,props.date,props.timeIndex,props.periods,{layer:layer.value,finance:finance.value}));
const selected=computed(()=>report.value.rows.find(p=>p.dynamicName===selectedName.value));
const route=e=>`${e.from}${e.stem}干 → ${e.star}化${e.kind} → ${e.to}（${e.toBranch}）`;
</script>
<template>
 <details class="zfb-dynamic" aria-label="动盘与本命取舍条件核对"><summary>动盘与本命：原位取舍及财务但书</summary>
  <div class="zfb-controls"><label>本节动盘层次<select v-model="layer"><option value="yearly">流年</option><option value="decadal">大限</option></select></label><label>本节条文范围<select v-model="finance"><option :value="false">通用我／他宫分类</option><option :value="true">财务方向与例外条文</option></select></label></div>
  <p :role="report.status==='held'?'status':undefined">{{report.reason}}</p><template v-if="report.status==='ready'||report.status==='partial'">
   <p>我宫按本命{{FEIXING_SELF_PALACES.join('、')}}分类，其余为本命他宫。动态宫名不改写本命身份；分类不表示占有权、获利或事件已成立。</p>
   <p v-if="finance">本节启用财务方向与但书；不把这些财务条文当作感情、考试或其他主题的专属取舍。</p><p v-else>本节未启用财务取舍，仅核动态位置与本命分类。</p>
   <label>选择动盘论事宫<select v-model="selectedName"><option v-for="p in report.rows" :key="p.dynamicName" :value="p.dynamicName">{{report.label}}{{p.dynamicName}} · 本命{{p.natal.name}}</option></select></label>
   <h5 v-if="selected">{{report.label}}{{selected.dynamicName}} · 本命{{selected.natal.name}}（{{selected.natal.ganzhi}}）</h5>
   <article v-for="f in selected?.flights||[]" :key="f.edge.id"><h5>{{f.edge.star}}化{{f.edge.kind}} · {{f.reading.groupLabel}}</h5><p>{{route(f.edge)}}；动态对应{{report.label}}{{f.dynamicFrom}} → {{report.label}}{{f.dynamicTo}}。</p><p>{{f.reading.text}}</p>
    <details><summary>这条关系核对了哪些条件</summary><p>本命来路{{f.reading.natalFrom}}、本命落点{{f.reading.natalTo}}；采用{{finance?'财务方向与例外':'通用位置'}}范围。</p><p v-for="e in f.reading.relatedEdges" :key="e.id">生年参考：{{route(e)}}。{{f.reading.birthLuStatus==='present'?'本命交友坐此生年禄，触发但书。':'本次生年禄未坐交友；不以命禄或其他宫干禄代替。'}}</p><p v-if="f.reading.birthLuStatus==='held'">生年资料不足，此处保持待核，不当作例外不存在。</p><p>{{f.reading.qualification}}</p></details>
   </article>
  </template><p class="zfb-note">{{report.boundary}}</p><p v-for="s in report.sources" :key="s.url" class="zfb-note">依据：<a :href="s.url" target="_blank" rel="noopener noreferrer">{{s.title}}</a> · {{s.locator}}。{{s.identity}}</p>
 </details>
</template>
<style scoped>
.zfb-dynamic{border-top:1px solid #ad8bb935;padding:8px 0;margin-top:22px}.zfb-dynamic summary{min-height:44px;padding:10px 0;color:#d0b3dd;font-size:15px;line-height:1.9;cursor:pointer;overflow-wrap:anywhere}.zfb-dynamic summary:focus-visible,.zfb-dynamic select:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.zfb-dynamic p{font-size:14px;line-height:2;color:#b7a2c6;overflow-wrap:anywhere}.zfb-dynamic h5{font-weight:400;font-size:15px;line-height:1.9;color:#dfc08d;margin:18px 0 9px}.zfb-dynamic article,.zfb-dynamic details{border-top:1px solid #ac89b82b;padding:7px 0;margin-top:14px}.zfb-dynamic label{display:grid;gap:8px;font-size:14px;color:#cbb0d5;margin-top:20px}.zfb-dynamic select{font:inherit;min-height:44px;max-width:100%;width:100%;background:#17101f;color:#e0cbe6;border:1px solid #b192bf50;padding:8px 10px;border-radius:4px}.zfb-controls{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.zfb-dynamic .zfb-note{font-size:12px;color:#a68cb2}.zfb-dynamic a{color:#d0b3dd;text-decoration:underline;text-underline-offset:3px}@media(max-width:520px){.zfb-controls{grid-template-columns:1fr}}
</style>
