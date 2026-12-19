<script setup>
import {computed} from 'vue';
import {buildZiweiMigrationMatrixView} from '../ziweiMigrationMatrixView.js';
import ZiweiCitationLink from './ZiweiCitationLink.vue';
import {ziweiMigrationOriginKey} from '../ziweiTopicPalaceNavigation.js';
const props=defineProps({finding:Object,review:Object,candidate:Object});
const emit=defineEmits(['open-origin']);
const model=computed(()=>buildZiweiMigrationMatrixView(props.finding,props.review));
const relation={本宫:'本宫原位同度',三合:'三合原位会照',对宫:'对宫原位拱照'};
const difference=s=>s==='same'?'承化星相同，来源仍分开':s==='different'?'承化星不同，分别保留':'部分资料待核';
const originRequest=(scope,kind,value)=>({navigationKind:'migration-origin',candidate:props.candidate,topicId:'move',date:props.finding.condition.query?.date,timeIndex:props.finding.condition.query?.timeIndex,frame:model.value.frame,sourceScope:scope.key,kind,table:value.table,star:value.star,branchIndex:value.origin?.branchIndex,palaceName:value.origin?.name,ganzhi:value.origin?.ganzhi});
</script>
<template>
 <section v-if="model" class="zmm" aria-label="分层四化与参照路径对照">
  <p class="zmm-note">先选四化来源层，再比较两份表。原位与进入本组的路径分开；同一星曜经多条路径出现，不增加次数或强度。</p>
  <p v-if="model.reason" role="status">{{model.reason}}</p>
  <details v-for="scope in model.groups" :key="scope.key" :aria-label="scope.label+'四化来源的迁移对照'"><summary>{{scope.label}}<span v-if="scope.ganzhi"> · {{scope.ganzhi}}</span> · {{scope.status==='not-started'?'尚未进入':scope.status==='ready'?'原位与路径已列':'部分资料待核'}}</summary>
   <p v-if="scope.reason">{{scope.reason}}</p>
   <div v-for="row in scope.rows" :key="row.kind" class="zmm-row"><h5>化{{row.kind}} <small>{{difference(row.status)}}</small></h5>
    <div class="zmm-values"><div v-for="value in row.values" :key="value.table" class="zmm-value"><h6>{{value.label}}</h6>
     <p v-if="value.origin"><strong>{{value.star}}化{{row.kind}}</strong><br>原在本命{{value.origin.name}}（{{value.origin.ganzhi}}）</p><p v-else>{{value.reason}}</p>
     <button v-if="candidate&&value.origin&&finding.condition.query" type="button" :data-migration-origin="ziweiMigrationOriginKey(originRequest(scope,row.kind,value))" :aria-label="'查看'+value.star+'原位：本命'+value.origin.name+'（'+value.origin.ganzhi+'）'" @click="emit('open-origin',originRequest(scope,row.kind,value))">查看本命{{value.origin.name}}原位</button>
     <template v-if="value.readingState==='observed'"><ul><li v-for="(path,index) in value.routes" :key="index"><template v-if="path.kind==='direct'">{{relation[path.relation]}}</template><template v-else>经本命{{path.target.name}}（{{path.target.ganzhi}}）空宫，参照对宫本命{{path.reference.name}}（{{path.reference.ganzhi}}）；原星仍在来源宫。</template></li></ul></template>
     <p v-else-if="value.readingState==='outside'">本组原位及已核参照范围之外</p><p v-else-if="value.origin" class="zmm-held">进入本组的完整路径仍待核。</p>
     <ZiweiCitationLink v-if="value.source" :source="value.source"/><p v-if="value.source?.locator" class="zmm-note">{{value.source.locator}}</p>
    </div></div>
   </div>
  </details>
  <p v-if="candidate&&finding.condition.query" class="zmm-note">原位入口打开本命宫位细读；四化标记继续按当前采用表显示。返回后可继续查看本篇参照，不因此更换表或查询层次。</p>
 </section>
</template>
<style scoped>
.zmm{min-width:0;margin-top:14px}.zmm details{margin:12px 0;border:1px solid #b699c435;border-radius:6px;padding:0 12px}.zmm summary{min-height:44px;padding:10px 0;cursor:pointer;color:#d5b6df;font-size:14px;line-height:1.9;overflow-wrap:anywhere}.zmm-row{border-top:1px solid #b699c42e;padding:12px 0}.zmm h5{color:#dec08f;font-size:15px;font-weight:500;margin:0 0 12px;line-height:1.8}.zmm h5 small{display:block;color:#bba1c8;font-size:12px;font-weight:400}.zmm-values{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.zmm-value{min-width:0;border:1px solid #b699c42a;padding:12px;border-radius:4px}.zmm h6{font-size:13px;font-weight:500;color:#d9bce1;margin:0 0 8px}.zmm p,.zmm li{color:#c2aacd;font-size:14px;line-height:1.9;overflow-wrap:anywhere}.zmm p{margin:8px 0}.zmm ul{padding-left:18px;margin:8px 0}.zmm strong{font-weight:500;color:#dec08f}.zmm .zmm-note{font-size:12px;color:#a88eb4}.zmm .zmm-held{color:#d5b6c2}.zmm a{color:#ceb0d8;font-size:12px;line-height:1.9;overflow-wrap:anywhere}.zmm summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}@media(max-width:600px){.zmm-values{grid-template-columns:minmax(0,1fr)}.zmm details{padding:0 9px}}
.zmm button{display:block;min-height:44px;max-width:100%;margin:10px 0;padding:8px 10px;border:1px solid #b699c44a;border-radius:4px;background:#2b2033;color:#dec4e6;font:inherit;font-size:13px;line-height:1.8;text-align:left;overflow-wrap:anywhere;cursor:pointer}.zmm button:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>

