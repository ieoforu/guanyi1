<script setup>
import {ref,shallowRef,computed,watch,onBeforeUnmount} from 'vue';
import {buildZiweiMonthNavigation,locateZiweiMonthNavigation} from '../ziweiMonthNavigation.js';
const props=defineProps({candidate:Object,date:String,timeIndex:Number,label:{type:String,default:'相邻流月切换'}});
const emit=defineEmits(['select-date']);
const result=ref(null),owner=shallowRef(null),busy=ref(false),error=ref(''),progress=ref('');let token=0,active=true;
const position=computed(()=>owner.value?.candidate===props.candidate&&owner.value?.timeIndex===props.timeIndex?locateZiweiMonthNavigation(result.value,props.date):null);
function cancel(){token++;busy.value=false;progress.value='';}
watch(()=>[props.candidate,props.timeIndex],()=>{cancel();result.value=null;owner.value=null;error.value='';},{flush:'sync'});
watch(()=>props.date,()=>{cancel();error.value='';},{flush:'sync'});
onBeforeUnmount(()=>{active=false;cancel();});
async function load(){
 if(!active)return;
 const current=++token;busy.value=true;error.value='';progress.value='';
 const candidate=props.candidate,date=props.date,timeIndex=props.timeIndex,live=()=>active&&current===token&&props.candidate===candidate&&props.date===date&&props.timeIndex===timeIndex;
 try{const r=await buildZiweiMonthNavigation(candidate,date,timeIndex,{shouldCancel:()=>!live(),onProgress:p=>{if(live())progress.value=`${p.year}年 · 已核对${p.done}／${p.total}个候选边界`;}});if(live()&&r.status==='ready'){owner.value={candidate,timeIndex};result.value=r;}}catch(e){if(live())error.value=e.message;}finally{if(live()){busy.value=false;progress.value='';}}
}
function select(row){const p=position.value;if(active&&!busy.value&&row&&p&&(row===p.previous||row===p.next))emit('select-date',{date:row.start,scope:'monthly'});}
</script>
<template><div class="zms" role="group" :aria-label="label"><h4>逐段查看流月</h4><p>按本候选所选运限口径核对实际月段，切换到相邻段首日并保留查询时辰。这里浏览软件流月，日期段不表示事件窗口。</p><template v-if="position"><p>{{position.current.start}} 至 {{position.current.end}} · {{position.current.label}} · {{position.current.ganzhi}}月 · 月命入本命{{position.current.monthPalace}}</p><div class="zms-actions"><button type="button" :disabled="!position.previous||busy" @click="select(position.previous)">上一流月段</button><button type="button" :disabled="!position.next||busy" @click="select(position.next)">下一流月段</button></div><p v-if="!position.previous||!position.next">已到本次核对范围边缘，可重新展开当前日期附近的流月。</p><details><summary>切换依据与日期范围</summary><p>{{result.note}}</p><p>本次仅核对{{result.rows[0].start}}至{{result.rows.at(-1).end}}，边缘日期可能截断同一流月；不将截断处当作月界。</p></details></template><button type="button" :disabled="busy" @click="load">{{busy?'正在核对月界…':position?'重算附近流月':'展开相邻流月切换'}}</button><button v-if="busy" type="button" @click="cancel">取消月界核对</button><p v-if="busy" role="status">{{progress||'正在准备本次流月边界核对…'}}</p><p v-if="error" role="alert">{{error}}</p></div></template>
<style scoped>.zms{border-top:1px solid #ad8bbd30;margin:25px 0;padding:24px 0}.zms h4{font-size:16px;color:#d7bce0;font-weight:500}.zms p{font-size:13px;line-height:2;color:#b59cc3;overflow-wrap:anywhere}.zms button{font:inherit;font-size:14px;min-height:44px;background:#2c2034;color:#ddc6e6;border:1px solid #b69ac04a;border-radius:4px;padding:8px 15px;margin:5px 12px 5px 0;cursor:pointer}.zms button:disabled{opacity:.5;cursor:default}.zms summary{min-height:44px;font-size:13px;line-height:2;padding:10px 0;color:#b99cc7;cursor:pointer}.zms-actions{display:flex;flex-wrap:wrap}</style>
