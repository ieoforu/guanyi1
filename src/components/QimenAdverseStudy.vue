<script setup>
import {computed,ref,watch} from 'vue';
const props=defineProps({adverse:Object,roles:{type:Array,default:()=>[]}}),selected=ref(1);
watch(()=>props.adverse,()=>selected.value=props.roles[0]?.palace||1,{immediate:true});
const current=computed(()=>props.adverse?.palaces.find(p=>p.number===Number(selected.value)));
const refs=g=>[...new Set(g.sourceRefs.flatMap(s=>s.printedPages))].sort((a,b)=>a-b).join('、');
</script>
<template><details v-if="adverse&&current" class="qm-adverse"><summary>常用凶格与不能忽略的例外</summary><p>{{ adverse.boundary }}</p>
 <article v-for="g in adverse.global" :key="g.name"><h4>{{ g.name }}</h4><p>{{ g.facts.join('；') }}。{{ g.note }}</p><small>主本正文{{ g.source.printedPages.join('、') }}页</small></article>
 <label>选择宫位核对制约格<select v-model="selected"><option v-for="p in adverse.palaces" :key="p.number" :value="p.number">{{p.name}}宫</option></select></label>
 <h4>{{ current.name }}宫</h4><p v-if="!current.groups.length">本宫未匹配本栏已登记的干叠制约格；不表示综合有利。</p>
 <article v-for="g in current.groups" :key="g.pairId"><h4>{{ g.names.join(' / ') }}</h4><p>{{ g.facts.join('；') }}</p><p v-for="x in g.exceptions" :key="x" class="qm-adverse-exception">{{x}}</p><p>{{g.note}}</p><small>SQ-ADVERSE · 正文{{refs(g)}}页</small></article>
 <p v-for="x in adverse.unresolved" :key="x">{{x}}</p><small>{{adverse.version}}<br>{{adverse.coverage}}</small>
</details></template>
<style scoped>
.qm-adverse{border-top:1px solid #a1824438;margin:24px 0;padding-top:18px;min-width:0}.qm-adverse>summary{font-size:12px;line-height:2.5;color:#c1a572;min-height:36px;cursor:pointer}.qm-adverse p{font-size:12px;line-height:2.2;color:#a99b81;margin:12px 0}.qm-adverse article{border-bottom:1px solid #9c7c4326;padding:8px 0 16px}.qm-adverse h4{font:400 17px/2 'SimSun',serif;color:#c7ae80;margin:18px 0 8px}.qm-adverse small{display:block;font:10px/2 sans-serif;color:#8d7d61;overflow-wrap:anywhere}.qm-adverse label{display:block;font-size:11px;color:#b29a72;margin-top:24px}.qm-adverse select{display:block;width:100%;max-width:100%;min-height:44px;margin-top:9px;padding:9px 12px;background:#0d0e0b;color:#c5ae83;border:1px solid #9c7c433d}.qm-adverse .qm-adverse-exception{border-left:1px solid #a7784a66;padding-left:12px;color:#c3a084}
</style>
