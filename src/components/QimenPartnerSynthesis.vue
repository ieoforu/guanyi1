<script setup>
defineProps({partner:Object});
const labels={self:'我方',partner:'合伙方',profit:'经营收益观察点'};
</script>
<template><details v-if="partner" class="qm-partner-synthesis"><summary>合伙经营：双方利害与收益分别核对</summary>
 <section v-if="partner.benefit"><h4>双方利益关系</h4><p>{{partner.benefit.relation.text}}</p><p>{{partner.benefit.meaning}}</p></section>
 <section v-if="partner.profit"><h4>经营收益</h4><p>{{partner.profit.relation.text}}</p><p>{{partner.profit.meaning}}</p></section>
 <h4>相反信息与例外</h4><article v-for="g in partner.conditions" :key="g.id"><p>{{g.palaceName}}宫：{{g.names.join(' / ')}}；{{g.facts.join('；')}}</p><p>关联{{g.roleIds.map(id=>labels[id]).join('、')}}，同一位置事实不重复计数。</p><template v-for="r in g.rules" :key="r.name"><p v-for="e in r.exceptions" :key="e">{{r.name}}的例外：{{e}} 仅限定本条，不取消同组其他格局。</p></template><small v-for="s in g.sourceRefs" :key="s.sourceId">{{s.sourceId}} · 正文{{s.printedPages.join('、')}}页 / PDF{{s.pdfPages.join('、')}}页</small></article>
 <p v-if="!partner.conditions.length">本栏未发现已登记的角色干叠制约，不等于所有制约都不存在。</p>
 <p v-for="g in partner.globalConditions" :key="g.name">{{g.name}}：{{g.facts.join('；')}}。{{g.note}}</p>
 <p v-for="s in partner.unresolved" :key="s">{{s}}</p><p>{{partner.boundary}}</p><small>{{partner.source.id}} · 正文{{partner.source.printedPages.join('、')}}页 / PDF{{partner.source.pdfPages.join('、')}}页</small>
</details></template>
<style scoped>
.qm-partner-synthesis{border-top:1px solid #a1824438;margin:22px 0;padding-top:16px;min-width:0}.qm-partner-synthesis summary{font-size:12px;line-height:2.5;min-height:36px;color:#c1a572;cursor:pointer}.qm-partner-synthesis p{font-size:12px;line-height:2.2;color:#a99b81;overflow-wrap:anywhere}.qm-partner-synthesis h4{font:400 16px/2 'SimSun',serif;color:#c7ae80}.qm-partner-synthesis article{border-bottom:1px solid #9c7c4326;padding:10px 0}.qm-partner-synthesis small{display:block;font:10px/2 sans-serif;color:#8d7d61;overflow-wrap:anywhere}
</style>
