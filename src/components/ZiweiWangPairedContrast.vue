<script setup>
import {computed} from 'vue';
import {reviewWangPairedContrast} from '../ziweiWangPairedContrast.js';
const props=defineProps({candidate:Object});
const report=computed(()=>reviewWangPairedContrast(props.candidate));
</script>
<template>
 <details class="zw-paired" aria-label="命福四化对照"><summary>命福两组四化，逐项对照</summary><p>以下是观易按文献观察顺序整理的对照提示，原文没有将它命名为格局。</p><p v-if="report.status==='held'" role="status">{{report.reason}}</p><template v-else><p>{{report.explanation}}</p><article v-for="g in report.groups" :key="g.name"><h5>{{g.name}}三方四正</h5><p>{{g.palaces.map(p=>p.name+'（'+p.branch+'）').join('、')}}。</p><p>本命四化在此范围：{{g.kinds.join('、')||'未落入本组'}}。</p></article><h5>四化原位每颗只列一次</h5><p v-for="r in report.rows" :key="r.id">{{r.star}}化{{r.kind}} · 本命{{r.natal.name}}（{{r.natal.ganzhi}}）<br>{{r.memberships.length?r.memberships.map(n=>n+'四正').join('／'):'所列两组范围之外'}}<span v-if="report.sharedIds.includes(r.id)">；两组共用一个原位。</span></p><p>本节采用当前{{report.yearStem}}生年干与所选四化表；没有叠加大限、流年或宫干四化。</p></template><p class="zw-paired-note">{{report.boundary}}</p><p class="zw-paired-note">观察原则：<a :href="report.source.url" target="_blank" rel="noopener noreferrer">{{report.source.title}}</a> · PDF文件页{{report.source.pages.join('、')}}。{{report.source.identity}}</p><p class="zw-paired-note">计算位置：<a :href="report.calculationSource.url" target="_blank" rel="noopener noreferrer">{{report.calculationSource.title}}</a>。{{report.calculationSource.identity}}</p></details>
</template>
<style scoped>
.zw-paired{border-top:1px solid #ad8bb935;padding:8px 0;margin-top:22px}.zw-paired summary{min-height:44px;padding:10px 0;color:#d0b3dd;font-size:15px;line-height:1.9;cursor:pointer;overflow-wrap:anywhere}.zw-paired summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.zw-paired p{font-size:14px;line-height:2;color:#b7a2c6;overflow-wrap:anywhere}.zw-paired h5{font-weight:400;font-size:15px;line-height:1.9;color:#dfc08d;margin:18px 0 9px}.zw-paired article{border-top:1px solid #ac89b82b;padding:7px 0}.zw-paired .zw-paired-note{font-size:12px;color:#a68cb2}.zw-paired a{color:#d0b3dd;text-decoration:underline;text-underline-offset:3px}
</style>
