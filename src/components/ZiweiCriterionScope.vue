<script setup>
defineProps({scope:Object});
</script>
<template>
 <details v-if="scope" class="zq-criterion-scope">
  <summary>{{scope.targetLabel}}：本条标准的文字依据</summary>
  <template v-if="scope.targetFragments.length"><p>本条正向标准中的目标动作文字：</p><ul><li v-for="(s,i) in scope.targetFragments" :key="i">{{s}}</li></ul></template>
  <template v-if="scope.nonActualFragments.length"><p>计划、准备或未完成状态的文字：</p><ul><li v-for="(s,i) in scope.nonActualFragments" :key="i">{{s}}</li></ul></template>
  <template v-if="scope.pendingFragments.length"><p>仍需明确对象、时点与完成关系的附加文字：</p><ul><li v-for="(s,i) in scope.pendingFragments" :key="i">{{s}}</li></ul></template>
  <p>{{scope.boundary}}</p>
 </details>
</template>
<style scoped>
.zq-criterion-scope{min-width:0;max-width:100%;margin:12px 0;font-size:13px;line-height:1.9;overflow-wrap:anywhere;color:#bda6c8}.zq-criterion-scope summary{min-height:44px;box-sizing:border-box;padding:10px 0;cursor:pointer;color:#d0b8db}.zq-criterion-scope p{font-size:13px;line-height:1.9;margin:8px 0}.zq-criterion-scope ul{padding-left:20px;margin:6px 0}
</style>
