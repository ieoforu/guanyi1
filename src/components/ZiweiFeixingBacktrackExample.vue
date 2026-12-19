<script setup>
import {computed} from 'vue';
import {reviewFeixingBacktrackExample} from '../ziweiFeixingBacktrackExample.js';
const props=defineProps({graph:Object,roles:Object});
const r=computed(()=>reviewFeixingBacktrackExample(props.graph,props.roles));
const route=e=>`${e.from}${e.stem}干 → ${e.star}忌 → ${e.to}（${e.toBranch}）`;
const origins=ids=>ids.map(id=>r.value.origins.find(e=>e.id===id)).filter(Boolean).map(e=>e.from==='生年'?'生年忌':e.from+'宫干忌').join('、');
</script>
<template><details class="zfb" aria-label="指定课件回溯结构复核"><summary>回溯例题：逐项条件与来源传递</summary><p>{{r.source.identity}}</p><p v-if="r.reason" role="status">{{r.reason}}</p><details v-if="r.conditions.length"><summary>本例的条件是否齐备</summary><p v-for="c in r.conditions" :key="c.id">{{c.state==='met'?'已对应':c.state==='held'?'资料待核':'尚不对应'}} · {{c.label}}<br><template v-if="c.fact">当前：{{route(c.fact)}}</template></p></details><template v-if="r.status==='matched'"><p>已列条件与课件结构相合。下面只复核指定实例的关系，不采用其现实断语。</p><article v-for="step in r.steps" :key="step.id"><h5>{{step.title}}</h5><p>{{step.text}}</p><details><summary>展开本步关系与原始来源</summary><p v-for="e in step.edges" :key="e.id">{{route(e)}}。</p><p>保留的原始身份：{{origins(step.originIds)}}。</p></details></article><p>{{r.boundary}}</p></template><p>来源：<a :href="r.source.url" target="_blank" rel="noopener noreferrer">{{r.source.title}}</a> · {{r.source.locator}}。</p></details></template>
<style scoped>.zfb{border-top:1px solid #ad8bb935;padding:8px 0;margin-top:22px}.zfb summary{min-height:44px;padding:10px 0;color:#d0b3dd;font-size:15px;line-height:1.9;cursor:pointer}.zfb p{font-size:13px;line-height:2;color:#b7a2c6;overflow-wrap:anywhere}.zfb h5{font-weight:400;font-size:15px;line-height:1.9;color:#dfc08d;margin:18px 0 9px}.zfb details,.zfb article{border-top:1px solid #ac89b82b;padding:10px 0;margin-top:14px}.zfb a{color:#cdb0d8;text-decoration:underline;text-underline-offset:3px}</style>
