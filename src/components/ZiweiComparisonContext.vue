<script setup>
defineProps({context:Object});
</script>
<template>
 <details v-if="context" class="zcc" aria-label="本次比较的候选与查询点">
  <summary>候选序号对应哪份盘 · {{context.candidates.length}} 份</summary>
  <p>本次查询：{{context.date}} · {{context.hour}}。下方对照的候选序号按本次提交顺序对应，不随资料或状态筛选重新编号。</p>
  <ol><li v-for="(c,i) in context.candidates" :key="i">
   <h5>{{c.label}} · {{c.basis}} · {{c.hour}} · {{c.policy}}</h5>
   <dl><div><dt>原始钟表记录起止</dt><dd>{{c.recordRange}} · {{c.offset}}</dd></div><div><dt>本盘采用时间</dt><dd>{{c.calculationTime}}</dd></div></dl>
  </li></ol>
  <p>起止记录沿本次排盘生成的候选范围展示，不表示逐秒核查。查询日期及时辰沿用当前软件输入，各候选再按自己的换日口径取得采用日；各文献公式及待核仍分别查看。</p>
 </details>
</template>
<style scoped>
.zcc{min-width:0;border-block:1px solid #ae8fbe30;margin:18px 0;padding:8px 0}.zcc summary{cursor:pointer;min-height:44px;padding:10px 0;font-size:14px;line-height:1.9;color:#d1b4dc;overflow-wrap:anywhere}.zcc p,.zcc dt,.zcc dd{font-size:13px;line-height:2;color:#b59cc3;overflow-wrap:anywhere}.zcc ol{padding-left:24px}.zcc li{padding:12px 0;border-top:1px solid #ae8fbe25;min-width:0}.zcc h5{font-size:14px;line-height:1.9;color:#d7bb91;font-weight:500;overflow-wrap:anywhere;margin:0 0 8px}.zcc dl,.zcc dd{margin:0}.zcc dt{color:#d0b7db}.zcc summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>
