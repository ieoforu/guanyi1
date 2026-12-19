<script setup>
defineProps({review:Object});
</script>
<template>
 <details v-if="review" class="qm-job-plain-review">
  <summary>{{review.title}}</summary>
  <p>{{review.guide}}</p>
  <section v-if="review.decision" aria-label="支持之外的条件核对">
   <h4>{{review.decision.title}}</h4>
   <article v-for="item in review.decision.items" :key="item.id"><h5>{{item.title}}</h5><p>{{item.explanation}}</p>
    <details v-if="item.facts.length"><summary>查看已记录的对应事实</summary><ul><li v-for="(fact,n) in item.facts" :key="n">{{fact}}</li></ul></details>
   </article><p>{{review.decision.boundary}}</p>
  </section>
  <section v-for="path in review.paths" :key="path.roleId">
   <h4>{{path.title}}</h4><p v-if="path.sharedWith">{{path.note}}</p>
   <section v-for="route in path.routes" :key="route.id">
    <h5>{{route.title}} · {{route.status}}</h5><p>{{route.meaning}}</p>
    <ol><li v-for="item in route.items" :key="item.id"><strong>{{item.label}}</strong><span>{{item.status}}</span><p>{{item.explanation}}</p></li></ol>
   </section>
  </section>
  <p>{{review.boundary}}</p>
 </details>
</template>
<style scoped>
.qm-job-plain-review p,.qm-job-plain-review li{font-size:14px;line-height:2;color:#b9ad98;overflow-wrap:anywhere}.qm-job-plain-review h4,.qm-job-plain-review h5{font-size:14px;font-weight:400;line-height:2;color:#d3bc91;margin:22px 0 8px}
.qm-job-plain-review{border:1px solid #a1824438;border-radius:10px;padding:16px;margin:26px 0;min-width:0}.qm-job-plain-review summary{cursor:pointer;color:#dac499;font-size:15px;line-height:1.8;overflow-wrap:anywhere}.qm-job-plain-review ol{padding-left:20px}.qm-job-plain-review li{margin:16px 0}.qm-job-plain-review strong{display:block;font-weight:400;color:#d3bf99}.qm-job-plain-review span{font-size:12px;color:#a89572}.qm-job-plain-review li p{margin:3px 0 14px}
</style>
