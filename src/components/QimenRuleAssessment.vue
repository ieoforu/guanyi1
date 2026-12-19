<script setup>
import {debtLocationLines} from '../qimenDebtLocationScope.js';
defineProps({assessment:Object});
</script>
<template><details v-if="assessment" class="qm-rule-assessment"><summary>{{assessment.issued?'本条待验证倾向的适用条件':'为什么暂不给事件倾向'}}</summary>
 <template v-if="assessment.forecast"><h4>{{assessment.forecast.direction}} · 尚未验证</h4><p v-if="assessment.forecast.eventDefinition">本条核对目标：{{assessment.forecast.eventDefinition}}</p><p>{{assessment.forecast.registeredAsPrediction?'按前瞻观察声明保存为待验证预测；真实事前时间及结果未知仍须独立核实。':'本条为研习或测试中的规则倾向，不计作真实前瞻预测。'}}</p><p v-for="s in assessment.forecast.assumptions" :key="s">{{s}}</p><small v-for="s in assessment.forecast.sourceRefs" :key="s.id">{{s.sourceId}} · {{s.id}} · 正文{{s.printedPages.join('、')}}页 / PDF{{s.pdfPages.join('、')}}页</small></template>
 <p v-if="assessment.forecast?.interpretationNote">{{assessment.forecast.interpretationNote}}</p>
 <p v-for="g in assessment.gates" :key="g.id">{{g.reason}}</p>
 <section v-if="assessment.locationScope"><p v-for="(line,i) in debtLocationLines(assessment.locationScope)" :key="i">{{line}}</p></section>
 <p>{{assessment.boundary}}</p><small>{{assessment.version}}</small>
</details></template>
<style scoped>
.qm-rule-assessment{border:0;border-top:1px solid #a1824438;padding:15px 0 0;margin-top:22px;min-width:0}.qm-rule-assessment summary{font-size:12px;line-height:2.5;min-height:36px;color:#c1a572;cursor:pointer}.qm-rule-assessment p{font-size:12px;line-height:2.2;color:#a99b81;overflow-wrap:anywhere}.qm-rule-assessment h4{font:400 16px/2 'SimSun',serif;color:#c7ae80}.qm-rule-assessment small{display:block;font:10px/2 sans-serif;color:#8d7d61;overflow-wrap:anywhere}
</style>
