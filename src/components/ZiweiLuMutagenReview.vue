<script setup>
import {computed} from 'vue';
import {reviewLuMutagens} from '../ziweiLuMutagens.js';
const props=defineProps({candidate:Object});
const r=computed(()=>reviewLuMutagens(props.candidate));
const text=s=>`${s.star} · 本命${s.palace} ${s.ganzhi}`;
</script>
<template><details class="zlm" aria-label="陆氏正文与王氏补注四化"><summary>同一本书，正文与补注的四化有何不同</summary><p>{{r.sources.body.identity}}</p><p v-if="r.status==='held'" role="status">{{r.reason}}</p><template v-else><p>本候选采用{{r.stem}}年干。当前完整十干表{{r.activeMatchesBody?'与陆氏正文表相同':r.activeMatchesAnnotation?'与王氏补注采用表相同':'与这两张资料表未完全对应'}}。</p><article v-for="row in r.rows" :key="row.kind"><h5>化{{row.kind}} · {{row.different?'正文与补注承星不同':'正文与补注承星相同'}}</h5><p>陆氏正文：{{text(row.body)}}<br>王氏补注：{{text(row.annotation)}}<br>当前采用：{{text(row.active)}}</p></article><details><summary>十干完整表与推导范围（禄、权、科、忌）</summary><p v-for="row in r.tableRows" :key="row.stem">{{row.stem}}干<br>正文：{{row.body.join('、')}}<br>补注采用：{{row.annotation.join('、')}}</p><p>{{r.sources.annotation.distinction}}</p></details><p>{{r.boundary}}</p></template><p v-for="s in r.sources" :key="s.id">来源：<a :href="s.url" target="_blank" rel="noopener noreferrer">{{s.title}}</a> · {{s.locator}}。</p></details></template>
<style scoped>.zlm{border-top:1px solid #ae8dbe30;margin:26px 0;padding:9px 0}.zlm summary{min-height:44px;font-size:15px;line-height:1.9;padding:10px 0;color:#d1b4dc;cursor:pointer}.zlm p{font-size:13px;line-height:2;color:#b69dc3;overflow-wrap:anywhere}.zlm article{border-top:1px solid #ae8dbe25;padding:17px 0}.zlm h5{font-size:15px;font-weight:500;color:#ddbd8f;line-height:1.9;margin:0}.zlm a{color:#cdb0d8;text-decoration:underline;text-underline-offset:3px}</style>
