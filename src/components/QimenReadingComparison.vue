<script setup>
import {computed} from 'vue';
import {buildReadingComparison,COMPARISON_LABELS} from '../qimenReadingComparison.js';
const props=defineProps({record:Object});
const comparison=computed(()=>buildReadingComparison(props.record));
</script>
<template><details v-if="comparison.readings.length" class="qm-reading-comparison"><summary>独立解读与逐题实际结果核对</summary><p>这里只核对保存的记录值，不是预测命中率。凭证与实际先后顺序仍需独立审核；请同时查看本档案的封存核验结果。</p>
 <article v-for="r in comparison.readings" :key="r.id"><h4>{{r.reader}} · {{r.id}}</h4><p v-for="g in r.gates" :key="g.id">{{g.message}}</p>
  <section v-for="a in r.answers" :key="a.index"><h4>{{a.index}}. {{a.question}}</h4><p>独立判断：{{a.prediction}}；实际记录：{{a.actual}}。<br>{{COMPARISON_LABELS[a.resultComparison]}}</p><p>现实信息基线：{{a.baseline}}。{{COMPARISON_LABELS[a.baselineComparison]}}</p><p>时间核对：{{COMPARISON_LABELS[a.timingComparison]}}<br v-if="a.window"/><template v-if="a.window">所报窗口{{a.window.from}}至{{a.window.to}}。</template><template v-if="a.occurredOn">实际发生{{a.occurredOn}}。</template></p>
   <p v-if="a.observedOn">核实日期：{{a.observedOn}}；本题已有{{a.feedbackRevisions}}次非空逐题回访。</p><p v-if="a.evidence">凭证说明：{{a.evidence}}</p><p v-for="g in a.gates" :key="g.id">{{g.message}}</p><p>行动改变：{{a.actionChange.status}}<template v-if="a.actionChange.note">。{{a.actionChange.note.replace(/[；。]+$/,'')}}</template>。尚未由此评定预测效果。</p>
  </section></article><p>{{comparison.boundary}}</p><small>{{comparison.version}}</small>
</details></template>
<style scoped>
.qm-reading-comparison{border-top:1px solid #a1824438;margin-top:24px;padding-top:15px;min-width:0}.qm-reading-comparison summary{font-size:12px;line-height:2.5;min-height:36px;color:#c1a572;cursor:pointer}.qm-reading-comparison p{font-size:12px;line-height:2.2;color:#a99b81;overflow-wrap:anywhere}.qm-reading-comparison h4{font:400 16px/2 'SimSun',serif;color:#c7ae80;overflow-wrap:anywhere}.qm-reading-comparison article,.qm-reading-comparison section{border-top:1px solid #9c7c4326;margin-top:20px;padding-top:12px}.qm-reading-comparison small{font:10px/2 sans-serif;color:#8d7d61}
</style>
