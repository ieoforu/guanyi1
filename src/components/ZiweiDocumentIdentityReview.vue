<script setup>
import {computed} from 'vue';
import {reviewZiweiSourceDocumentObservations} from '../ziweiSourceDocumentObservations.js';
const props=defineProps({source:Object});
const review=computed(()=>reviewZiweiSourceDocumentObservations(props.source));
</script>
<template>
 <details v-if="review" class="zdir" aria-label="文件内标注与印本身份">
  <summary>文件内标注与印本身份</summary>
  <p>{{review.reason}}</p>
  <template v-if="review.status==='matched-file'">
   <p>指定文件共 {{review.filePages}} 页。以下只列已检查位置，不表示逐页核完全部附页。</p>
   <dl><template v-for="row in review.observations" :key="row.label"><dt>{{row.label}}</dt><dd>{{row.value}}<small>{{row.locator}}</small><small>{{row.boundary}}</small></dd></template></dl>
   <p>仍待核对：</p><ul><li v-for="item in review.pending" :key="item">{{item}}</li></ul>
  </template>
  <p>{{review.boundary}}</p>
 </details>
</template>
<style scoped>
.zdir{min-width:0;overflow-wrap:anywhere;border-top:1px solid #ad8cbd25;margin-top:10px;padding-top:6px}.zdir summary{min-height:44px;padding:9px 0;color:#d0b3da;font-size:14px;line-height:1.9;cursor:pointer}.zdir p,.zdir dl,.zdir li{font-size:13px;line-height:1.95;color:#bda5c9}.zdir dt{font-weight:600;color:#d0b3da;margin-top:12px}.zdir dd{margin:3px 0 0 12px;min-width:0}.zdir small{display:block;font-size:12px;line-height:1.9;color:#a48bad}.zdir ul{padding-left:18px}.zdir summary:focus-visible{outline:2px solid #deb98b;outline-offset:3px}
</style>
