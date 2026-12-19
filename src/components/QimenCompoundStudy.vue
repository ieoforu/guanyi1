<script setup>
defineProps({compounds:Array});
const status=c=>c.met===true?'组成对应':c.met===false?(['JOB-DAY-SUPPORT','JOB-NATAL-SUPPORT'].includes(c.id)?'本路径未齐':'关系未满足'):'前提待核';
</script>
<template><details v-if="compounds?.length" class="qm-compound"><summary>复合条件逐项核对</summary>
 <article v-for="c in compounds" :key="c.id"><h4>{{c.label}} · {{status(c)}}</h4>
  <template v-if="c.sharedWith"><p>{{c.sharedNote}}</p><small v-for="s in c.sourceRefs||[]" :key="s.sectionId">{{s.sectionId}} · 正文{{s.printedPages.join('、')}}页 / PDF{{s.pdfPages.join('、')}}页</small></template>
  <template v-else>
  <div v-for="p in c.parts" :key="p.id" class="qm-compound-part"><p>{{p.met===true?'已对应':p.met===false?'未满足':'待核'}} · {{p.label}}</p><small>{{p.facts.join('；')}}</small><small v-if="p.id==='identity'&&c.subjectProof">{{c.subjectProof.boundary}}</small><small v-for="(s,i) in p.sourceRefs||[]" :key="i">{{s.sectionId}} · 正文{{s.printedPages.join('、')}}页 / PDF{{s.pdfPages.join('、')}}页</small></div>
  <small v-for="g in c.matches" :key="g.id">{{g.names.join(' / ')}} · 依据{{(g.facts||[]).join('、')}} · 主本正文{{[...new Set(g.sourceRefs.flatMap(s=>s.printedPages))].join('、')}}页</small>
  <div v-for="(b,i) in c.blocked" :key="i"><p>{{b.names.join(' / ')}}：{{b.reasons.join('；')}}</p><small v-for="(s,j) in b.sourceRefs||[]" :key="j">{{s.sectionId}} · 正文{{s.printedPages.join('、')}}页 / PDF{{s.pdfPages.join('、')}}页</small></div>
  <div v-if="c.cautions?.length" class="qm-compound-cautions"><h5>同宫需要一并核对</h5><p v-for="x in c.cautions" :key="x">{{x}}</p><small>保留制约和例外，不用正项数量将它们抵消。</small></div>
  </template>
  <div v-if="c.alternative" class="qm-compound-alternative"><h5>{{c.alternative.label}} · {{c.alternative.status}}</h5><p>{{c.alternative.reason}}</p></div>
  <p class="qm-compound-boundary">{{c.boundary}}</p>
 </article>
</details></template>
<style scoped>
.qm-compound{border-top:1px solid #a1824438;margin:22px 0;padding-top:16px;min-width:0}.qm-compound>summary{font-size:12px;line-height:2.5;color:#c1a572;cursor:pointer;min-height:36px}.qm-compound article{padding:16px 0;border-bottom:1px solid #9c7c432b}.qm-compound h4{font:400 16px/2 'SimSun',serif;color:#c7ae80;margin:10px 0 18px}.qm-compound h5{font:400 13px/2 'SimSun',serif;color:#c7ae80;margin:8px 0}.qm-compound p{font-size:12px;line-height:2.2;color:#a99b81;margin:10px 0;overflow-wrap:anywhere}.qm-compound small{display:block;font:10px/2 sans-serif;color:#8d7d61;overflow-wrap:anywhere}.qm-compound-part{border-left:1px solid #9c7c4333;padding-left:14px;margin:18px 0 22px}.qm-compound-cautions,.qm-compound-alternative{border:1px solid #9c7c4333;padding:12px 15px;margin:20px 0}.qm-compound-boundary{border-left:1px solid #9c7c4355;padding-left:13px}
</style>
