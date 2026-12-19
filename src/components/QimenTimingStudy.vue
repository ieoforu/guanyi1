<script setup>
import QimenTimingScale from './QimenTimingScale.vue';
import QimenRoleVoidTiming from './QimenRoleVoidTiming.vue';
import QimenInstrumentTiming from './QimenInstrumentTiming.vue';
import QimenStarDoorTiming from './QimenStarDoorTiming.vue';
defineProps({timing:Object});
</script>
<template><details v-if="timing?.version" class="qm-timing-study"><summary>应期取法，核到哪一步</summary>
 <p>{{ timing.conditionalSummary }}</p><small>{{ timing.version }} · SQ-TIMING · 主本147—148页</small>
 <section v-if="timing.methodScope" aria-label="应期方法范围"><h4>{{timing.methodScope.title}}</h4><p>{{timing.methodScope.summary}}</p>
  <article v-for="c in timing.methodScope.classes" :key="c.id"><h4>{{c.title}}</h4><p>{{c.prerequisite}}</p><p>{{c.approach}}</p></article>
  <p>{{timing.methodScope.comparison}}</p><p>{{timing.methodScope.editionNote}}</p><small v-for="r in timing.methodScope.sourceRefs" :key="r.id">{{r.sourceId}} · 正文{{r.printedPages.join('、')}}页 / PDF{{r.pdfPages.join('、')}}页</small><p>{{timing.methodScope.boundary}}</p>
 </section>
 <QimenTimingScale :scale="timing.scale"/>
 <QimenRoleVoidTiming :role-void="timing.roleVoid"/>
 <h4>主本转述法内部：先核本旬值符</h4><p>{{ timing.chief.xun }}遁{{ timing.chief.instrument }}，所带支{{ timing.chief.branch }}；现落{{ timing.chief.palaceName }}宫，含{{ timing.chief.branches.join('、') }}。</p>
 <article v-for="c in timing.checks" :key="c.id"><h4>{{ c.name }} · {{ c.met?'条件触发':'未触发' }}</h4><p>{{ c.fact }}</p><p v-if="c.met">若选用此法，条件候选支为{{ c.candidates.join('、') }}；当前未选作本题应期。</p></article>
 <QimenInstrumentTiming :instrument-timing="timing.instrumentTiming"/><QimenStarDoorTiming :star-door="timing.starDoorTiming"/>
 <h4>仍须通过的步骤</h4><ol><li v-for="x in timing.order" :key="x">{{ x }}</li></ol>
 <article v-for="g in timing.gates" :key="g.id"><small>{{ g.status }}</small><p>{{ g.reason }}</p></article>
 <details class="qm-timing-deferred"><summary>其他方法的采用边界</summary><article v-for="m in timing.deferred" :key="m.name"><h4>{{ m.name }}</h4><p>{{ m.reason }}</p></article></details>
 <p class="qm-timing-foot">{{ timing.boundary }}</p>
</details></template>
<style scoped>
.qm-timing-study{border-top:1px solid #a1824438;margin:24px 0;padding-top:18px;min-width:0}.qm-timing-study>summary,.qm-timing-deferred>summary{font-size:12px;line-height:2.5;min-height:36px;color:#c1a572;cursor:pointer}.qm-timing-study p,.qm-timing-study li{font-size:12px;line-height:2.2;color:#a99b81;margin:12px 0}.qm-timing-study h4{font:400 16px/2 'SimSun',serif;color:#c6ae82;margin:18px 0 8px}.qm-timing-study small{display:block;font:10px/2 sans-serif;color:#8d7d61;margin-top:8px}.qm-timing-study article{border-bottom:1px solid #9c7c4326;padding:8px 0 14px}.qm-timing-study ol{padding-left:18px}.qm-timing-deferred{border-top:1px solid #9c7c432b;margin-top:22px;padding-top:14px}.qm-timing-foot{border-left:1px solid #9c7c4355;padding-left:13px}
</style>
