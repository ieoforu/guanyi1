<script setup>
defineProps({scale:Object});
</script>
<template><section v-if="scale" class="qm-timing-scale" aria-label="应期单位方向依据">
 <h4>远近快慢，只核到方向</h4><p>{{scale.summary}}</p>
 <article v-for="o in scale.objects" :key="o.roleId"><small>{{o.status}}</small><h5>{{o.role}} · {{o.palaceName}}</h5><p>{{o.fact}}。</p><p>原书方向分组：{{o.possibleUnits.join('、')}}；尚未选为本题单位。</p><p v-if="o.opposition.length">与{{scale.structures.filter(s=>o.opposition.includes(s.id)).map(s=>s.fact).join('、')}}的方向并存，不以其中一项覆盖另一项。</p></article>
 <p v-for="s in scale.structures" :key="s.id">全盘结构：{{s.fact}}；{{s.label}}。</p>
 <p v-if="scale.palaceGroups.some(p=>p.roles.length>1)" class="qm-scale-note">同宫角色：{{scale.palaceGroups.filter(p=>p.roles.length>1).map(p=>p.palaceName+' · '+p.roles.join('、')).join('；')}}。身份分别保留，不作为多份独立快慢依据。</p>
 <p class="qm-scale-note">{{scale.boundary}}</p><small>{{scale.source.id}} · 正文{{scale.source.printedPages.join('、')}}页 / PDF{{scale.source.pdfPages.join('、')}}页</small>
</section></template>
<style scoped>
.qm-timing-scale{border:1px solid #9c7c4333;padding:18px;margin:20px 0;min-width:0}.qm-timing-scale h4{font:400 16px/2 'SimSun',serif;color:#c6ae82;margin:0 0 12px}.qm-timing-scale h5{font:400 14px/2 'SimSun',serif;color:#c6ae82;margin:4px 0}.qm-timing-scale p{font-size:12px;line-height:2.2;color:#a99b81;margin:10px 0;overflow-wrap:anywhere}.qm-timing-scale small{display:block;font:10px/2 sans-serif;color:#8d7d61}.qm-timing-scale article{border-bottom:1px solid #9c7c4326;padding:12px 0}.qm-scale-note{border-left:1px solid #9c7c4355;padding-left:12px}@media(max-width:760px){.qm-timing-scale{padding:14px}}
</style>
