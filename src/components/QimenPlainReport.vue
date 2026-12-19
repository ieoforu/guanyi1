<script setup>
import QimenJobPlainReview from './QimenJobPlainReview.vue';
defineProps({report:Object});
defineEmits(['export']);
</script>
<template>
 <section v-if="report.questions.some(q=>q.plainAnswer)" class="qm-plain-report" aria-label="逐项白话解读">
  <header><span class="origin-eyebrow">先回答你问的事</span><h2>逐项解读。</h2><button type="button" class="origin-link" @click="$emit('export')">导出报告 ↗</button></header>
  <p class="qm-plain-status">当前为校准中的版本，预测准确率尚未验证。</p>
  <aside v-if="report.inputTimeReview?.issues.length" class="qm-plain-actions" aria-label="起局精度待核"><p>{{report.inputTimeReview.summary}}</p><p>本页暂按{{report.inputTimeReview.nominalInput.replace('T',' ')}}计算；不能视为唯一确定盘。</p><p v-for="e in report.inputTimeReview.events" :key="e.at">{{e.name}}交节：{{e.at}}</p></aside>
  <article v-for="q in report.questions.filter(q=>q.plainAnswer)" :key="q.index" class="qm-plain-answer">
   <span class="origin-eyebrow">问题 {{q.index}}</span><h3>{{q.question}}</h3>
   <p v-if="q.successCriterion" class="qm-criterion">本题成功标准：{{q.successCriterion}}<small>（{{q.criterionSource==='question'?'单独填写':'沿用共用标准'}}）</small></p><p class="qm-plain-conclusion">{{q.plainAnswer.answer}}</p><p>{{q.plainAnswer.explanation}}</p>
   <div v-if="q.plainAnswer.observations.length"><h4>为什么这样说</h4><p v-if="q.plainAnswer.evidenceGuide">{{q.plainAnswer.evidenceGuide}}</p><section v-for="o in q.plainAnswer.observations" :key="o.evidenceIds.join('-')"><h5>{{o.title}}</h5><p>{{o.text}}</p></section></div>
   <QimenJobPlainReview :review="q.plainAnswer.jobReview" />
   <div><h4>还不能确定的地方</h4><p v-for="text in q.plainAnswer.missing" :key="text">{{text}}</p></div>
   <p v-if="q.plainAnswer.timing">{{q.plainAnswer.timing}}</p>
   <div class="qm-plain-actions"><h4>现在可以做什么</h4><ul><li v-for="text in q.plainAnswer.nextSteps" :key="text">{{text}}</li></ul><small>{{q.plainAnswer.actionBoundary}}</small></div>
  </article>
 </section>
</template>
<style scoped>
.qm-plain-report{min-width:0}.qm-plain-report header{display:flex;align-items:center;gap:18px;flex-wrap:wrap}.qm-plain-report header>span{width:100%}.qm-plain-report h2{font:400 clamp(28px,4vw,40px)/1.5 'SimSun',serif;color:#ddc89f;margin:0}.qm-plain-report header button{margin-left:auto}.qm-plain-status{font-size:12px;color:#9e927e;line-height:2;margin:18px 0 30px}.qm-plain-answer{padding:28px 0 38px;border-top:1px solid #a1824438;max-width:900px}.qm-plain-answer h3{font:400 clamp(22px,3vw,29px)/1.7 'SimSun',serif;color:#d3bf99;margin:14px 0 22px;overflow-wrap:anywhere}.qm-plain-answer p,.qm-plain-answer li{font-size:15px;line-height:2;color:#b9ad98;overflow-wrap:anywhere}.qm-plain-answer .qm-plain-conclusion{font-size:19px;line-height:1.8;color:#e0c695;margin:22px 0}.qm-plain-answer h4{font-size:15px;font-weight:400;line-height:2;color:#d3bc91;margin:28px 0 12px}.qm-plain-answer h5{font-size:14px;font-weight:400;color:#baa783;margin:16px 0 6px}.qm-plain-answer section p{margin:6px 0 18px}.qm-plain-actions{border-left:1px solid #9c7c4355;padding-left:20px;margin-top:28px}.qm-plain-actions ul{padding-left:18px}.qm-plain-actions li{margin:10px 0}.qm-plain-actions small{font-size:11px;line-height:1.9;color:#92866f}.qm-plain-actions h4{margin-top:0}
@media(max-width:600px){.qm-plain-report header{gap:12px}.qm-plain-report header button{font-size:12px}.qm-plain-answer p,.qm-plain-answer li{font-size:14px;line-height:2}.qm-plain-answer .qm-plain-conclusion{font-size:18px}.qm-plain-actions{padding-left:14px}}
</style>
