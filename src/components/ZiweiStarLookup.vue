<script setup>
import {ref,computed,watch} from 'vue';
import {filterZiweiStarLookup,ZIWEI_STAR_LOOKUP_CATEGORIES} from '../ziweiStarLookup.js';
const props=defineProps({model:Object});const emit=defineEmits(['select-star','read-star','clear-reading']);
const query=ref(''),kind=ref('all');
const matches=computed(()=>filterZiweiStarLookup(props.model,query.value,kind.value));
watch(()=>props.model,()=>{query.value='';kind.value='all';},{flush:'sync'});
watch([query,kind,()=>props.model],()=>emit('clear-reading'),{flush:'sync'});
function readStar(row,event){if(!matches.value.includes(row)||row.status!=='ready')return;emit('read-star',{row,returnElement:event?.currentTarget||null});}
</script>
<template>
 <details class="zsl" aria-label="查星与本命原位定位"><summary>查星：回到本命原位</summary><p>按当前候选的本命星曜与十二神清单查找；同名记录按类别和宫位分别列出。</p><p>支持软件名录中的简繁星名和部分字查找，结果保留本次清单原名。</p>
  <div class="zsl-controls"><label>输入星名<input v-model="query" type="search" maxlength="32" autocomplete="off" placeholder="如紫微，或输入部分星名"></label><label>清单类别<select v-model="kind"><option value="all">全部类别</option><option v-for="category in ZIWEI_STAR_LOOKUP_CATEGORIES" :key="category.id" :value="category.id">{{category.label}}</option></select></label><button v-if="query" type="button" @click="query=''">清空查找</button></div>
  <p v-if="!query.trim()">输入星名后，可定位所在宫位，或直接展开该星的本命条目；看完可返回原查找结果。</p><p v-else role="status">找到 {{matches.length}} 条匹配记录。<template v-if="!matches.length">可换用部分星名，或选择全部类别。</template></p>
  <p v-if="matches.some(r=>r.listType==='cycle')">十二神记录按当前软件清单列位，名称与各家条文的对应另核。</p>
  <ul v-if="matches.length"><li v-for="r in matches" :key="r.id"><strong>{{r.name}}</strong><p>{{r.kindLabel}}{{r.listType==='cycle'?'（软件清单）':''}} · 本命清单：{{r.palace}}（{{r.ganzhi||r.branch}}）<template v-if="r.brightness"> · {{r.brightness}}</template><template v-if="r.mutagen"> · 生年化{{r.mutagen}}</template></p><p v-if="r.sameNameCount>1">本次清单有 {{r.sameNameCount}} 条同名记录，逐处核对。</p><p v-if="r.reason">待核：{{r.reason}}</p><button type="button" :disabled="r.status!=='ready'" @click="$emit('select-star',r)">定位到本命{{r.palace}}<template v-if="r.listType==='cycle'">的{{r.kindLabel}}栏目</template></button><button type="button" :disabled="r.status!=='ready'" @click="readStar(r,$event)">查看{{r.name}}的本命条目</button></li></ul>
  <details v-if="model?.issues?.length"><summary>清单待核项</summary><p v-for="issue in model.issues" :key="issue">{{issue}}</p><p>当前匹配结果只来自已提供的清单。</p></details>
 </details>
</template>
<style scoped>
.zsl{min-width:0;border-block:1px solid #ad8cbd30;margin:18px 0;padding:8px 0}.zsl summary{font-size:14px;line-height:1.9;color:#cdb2d8;cursor:pointer;min-height:44px;padding:10px 0;overflow-wrap:anywhere}.zsl p,.zsl label{font-size:13px;line-height:1.9;color:#bca4c8;overflow-wrap:anywhere}.zsl-controls{display:flex;flex-wrap:wrap;align-items:end;gap:14px}.zsl label{display:grid;gap:7px;flex:1 1 180px;min-width:0;max-width:100%}.zsl input,.zsl select,.zsl button{box-sizing:border-box;max-width:100%;min-width:0;min-height:44px;font:inherit;font-size:14px;color:#dfcae7;background:#201627;border:1px solid #ae8fbe49;border-radius:4px;padding:9px 12px}.zsl input,.zsl select{width:100%}.zsl li button{margin:5px 10px 5px 0}.zsl button{cursor:pointer;white-space:normal;overflow-wrap:anywhere}.zsl button:disabled{opacity:.55;cursor:default}.zsl ul{list-style:none;padding:0;margin:18px 0}.zsl li{min-width:0;border-top:1px solid #ad8cbd25;padding:16px 0}.zsl strong{font-weight:500;color:#e0c28f}.zsl summary:focus-visible,.zsl button:focus-visible,.zsl input:focus-visible,.zsl select:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>
