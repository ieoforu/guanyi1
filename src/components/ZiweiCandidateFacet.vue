<script setup>
const props=defineProps({facet:Object,palaceName:String});
const caption=f=>f.status==='held'?(f.hasDifferences?'部分待核，已核事实有差异':'资料不足'):f.status==='same'?'一致':'存在差异';
const label=id=>{const index=props.facet.values.findIndex(v=>v.candidateId===id);return index<0?'候选身份待核':`候选${index+1}`;};
</script>
<template>
 <details class="zcf" :aria-label="palaceName+facet.name+'的候选比较'">
  <summary>{{facet.name}} · {{caption(facet)}}</summary>
  <template v-if="facet.status==='held'&&facet.hasDifferences"><p class="zcf-note">部分候选的已列事实存在差异；其他候选仍待核，不概括为整组一致。</p><details class="zcf-pairs"><summary>已核差异对应哪些候选</summary><ul><li v-for="pair in facet.differencePairs" :key="pair.leftId+'|'+pair.rightId">{{label(pair.leftId)}}与{{label(pair.rightId)}}：所列事实存在差异，原位依据分别保留在下方。</li></ul></details></template>
  <p v-for="(v,i) in facet.values" :key="v.candidateId">候选{{i+1}}：{{v.text}}</p>
 </details>
</template>
<style scoped>
.zcf{border-top:1px solid #ae8fbe30;padding:8px 0;margin-top:16px;min-width:0}.zcf summary{font-size:15px;line-height:1.9;min-height:44px;padding:9px 0;color:#cbb0d5;cursor:pointer;overflow-wrap:anywhere}.zcf p,.zcf li{font-size:14px;line-height:2;color:#b6a2c4;overflow-wrap:anywhere}.zcf .zcf-note{font-size:13px;color:#cbb189}.zcf-pairs{border-block:1px solid #ae8fbe25;padding:8px 0;margin:12px 0}.zcf-pairs summary{font-size:13px}.zcf ul{padding-left:22px}.zcf summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>
