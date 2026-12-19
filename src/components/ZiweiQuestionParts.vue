<script setup>
defineProps({parts:Array,question:String});
defineEmits(['set-role']);
const label=role=>({question:'待回答内容',occurred:'已发生背景',planned:'已安排背景',excluded:'本次不问'}[role]||'用途待明确');
</script>
<template>
 <details v-if="parts?.length" class="zqp" aria-label="核对背景与待回答内容"><summary>核对每句话的用途</summary>
  <p>如句子用途识别不符，可逐句标注。标注只在本页使用，未经独立核实，不计作命盘预测所得；已安排不等于已发生，本次不问的内容不作为背景或待回答结果。</p>
  <article v-for="(part,i) in parts" :key="part.id"><h5>第{{i+1}}句 · {{label(part.role)}}<span v-if="part.manual">（本人标注）</span></h5><p class="zqp-quote">{{part.text}}</p><p>{{part.reason}}</p>
   <label v-if="part.eventIds.length||part.automaticRole==='excluded'">第{{i+1}}句的用途<select :value="part.manual?part.role:'auto'" @change="$emit('set-role',{question,id:part.id,text:part.text,role:$event.target.value})"><option value="auto">按原文自动识别</option><option value="question">作为待回答内容</option><option value="occurred" :disabled="!part.eventIds.length">作为已发生背景（本人标注）</option><option value="planned" :disabled="!part.eventIds.length">作为已安排背景（本人标注）</option><option value="excluded">作为本次不问的内容（本人标注）</option></select></label>
   <p v-else>本句未单独识别事件，保留原文字；可在上方问题中补充具体内容。</p><p v-if="part.warning">{{part.warning}}</p>
  </article>
 </details>
</template>
<style scoped>
.zqp{border-block:1px solid #ad8cbd30;padding:10px 0;margin:20px 0;min-width:0}.zqp summary{min-height:44px;padding:10px 0;font-size:14px;line-height:1.9;color:#cdb2d8;cursor:pointer;overflow-wrap:anywhere}.zqp p,.zqp label{font-size:13px;line-height:2;color:#bca4c8;overflow-wrap:anywhere}.zqp article{border-top:1px solid #ad8cbd25;margin:14px 0;padding:14px 0;min-width:0}.zqp h5{font-size:14px;font-weight:500;color:#d5b88e}.zqp label{display:grid;gap:8px}.zqp select{box-sizing:border-box;max-width:100%;width:100%;min-width:0;min-height:44px;font:inherit;font-size:14px;background:#201627;color:#dfcae7;border:1px solid #ae8fbe49;border-radius:4px;padding:9px 10px}.zqp-quote{white-space:pre-wrap}.zqp summary:focus-visible,.zqp select:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>
