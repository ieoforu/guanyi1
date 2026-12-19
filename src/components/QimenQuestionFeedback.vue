<script setup>
import {QUESTION_RESULT_OUTCOMES,changeQuestionOutcome} from '../qimenQuestionResults.js';
defineProps({results:Object,questions:Array});
</script>
<template><details v-if="results" class="qm-question-feedback"><summary>逐题记录实际结果</summary><p>每个问题分别核实。下面记录的是你提供的实际结果，不会自动认定为预测命中；填写凭证说明也不等于已经完成独立核查。</p>
 <article v-for="a in results.answers" :key="a.index"><h4>{{a.index}}. {{a.question}}</h4><p v-if="questions?.[a.index-1]?.successCriterion">本题成功标准：{{questions[a.index-1].successCriterion}}</p>
  <label>本题实际结果<select :value="a.outcome" @change="changeQuestionOutcome(a,$event.target.value)"><option v-for="o in QUESTION_RESULT_OUTCOMES" :key="o">{{o}}</option></select></label>
  <template v-if="a.outcome!=='未记录'">
   <label>核实日期<input v-model="a.observedOn" type="date"/></label>
   <label v-if="['达成','部分达成'].includes(a.outcome)">实际发生日期<input v-model="a.occurredOn" type="date"/></label>
   <label>本题时间结果<select v-model="a.timing"><option>未核实</option><template v-if="['达成','部分达成'].includes(a.outcome)"><option>期限内</option><option>超过期限</option></template><option v-else>尚未发生</option></select></label>
   <label>本题凭证或核实说明<textarea v-model="a.evidence" maxlength="5000" rows="3" placeholder="例如：收到正式书面通知的日期及通知内容摘要；无法核实时说明原因。"></textarea></label>
  </template>
 </article>
</details></template>
<style scoped>
.qm-question-feedback{margin:24px 0;border:1px solid #9c7c433d;padding:16px;min-width:0}.qm-question-feedback summary{font-size:13px;line-height:2;min-height:44px;color:#c1a572;cursor:pointer}.qm-question-feedback p{font-size:12px;line-height:2;color:#a99b81}.qm-question-feedback article{border-top:1px solid #9c7c4326;padding-top:18px;margin-top:18px}.qm-question-feedback h4{font:400 16px/1.9 'SimSun',serif;color:#c7ae80;overflow-wrap:anywhere}.qm-question-feedback label{display:block;margin:18px 0!important}.qm-question-feedback select,.qm-question-feedback input,.qm-question-feedback textarea{width:100%;box-sizing:border-box}.qm-question-feedback textarea{resize:vertical}@media(max-width:600px){.qm-question-feedback{padding:12px}}
</style>
