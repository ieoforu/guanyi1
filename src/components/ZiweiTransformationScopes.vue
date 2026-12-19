<script setup>
defineProps({review:Object});
const status=s=>s==='different'?'承化星有差异':s==='same'?'查表承星相同':s==='not-started'?'尚未进入':s==='partial'?'部分待核':'资料待核';
</script>
<template>
 <details v-if="review" class="zts" aria-label="本题各层四化表对照"><summary>四化查表：本题各层用到的天干，有何差异</summary><p v-if="review.reason">{{review.reason}}</p><template v-else><p>{{review.summary}}</p><p>当前完整配置：{{review.activeTable}}<span v-if="review.queryDate">；查询日 {{review.queryDate}}</span><span v-if="review.queryHour"> · {{review.queryHour}}</span><span v-if="review.effectiveDate">；采用日 {{review.effectiveDate}}</span>。</p><p class="zts-note">{{review.boundary}}</p><p>{{review.decision}}</p>
  <details v-for="layer in review.layers" :key="layer.key" :aria-label="layer.label+'的四化查表'"><summary>{{layer.label}}<span v-if="layer.stem"> · {{layer.stem}}干</span> · {{status(layer.status)}}</summary><p v-if="layer.scopeNote" class="zts-note">{{layer.scopeNote}}</p><p v-if="layer.reason">{{layer.reason}}</p><article v-for="row in layer.rows" :key="row.kind"><h5>化{{row.kind}} · {{status(row.status)}}</h5><dl><template v-for="v in row.values" :key="v.id"><dt>{{v.title}}</dt><dd><p v-if="v.position">{{v.star}}化{{row.kind}} → 本命{{v.position.palace}}（{{v.position.ganzhi}}）</p><p v-else>{{v.reason}}</p><a :href="v.source.url" target="_blank" rel="noopener noreferrer">{{v.source.title}}</a><small v-if="v.id==='wang-annotation'"> · {{v.source.locator}}；其余未改项沿陆氏正文保留，印次未核</small></dd></template></dl></article></details>
 </template></details>
</template>
<style scoped>
.zts{margin:24px 0;border-block:1px solid #b699c435;padding:8px 0;min-width:0}.zts summary{font-size:14px;line-height:1.9;color:#d0b3da;min-height:44px;padding:10px 0;cursor:pointer;overflow-wrap:anywhere}.zts p,.zts dt{font-size:14px;line-height:1.95;color:#c2aacd;overflow-wrap:anywhere}.zts details,.zts article{border-top:1px solid #ad8cbd28;margin-top:14px;padding-top:9px}.zts h5{font-size:15px;font-weight:500;line-height:1.9;color:#dfc18e;margin:10px 0}.zts dd{margin:0 0 15px}.zts dt{color:#d3b8dd;margin-top:15px}.zts .zts-note,.zts small{font-size:12px;line-height:1.9;color:#a58bb2}.zts small{overflow-wrap:anywhere}.zts a{font-size:12px;line-height:1.9;color:#ceb0d8;text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere}
</style>
