<script setup>
import {computed} from 'vue';
import {reviewWangPairs} from '../ziweiWangPairs.js';
import {reviewWangReferencedPairs,wangReferencedPairMemberText} from '../ziweiWangReferencedPairs.js';
const props=defineProps({chart:Object,branchIndex:Number});
const report=computed(()=>reviewWangPairs(props.chart,props.branchIndex));
const referenced=computed(()=>reviewWangReferencedPairs(props.chart,props.branchIndex));
const text=members=>members.map(s=>s.name+'在'+s.palace+'（'+s.branch+'）').join('；');
</script>
<template>
 <details class="zw-pairs"><summary>对星是否一起出现：逐对核对位置</summary><p v-if="report.status==='held'">{{report.reason}}</p><template v-else><p>以{{report.anchor}}（{{report.branch}}）为本宫，检查文献列出的17组对星。原位同宫、互照与会合分别呈现，不把“成对”换成分数。</p>
  <p>{{report.nameBasis.note}}</p>
  <p v-if="report.matches.some(r=>r.relation==='anchor-trine')">{{report.anchorTrineBasis.note}}</p>
  <article v-for="r in report.matches" :key="r.id"><h5>{{r.stars.join('、')}} <small>{{r.label}}</small></h5><p>{{text(r.members)}}。</p></article><p v-if="!report.matches.length">本次未见符合已核位置关系的对星；其他位置和单星联系仍分别保留。</p>
  <details><summary>查看其余对星与未成立条件</summary><article v-for="r in report.rows.filter(r=>r.status!=='matched')" :key="r.id"><h5>{{r.stars.join('、')}}</h5><p>{{text(r.members)}}{{r.members.length?'。':''}}{{r.reason}}</p></article></details><p>{{report.boundary}}</p></template>
  <p class="zw-pairs-source">依据：<a :href="report.source.url" target="_blank" rel="noopener noreferrer">{{report.source.title}}</a>，PDF 第120—122页；出版版本仍待核。</p>
  <details><summary>借星参照后，哪些对星进入同一范围</summary><p v-if="referenced.status==='held'">{{referenced.reason}}</p><template v-else><p>沿用本宫及三方四正，空宫逐宫参照对宫完整星系，再查看两颗星各自怎样进入。第124页例题着重查看辅弼、昌曲、三台八座、龙池凤阁及台辅封诰；这里不把五对齐全单独认作百官朝拱。</p><p v-if="!referenced.complete">部分成员或参照条件待核；以下保留已知位置与路径。</p>
   <article v-for="r in referenced.present" :key="r.id"><h5>{{r.stars.join('、')}} <small>{{r.requiresReference?'经空宫参照进入':'两星本有原位进入'}}{{r.exampleListed?' · 源例列及':''}}</small></h5><p v-for="s in r.members" :key="s.name">{{wangReferencedPairMemberText(s)}}。</p><p>{{r.nativeLabel?'相对当前本宫的原位关系：'+r.nativeLabel+'。':'本项未列入上方以当前本宫为起点的已核原位关系；两颗星在来源宫的位置仍如上保留。'}}</p></article><p v-if="!referenced.present.length">尚无两星都已明确进入的项目，其他原位与未齐条件继续保留。</p>
   <details><summary>查看参照后仍在范围之外及待核项目</summary><article v-for="r in referenced.rows.filter(r=>r.status!=='present')" :key="r.id"><h5>{{r.stars.join('、')}}</h5><p>{{r.members.map(wangReferencedPairMemberText).join('；')}}。{{r.reason}}</p></article></details><p>{{referenced.boundary}}</p></template><p class="zw-pairs-source">依据：<a :href="referenced.source.url" target="_blank" rel="noopener noreferrer">{{referenced.source.title}}</a>，PDF 第116—118、120—122、124页。</p></details>
 </details>
</template>
<style scoped>
.zw-pairs{border-top:1px solid #ad8bb935;margin-top:18px;padding:8px 0}.zw-pairs summary{min-height:44px;padding:10px 0;font-size:15px;color:#cbb0d7;cursor:pointer;line-height:1.8}.zw-pairs article{padding:15px 0;border-top:1px solid #ad8bb925}.zw-pairs h5{font-size:15px;font-weight:500;color:#dfc6e6;line-height:1.9;margin:0}.zw-pairs h5 small{display:block;font-size:12px;font-weight:400;color:#d0b28a}.zw-pairs p{font-size:14px;color:#b6a0c3;line-height:2;overflow-wrap:anywhere}.zw-pairs details{border-top:1px solid #ad8bb925}.zw-pairs .zw-pairs-source{font-size:12px;color:#a38aaf}.zw-pairs a{color:#cbb0d7;text-decoration:underline;text-underline-offset:3px}
</style>
