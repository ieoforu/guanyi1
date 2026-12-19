<script setup>
import {computed,ref,watch} from 'vue';
const props=defineProps({patterns:Object,roles:{type:Array,default:()=>[]}});
const selected=ref(1);
watch(()=>props.patterns,()=>{selected.value=props.roles[0]?.palace||props.patterns?.palaces[0]?.number||1;},{immediate:true});
const current=computed(()=>props.patterns?.palaces.find(p=>p.number===Number(selected.value)));
const roleNames=n=>props.roles.filter(r=>r.palace===n).map(r=>r.label).join('、');
const sources=items=>[...new Set(items.map(x=>`${x.sectionId} · 正文${x.printedPages.join('、')}页`))].join('；');
const constraints=computed(()=>{
 if(!current.value)return [];
 const p=current.value,out=p.pressure?[`${p.door}门克宫，门迫`]:[];
 for(const s of p.stemConditions){
  if(s.instrumentPunishment)out.push(`${s.text}临本仪刑支宫${s.isChiefInstrument?'（本旬旬首仪）':''}`);
  if(s.modernQiTomb)out.push(`${s.text}临主本三奇墓宫`);
  if(s.qiPalaceControl)out.push(`${s.text}受宫五行所克`);
  for(const e of s.qiEarthControls)out.push(`${s.text}遇${e.text}所克`);
 }
 return out;
});
</script>

<template>
 <details v-if="patterns&&current" class="qm-patterns">
  <summary>十干组合与完整格局</summary>
  <p>{{ patterns.basis }}</p>
  <article v-for="g in patterns.global" :key="g.id" class="qm-pattern-global"><h4>{{ g.name }}</h4><p>{{ g.facts.join(' · ') }}。{{ g.note }}</p><small>{{ sources([g.source]) }}</small></article>
  <label>选择宫位核对组合<select v-model="selected"><option v-for="p in patterns.palaces" :key="p.number" :value="p.number">{{ p.name }}宫{{ roleNames(p.number)?' · '+roleNames(p.number):'' }}</option></select></label>
  <h4>{{ current.name }}宫 <small>{{ current.door }}门 · {{ current.spirit }}</small></h4>
  <div v-if="constraints.length" class="qm-pattern-constraints"><span>本宫需同时考虑</span><ul><li v-for="x in constraints" :key="x">{{ x }}</li></ul><small>主本129—130页；现代三奇墓与古典附注分开。</small></div>
  <h5>天盘加地盘 · 干叠索引</h5>
  <div class="qm-pattern-pairs"><article v-for="p in current.pairs" :key="p.id"><h5>{{ p.heaven.text }} + {{ p.earth.text }}</h5><b>{{ p.name }}</b><small>{{ p.labelKind }}{{ p.aliases.length?' · 又名'+p.aliases.join('、'):'' }}</small><p v-if="p.note">{{ p.note }}</p><p v-for="x in p.exceptions" :key="x" class="qm-pattern-exception">{{ x }}；原书基本吉释不能直接沿用。</p><small>{{ sources(p.sourceRefs) }}</small></article></div>
  <h5>完整组成 · 已满足的位置条件</h5>
  <p v-if="!current.groups.length">本宫未满足本版登记的完整组合条件。</p>
  <article v-for="g in current.groups" :key="g.id" class="qm-pattern-group"><h4>{{ g.names.join(' / ') }}</h4><small>{{ g.assessment }}</small><p>{{ g.factText.join(' · ') }}</p><p v-if="g.names.length>1">以上名称共用同一组位置依据，合并为一项。</p><p v-if="g.pairIds.length">与上方干叠共用基础条件，不能重复累加。</p><p v-for="x in g.notes" :key="x">{{ x }}</p><p v-for="x in g.exceptions" :key="x" class="qm-pattern-exception">{{ x }}；已触发原书忌项。</p><small>{{ sources(g.sourceRefs) }}</small></article>
  <p v-for="x in current.limitations" :key="x" class="qm-pattern-exception">{{ x }}</p>
  <details class="qm-pattern-checks"><summary>九遁条件逐项核对</summary><article v-for="d in current.nineDun" :key="d.id"><h5>{{ d.name }} · {{ d.met?'条件齐备':'条件未齐' }}</h5><p v-for="(v,i) in d.variants" :key="i">{{ d.variants.length>1?'取法'+(i+1)+'：':'' }}需{{ v.required.join('、') }}；{{ v.missing.length?'尚缺'+v.missing.join('、'):'本宫条件齐备' }}。</p></article></details>
  <p class="qm-pattern-foot">{{ patterns.boundary }}</p><small>{{ patterns.version }}<br>{{ patterns.coverage }}</small>
 </details>
</template>

<style scoped>
.qm-patterns{border-top:1px solid #a1824438;margin:24px 0;padding-top:18px;color:#a99b81;min-width:0}.qm-patterns>summary,.qm-pattern-checks>summary{font-size:12px;line-height:2.5;min-height:36px;color:#c1a572;cursor:pointer}.qm-patterns p,.qm-patterns li{font-size:12px;line-height:2.2;color:#a99b81;margin:12px 0}.qm-patterns label{display:block;font-size:11px;color:#b29a72;margin:24px 0 18px}.qm-patterns select{display:block;width:100%;max-width:100%;min-height:44px;padding:9px 12px;margin-top:9px;border:1px solid #9c7c433d;border-radius:2px;background:#0d0e0b;color:#c5ae83;font-size:12px}.qm-patterns h4{font:20px/1.8 'SimSun',serif;color:#ccb58a;margin:25px 0 18px}.qm-patterns h4>small{font:11px/2 sans-serif;display:inline-block;margin-left:12px}.qm-patterns h5{font-size:12px;font-weight:400;line-height:2;color:#b99f71;margin:20px 0 12px}.qm-patterns small{display:block;font:10px/2 sans-serif;color:#8d7d61;margin-top:8px;overflow-wrap:anywhere}.qm-patterns b{font:400 18px/2 'SimSun',serif;color:#c6af83}.qm-pattern-pairs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:16px 0 25px}.qm-pattern-pairs>article{border:1px solid #9c7c432b;padding:16px;min-width:0}.qm-pattern-pairs h5{margin:0 0 8px}.qm-pattern-pairs p{font-size:11px}.qm-pattern-group{padding:0 0 18px;border-bottom:1px solid #9c7c4326}.qm-pattern-group h4{font-size:18px;margin-bottom:5px}.qm-pattern-constraints,.qm-pattern-global{padding:15px;border:1px solid #9c7c433b;margin:20px 0}.qm-pattern-constraints>span{font-size:11px;color:#c4a277}.qm-pattern-constraints ul{padding-left:16px;margin:10px 0}.qm-pattern-constraints li{margin:4px 0}.qm-pattern-global h4{margin:0}.qm-patterns .qm-pattern-exception{color:#c3a084;border-left:1px solid #a7784a66;padding-left:12px}.qm-pattern-checks{border-top:1px solid #9c7c432b;padding-top:16px;margin-top:24px}.qm-pattern-checks article{border-bottom:1px solid #9c7c4326;padding-bottom:8px}.qm-pattern-foot{border-left:1px solid #9c7c4355;padding-left:13px}
@media(max-width:760px){.qm-pattern-pairs{grid-template-columns:1fr;gap:12px}.qm-pattern-pairs>article{padding:15px}.qm-patterns h4{font-size:19px}.qm-pattern-group h4{font-size:18px}.qm-patterns h4>small{display:block;margin-left:0}}
</style>
