<script setup>
import ZiweiSourceVersionDetails from './ZiweiSourceVersionDetails.vue';
defineProps({review:Object,changed:Boolean});
const status=r=>r.status==='same'?'本段定位相合':r.status==='different'?'本段位置有差异':r.hasDifferences?'部分待核，已有差异':'部分资料待核';
</script>
<template>
 <details v-if="review" class="zpsm" aria-label="本段三种流月定位"><summary>本段三种流月定位 · {{status(review)}}</summary><p v-if="changed">与上一连续段相比，至少一项来源的流月位置、公式、文件版本或待核状态变化；这项变化不一定与软件月界重合。</p><p>{{review.summary}}</p><article v-for="v in review.values" :key="v.id"><h6>{{v.title}} · {{v.status==='ready'?'原位可核对':'资料待核'}}</h6><p>{{v.text}}</p><p>{{v.rule}}</p><p><a :href="v.source.url" target="_blank" rel="noopener noreferrer">{{v.source.title}}</a><span v-if="v.source.pages?.length"> · PDF文件页 {{v.source.pages.join('、')}}；与印本版次对应未核</span></p><ZiweiSourceVersionDetails :source="v.source"/></article><p>相合只表示本段流月定位相同，未核部分继续保留；这些有限公式不等同于完整作者排盘与事件判法。当前软件盘面沿原设置，跨体系事件及应期合读暂缓。</p></details>
</template>
<style scoped>
.zpsm{min-width:0;border-top:1px solid #ad8cbd25;margin-top:12px}.zpsm summary{font-size:14px;line-height:1.9;color:#d0b3da;min-height:44px;padding:9px 0;cursor:pointer;overflow-wrap:anywhere}.zpsm p{font-size:14px;line-height:1.95;color:#c2a9cd;overflow-wrap:anywhere}.zpsm h6{font-size:14px;font-weight:500;color:#dfc18f;margin:12px 0 8px}.zpsm article{border-top:1px solid #ad8cbd20;padding-top:10px}.zpsm a{font-size:13px;color:#ceb0d8;text-decoration:underline}
</style>
