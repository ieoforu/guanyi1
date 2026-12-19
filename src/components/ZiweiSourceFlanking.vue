<script setup>
import {computed} from 'vue';
import {reviewWangFlanking} from '../ziweiWangFlanking.js';
const props=defineProps({chart:Object,branchIndex:Number});
const report=computed(()=>reviewWangFlanking(props.chart,props.branchIndex));
const text=members=>members.map(s=>s.name+'在'+s.palace+'（'+s.branch+'）').join('；');
</script>
<template>
 <details class="zw-flank" aria-label="本命邻宫与相夹核对"><summary>两侧邻宫：哪些对星实际相夹</summary><p v-if="report.status==='held'">{{report.reason}}</p><template v-else><p>以{{report.anchor.name}}（{{report.anchor.branch}}）为本宫，单独核对地支前后相邻两宫。这里的前后依地支顺序，随盘面排布不一定对应屏幕左右。</p><p v-if="report.status==='partial'">部分星曜清单待核，已知位置如下，不把缺资料当作未见相夹。</p><article v-for="s in report.sides" :key="s.offset"><h5>{{s.label}} · {{s.name}}（{{s.branch}}）</h5><p>{{s.stars.map(x=>x.name).join('、')||'本次清单未列星曜'}}。</p></article><article v-for="r in report.matches" :key="r.id"><h5>{{r.stars.join('、')}}相夹</h5><p>{{text(r.members)}}。{{r.reason}}</p></article><p v-if="!report.matches.length">{{report.status==='ready'?'本次名录未见两星分居两侧邻宫；这不排除名录之外的其他星曜关系。':'名录相夹条件尚待核，不形成“全部未见”的结论。'}}</p><details><summary>逐对查看原位与未成夹条件</summary><article v-for="r in report.rows" :key="r.id"><h5>{{r.stars.join('、')}} · {{r.status==='matched'?'位置成立':r.status==='held'?'待核':'未成夹'}}</h5><p>{{text(r.members)}}。{{r.reason}}</p></article></details></template><p>{{report.boundary}}</p><p>依据：<a :href="report.source.url" target="_blank" rel="noopener noreferrer">{{report.source.title}}</a>，PDF 第107—108页；筛查名录见第120—121页，网络重排本与印本版次对应未核。</p></details>
</template>
<style scoped>
.zw-flank{border-top:1px solid #ad8bb935;padding:8px 0;margin-top:18px}.zw-flank summary{min-height:44px;padding:10px 0;color:#cbb0d7;font-size:15px;line-height:1.8;cursor:pointer}.zw-flank p{font-size:14px;color:#b6a0c3;line-height:2;overflow-wrap:anywhere}.zw-flank h5{font-size:15px;font-weight:500;color:#dfc6e6;margin:0;line-height:1.9}.zw-flank article{border-top:1px solid #ad8bb925;padding:15px 0}.zw-flank a{color:#cbb0d7;text-decoration:underline}
</style>
