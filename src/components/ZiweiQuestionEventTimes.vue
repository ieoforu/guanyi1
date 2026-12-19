<script setup>
import ZiweiQuestionWindowNavigation from './ZiweiQuestionWindowNavigation.vue';
import ZiweiCriterionScope from './ZiweiCriterionScope.vue';
defineProps({rows:Array,date:String,stageMode:Boolean,stageSubject:{type:String,default:'学业'}});
defineEmits(['select-date']);
</script>
<template>
 <section v-if="rows?.length" class="zq-event-times" :aria-label="stageMode?stageSubject+'各阶段的独立期限':'各事件的独立期限'">
  <h5>{{stageMode?stageSubject+'每个阶段，分别核对期限':'每件事，分别核对期限'}}</h5>
  <article v-for="r in rows" :key="r.id" :aria-label="r.label+'的期限'">
   <h6>{{r.label}}</h6><p>{{r.status==='held'?'本项条件仍待核。':''}}{{r.context.caption}}</p>
   <p v-if="stageMode&&r.timeBindingStatus==='bound'&&r.definition?.status!=='corresponding'">所列日期本身可核对，完成标准仍需明确。</p>
   <ul v-if="r.reasons.length"><li v-for="s in r.reasons" :key="s">{{s}}</li></ul>
   <ZiweiCriterionScope :scope="r.definition?.criterionScope"/>
   <div class="zq-time-actions"><button v-for="t in r.context.targets" :key="t.date" type="button" :disabled="t.disabled||t.date===date" @click="$emit('select-date',{date:t.date,scope:t.kind==='date'?'daily':t.kind==='month'?'monthly':'yearly'})">{{r.label}} · {{t.label}}</button></div>
   <ZiweiQuestionWindowNavigation :navigation="r.context.navigation" :label="r.label" @select-date="$emit('select-date',$event)"/>
   <details><summary>这项期限来自哪段文字</summary><p>问题：{{r.questionClauses.join('；')||'尚无明确对应分句'}}</p><p>发生标准：{{r.criterionClauses.join('；')||'尚无明确对应分句'}}</p><template v-for="s in r.context.window.sources||[]" :key="s.id"><p>{{s.label}}</p><ul><li v-for="(w,i) in s.windows" :key="i">{{w.from||'起点未给出'}} 至 {{w.to||'终点未给出'}}<template v-if="w.uncertainBoundary">；边界日是否包含待明确</template><small v-if="w.dateWordingNote" class="zq-window-wording">{{w.dateWordingNote}}</small></li></ul></template><p>{{r.boundary}}</p></details>
  </article><p>月份入口只打开月初一日，各项的结果与实际发生时间仍分别保留未决；不以另一事件或阶段的期限补齐本项。</p>
 </section>
</template>
<style scoped>
.zq-window-wording{display:block;font-size:12px;line-height:1.9;color:#a48bad;margin-top:6px;overflow-wrap:anywhere}

.zq-event-times{margin:20px 0;border-top:1px solid #ad8cbd30;padding-top:18px;min-width:0}.zq-event-times h5,.zq-event-times h6{font-size:15px;font-weight:500;color:#d5b88e;margin:12px 0}.zq-event-times article{margin:20px 0;border-top:1px solid #ad8cbd30;padding-top:12px}.zq-event-times p,.zq-event-times li{font-size:13px;color:#c6acba;line-height:1.9;overflow-wrap:anywhere}.zq-event-times ul{padding-left:20px}.zq-time-actions{display:flex;flex-wrap:wrap;gap:9px}.zq-time-actions button{font:inherit;min-height:44px;max-width:100%;white-space:normal;font-size:13px;padding:9px 12px;color:#e1c9eb;background:#39293f;border:1px solid #a78bb544;border-radius:4px;cursor:pointer}.zq-time-actions button:disabled{opacity:.5;cursor:default}.zq-event-times summary{min-height:44px;padding:10px 0;line-height:1.9;color:#d0b3da;font-size:14px;cursor:pointer}.zq-event-times details{margin-top:15px}
</style>
