<script setup>
defineProps({navigation:Object,label:String});
defineEmits(['select-date']);
</script>
<template>
 <details v-if="navigation" class="zq-window-nav">
  <summary>在此事件期限内前后浏览</summary>
  <template v-if="navigation.status==='ready'">
   <p v-for="(w,i) in navigation.ranges" :key="i">范围{{i+1}}可浏览交集：{{w.from}} 至 {{w.to}}<template v-if="w.limitedStart||w.limitedEnd">；已按出生日期及1950—2099排盘范围限制，不补写原期限。</template></p>
   <div class="zq-window-actions"><div v-for="t in navigation.actions" :key="t.id"><button type="button" :disabled="t.disabled" @click="$emit('select-date',{date:t.date,scope:t.id.includes('month')?'monthly':'daily'})">{{label}} · {{t.label}}{{t.date?' · '+t.date:''}}</button><small v-if="t.reason">{{t.reason}}</small><small v-else-if="t.clamped">该月没有同一日，打开月末。</small></div></div>
   <p>{{navigation.boundary}}</p>
  </template><p v-else>{{navigation.reason}}</p>
 </details>
</template>
<style scoped>
.zq-window-nav{margin-top:15px;min-width:0}.zq-window-nav summary{min-height:44px;padding:10px 0;line-height:1.9;color:#d0b3da;font-size:14px;cursor:pointer}.zq-window-nav p{font-size:13px;color:#c6acba;line-height:1.9;overflow-wrap:anywhere}.zq-window-actions{display:flex;flex-wrap:wrap;gap:9px}.zq-window-actions>div{max-width:100%;min-width:0}.zq-window-actions button{font:inherit;min-height:44px;max-width:100%;white-space:normal;font-size:13px;padding:9px 12px;color:#e1c9eb;background:#39293f;border:1px solid #a78bb544;border-radius:4px;cursor:pointer}.zq-window-actions button:disabled{opacity:.5;cursor:default}.zq-window-actions small{display:block;max-width:250px;font-size:12px;color:#b7a0bc;line-height:1.8;overflow-wrap:anywhere;margin:6px 0 10px}
</style>
