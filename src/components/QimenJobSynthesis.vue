<script setup>
import {jobRoleLabel} from '../qimenJobIntegration.js';
defineProps({synthesis:Object});
const status=value=>value===true?'组成对应':value===false?'本路径条件未齐':'前提待核';
</script>
<template>
 <details v-if="synthesis" class="qm-job-synthesis"><summary>{{synthesis.title}}</summary>
  <p>{{synthesis.summary}}</p>
  <section v-if="synthesis.integration" class="qm-job-integration"><h4>支持、制约与例外的综合核对</h4><p>{{synthesis.integration.summary}}</p>
   <article v-for="g in synthesis.integration.conditions" :key="g.id"><h5>{{g.palaceName}}宫 · {{g.names.join(' / ')}}</h5><p>{{g.facts.join('；')}}</p>
    <div v-for="r in g.rules" :key="r.name"><strong>{{r.name}} · {{r.status==='exception-qualified'?'限定例外':'保留核对'}}</strong><p>{{r.meaning}}</p><p v-for="x in r.exceptions" :key="x">{{x}}</p></div>
    <small>关联观察点：{{g.roleIds.map(jobRoleLabel).join('、')}}；同一位置事实不重复计数。</small><small v-for="(ref,i) in g.sourceRefs" :key="i">{{ref.sectionId}} · 正文{{ref.printedPages.join('、')}}页 / PDF{{ref.pdfPages.join('、')}}页</small>
   </article>
   <p v-for="g in synthesis.integration.globalConditions" :key="g.name">{{g.name}}：{{g.facts.join('；')}}。{{g.note}}</p>
   <section v-if="synthesis.integration.locationCautions?.length"><h5>仍需综合的位置限制</h5><p v-for="c in synthesis.integration.locationCautions" :key="c.roleId">{{jobRoleLabel(c.roleId)}}：{{c.facts.join('；')}}</p></section>
   <section v-if="synthesis.integration.qualifiedCautions?.length"><h5>已按原文例外区分</h5><p>以下条目保留核对，但不单独计作普通制约，也不因此确认录用。</p><p v-for="c in synthesis.integration.qualifiedCautions" :key="c.roleId">{{jobRoleLabel(c.roleId)}}：{{c.facts.join('；')}}</p></section>
   <p>{{synthesis.integration.priorityStatus}}</p><p>{{synthesis.integration.boundary}}</p>
  </section>
  <article v-for="path in synthesis.paths" :key="path.roleId"><h4>{{path.label}}</h4>
   <p v-if="path.sharedWith">{{path.sharedNote}}</p>
   <template v-else>
    <section v-for="route in path.routes" :key="route.id"><h5>{{route.label}} · {{status(route.met)}}</h5>
     <ul><li v-for="part in route.parts" :key="part.id"><strong>{{part.met===true?'已对应':part.met===false?'未满足':'待核'}} · {{part.label}}</strong><p>{{part.facts.join('；')}}</p><small v-for="ref in part.sourceRefs||[]" :key="ref.sectionId">{{ref.sectionId}} · 正文{{ref.printedPages.join('、')}}页 / PDF{{ref.pdfPages.join('、')}}页</small></li></ul>
     <p>{{route.note}}</p>
    </section>
    <p v-if="path.cautions.length">需同时保留：{{path.cautions.join('；')}}</p>
   </template>
  </article>
  <p>{{synthesis.boundary}}</p><small>{{synthesis.source.id}} · 正文{{synthesis.source.printedPage}}页 / PDF{{synthesis.source.pdfPage}}页</small>
 </details>
</template>
<style scoped>
.qm-job-synthesis{border-top:1px solid #a1824438;margin:22px 0;padding-top:16px;min-width:0}.qm-job-synthesis summary{font-size:12px;line-height:2.5;color:#c1a572;cursor:pointer;min-height:36px}.qm-job-synthesis article{padding:12px 0;border-bottom:1px solid #9c7c432b}.qm-job-synthesis h4{font:400 17px/2 'SimSun',serif;color:#c7ae80;margin:12px 0}.qm-job-synthesis h5{font:400 14px/2 'SimSun',serif;color:#c7ae80}.qm-job-synthesis section{border-left:1px solid #9c7c4355;padding-left:14px;margin:20px 0}.qm-job-synthesis p,.qm-job-synthesis li{font-size:12px;line-height:2.2;color:#a99b81;overflow-wrap:anywhere}.qm-job-synthesis strong{font-weight:400;color:#bda77f}.qm-job-synthesis ul{padding-left:18px}.qm-job-synthesis small{font:10px/2 sans-serif;color:#8d7d61;overflow-wrap:anywhere}
</style>
