<script setup>
defineProps({roleVoid:Object});
</script>
<template><details v-if="roleVoid" class="qm-role-void"><summary>分别核对各对象的旬空时间线索</summary><p>{{roleVoid.summary}}</p>
 <article v-for="g in roleVoid.groups" :key="g.id"><h4>{{g.roleLabels.join('、')}} · {{g.palaceName}}宫</h4><p>{{g.fact}}</p><p>{{g.note}}</p><p v-for="r in g.routes" :key="r.id">{{r.label}}：条件候选支{{r.candidates.join('、')}}。尚未用于本题。</p><small v-if="g.roleIds.length>1">同宫角色共享同一位置事实，不作为多份独立依据。</small></article>
 <p>{{roleVoid.boundary}}</p><small>{{roleVoid.source.id}} · 正文{{roleVoid.source.printedPages.join('、')}}页 / PDF{{roleVoid.source.pdfPages.join('、')}}页</small>
</details></template>
<style scoped>
.qm-role-void{border-top:1px solid #a1824438;margin:22px 0;padding-top:16px;min-width:0}.qm-role-void summary{font-size:12px;line-height:2.5;min-height:36px;color:#c1a572;cursor:pointer}.qm-role-void p{font-size:12px;line-height:2.2;color:#a99b81;overflow-wrap:anywhere}.qm-role-void article{border-bottom:1px solid #9c7c4326;padding:12px 0}.qm-role-void h4{font:400 16px/2 'SimSun',serif;color:#c7ae80}.qm-role-void small{display:block;font:10px/2 sans-serif;color:#8d7d61;overflow-wrap:anywhere}
</style>
