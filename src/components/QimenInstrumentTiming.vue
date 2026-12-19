<script setup>
defineProps({instrumentTiming:Object});
</script>
<template><details v-if="instrumentTiming" class="qm-instrument-timing"><summary>天盘六仪冲合 · 后续取法的条件</summary>
 <h4>先后前提{{instrumentTiming.prerequisite.met===true?'已通过':instrumentTiming.prerequisite.met===false?'未通过':'待核'}}</h4><p>{{instrumentTiming.prerequisite.reason}}</p><p>下列只列各仪位置与条件候选，尚未选择本题对象、时间单位或实际日期。</p>
 <article v-for="o in instrumentTiming.objects" :key="o.key"><h4>{{o.xun}} · {{o.instrument}}{{o.hosted?'（随禽寄干）':''}}</h4><p>{{o.fact}}</p><p>{{o.identityNote}}</p><p v-for="c in o.checks.filter(c=>c.met)" :key="c.id">本仪{{o.branch}}与{{c.relatedBranches.join('、')}}{{c.kind==='clash'?'相冲':'六合'}}，按{{c.label}}，条件候选为{{c.candidates.join('、')}}；尚未用于本题。</p><p>{{o.starDoor.reason}}</p></article>
 <p>{{instrumentTiming.adoption}}</p><p>{{instrumentTiming.boundary}}</p><small>{{instrumentTiming.version}} · {{instrumentTiming.source.id}} · 正文{{instrumentTiming.source.printedPages.join('、')}}页 / PDF{{instrumentTiming.source.pdfPages.join('、')}}页</small>
</details></template>
<style scoped>
.qm-instrument-timing{border:0;border-top:1px solid #a1824438;margin:22px 0;padding:16px 0 0;min-width:0}.qm-instrument-timing summary{font-size:12px;line-height:2.5;min-height:36px;color:#c1a572;cursor:pointer}.qm-instrument-timing p{font-size:12px;line-height:2.2;color:#a99b81;overflow-wrap:anywhere}.qm-instrument-timing h4{font:400 16px/2 'SimSun',serif;color:#c7ae80;overflow-wrap:anywhere}.qm-instrument-timing article{border-bottom:1px solid #9c7c4326;padding:10px 0}.qm-instrument-timing small{display:block;font:10px/2 sans-serif;color:#8d7d61;overflow-wrap:anywhere}@media(max-width:760px){.qm-instrument-timing p{font-size:13px;line-height:2}}
</style>
