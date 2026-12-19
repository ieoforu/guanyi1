<script setup>
import {computed} from 'vue';
import {reviewZiweiCandidateTime} from '../ziweiCandidateTimeReview.js';
import ZiweiCitationLink from './ZiweiCitationLink.vue';
const props=defineProps({candidate:Object,input:Object,label:String});
const review=computed(()=>reviewZiweiCandidateTime(props.candidate,props.input));
const fmt=value=>typeof value==='string'?value.replace('T',' '):'资料待核';
const utc=value=>fmt(value).replace(/\.000Z$/,' UTC');
const minutes=value=>value.toFixed(2)+' 分钟';
</script>
<template>
 <section class="zctr" :aria-label="label+'出生时间明细'">
  <p v-if="review.status!=='ready'" role="status">{{label}}时间明细待核：{{review.reason}}请重新核对输入并排盘。</p>
  <template v-else>
   <dl class="zctr-key"><div><dt>候选钟表采样范围</dt><dd>{{fmt(review.recordStart)}}<template v-if="review.recordEnd!==review.recordStart"> 至 {{fmt(review.recordEnd)}}</template></dd></div><div><dt>原记录偏移</dt><dd class="zctr-offset">{{review.offset}}</dd></div><div><dt>排盘采用时间</dt><dd>{{fmt(review.calculationTime)}} · {{review.hour}}</dd><dd>{{review.basis}} · {{review.policy}}</dd></div></dl>
   <details><summary>展开{{label}}的时间校正明细</summary><dl><div><dt>记录钟表口径</dt><dd>{{review.recordBasis}}</dd></div><div><dt>输入的地区时区</dt><dd>{{review.recordTimeZone}}</dd></div><div v-if="review.calendar"><dt>原输入农历与钟表时间</dt><dd>{{review.calendar.inputLabel}}</dd></div><div><dt>{{review.calendar?'折合公历的提交记录':'提交的公历钟表范围'}}</dt><dd>{{fmt(review.inputStart)}}<template v-if="review.inputEnd!==review.inputStart"> 至 {{fmt(review.inputEnd)}}</template></dd></div><div><dt>起始采样对应的绝对时刻</dt><dd>{{utc(review.instant)}}</dd></div><div><dt>起始采样还原的北京时间</dt><dd>{{fmt(review.standardTime)}}</dd></div><template v-if="review.solar"><div><dt>本次出生地经度（东正西负）</dt><dd>{{review.solar.longitude}}°</dd></div><div><dt>经度校正（相对东经120°）</dt><dd>{{minutes(review.solar.longitudeCorrectionMinutes)}}</dd></div><div><dt>起始采样当日均时差</dt><dd>{{minutes(review.solar.equationOfTimeMinutes)}}</dd></div><div><dt>地方平太阳时</dt><dd>{{fmt(review.solar.meanSolarTime)}}</dd></div><div><dt>真太阳时</dt><dd>{{fmt(review.solar.trueSolarTime)}}</dd></div></template><div><dt>软件清单所列农历日期</dt><dd>{{review.lunar}}</dd></div></dl>
    <p v-if="review.solar">太阳时列作校正对照，本盘采用基准仍为{{review.basis}}。计算参考：<ZiweiCitationLink :source="{title:'NOAA 太阳时计算说明',url:review.solar.source}"/>。</p><p v-else>本次没有列出太阳时校正量，不以零分钟代替缺少的经度资料。</p><p>UTC 时刻与校正量对应候选范围的起始采样；起止记录不表示逐秒核查，也不能用候选数量或显示到秒确认真实出生时刻。先校正时间，再应用所选换日等排盘口径；软件农历日期分别保留。</p>
   </details>
  </template>
 </section>
</template>
<style scoped>
.zctr{min-width:0;margin:14px 0}.zctr dl,.zctr dd{margin:0}.zctr dl>div{min-width:0;margin:12px 0}.zctr dt{font-size:12px;line-height:1.9;color:#ad93bd}.zctr dd,.zctr p{font-size:13px;line-height:1.95;color:#cbb4d5;overflow-wrap:anywhere}.zctr .zctr-offset{font-size:15px;color:#e1c08d}.zctr details{min-width:0;border-top:1px solid #ad8cbd30;margin-top:15px;padding-top:4px}.zctr summary{min-height:44px;padding:9px 0;font-size:13px;line-height:1.9;color:#d2b5df;cursor:pointer;overflow-wrap:anywhere}.zctr summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>
