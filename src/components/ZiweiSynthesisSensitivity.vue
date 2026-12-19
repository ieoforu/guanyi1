<script setup>
import {ref,watch,onBeforeUnmount} from 'vue';
import {compareZiweiSynthesis} from '../ziweiSynthesisSensitivity.js';
import ZiweiSynthesisComparisonResults from './ZiweiSynthesisComparisonResults.vue';
import ZiweiComparisonContext from './ZiweiComparisonContext.vue';
import {buildZiweiComparisonContext} from '../ziweiComparisonContext.js';
const props=defineProps({packet:Object,topicId:String,date:String,timeIndex:Number});
const result=ref(null),busy=ref(false),progress=ref(''),error=ref(''),comparisonContext=ref(null);let token=0;
const methodFilter=ref('all'),stateFilter=ref('all');
function reset(){token++;busy.value=false;progress.value='';result.value=null;comparisonContext.value=null;error.value='';methodFilter.value='all';stateFilter.value='all';}
watch(()=>[props.packet,props.topicId,props.date,props.timeIndex],reset);
onBeforeUnmount(reset);
async function compare(){
 const current=++token;busy.value=true;result.value=null;comparisonContext.value=null;error.value='';methodFilter.value='all';stateFilter.value='all';
 try{const context=buildZiweiComparisonContext(props.packet,props.date,props.timeIndex);const r=await compareZiweiSynthesis(props.packet,props.topicId,props.date,props.timeIndex,{shouldCancel:()=>current!==token,onProgress:p=>{if(current===token)progress.value=`${p.done}/${p.total}`;}});if(current===token&&r.status==='ready'){result.value=r;comparisonContext.value=context;}}catch(e){if(current===token)error.value=e.message;}finally{if(current===token){busy.value=false;progress.value='';}}
}
</script>
<template><section class="zss" aria-label="综合阅读候选比较"><h4>这些阅读，换一份候选还成立吗</h4><p>按同一主题、查询日期与时辰逐份核对。比较阅读条件和实际依据，不按解释文字相似程度选择出生时间。</p><button type="button" :disabled="busy" @click="compare">{{busy?'正在逐候选核对 '+progress:'比较综合阅读的候选依据'}}</button><button v-if="busy" type="button" @click="reset">取消综合比较</button><p v-if="error" role="alert">{{error}}</p><ZiweiComparisonContext v-if="result" :context="comparisonContext"/><ZiweiSynthesisComparisonResults v-if="result" :result="result" v-model:method="methodFilter" v-model:state="stateFilter"/></section></template>
<style scoped>.zss{margin:26px 0;border-top:1px solid #ae8fbe30;padding:22px 0}.zss h4{font-size:16px;color:#dabe8c;font-weight:500}.zss p,.zss li{font-size:13px;line-height:2;color:#b59cc3;overflow-wrap:anywhere}.zss button{font:inherit;font-size:14px;min-height:44px;background:#2c2034;color:#ddc6e6;border:1px solid #b69ac04a;border-radius:4px;padding:8px 15px;margin:5px 12px 5px 0;cursor:pointer}.zss button:disabled{opacity:.5;cursor:default}.zss summary{font-size:14px;line-height:2;min-height:44px;padding:10px 0;color:#d1b4dc;cursor:pointer;overflow-wrap:anywhere}.zss details,.zss article{border-top:1px solid #ae8dbe25;padding-top:10px;margin-top:14px}.zss h5{font-size:13px;font-weight:500;color:#d5bde1;line-height:1.9;overflow-wrap:anywhere}.zss ul{padding-left:20px}.zss a{color:#d0b2d9;text-decoration:underline;text-underline-offset:3px;font-size:12px}.zss .zss-known{color:#d7ba8f}.zss small{display:block;color:#a58bb3}</style>
