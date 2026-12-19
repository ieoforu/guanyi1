<script setup>
import {computed} from 'vue';
const props=defineProps({checks:Array});
const rows=computed(()=>{
 const groups=new Map();
 for(const c of props.checks||[]){const key=JSON.stringify([c.via,c.title,c.issues]);if(!groups.has(key))groups.set(key,c);}
 return [...groups.values()];
});
</script>
<template><details v-if="rows.length" class="zsc" aria-label="本条引用的来源身份待核"><summary>本条引用的来源身份待核</summary><p>已列原位继续保留；以下出处问题未核清前，不将本条引用视为齐备，也不借其他资料补成同一版本。</p><ul><li v-for="(c,index) in rows" :key="index">{{c.via==='finding'?'条目出处':'依据出处'}}：{{c.title}}<ul><li v-for="issue in c.issues" :key="issue">{{issue}}</li></ul></li></ul></details></template>
<style scoped>.zsc{min-width:0}.zsc summary{font-size:14px;line-height:1.9;color:#d0b3da;min-height:44px;padding:9px 0;cursor:pointer;overflow-wrap:anywhere}.zsc p,.zsc li{font-size:13px;line-height:1.9;color:#bfa7ca;overflow-wrap:anywhere}.zsc ul{padding-left:18px}.zsc li{margin:10px 0}</style>
