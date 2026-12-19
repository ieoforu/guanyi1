<script setup>
import {ref,shallowRef,markRaw,watch,onBeforeUnmount,onServerPrefetch,nextTick} from 'vue';
import {loadZiweiPanel} from '../ziweiPanelLoaders.js';
defineOptions({inheritAttrs:false});
const emit=defineEmits(['ready']);
const props=defineProps({kind:String,label:String});
const component=shallowRef(null),busy=ref(false),error=ref('');let token=0,active=true,pending;
async function load(){
 if(!active)return;
 const requested=props.kind,current=++token;component.value=null;error.value='';busy.value=true;
 try{
  const module=await loadZiweiPanel(requested);
  if(active&&current===token&&requested===props.kind){if(!module?.default)throw new Error('没有可用面板。');component.value=markRaw(module.default);await nextTick();if(active&&current===token&&requested===props.kind&&component.value===module.default)emit('ready',{kind:requested});}
 }catch{if(active&&current===token)error.value='内容暂未载入，请重试。';}
 finally{if(active&&current===token)busy.value=false;}
}
watch(()=>props.kind,()=>{pending=load();},{immediate:true,flush:'sync'});
onServerPrefetch(()=>pending);
onBeforeUnmount(()=>{active=false;token++;component.value=null;busy.value=false;});
</script>
<template>
 <component v-if="component" :is="component" v-bind="$attrs"/>
 <div v-else class="zlazy" :aria-label="label+'载入状态'"><p v-if="busy" role="status">正在载入{{label}}…</p><template v-else-if="error"><p role="alert">{{label}}：{{error}}</p><button type="button" @click="pending=load()">重试载入{{label}}</button></template></div>
</template>
<style scoped>
.zlazy{padding:16px 0;min-width:0}.zlazy p{font-size:14px;line-height:2;color:#c0a7cd;overflow-wrap:anywhere}.zlazy button{min-height:44px;padding:8px 15px;border:1px solid #b49ac04a;border-radius:4px;background:#2c2034;color:#e0c5e7;font:inherit;font-size:14px;cursor:pointer}.zlazy button:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>
