<script setup>
defineProps({review:Object});
const state=r=>r.status==='different'?'承化星不同':r.status==='same'?'本次查表相同':r.hasDifferences?'已知差异，另有待核':'资料待核';
const position=v=>v.status==='ready'?v.star+'在本命'+v.position.palace+'（'+(v.position.ganzhi||v.position.branch)+'）':(v.star?v.star+'：':'')+v.reason;
</script>
<template>
 <section v-if="review" class="zmc" aria-label="本次体系采用与冲突"><h5>先说明本次采用哪张表</h5><p>{{review.summary}}</p><p>{{review.adopted}}</p>
  <details v-for="r in review.rows.filter(r=>r.status!=='same')" :key="r.id"><summary>{{r.label}}{{r.stem?' · '+r.stem+'干':''}}{{r.kind?'化'+r.kind:''}} · {{state(r)}}</summary><p>{{r.reason}}</p><ul v-if="r.values.length"><li v-for="v in r.values" :key="v.id">{{v.title}}：{{position(v)}}<a v-if="v.source" :href="v.source.url" target="_blank" rel="noopener noreferrer">{{v.source.title}}</a></li></ul></details>
  <p v-for="r in review.notStarted" :key="r.key">{{r.label}}：{{r.reason}}</p>
  <details v-if="review.rows.some(r=>r.status==='same')"><summary>查看本次承化星相同的表项</summary><ul><li v-for="r in review.rows.filter(r=>r.status==='same')" :key="r.id">{{r.label}} · {{r.stem}}干化{{r.kind}}：{{r.values[0].star}}。仅此查表项相同。</li></ul></details>
  <p>{{review.timeNote}}</p><p><strong>本次取舍：</strong>{{review.decision}}</p><p class="zca-note">{{review.boundary}}</p>
 </section>
</template>
<style scoped>
.zmc{min-width:0;margin:18px 0;border-top:1px solid #ad8cbd30;padding-top:18px}.zmc h5{font-size:16px;line-height:1.8;font-weight:500;color:#dfc18f;margin:0 0 12px}.zmc p,.zmc li{font-size:14px;line-height:1.95;color:#c2a9cd;overflow-wrap:anywhere}.zmc details{border-top:1px solid #ad8cbd25;margin-top:12px;padding-top:5px}.zmc summary{font-size:14px;line-height:1.9;color:#d0b3da;min-height:44px;padding:9px 0;cursor:pointer;overflow-wrap:anywhere}.zmc ul{padding-left:20px}.zmc li{margin:12px 0}.zmc a{font-size:12px;margin-left:5px;color:#ceb0d8;text-decoration:underline}.zmc strong{font-weight:500;color:#d5bbdf}.zmc .zca-note{font-size:13px;color:#a58bb2}
</style>
