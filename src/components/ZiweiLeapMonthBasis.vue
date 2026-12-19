<script setup>
import {computed} from 'vue';
import {reviewZiweiLeapMonthBasis} from '../ziweiLeapMonthBasis.js';
const props=defineProps({candidate:Object});
const review=computed(()=>reviewZiweiLeapMonthBasis(props.candidate));
</script>
<template>
 <details class="zlb" aria-label="农历日期与软件用月核对"><summary>农历日期与安星月序：分别核对</summary>
  <p v-if="review.status!=='ready'">本项待核：{{review.reason}}</p>
  <template v-else>
   <dl><div><dt>本盘采用日</dt><dd>{{review.effectiveDate}} · {{review.lunarDate}}</dd></div><div><dt>换日设置</dt><dd>{{review.policy}}<span v-if="review.late">；晚子时已推进一日，以下不再重复进日。</span></dd></div><div><dt>本命安星用月</dt><dd>第{{review.natalMonth}}月序（排盘计数）</dd></div></dl>
   <p>{{review.natalReason}}</p>
   <dl><div><dt>流月公式的出生月数</dt><dd>{{review.flowBirthMonth}}（公式中间量）</dd></div></dl><p>{{review.flowReason}}查询月另按查询日期取数，具体流月位置在运限处核对。</p>
   <p v-if="review.different" class="zlb-difference">本命月序与流月公式的出生月数在本盘不同，按各自软件方法分别保留；不由其中一项替换另一项。</p>
  </template>
  <p>{{review.boundary}}</p>
  <details><summary>本节核对的软件实现与范围</summary><p>{{review.source.version}}；<a :href="review.source.natalUrl" target="_blank" rel="noopener noreferrer">本命排盘 API</a>、<a :href="review.source.periodUrl" target="_blank" rel="noopener noreferrer">运限 API</a>。网页为接口说明，下列方法定位与文件身份对应本次本地安装的固定实现；软件依据与文献依据分别保留。</p><ul><li v-for="s in review.source.files" :key="s.file">{{s.role}}：{{s.file}} · {{s.method}}<small>文件 SHA-256：{{s.sha256}}</small></li></ul></details>
 </details>
</template>
<style scoped>
.zlb{margin:18px 0;border-block:1px solid #b49ac032;padding:7px 0;min-width:0}.zlb summary{font-size:14px;line-height:1.9;min-height:44px;padding:10px 0;color:#d1b4dc;cursor:pointer;overflow-wrap:anywhere}.zlb p,.zlb li,.zlb dt,.zlb dd{font-size:13px;line-height:2;color:#bca5c9;overflow-wrap:anywhere}.zlb dl{margin:15px 0;display:grid;gap:12px}.zlb dt{color:#d8bb91}.zlb dd{margin:0}.zlb ul{padding-left:21px}.zlb small{display:block;color:#a991b7;font-size:12px;overflow-wrap:anywhere}.zlb a{color:#d9b8e3;text-decoration:underline}.zlb .zlb-difference{color:#d8bb91}.zlb details{border-top:1px solid #b49ac029;margin-top:16px;padding-top:7px}.zlb summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>
