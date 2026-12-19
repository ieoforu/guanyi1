<script setup>
defineProps({review:Object});
const hours=['早子时','丑时','寅时','卯时','辰时','巳时','午时','未时','申时','酉时','戌时','亥时','晚子时'];
const statusText=s=>s==='different'?'位置有差异':s==='same'?'定位相合':s==='partial'?'部分待核':'资料待核';
</script>
<template>
 <section v-if="review&&review.status!=='inactive'" class="zfm" aria-label="时间体系差异与采用范围">
  <h4>时间口径，先分清再合读</h4>
  <p>{{review.summary}}</p><p class="zfm-decision">{{review.decision}}</p>
  <details><summary>逐项核对流月、流日与流时</summary>
   <p class="zfm-note">查询日 {{review.query.date}} · {{hours[review.query.timeIndex]||'查询时辰待核'}}<span v-if="review.query.effectiveDate">；采用日 {{review.query.effectiveDate}}</span>。每项均针对当前候选；年界及换日沿当前设置。</p>
   <section v-for="f in review.facets" :key="f.key" :aria-label="f.label+'的计算口径对照'" class="zfm-layer">
    <h5>{{f.label}} · {{statusText(f.status)}}</h5><p>{{f.summary}}</p>
    <dl><template v-for="v in f.values" :key="v.id"><dt>{{v.title}}</dt><dd><p>{{v.text}}</p><p v-if="v.rule" class="zfm-note">{{v.rule}}</p><a :href="v.source.url" target="_blank" rel="noopener noreferrer">{{v.source.title}}</a><small v-if="v.source.pages?.length"> · PDF文件页 {{v.source.pages.join('、')}}；与印本版次对应未核</small><p v-if="v.source.locator" class="zfm-note">出处位置：{{v.source.locator}}</p><p v-if="v.source.identity" class="zfm-note">{{v.source.identity}}</p><p v-if="v.qualification" class="zfm-note">{{v.qualification}}</p></dd></template></dl>
   </section>
   <p class="zfm-note">{{review.boundary}}</p>
  </details>
 </section>
</template>
<style scoped>
.zfm{margin:24px 0;padding:20px;border:1px solid #b699c43d;border-radius:14px;background:#b699c406}.zfm h4{font-size:17px;color:#d9bb8b;font-weight:500;margin:0 0 12px}.zfm h5{font-size:16px;color:#dbbfdf;font-weight:500;margin:0 0 10px}.zfm p{font-size:14px;line-height:1.95;color:#c2aacd;overflow-wrap:anywhere;margin:8px 0}.zfm .zfm-decision{color:#cfb7d7}.zfm .zfm-note,.zfm small{font-size:12px;color:#a58cb0;line-height:1.9}.zfm summary{min-height:44px;padding:12px 0;line-height:1.8;cursor:pointer;color:#d2b8dd;font-size:14px}.zfm-layer{border-top:1px solid #b699c42a;padding-top:18px;margin-top:18px}.zfm dt{font-size:14px;color:#d1b5db;margin-top:16px}.zfm dd{margin:0 0 14px}.zfm a{font-size:12px;line-height:1.9;color:#cdb0d8;text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere}.zfm small{overflow-wrap:anywhere}@media(max-width:600px){.zfm{padding:15px}.zfm h4{font-size:16px}}
</style>
