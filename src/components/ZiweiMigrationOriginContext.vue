<script setup>
import ZiweiCitationLink from './ZiweiCitationLink.vue';
defineProps({context:Object});
defineEmits(['locate-star']);
</script>
<template>
 <section v-if="context" class="zmoc" data-origin-context tabindex="-1" aria-label="本次原位核对">
  <h4>正在核对：{{context.star}}</h4>
  <p>原位：本命{{context.palaceName}}（{{context.ganzhi}}） · {{context.category}}。</p>
  <dl><dt>从哪一组观察进入</dt><dd>{{context.frameLabel}} · 查询日 {{context.date}}</dd><dt>入口中的四化身份</dt><dd>{{context.sourceScopeLabel}}{{context.transformationGanzhi}} · {{context.star}}化{{context.kind}} · {{context.tableLabel}}</dd><dt>当前本命清单的标记</dt><dd v-if="context.natalStatus==='listed'">{{context.star}}生年化{{context.natalMutagen}}</dd><dd v-else-if="context.natalStatus==='unlisted'">{{context.star}}未列生年四化</dd><dd v-else>本星生年四化标记待核</dd></dl>
  <p class="zmoc-note">入口四化与本命标记分别核对。查看原位不更换所采用的表，也不把大限、流年或参照表的四化写成本命标记。</p>
  <p class="zmoc-note">入口依据：<ZiweiCitationLink :source="context.transformationSource"/><span v-if="context.transformationSource.locator"> · {{context.transformationSource.locator}}</span></p>
  <button type="button" @click="$emit('locate-star')">查看{{context.star}}的象意依据与本命状态</button>
 </section>
</template>
<style scoped>
.zmoc{margin:20px 0;padding:16px;border:1px solid #c6a46d65;border-radius:5px;background:#30233733;min-width:0;scroll-margin-top:90px}.zmoc h4{font-size:17px;font-weight:500;color:#e1c18c;margin:0 0 10px;line-height:1.8;overflow-wrap:anywhere}.zmoc p,.zmoc dt,.zmoc dd{font-size:14px;line-height:1.95;color:#c6b0d0;overflow-wrap:anywhere}.zmoc dl{margin:16px 0}.zmoc dt{font-size:12px;color:#a88fb4;margin-top:12px}.zmoc dd{margin:0}.zmoc .zmoc-note{font-size:12px;color:#ad95b8}.zmoc a{color:#d1b7dc;text-decoration:underline;overflow-wrap:anywhere}.zmoc button{min-height:44px;max-width:100%;padding:8px 12px;border:1px solid #b99cc44a;border-radius:4px;background:#2c2034;color:#dfc6e7;font:inherit;font-size:13px;line-height:1.9;overflow-wrap:anywhere;cursor:pointer}.zmoc:focus,.zmoc button:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>
