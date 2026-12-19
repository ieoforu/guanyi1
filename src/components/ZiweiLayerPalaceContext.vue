<script setup>
defineProps({context:Object,boardLayerName:String});
</script>
<template><section v-if="context" class="zlpc" aria-label="本次运限宫位原位核对"><h4>{{context.layerName}}{{context.layerPalace}} → 本命{{context.palaceName}}</h4><p v-if="boardLayerName">主盘仍显示{{boardLayerName}}；本次入口为{{context.layerName}}{{context.layerPalace}}。</p><p>本层命宫干支：{{context.layerGanzhi}}。原位：本命{{context.palaceName}}（{{context.ganzhi}}）。</p><p>查询 {{context.date}} · {{context.hour}}；采用日 {{context.effectiveDate}}。</p><p>以下按这座本命宫位展开星曜与基础象意；运限宫名与本命宫名分别保留。叠宫位置不自动成为本层事件判断，也不更换当前命盘层次或四化表。</p></section></template>
<style scoped>.zlpc{min-width:0;margin:20px 0;padding:16px;border:1px solid #c6a46d65;border-radius:5px;background:#30233733}.zlpc h4{font-size:16px;font-weight:500;line-height:1.9;color:#dfc18e;overflow-wrap:anywhere}.zlpc p{font-size:13px;line-height:2;color:#bda4c9;overflow-wrap:anywhere}</style>
