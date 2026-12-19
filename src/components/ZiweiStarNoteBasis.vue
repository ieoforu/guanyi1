<script setup>
import ZiweiCitationLink from './ZiweiCitationLink.vue';
defineProps({note:Object});
</script>
<template>
 <details class="zsnb" :aria-label="note.name+'的基础象意依据与本命状态'"><summary>象意依据与本命状态</summary>
  <p>本命原位：{{note.origin?.name||'宫位待核'}}（{{note.origin?.ganzhi||note.origin?.branch||'干支待核'}}）。<template v-if="note.brightness">所用表的庙旺状态：{{note.brightness}}。</template><template v-else>庙旺状态未列。</template><template v-if="note.mutagen">生年化{{note.mutagen}}。</template><template v-else>本条未列生年四化。</template></p>
  <template v-if="note.basisStatus==='listed'&&note.source"><p>基础象意由观易概述，参读 <ZiweiCitationLink :source="note.source"/>，{{note.source.locator}}。</p><p v-if="note.source.checkedOn">网页条目核对日：{{note.source.checkedOn}}<template v-if="note.source.siteLabel">；当时站点标示 {{note.source.siteLabel}}</template>。</p><p>{{note.source.identity}}</p><p>{{note.source.scope}}</p></template>
  <p v-else role="status">本星尚无已登记的象意参考；当前只保留已列位置与状态。</p>
  <p>位置、庙旺与生年四化来自本次本命清单；逐星基础象意不据此自动细化为事件或年月结论。若当前正在浏览运限，这里仍核对本命原位。</p>
 </details>
</template>
<style scoped>
.zsnb{min-width:0;border-top:1px solid #ae8dbe2b;margin-top:14px;padding-top:4px}.zsnb summary{min-height:44px;padding:9px 0;font-size:13px;line-height:1.9;color:#cdb1d8;cursor:pointer;overflow-wrap:anywhere}.zsnb p{font-size:13px;line-height:1.95;color:#b9a2c6;overflow-wrap:anywhere}.zsnb summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>
