<script setup>
import QimenTimingScale from './QimenTimingScale.vue';
import QimenCompoundStudy from './QimenCompoundStudy.vue';
import QimenJobSynthesis from './QimenJobSynthesis.vue';
import QimenRoleVoidTiming from './QimenRoleVoidTiming.vue';
import QimenDebtIntegration from './QimenDebtIntegration.vue';
import QimenPartnerSynthesis from './QimenPartnerSynthesis.vue';
import QimenInstrumentTiming from './QimenInstrumentTiming.vue';
import QimenStarDoorTiming from './QimenStarDoorTiming.vue';
import QimenRuleAssessment from './QimenRuleAssessment.vue';
import {partnerTargetLabel} from '../qimenPartnerQuestion.js';
defineProps({reading:Object,assessment:Object});
const names={support:'教材支持条件',constraint:'教材制约条件',distribution:'双方利益关系',context:'尚需前提的位置关系',speed:'局部快慢信息'};
</script>
<template><details v-if="reading" class="qm-question-reading"><summary>本题依据、相反信息与未齐条件</summary>
 <p v-if="reading.questionScope">本题所问对象或目标：{{partnerTargetLabel(reading.questionScope)}}。识别依据是本题原文，不把其他人的收益改作我方收益。</p>
 <article v-for="e in reading.evidence" :key="e.id"><small>{{ names[e.polarity] }}</small><h4>{{ e.title }}</h4><p>{{ e.facts.join('；') }}</p><p>{{ e.meaning }}</p><small>{{ e.source.id }} · 正文{{ e.source.printedPage }}页 / PDF{{ e.source.pdfPage }}页</small></article>
 <div v-if="reading.timing" class="qm-question-timing"><h4>本题的应期条件</h4><p>{{ reading.timing.summary }}</p><p v-if="reading.timing.scopeWarning">{{reading.timing.scopeWarning}} 未将分类角色的方向当作本题已适用的单位依据。</p><p>尚未选定取法或应期单位，未生成日期。</p><QimenTimingScale :scale="reading.timing.scale"/><QimenRoleVoidTiming :role-void="reading.timing.roleVoid"/><QimenInstrumentTiming :instrument-timing="reading.timing.instrumentTiming"/><QimenStarDoorTiming :star-door="reading.timing.starDoorTiming"/></div>
 <QimenCompoundStudy :compounds="reading.compounds"/>
 <QimenJobSynthesis :synthesis="reading.synthesis"/>
 <QimenDebtIntegration :debt="reading.debt"/>
 <QimenPartnerSynthesis :partner="reading.partner"/>
 <QimenRuleAssessment :assessment="assessment"/>
 <h4>{{assessment?.issued?'仍需核验的范围':'为什么还不能形成结论'}}</h4><ul><li v-for="x in reading.missing" :key="x">{{ x }}</li></ul>
</details></template>
<style scoped>
.qm-question-reading{border:0;border-top:1px solid #a1824438;margin:22px 0 5px;padding:16px 0 0;min-width:0}.qm-question-reading>summary{font-size:12px;line-height:2.5;color:#c1a572;cursor:pointer;min-height:36px}.qm-question-reading article{border-bottom:1px solid #9c7c432b;padding:18px 0}.qm-question-reading h4{font:400 16px/2 'SimSun',serif;color:#c7ae80;margin:10px 0}.qm-question-reading p,.qm-question-reading li{font-size:12px;line-height:2.2;color:#a99b81;margin:10px 0}.qm-question-reading small{display:block;font:10px/2 sans-serif;color:#8d7d61;overflow-wrap:anywhere}.qm-question-reading ul{padding-left:17px;margin:12px 0}.qm-question-timing{border-left:1px solid #9c7c4355;padding-left:14px;margin:22px 0}
</style>
