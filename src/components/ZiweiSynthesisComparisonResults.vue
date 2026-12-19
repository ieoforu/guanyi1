<script setup>
import {computed} from 'vue';
import {filterZiweiSynthesisRows,ZIWEI_SYNTHESIS_METHOD_FILTERS,ZIWEI_SYNTHESIS_STATE_FILTERS} from '../ziweiSynthesisFilters.js';
import ZiweiSynthesisComparisonRow from './ZiweiSynthesisComparisonRow.vue';
const props=defineProps({result:Object,method:{type:String,default:'all'},state:{type:String,default:'all'}});
const emit=defineEmits(['update:method','update:state']);
const view=computed(()=>filterZiweiSynthesisRows(props.result,{method:props.method,state:props.state}));
const status=row=>row.status==='held'?(row.hasDifferences?'部分待核，已核依据有差异':'资料待核'):row.status==='same'?'所列条件与依据一致':'条件或依据存在差异';
const stepRows=step=>view.value.rows.filter(row=>step.rowIds.includes(row.id));
const remainingRows=computed(()=>view.value.rows.filter(row=>!props.result.argumentSteps.some(step=>step.rowIds.includes(row.id))));
function clearFilters(){emit('update:method','all');emit('update:state','all');}
</script>
<template>
 <div class="zss-results">
  <p>按论证步骤核对下列范围；各条条件、原位与来源仍分别展开。</p>
  <div class="zss-filters" role="group" aria-label="综合比较筛选">
   <label>资料视图<select aria-label="综合比较资料视图" :value="view.method" @change="emit('update:method',$event.target.value)"><option v-for="f in ZIWEI_SYNTHESIS_METHOD_FILTERS" :key="f.id" :value="f.id">{{f.label}}</option></select></label>
   <label>条目状态<select aria-label="综合比较条目状态" :value="view.state" @change="emit('update:state',$event.target.value)"><option v-for="f in ZIWEI_SYNTHESIS_STATE_FILTERS" :key="f.id" :value="f.id">{{f.label}}</option></select></label>
   <button type="button" :disabled="view.method==='all'&&view.state==='all'" @click="clearFilters">显示全部比较条目</button>
  </div>
  <p role="status">当前显示 {{view.shown}} / {{view.total}} 条阅读。筛选只改变显示；每步状态仍按完整比较保留，不代表筛选后的条目已构成完整论证。</p>
  <p v-if="!view.shown">当前筛选没有条目，可切换条件或显示全部；这不表示没有待核事项或候选间没有差异。</p>
  <details v-for="step in result.argumentSteps" :key="step.id" :aria-label="step.title+'的候选敏感性'"><summary>{{step.title}} · {{status(step)}}</summary><p>{{step.summary}}</p><p v-if="!stepRows(step).length">当前筛选没有本步条目；上方状态仍来自完整比较。</p><ZiweiSynthesisComparisonRow v-for="row in stepRows(step)" :key="row.id" :row="row"/><p>{{step.boundary}}</p></details>
  <details v-if="remainingRows.length"><summary>其余已登记阅读的候选对照</summary><ZiweiSynthesisComparisonRow v-for="row in remainingRows" :key="row.id" :row="row"/></details>
  <p>{{result.boundary}}</p>
 </div>
</template>
<style scoped>
.zss-results{min-width:0}.zss-results p{font-size:13px;line-height:2;color:#b59cc3;overflow-wrap:anywhere}.zss-results summary{font-size:14px;line-height:2;min-height:44px;padding:10px 0;color:#d1b4dc;cursor:pointer;overflow-wrap:anywhere}.zss-results details{border-top:1px solid #ae8dbe25;padding-top:10px;margin-top:14px}.zss-filters{display:flex;flex-wrap:wrap;gap:14px;align-items:end;margin:18px 0;min-width:0}.zss-filters label{display:grid;gap:8px;flex:1 1 180px;min-width:0;font-size:13px;color:#c5abcf}.zss-filters select,.zss-filters button{box-sizing:border-box;max-width:100%;min-width:0;min-height:44px;font:inherit;font-size:14px;color:#dfcae7;background:#201627;border:1px solid #ae8fbe49;border-radius:4px;padding:9px 12px}.zss-filters select{width:100%}.zss-filters button{cursor:pointer}.zss-filters button:disabled{opacity:.5;cursor:default}.zss-filters select:focus-visible,.zss-filters button:focus-visible,.zss-results summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>
