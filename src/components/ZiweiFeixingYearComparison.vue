<script setup>
defineProps({review:Object});
const caption=r=>r.status==='held'?(r.hasDifferences?'部分待核，已核项目有差异':'资料待核'):r.status==='same'?'所列事实一致':'条件或位置有差异';
</script>
<template>
 <section v-if="review" class="zfy-compare" :aria-label="review.ariaLabel||'飞星年度候选核对'">
  <h5>{{review.displayTitle||'飞星资料年度'}} · {{caption(review)}}</h5>
  <details v-for="facet in review.facets" :key="facet.key"><summary>{{facet.displayTitle}} · {{caption(facet)}}</summary>
   <article v-for="v in facet.values" :key="v.candidateId"><p><strong>{{v.label}} · {{v.available?(v.state==='not-started'?'明确尚未进入':'依据可核对'):'待核'}}</strong>：{{v.text}}</p><details v-if="v.checks.length"><summary>{{facet.checkTitle||'逐项年宫与飞化'}}</summary><p v-for="c in v.checks" :key="c.id">{{c.text}}</p><p>{{v.qualification}}</p></details></article>
  </details>
  <p>{{review.boundary}}</p><p v-for="s in review.sources" :key="s.url">依据：<a :href="s.url" target="_blank" rel="noopener noreferrer">{{s.title}}</a> · {{s.locator}}。{{s.identity}}</p>
 </section>
</template>
<style scoped>
.zfy-compare{border-top:1px solid #ae8fbe30;padding:17px 0;margin:16px 0}.zfy-compare h5{font-size:15px;line-height:1.9;font-weight:500;color:#d5b88e;margin:0 0 14px}.zfy-compare p{font-size:13px;line-height:2;color:#a18bad;overflow-wrap:anywhere}.zfy-compare article>p{font-size:14px;color:#b6a2c4}.zfy-compare strong{font-weight:400;color:#d4bddf}.zfy-compare summary{cursor:pointer;min-height:44px;padding:10px 0;color:#cbb0d5;font-size:14px;line-height:1.9;overflow-wrap:anywhere}.zfy-compare details{border-top:1px solid #ae8fbe20;padding:8px 0}.zfy-compare summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.zfy-compare a{color:#ceb0da;text-decoration:underline;text-underline-offset:3px}
</style>
