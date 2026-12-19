<script setup>
defineProps({review:Object});
const caption=r=>r.status==='held'?(r.hasDifferences?'部分待核，已核条件或位置有差异':'资料待核'):r.status==='same'?'所列条件与位置一致':'条件或位置有差异';
</script>
<template>
 <section v-if="review" class="zsm-review" :aria-label="review.ariaLabel||'文献流月候选核对'">
  <h5>{{review.displayTitle||'指定王氏文献的流月位置'}} · {{caption(review)}}</h5>
  <article v-for="v in review.values" :key="v.candidateId"><p><strong>{{v.label}} · {{v.available?'依据可核对':'待核'}}</strong>：{{v.text}}</p><details v-if="v.checks.length"><summary>{{review.checkTitle||'逐项公式与位置'}}</summary><p v-for="c in v.checks" :key="c.id">{{c.text}}</p><p>{{v.qualification}}</p></details></article>
  <p class="zsm-note">{{review.boundary}}</p><p class="zsm-note">来源：<a :href="review.source.url" target="_blank" rel="noopener noreferrer">{{review.source.title}}</a><span v-if="review.source.pages?.length">，PDF页{{review.source.pages.join('、')}}。网络重排本与印本版次对应未核。</span><span v-else> · {{review.source.locator}}。{{review.source.identity}}</span></p>
 </section>
</template>
<style scoped>
.zsm-review{border-top:1px solid #ae8fbe30;padding:17px 0;margin:16px 0}.zsm-review h5{font-size:15px;line-height:1.9;font-weight:500;color:#d5b88e;margin:0 0 14px}.zsm-review p{font-size:14px;line-height:2;color:#b6a2c4;overflow-wrap:anywhere}.zsm-review strong{font-weight:400;color:#d4bddf}.zsm-review details{border-top:1px solid #ae8fbe20;padding:8px 0}.zsm-review summary{cursor:pointer;min-height:44px;padding:9px 0;font-size:14px;line-height:1.9;color:#cbb0d5}.zsm-review summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.zsm-review .zsm-note{font-size:13px;color:#a18bad}.zsm-review a{color:#ceb0da;text-decoration:underline;text-underline-offset:3px}
</style>

