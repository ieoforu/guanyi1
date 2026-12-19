<script setup>
import {ref,computed,watch} from 'vue';
import {analyzeFeixingRoles} from '../ziweiFeixingRoles.js';
import ZiweiFeixingConfluence from './ZiweiFeixingConfluence.vue';
import ZiweiFeixingBacktrackExample from './ZiweiFeixingBacktrackExample.vue';
import ZiweiFeixingContactKinds from './ZiweiFeixingContactKinds.vue';
import ZiweiFeixingSourceTransfer from './ZiweiFeixingSourceTransfer.vue';
import ZiweiFeixingJiContinuation from './ZiweiFeixingJiContinuation.vue';
import ZiweiFeixingConditionalContact from './ZiweiFeixingConditionalContact.vue';
import {resolveFeixingRoleProfile,matchFeixingRoleProfile} from '../ziweiFeixingProfiles.js';
const props=defineProps({graph:Object,initialProfile:{type:String,default:'family'}});
const body=ref(null),uses=ref([]),selectedProfile=ref(props.initialProfile);
const palaces=computed(()=>props.graph.edges.filter(e=>e.kind==='忌').sort((a,b)=>a.fromBranchIndex-b.fromBranchIndex));
const profileError=ref('');
function preset(id='family'){const p=resolveFeixingRoleProfile(props.graph,id);selectedProfile.value=id;profileError.value=p.status==='held'?p.reason:'';body.value=p.bodyIndex;uses.value=[...p.useIndices];}
watch(()=>[props.graph,props.initialProfile],()=>preset(props.initialProfile),{immediate:true});
watch(body,b=>{uses.value=uses.value.filter(i=>i!==b);});
const report=computed(()=>analyzeFeixingRoles(props.graph,body.value,uses.value));
const matched=computed(()=>matchFeixingRoleProfile(props.graph,body.value,uses.value,selectedProfile.value));
const initialRoleProfile=computed(()=>resolveFeixingRoleProfile(props.graph,props.initialProfile));
const propertyProfile=computed(()=>resolveFeixingRoleProfile(props.graph,'property'));
const route=e=>`${e.from}（${e.fromBranch}）${e.stem}干 → ${e.star}化忌 → ${e.to}（${e.toBranch}）`;
</script>
<template>
 <details class="zf-roles"><summary>体宫与用宫，哪些直接路径发生联系</summary><p>体宫是本次观察的主体，用宫是一起检查的相关宫位。不同主题按各自出处配置；也可以手动改选。论禄搭桥另列，不自动加入下方主用宫。</p><div class="zf-role-controls"><label>本次体宫<select v-model.number="body"><option v-for="p in palaces" :key="p.fromBranchIndex" :value="p.fromBranchIndex">{{p.from}}（{{p.fromBranch}}）</option></select></label><button v-if="!['family','property'].includes(initialProfile) && initialRoleProfile.profile" type="button" @click="preset(initialProfile)">采用{{initialRoleProfile.profile.label}}选宫</button><button type="button" @click="preset('family')">采用家道示例选宫</button><button type="button" @click="preset('property')">采用置产资金选宫</button></div><fieldset><legend>本次用宫（可多选）</legend><label v-for="p in palaces.filter(p=>p.fromBranchIndex!==body)" :key="p.fromBranchIndex"><input v-model="uses" type="checkbox" :value="p.fromBranchIndex">{{p.from}}</label></fieldset><p v-if="profileError">{{profileError}}</p><p v-if="matched" class="zf-role-note">{{matched.profile.description}}<template v-if="matched.added.length">本次手动加看：{{matched.added.join('、')}}。</template></p><p v-else class="zf-role-note">当前为手动观察组合，未据此认定作者已核定该主题的选宫规则。</p><details v-if="matched?.profile.id==='property'"><summary>置产还可参酌哪些宫位</summary><p>原文将以下宫位列为可参酌，未要求每次全部纳入。需要时在上方用宫中手动勾选：{{propertyProfile.optionalPalaces.map(p=>p.name).join('、')}}。</p><p>原文同时提醒资金来路可能不同；本节没有据盘面认定实际资金来源、置产结果或发生时间。</p></details>
  <p v-if="report.status==='held'">{{report.reason}}</p><template v-else><details><summary>体宫{{report.body.name}}的直接路径</summary><p v-for="s in report.bodyTrace.steps" :key="s.edge.id">{{route(s.edge)}}</p><p>{{report.bodyTrace.reason}}</p></details>
   <article v-for="r in report.rows" :key="r.index"><h5>用宫{{r.name}}（{{r.branch}}）→ 体宫{{report.body.name}}</h5><p v-if="r.status==='held'">路径资料不完整，已见部分保留，暂不判断是否存在完整联系。</p><p v-else-if="!r.hasContact">本次直接路径未见下列联系；完整追忌可能引入其他关系，不能据此排除全部联系。</p>
    <p v-for="e in r.into" :key="'into'+e.id">到达体宫：{{route(e)}}。</p><p v-for="e in r.opposite" :key="'opposite'+e.id">到达体宫对宫：{{route(e)}}。</p>
    <details v-if="r.meetings.length||r.opposed.length||r.sharedEdges.length"><summary>展开与体宫路径的会入及共用部分</summary><p v-for="(m,i) in r.meetings" :key="'same'+i">同一落点：用宫路径{{route(m.use)}}；体宫路径{{route(m.body)}}。</p><p v-for="(m,i) in r.opposed" :key="'facing'+i">相对落点：用宫路径{{route(m.use)}}；体宫路径{{route(m.body)}}。</p><p v-for="e in r.sharedEdges" :key="e.id">共用同一条关系：{{route(e)}}；保留一份位置事实。</p></details>
    <details><summary>用宫{{r.name}}的完整直接路径及停止原因</summary><p v-for="s in r.path.steps" :key="s.edge.id">{{route(s.edge)}}</p><p>{{r.path.reason}}</p></details>
   </article><ZiweiFeixingContactKinds :graph="graph" :roles="report"/><ZiweiFeixingSourceTransfer :graph="graph" :roles="report"/><ZiweiFeixingJiContinuation :graph="graph" :roles="report"/><ZiweiFeixingConditionalContact :graph="graph" :roles="report"/><ZiweiFeixingConfluence :graph="graph" :roles="report"/><ZiweiFeixingBacktrackExample :graph="graph" :roles="report"/><p class="zf-role-note">{{report.boundary}}</p></template>
  <p v-if="matched" class="zf-role-note">选宫依据：<a :href="matched.profile.source.url" target="_blank" rel="noopener noreferrer">{{matched.profile.source.title}}</a> · {{matched.profile.source.locator}}。网页署名及内容不等同于印本版次已核定。</p><p class="zf-role-note">路径依据：<a :href="graph.sources[1].url" target="_blank" rel="noopener noreferrer">张世贤网页：体用选宫、直接串连及路径重叠</a>。位置联系核对不代表完整梁氏推断体系已核定。</p>
 </details>
</template>
<style scoped>
.zf-roles{border-top:1px solid #ad8bb935;padding:8px 0;margin:20px 0}.zf-roles summary{font-size:15px;color:#d0b1dc;min-height:44px;padding:10px 0;line-height:1.9;cursor:pointer}.zf-roles p{font-size:14px;color:#b8a1c6;line-height:2;overflow-wrap:anywhere}.zf-role-controls{display:flex;align-items:end;gap:18px;flex-wrap:wrap;margin:20px 0}.zf-role-controls label{display:grid;gap:8px;color:#c6abd2;font-size:13px}.zf-role-controls select{font:inherit;min-height:44px;max-width:100%;border:1px solid #b192bf50;background:#17101f;color:#e0cbe6;padding:8px 12px;border-radius:4px}.zf-role-controls button{min-height:44px;font:inherit;font-size:13px;color:#ddc18e;background:#261b30;border:1px solid #ab8bb54a;padding:8px 15px;border-radius:4px;cursor:pointer}.zf-roles fieldset{border:1px solid #aa89b735;padding:15px;display:flex;flex-wrap:wrap;gap:9px 18px}.zf-roles legend{font-size:13px;color:#c7acd2;padding:0 7px}.zf-roles fieldset label{display:flex;align-items:center;gap:6px;min-height:38px;font-size:14px;color:#c4aad0}.zf-roles input{width:17px;height:17px;accent-color:#d6b47c}.zf-roles article{border-top:1px solid #ab89ba30;padding:18px 0}.zf-roles h5{font-weight:400;font-size:15px;color:#dfc08e;line-height:1.9;margin:0}.zf-roles details{border-top:1px solid #ac8bbb25;margin:14px 0;padding:6px 0}.zf-roles .zf-role-note{font-size:12px;color:#a58ab2}.zf-roles a{color:#c4a5d5;text-decoration:underline;text-underline-offset:3px}
</style>

