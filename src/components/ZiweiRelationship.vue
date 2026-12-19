<script setup>
import {ref,computed,watch,markRaw,onBeforeUnmount} from 'vue';
import {buildProfessionalChartAsync,professionalFormInput,BASIS_LABELS} from '../ziweiProfessionalChart.js';
import {compareZiweiPeople} from '../ziweiRelationship.js';
import {ziweiNatalCandidateOption} from '../ziweiNatalPairComparison.js';
import ZiweiRangeCoverage from './ZiweiRangeCoverage.vue';
import ZiweiCandidateTimeReview from './ZiweiCandidateTimeReview.vue';
import ZiweiStarNoteBasis from './ZiweiStarNoteBasis.vue';
import ZiweiEmptyPalaceReading from './ZiweiEmptyPalaceReading.vue';
import ZiweiPeriodBasis from './ZiweiPeriodBasis.vue';
import locations from '../data/ziweiLocations.json';
const props=defineProps({primary:Object,primaryInput:Object,date:String,timeIndex:Number});
const initial=()=>({calendarType:'solar',date:'',time:'',birthSecond:'',gender:'',lunarYear:'',lunarMonth:1,lunarDay:1,isLeapMonth:false,longitude:'',province:'',city:'',timeZone:'Asia/Shanghai',calculationBasis:'true-solar',recordBasis:'legal-clock',dayBoundary:'compare',rangeEnd:''});
const form=ref(initial()),packet=ref(null),selectedId=ref(''),error=ref(''),notice=ref('');
const building=ref(false),buildProgress=ref('');let active=true,buildToken=0,stopBuildYield=null;
const inheritedRules=computed(()=>Object.fromEntries(['algorithm','leapRule','transformationTable','yearDivide','horoscopeDivide','ageDivide'].map(k=>[k,props.primaryInput?.[k]])));
const cities=computed(()=>locations.provinces.find(p=>p.code===Number(form.value.province))?.cities||[]);
const candidate=computed(()=>packet.value?.candidates.find(c=>c.id===selectedId.value));
const comparison=computed(()=>candidate.value&&props.primary?compareZiweiPeople(props.primary,candidate.value,props.date,props.timeIndex):null);
function cancelBuild(message='另一人排盘已取消，可修改或重新提交资料。'){
 buildToken++;stopBuildYield?.();building.value=false;buildProgress.value='';if(message&&active)notice.value=message;
}
function invalidate(message=''){
 cancelBuild('');packet.value=null;selectedId.value='';error.value='';notice.value=active?message:'';
}
function waitForBuildYield(paint){
 return new Promise(resolve=>{
  let frame=null,timer=null,finished=false;
  const finish=()=>{if(finished)return;finished=true;if(frame!==null)cancelAnimationFrame(frame);if(timer!==null)clearTimeout(timer);if(stopBuildYield===finish)stopBuildYield=null;resolve();};
  stopBuildYield=finish;
  if(paint&&typeof requestAnimationFrame==='function')frame=requestAnimationFrame(()=>{frame=null;timer=setTimeout(finish,0);});else timer=setTimeout(finish,0);
 });
}
watch(form,()=>invalidate('另一人资料已更改，请重新排盘。'),{deep:true,flush:'sync'});
watch(()=>JSON.stringify(inheritedRules.value),()=>invalidate('甲方采用的安星等配置已更改，请按当前配置重新排另一人的盘。'),{flush:'sync'});
watch(()=>props.primary,()=>{if(building.value||!props.primary)invalidate('甲方候选已更换或尚未选择，请重新排另一人的盘。');},{flush:'sync'});
onBeforeUnmount(()=>{active=false;invalidate();form.value=initial();});
function provinceChanged(){form.value.city='';form.value.longitude='';}
function cityChanged(){const c=cities.value.find(c=>c.code===Number(form.value.city));form.value.longitude=c?.longitude??'';form.value.timeZone=({710000:'Asia/Taipei',810000:'Asia/Hong_Kong',820000:'Asia/Macau'}[form.value.province]||'Asia/Shanghai');}
async function create(){
 if(!active)return;
 invalidate();const token=buildToken;let paint=true;
 if(!props.primary){error.value='请先选择当前甲方的出生候选。';return;}
 building.value=true;
 try{
  const submitted=professionalFormInput({...inheritedRules.value,...form.value});
  const result=await buildProfessionalChartAsync(submitted,{shouldCancel:()=>!active||token!==buildToken,yieldControl:()=>{const first=paint;paint=false;return waitForBuildYield(first);},onProgress:p=>{if(active&&token===buildToken)buildProgress.value=`${p.phase==='samples'?'已核对另一人时间范围':'已生成另一人候选盘'} ${p.processed}/${p.total}`;}});
  if(!active||token!==buildToken||result.status==='cancelled')return;
  if(result.status==='failed'){error.value=result.error.message;return;}
  packet.value=markRaw(result.packet);if(packet.value.candidates.length===1)selectedId.value=packet.value.candidates[0].id;
 }catch(e){if(active&&token===buildToken)error.value=e.message;}finally{if(active&&token===buildToken){building.value=false;buildProgress.value='';}}
}
function clear(){form.value=initial();notice.value='另一人资料及结果已清空。';}
const candidateLabel=c=>ziweiNatalCandidateOption(c,packet.value?.candidates.indexOf(c),packet.value?.splitMinute)+` · 命宫${c.chart.life}`;
</script>
<template>
 <section class="zr" aria-label="双人关系对读"><header><p class="zr-overline">两份资料 · 分别计算</p><h3>先读彼此，再谈相处。</h3></header><p>上方已选定的是甲方。请填写另一人的出生记录；历法与时间独立核对，安星算法、闰月、四化表及年界沿用甲方当前采用的配置。双方性别只用于各自排盘，不限制关系类型。</p>
 <form @submit.prevent="create"><div class="zr-fields"><label>另一人输入历法<select v-model="form.calendarType"><option value="solar">公历</option><option value="lunar">农历</option></select></label><label v-if="form.calendarType==='solar'">另一人出生日期<input v-model="form.date" type="date" min="1950-01-01" max="2099-12-31" required></label><div v-else class="zr-lunar"><label>另一人农历年<input v-model.number="form.lunarYear" type="number" min="1950" max="2099" required></label><label>另一人农历月<select v-model.number="form.lunarMonth"><option v-for="m in 12" :key="m" :value="m">{{m}}月</option></select></label><label>另一人农历日<input v-model.number="form.lunarDay" type="number" min="1" max="30" required></label><label class="zr-check"><input v-model="form.isLeapMonth" type="checkbox">闰月</label></div><label>另一人钟表时间<input v-model="form.time" type="time" required></label><label>另一人排盘性别<select v-model="form.gender" required><option value="" disabled>请选择</option><option>男</option><option>女</option></select></label></div>
 <div class="zr-fields"><label>另一人省／直辖市／地区<select v-model="form.province" @change="provinceChanged"><option value="">选择地区，或直接填经度</option><option v-for="p in locations.provinces" :key="p.code" :value="p.code">{{p.name}}</option></select></label><label>另一人城市／区县<select v-model="form.city" :disabled="!form.province" @change="cityChanged"><option value="">请选择</option><option v-for="c in cities" :key="c.code" :value="c.code">{{c.name}}</option></select></label><label>另一人经度（东正西负）<input v-model="form.longitude" type="number" min="-180" max="180" step="0.000001" placeholder="地区代表经度可修改"></label></div>
 <div class="zr-fields"><label>另一人法定时区<input v-model="form.timeZone" placeholder="Asia/Shanghai" required></label><label>另一人时间基准<select v-model="form.calculationBasis"><option v-for="(label,k) in BASIS_LABELS" :key="k" :value="k">{{label}}</option></select></label><label>另一人钟表口径<select v-model="form.recordBasis"><option value="legal-clock">原始钟表记录，自动核夏令时</option><option value="standard-beijing">已还原为UTC+8标准时</option><option value="unknown">尚未确认</option></select></label></div>
 <details><summary>另一人的换日与时间范围</summary><div class="zr-fields"><label>另一人出生秒数（选填）<input type="number" v-model.number="form.birthSecond" min="0" max="59" step="1" placeholder="不确定请留空"></label><label>另一人子时换日<select v-model="form.dayBoundary"><option value="compare">23点保留两种候选</option><option value="midnight">0点换日</option><option value="zi-start">23点换日</option></select></label><label v-if="form.calendarType==='solar'">另一人最晚出生时间（选填）<input v-model="form.rangeEnd" type="datetime-local" min="1950-01-01T00:00" max="2099-12-31T23:59"></label></div></details>
 <div class="zr-actions"><button type="submit" :disabled="building||!primary">{{building?'正在排另一人的盘…':'排另一人的盘并对读'}}</button><button v-if="building" type="button" @click="cancelBuild()">取消另一人排盘</button><button type="button" @click="clear">清空另一人资料</button></div><p v-if="building" role="status">{{buildProgress||'正在准备另一人排盘…'}}；完成后再选择或查看候选盘。</p><p v-if="error" role="alert" class="zr-error">{{error}}</p><p v-if="notice" role="status">{{notice}}</p></form>
 <ZiweiRangeCoverage :packet="packet"/><p v-if="packet?.status==='held'||packet?.splitMinute" role="status">{{packet.reason}}</p><p v-if="packet?.invalidSamples" role="status">此范围内有 {{packet.invalidSamples}} 个采样点没有对应的真实钟表时刻，未排盘。其余候选不表示出生时刻已确认。</p><label v-if="packet?.candidates.length>1">另一人的候选盘<select v-model="selectedId"><option disabled value="">分别查看，请先选择</option><option v-for="c in packet.candidates" :key="c.id" :value="c.id">{{candidateLabel(c)}}</option></select></label>
 <template v-if="comparison"><div class="zr-identities"><article v-for="(person,i) in [comparison.a,comparison.b]" :key="i"><h4>{{i?'乙方':'甲方'}}</h4><p>{{person.gender}}命 · {{person.lunar}}</p><ZiweiCandidateTimeReview :candidate="i?candidate:primary" :input="i?packet.input:primaryInput" :label="i?'乙方':'甲方'"/></article></div><p v-if="!comparison.sameRules" class="zr-error">两盘的换日或其他规则不同，差异先按各自配置理解，不当作人物本身的差异。</p>
 <article v-for="r in comparison.rows" :key="r.name" class="zr-row"><h4>{{r.name}}<small>{{r.question}}</small></h4><div class="zr-pair"><section v-for="(p,i) in [r.a,r.b]" :key="i" :aria-label="(i?'乙方':'甲方')+r.name+'的本命阅读'"><h5>{{i?'乙方':'甲方'}} · {{p.ganzhi}}<span>{{p.majorStars.join('、')||'无十四主星'}}</span></h5><p>{{p.angle}}</p><p v-if="p.transformations.length" class="zr-facts">生年{{p.transformations.map(t=>t.star+'化'+t.kind).join('、')}}</p><details v-if="p.notes.length" class="zr-star-notes"><summary>查看{{i?'乙方':'甲方'}}{{r.name}}的主星词义与依据</summary><article v-for="n in p.notes" :key="n.name"><h6>{{n.name}}</h6><p>{{n.text}}</p><ZiweiStarNoteBasis :note="n"/></article><p class="zr-note">{{p.combinationNote}}</p></details><details v-if="!p.emptyReading&&p.supportNotes.length" class="zr-star-notes"><summary>查看{{i?'乙方':'甲方'}}{{r.name}}的辅星词义与依据</summary><article v-for="n in p.supportNotes" :key="n.name"><h6>{{n.name}}</h6><p>{{n.text}}</p><ZiweiStarNoteBasis :note="n"/></article></details><details v-if="p.emptyReading" class="zr-empty-reading"><summary>查看{{i?'乙方':'甲方'}}{{r.name}}的空宫参照与依据</summary><p class="zr-note">下列对宫来自{{i?'乙方':'甲方'}}自己的本命盘；不向另一人的盘借星，也不把参照星改列为本宫原位。</p><ZiweiEmptyPalaceReading :reading="p.emptyReading"/></details></section></div></article>
 <div class="zr-periods"><h4>同一日期，两人的时间层次</h4><p>{{date||'尚未选择查询日期'}} · {{comparison.queryHour}} · 运限分别依据各自出生盘计算。</p><div class="zr-pair"><article v-for="(p,i) in comparison.periods" :key="i" :aria-label="(i?'乙方':'甲方')+'的运限阅读'"><h5>{{i?'乙方':'甲方'}}</h5><template v-if="p.status==='ready'||p.status==='different'"><p class="zr-query-date">采用日 {{p.basis.effectiveDate}} · {{p.basis.hour}}</p><p v-if="p.status==='different'" role="status" class="zr-error">本方虚岁核算与软件清单存在差异；以下保留软件清单及独立核算，差异待核。</p><p>软件清单：{{p.decade}} · {{p.year}}年 · 虚岁{{p.age}}</p><p>{{p.related.length?p.related.map(t=>t.star+'化'+t.kind+'入'+t.palace).join('；'):'本层四化未直接落入所列关系主题宫位。'}}</p></template><p v-else role="status">{{p.reason||'尚未选择日期。'}}</p><ZiweiPeriodBasis v-if="p.basis" :reading="p.basis" :label="i?'乙方':'甲方'"/></article></div></div><p class="zr-note">{{comparison.scope}}</p><p class="zr-note">参考<a :href="comparison.source.url" target="_blank" rel="noopener noreferrer">{{comparison.source.title}}</a>。这是并列阅读框架，不是特定作者已核定的完整合盘推断法。</p></template>
 <p class="zr-note">本页不留档、不评分。离开该主题、清空或刷新后，不保留另一人的资料。</p>
 </section>
</template>
<style scoped>
.zr{margin-top:28px;padding:28px 0;border-top:1px solid #af8ebe36}.zr-overline{font-size:13px;color:#ae91c0;letter-spacing:.12em;margin:0 0 12px}.zr h3{font:400 28px/1.7 var(--serif);color:#e7cfe8;margin:0}.zr h4{font-size:18px;font-weight:400;color:#d9b88c;margin:0}.zr p{font-size:15px;line-height:2;color:#b7a0c5}.zr form{padding:22px;background:#1c142366;border:1px solid #b99ac52a;margin:25px 0}.zr-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 24px;margin-bottom:22px}.zr label{display:grid;gap:8px;font-size:14px;color:#c3a8d1;min-width:0}.zr input,.zr select{font:inherit;font-size:16px;min-height:46px;padding:9px 12px;background:#0d0b12;border:1px solid #ab8bbd49;border-radius:4px;color:#e5d5ed;width:100%;min-width:0;color-scheme:dark}.zr button{font:inherit;font-size:14px;min-height:44px;padding:9px 18px;cursor:pointer;border:1px solid #b79bc648;background:#2b2034;color:#dfcae7;border-radius:4px}.zr button:disabled{opacity:.55;cursor:default}.zr-actions{display:flex;flex-wrap:wrap;gap:16px;margin-top:20px}.zr-actions button:first-child{color:#281c2e;background:#ddc29c;border-color:#ddc29c}.zr details{margin:18px 0}.zr summary{min-height:44px;padding:9px 0;font-size:14px;color:#c5a7d4;cursor:pointer}.zr-lunar{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:9px}.zr-check{display:flex!important;align-items:center;gap:8px;grid-column:1/-1}.zr-check input{width:18px;min-height:18px;height:18px}.zr-identities{display:grid;grid-template-columns:1fr 1fr;gap:28px;border-block:1px solid #b99ac531;padding:22px 0;margin:30px 0}.zr-identities h4{font-size:16px}.zr-identities p{font-size:14px;margin-bottom:0}.zr-row{border-bottom:1px solid #b99ac52a;padding:24px 0}.zr-row h4 small{display:block;font-size:13px;line-height:1.9;color:#a78ab7;margin-top:8px}.zr-pair{display:grid;grid-template-columns:1fr 1fr;gap:32px;margin-top:22px}.zr h5{font-size:16px;font-weight:500;color:#ceb3dc;margin:0}.zr h5 span{display:block;font-size:14px;color:#d9b88c;margin-top:9px}.zr .zr-facts{font-size:13px;color:#a98bb9}.zr-periods{padding:28px 0}.zr .zr-note{font-size:13px;line-height:1.9;color:#a78cb6}.zr a{color:#cdb0db;text-decoration:underline;text-underline-offset:3px}.zr .zr-error{color:#e8b29c}.zr :focus-visible{outline:2px solid #e0bf8c;outline-offset:3px}@media(max-width:600px){.zr form{padding:20px 15px}.zr-fields,.zr-pair,.zr-identities{grid-template-columns:1fr;gap:22px}.zr h3{font-size:25px}.zr-pair>section+section{border-top:1px solid #b296c12a;padding-top:20px}.zr-lunar{grid-template-columns:1fr 1fr}.zr-identities{padding-block:20px}}
.zr-pair>section{min-width:0;overflow-wrap:anywhere}.zr-star-notes>article{border-top:1px solid #b99ac52a;padding:16px 0}.zr h6{font-size:15px;font-weight:500;color:#d9b88c;margin:0 0 9px}.zr-empty-reading>.zr-note{margin-bottom:0}
@media(max-width:600px){.zr-empty-reading :deep(.zep details),.zr-star-notes :deep(.zsnb){padding-inline:0;border-inline:0;border-radius:0;background:transparent}}
</style>
