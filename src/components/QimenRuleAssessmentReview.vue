<script setup>
import {computed} from 'vue';
import {reviewRuleAssessments} from '../qimenRuleAssessmentReview.js';
import {COMPARISON_LABELS} from '../qimenReadingComparison.js';
const props=defineProps({record:Object});
const review=computed(()=>props.record?reviewRuleAssessments(props.record):null);
</script>
<template><details v-if="review?.answers.length" class="qm-rule-review"><summary>原报告倾向与逐题实际结果核对</summary><section v-for="a in review.answers" :key="a.index"><h4>{{a.index}}. {{a.question}}</h4><p v-if="record.report.questions[a.index-1]?.successCriterion">本题成功标准：{{record.report.questions[a.index-1].successCriterion}}</p><p>原报告待验证判断：{{a.prediction}}；实际记录：{{a.actual}}。<br/>{{COMPARISON_LABELS[a.comparison]}}</p><p v-if="a.occurredOn">记录的发生日期：{{a.occurredOn}}；原报告没有预测应期。</p><p v-if="a.evidence">凭证说明：{{a.evidence}}</p><p v-for="g in a.gates" :key="g">{{g}}</p></section><p>{{review.boundary}}</p><small>{{review.version}}</small></details></template>
<style scoped>
.qm-rule-review{border:0;border-top:1px solid #a1824438;padding:18px 0 0;margin:24px 0;min-width:0}.qm-rule-review summary{font-size:12px;line-height:2.5;min-height:36px;color:#c1a572;cursor:pointer}.qm-rule-review p{font-size:12px;line-height:2.2;color:#a99b81;overflow-wrap:anywhere}.qm-rule-review h4{font:400 16px/2 'SimSun',serif;color:#c7ae80;overflow-wrap:anywhere}.qm-rule-review small{font:10px/2 sans-serif;color:#8d7d61}
</style>
