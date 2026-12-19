<script setup>
import {computed} from 'vue';
import {reviewZiweiTimeBasisCoverage} from '../ziweiRangeCoverage.js';
import {BASIS_LABELS} from '../ziweiProfessionalChart.js';
import ZiweiRangeCoverage from './ZiweiRangeCoverage.vue';
const props=defineProps({input:Object,groups:Array});
const review=computed(()=>reviewZiweiTimeBasisCoverage(props.input,props.groups));
const covered=computed(()=>review.value.rows.filter(r=>r.status==='ready').map(r=>BASIS_LABELS[r.basis]).join('、'));
const unavailable=computed(()=>review.value.rows.filter(r=>r.status==='held'));
</script>
<template>
 <section v-if="review.status!=='not-requested'" class="ztbc" aria-label="四种基准的原钟表范围复查">
  <h5>先核对共同的原钟表范围</h5><p>这里核对的是原始记录的采样点及记录偏移，发生在四种排盘时间基准换算之前。候选盘数量和换日分支另行比较。</p>
  <template v-if="review.coverage"><p>已对应同一覆盖明细：{{covered}}。</p><ZiweiRangeCoverage :packet="{rangeCoverage:review.coverage}"/></template>
  <p v-else role="status">{{review.reason}}</p>
  <p v-if="unavailable.length">有 {{unavailable.length}} 种基准的覆盖尚待核；计算条件不足不代表钟表时刻不存在。</p>
  <ul v-if="unavailable.length"><li v-for="r in unavailable" :key="r.basis">{{BASIS_LABELS[r.basis]}}：{{r.reason}}</li></ul>
  <details v-if="review.conflict"><summary>逐基准查看尚未合并的明细</summary><section v-for="r in review.rows.filter(r=>r.coverage)" :key="r.basis"><h6>{{BASIS_LABELS[r.basis]}}</h6><ZiweiRangeCoverage :packet="{rangeCoverage:r.coverage}"/></section></details>
 </section>
</template>
<style scoped>
.ztbc{min-width:0;margin:22px 0;padding:15px 0;border-block:1px solid #ae8dbe35}.ztbc h5,.ztbc h6{font-size:15px;line-height:1.9;font-weight:500;color:#d4b9df;margin:0}.ztbc p,.ztbc li{font-size:13px;line-height:2;color:#bda5c9;overflow-wrap:anywhere}.ztbc ul{padding-left:22px}.ztbc summary{min-height:44px;font-size:14px;line-height:1.9;padding:10px 0;color:#d2b7dd;cursor:pointer;overflow-wrap:anywhere}.ztbc summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>
