<script setup>
import {computed,ref,watch,onBeforeUnmount} from 'vue';
import {ziweiNatalCandidateOption} from '../ziweiNatalPairComparison.js';
import {createZiweiNatalPairNavigation,canOpenZiweiNatalPairSide} from '../ziweiNatalPairNavigation.js';
const props=defineProps({packet:Object,allowOpen:Boolean});
const emit=defineEmits(['open-palace','clear-return']);
const expanded=ref(false),leftId=ref(''),rightId=ref(''),alignment=ref('branch'),state=ref('all'),panel=ref(null);
watch(()=>props.packet,()=>{expanded.value=false;leftId.value=props.packet?.candidates?.[0]?.id||'';rightId.value=props.packet?.candidates?.[1]?.id||'';alignment.value='branch';state.value='all';},{immediate:true,flush:'sync'});
watch([leftId,rightId,alignment],()=>{state.value='all';},{flush:'sync'});
const request=computed(()=>expanded.value?createZiweiNatalPairNavigation(props.packet,leftId.value,rightId.value,alignment.value):null);
const review=computed(()=>request.value?.review||null);
const rows=computed(()=>(review.value?.rows||[]).filter(r=>state.value==='all'||state.value==='changed'&&r.hasDifferences||state.value==='pending'&&r.status==='held'||state.value==='same'&&r.status==='same'));
function toggle(event){if(event.target===panel.value)expanded.value=event.target.open;}
watch(()=>[props.packet,props.allowOpen,leftId.value,rightId.value,alignment.value,state.value,expanded.value],()=>emit('clear-return'),{flush:'sync'});
onBeforeUnmount(()=>emit('clear-return'));
function openPalace(row,index,event){
 if(!props.allowOpen||!rows.value.includes(row)||!canOpenZiweiNatalPairSide(request.value,index))return;
 emit('open-palace',{request:request.value,row,index,returnElement:event?.currentTarget?.closest?.('.znp-branch')||null});
}
const caption=r=>r.status==='held'?(r.hasDifferences?'部分待核，已核项目有差异':'有待核项目'):r.hasDifferences?'所列项目有差异':'所列项目相同';
const changeCaption=change=>change.kind==='left-only'?'仅'+review.value.sides[0].context.label+'列有':change.kind==='right-only'?'仅'+review.value.sides[1].context.label+'列有':'两侧列有，'+change.changedFields.map(f=>f.name).join('、')+'不同';
</script>
<template>
 <details ref="panel" :open="expanded" class="znp" aria-label="两份候选本命逐宫复查" @toggle="toggle">
  <summary>两份候选，本命逐宫并看</summary>
  <template v-if="expanded">
   <p>选两份出生候选，比较各自的本命清单。候选序号沿本次排盘顺序；主盘继续沿上方所选候选显示。</p>
   <label class="znp-filter">逐宫对齐方式<select v-model="alignment"><option value="branch">同一地支位置</option><option value="palace">同一本命宫名</option></select></label>
   <p class="znp-note">{{alignment==='palace'?'按本命宫名对齐，各侧分别取该宫的实际地支；两侧位置可以不同。':'按同一地支对齐，核对该物理位置在两候选中的宫名与星曜变化。'}}</p>
   <p v-if="allowOpen">展开条目后，可把本侧已核的本命宫位打开到主盘，继续查看细读。</p>
   <div class="znp-selects"><label>左侧候选<select v-model="leftId"><option v-for="(c,i) in packet?.candidates||[]" :key="c.id" :value="c.id" :disabled="c.id===rightId">{{ziweiNatalCandidateOption(c,i,packet.splitMinute)}}</option></select></label><label>右侧候选<select v-model="rightId"><option v-for="(c,i) in packet?.candidates||[]" :key="c.id" :value="c.id" :disabled="c.id===leftId">{{ziweiNatalCandidateOption(c,i,packet.splitMinute)}}</option></select></label></div>
   <p v-if="review?.status==='held'" role="status">{{review.reason}}</p>
   <template v-else-if="review">
    <div class="znp-sides"><article v-for="(side,i) in review.sides" :key="side.candidateId" :aria-label="(i?'右':'左')+'侧候选采用资料'"><h4>{{i?'右':'左'}}侧 · {{side.context.label}}</h4><p>{{side.context.basis}} · {{side.context.hour}} · {{side.context.policy}}</p><dl><div><dt>原钟表记录</dt><dd>{{side.context.recordRange}} · {{side.context.offset}}</dd></div><div><dt>本盘采用时间</dt><dd>{{side.context.calculationTime}}</dd></div><div><dt>本盘采用农历日</dt><dd>{{side.lunarDate||'资料待核'}}</dd></div></dl><p v-if="side.reason">本侧前提待核：{{side.reason}}</p><details><summary>核对本侧采用设置与四化表</summary><dl><div v-for="s in side.settings" :key="s.name"><dt>{{s.name}}</dt><dd>{{s.value}}</dd></div></dl><p>下列各干依次列禄、权、科、忌承化星；沿本侧实际采用表。</p><ul><li v-for="row in side.table" :key="row.stem">{{row.stem}}：{{row.text}}</li></ul></details></article></div>
    <h4>先核命身宫与命身主</h4><dl class="znp-summary"><div v-for="f in review.summary" :key="f.key"><dt>{{f.name}} · {{caption(f)}}</dt><dd v-for="(v,i) in f.values" :key="v.candidateId">{{review.sides[i].context.label}}：{{v.text}}</dd></div></dl>
    <p>{{review.software}} · 逐宫列出12个{{alignment==='palace'?'本命宫名':'地支'}}。已核项目有差异 {{review.rows.filter(r=>r.hasDifferences).length}} 处；有待核项目 {{review.rows.filter(r=>r.status==='held').length}} 处，两者可同时存在。</p>
    <label class="znp-filter">逐宫显示<select v-model="state"><option value="all">全部{{alignment==='palace'?'宫名':'地支'}}</option><option value="changed">已核项目有差异</option><option value="pending">含待核项目</option><option value="same">所列项目相同</option></select></label>
    <p v-if="!rows.length" role="status">当前筛选下没有{{alignment==='palace'?'宫名':'地支'}}条目；可切换“全部{{alignment==='palace'?'宫名':'地支'}}”复查。</p>
    <details v-for="row in rows" :key="row.key" class="znp-branch" :aria-label="row.label+'的两候选本命复查'">
     <summary>{{row.label}} · {{caption(row)}}</summary>
     <div v-if="alignment==='palace'" class="znp-values"><p v-for="(loc,i) in row.locations" :key="loc.candidateId"><b>{{review.sides[i].context.label}}</b>{{loc.available?loc.palaceName+'（'+loc.ganzhi+'）':'本侧原位待核'}}</p></div>
     <div v-if="allowOpen" class="znp-actions"><button v-for="(side,i) in review.sides" :key="side.candidateId" type="button" :disabled="!canOpenZiweiNatalPairSide(request,i)" @click="openPalace(row,i,$event)">{{side.context.label}} · {{row.label}}{{alignment==='palace'&&row.locations[i]?.available?'（'+row.locations[i].branch+'宫）':''}}{{canOpenZiweiNatalPairSide(request,i)?'：打开主盘细读':'：本命资料待核'}}</button></div>
     <section v-for="f in row.facets" :key="f.key">
      <h5>{{f.name}} · {{caption(f)}}</h5>
      <div class="znp-values"><p v-for="(v,i) in f.values" :key="v.candidateId"><b>{{review.sides[i].context.label}}</b>{{v.text}}</p></div>
      <details v-if="f.starChanges?.status==='ready'&&f.starChanges.rows.length" class="znp-star-changes" :aria-label="row.label+'的'+f.name+'变化明细'">
       <summary>逐星核对差异 · {{f.starChanges.rows.length}}项</summary>
       <p class="znp-note">这里只比较上方两份已核清单。仅一侧列有表示当前对照宫位的清单不同，不表示星曜从全盘消失；庙旺、生年四化标记分别列出。</p>
       <ul><li v-for="change in f.starChanges.rows" :key="change.name"><h6>{{change.name}} · {{changeCaption(change)}}</h6><div class="znp-values"><p v-for="(v,i) in change.values" :key="v.candidateId"><b>{{review.sides[i].context.label}}</b>{{v.text}}<template v-if="change.kind==='markers'"><span v-for="field in change.changedFields" :key="field.key" class="znp-marker">{{field.name}}：{{v.markers[field.key]||'本清单未标注'}}</span></template></p></div></li></ul>
      </details>
      <p v-else-if="f.starChanges?.status==='held'" class="znp-note">逐星差异暂不列出：两侧本项清单尚未齐备核实，不能把缺失资料当作未列星曜。</p>
     </section>
    </details>
    <p class="znp-note">{{review.boundary}}原钟表记录起止按本次候选采样范围展示，不表示逐秒核查。这里的来因标记与十二神名称只核固定软件清单。</p>
   </template>
  </template>
 </details>
</template>
<style scoped>
.znp-star-changes h6{font:inherit;font-size:13px;font-weight:500;line-height:2;color:#dbc18f;margin:0 0 8px;overflow-wrap:anywhere}.znp-star-changes ul{margin:12px 0;padding-left:20px}.znp-star-changes li{min-width:0;margin-top:14px}.znp-star-changes .znp-values>p{min-width:0}.znp-marker{display:block;color:#aebdc8}
</style>
<style scoped>
.znp{min-width:0;border-block:1px solid #b49ac032;margin:22px 0;padding:8px 0}.znp summary{cursor:pointer;min-height:44px;padding:10px 0;font-size:15px;line-height:1.9;color:#d4b8dd;overflow-wrap:anywhere}.znp p,.znp li,.znp dt,.znp dd{font-size:13px;line-height:2;color:#bca5c9;overflow-wrap:anywhere}.znp h4,.znp h5{font-size:15px;font-weight:500;line-height:1.9;color:#dcbf90;margin:18px 0 10px}.znp h5{font-size:14px;color:#d3b7dc}.znp dl{margin:12px 0}.znp dt{color:#d1b3d9}.znp dd{margin:0 0 9px}.znp ul{padding-left:20px}.znp-selects,.znp-sides,.znp-values{display:grid;grid-template-columns:1fr 1fr;gap:20px}.znp label{min-width:0;display:grid;gap:8px;font-size:14px;color:#cdb3d7}.znp select{width:100%;min-width:0;min-height:46px;font:inherit;font-size:16px;color:#e2d2e9;background:#17111e;border:1px solid #b49ac04a;border-radius:4px;padding:10px}.znp select:focus-visible,.znp summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.znp article{min-width:0;padding:12px 0;border-top:1px solid #b49ac02b}.znp details details{border-top:1px solid #b49ac02b;padding:5px 0;margin-top:12px}.znp-summary{display:grid;grid-template-columns:1fr 1fr;gap:12px 24px}.znp-filter{max-width:330px;margin:18px 0}.znp-branch section{border-top:1px solid #b49ac026;margin-top:12px}.znp-values p{margin:0 0 13px}.znp-values b{display:block;font-weight:400;color:#d6b98d}.znp .znp-note{font-size:12px;color:#a990b6}@media(max-width:600px){.znp-selects,.znp-sides,.znp-values,.znp-summary{grid-template-columns:1fr;gap:12px}.znp{margin:18px 0}.znp h4{font-size:14px}}
</style>
<style scoped>
.znp-actions{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0}.znp-actions button{min-width:0;min-height:44px;padding:9px 12px;font:inherit;font-size:14px;line-height:1.8;color:#dfc5e7;background:#2c2034;border:1px solid #b49ac04a;border-radius:4px;cursor:pointer;overflow-wrap:anywhere}.znp-actions button:disabled{opacity:.5;cursor:default}.znp-actions button:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.znp-branch>summary{scroll-margin-top:90px}@media(max-width:600px){.znp-actions{grid-template-columns:1fr}}
</style>
