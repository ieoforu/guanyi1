<script setup>
import {computed} from 'vue';
import {analysePartnerQuestion,partnerTargetLabel} from '../qimenPartnerQuestion.js';
import {questionAspects} from '../data/qimenProtocols.js';
const props=defineProps({questions:Array});
const rows=computed(()=>props.questions.slice(0,8).map((question,i)=>({index:i+1,question,scope:analysePartnerQuestion(question),time:questionAspects(question).includes('时间')})));
</script>
<template><details v-if="rows.length" class="qm-partner-question-check"><summary>核对提问对象与当前判断范围<span v-if="rows.some(r=>r.scope.issues.length)"> · 有{{rows.filter(r=>r.scope.issues.length).length}}题涉及未核环节</span></summary><p>以下按本题文字识别，不改写原题。若人物或目标识别不对，请先把原题写明确。当前合伙模块能核对部分利害与收益线索，尚不能完整判断最终盈利。</p><section v-for="r in rows" :key="r.index"><h4>{{r.index}}. {{r.question}}</h4><p v-if="!r.time||r.scope.issues.length">所问对象或目标：{{partnerTargetLabel(r.scope)}}</p><p v-if="r.time">具体时间的判断方法尚未核定。</p><p v-for="i in r.scope.issues" :key="i.id">{{i.plain}}</p><p v-if="!r.scope.issues.length&&!r.time">可核对本题的部分传统线索；这不表示已能给出最终结果或已验证准确率。</p></section></details></template>
<style scoped>
.qm-partner-question-check{border-top:1px solid #9c7c433d;margin:20px 0;padding:16px 0;min-width:0}.qm-partner-question-check summary{font-size:12px;line-height:2.2;min-height:36px;color:#c1a572;cursor:pointer}.qm-partner-question-check p{font-size:12px;line-height:2;color:#aa9b80;overflow-wrap:anywhere}.qm-partner-question-check h4{font:400 15px/1.9 'SimSun',serif;color:#c7ae80;overflow-wrap:anywhere}.qm-partner-question-check section{border-top:1px solid #9c7c4326;margin-top:16px;padding-top:6px}
</style>
