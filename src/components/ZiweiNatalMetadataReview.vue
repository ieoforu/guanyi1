<script setup>
import {ziweiNatalMetadataText} from '../ziweiNatalMetadata.js';
defineProps({review:Object});
</script>
<template>
 <details v-if="review" class="znmr" aria-label="本命显示资料逐项核对"><summary>本命显示资料：逐项核对<span v-if="review.status!=='ready'"> · 部分待核</span></summary>
  <p>沿本次采用设置核对 {{review.engine}} 的显示资料。当前清单与重算参照分别列出。</p><p v-if="review.pending.length" role="status">待核项目：{{review.pending.join('、')}}。其余已对应字段继续分别保留。</p>
  <ul><li v-for="row in review.rows" :key="row.key" :data-metadata-field="row.key"><strong>{{row.label}} · {{row.status==='ready'?'对应':'待核'}}</strong><p>当前清单：{{ziweiNatalMetadataText(row.actual)}}</p><p>重算参照：{{ziweiNatalMetadataText(row.expected)}}</p><p v-if="row.reason">{{row.reason}}</p></li></ul><p>{{review.boundary}}</p>
 </details>
</template>
<style scoped>
.znmr{margin:20px 0;min-width:0;border-block:1px solid #b699c435;padding:6px 0}.znmr summary{min-height:44px;padding:10px 0;font-size:14px;line-height:1.9;color:#d2b5dc;cursor:pointer;overflow-wrap:anywhere}.znmr p,.znmr li{font-size:13px;line-height:1.95;color:#bca5c8;overflow-wrap:anywhere}.znmr ul{padding-left:22px}.znmr li{margin:18px 0}.znmr strong{font-weight:500;color:#ddc08e}.znmr p{margin:8px 0}.znmr summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>
