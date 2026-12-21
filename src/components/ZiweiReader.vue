<script setup>
import {ref,shallowRef,computed,watch,nextTick,onMounted,onBeforeUnmount,defineAsyncComponent} from 'vue';
import {History,Trash2,ChevronDown} from 'lucide-vue-next';
import ZiweiBirthFields from './ZiweiBirthFields.vue';
import ZiweiTrineLines from './ZiweiTrineLines.vue';
import {buildProfessionalChart,buildProfessionalChartAsync,professionalFormInput,professionalPeriods,periodTransformations} from '../ziweiProfessionalChart.js';
import {reviewZiweiBoardLayer,describeZiweiBoardPalace} from '../ziweiBoardLayer.js';
import {ZIWEI_BRANCH_POSITIONS} from '../ziweiBase.js';
import {birthDefaults,birthRecord,birthSummary,readHistory,storeHistory,addHistory} from '../ziweiHistory.js';
import {firstZiweiQueryDate} from '../ziweiPeriodBasis.js';

const ZiweiPlainReading=defineAsyncComponent(()=>import('./ZiweiPlainReading.vue'));
const form=ref(birthDefaults()),label=ref(''),remember=ref(true),history=ref([]),historyPanel=ref(null);
const packet=shallowRef(null),slot=ref(''),isDemo=ref(true),error=ref(''),notice=ref(''),storageNote=ref('');
const building=ref(false),board=ref(null),reader=ref(null),tab=ref('palace'),branch=ref(null);
const candidate=computed(()=>packet.value?.candidates.find(c=>c.id===slot.value));
const chart=computed(()=>candidate.value?.chart);
const selected=computed(()=>chart.value?.palaces.find(p=>p.branchIndex===branch.value));
const related=computed(()=>selected.value?[4,8,6].map(n=>(branch.value+n)%12):[]);
const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const date=ref(today()),hour=0;
const first=computed(()=>candidate.value?firstZiweiQueryDate(candidate.value.options,hour):'');
const scope=computed(()=>['decadal','yearly'].includes(tab.value)?tab.value:'origin');
const query=computed(()=>{
  if(!candidate.value||scope.value==='origin')return {};
  try{return {periods:professionalPeriods(candidate.value,date.value,hour)};}
  catch(e){return {error:e.message};}
});
const layer=computed(()=>reviewZiweiBoardLayer(scope.value,query.value.periods));
const active=computed(()=>layer.value.status==='ready'?query.value.periods[scope.value]:null);
const marks=computed(()=>active.value?periodTransformations(candidate.value,active.value):[]);
const identity=p=>describeZiweiBoardPalace(p,layer.value);
const marksFor=s=>marks.value.filter(m=>m.star===s.name&&m.branch===s.branch);
let token=0;
function cancel(){token++;building.value=false;}
onBeforeUnmount(cancel);
function reset(){
  cancel();packet.value=null;slot.value='';branch.value=null;tab.value='palace';
  notice.value='';error.value='';isDemo.value=false;
}
watch(form,reset,{deep:true,flush:'sync'});
function demo(){
  reset();isDemo.value=true;
  packet.value=buildProfessionalChart({...birthDefaults(),date:'1990-06-15',time:'12:00',gender:'男',province:110000,city:110101,longitude:116.4074});
  activate(packet.value.candidates[0].id);
}
function clear(){form.value=birthDefaults();label.value='';notice.value='当前资料已清空。';}
function refresh(){
  try{history.value=readHistory(localStorage);}
  catch{storageNote.value='当前浏览器无法读取历史排盘。';}
}
onMounted(()=>{refresh();window.addEventListener('storage',refresh);});
onBeforeUnmount(()=>window.removeEventListener('storage',refresh));
function remove(row){
  if(!row&&!window.confirm('清空这台设备上的全部紫微排盘历史？'))return;
  try{
    history.value=storeHistory(localStorage,row?readHistory(localStorage).filter(r=>r.saved!==row.saved||r.slot!==row.slot):[]);
    storageNote.value='';
  }catch{storageNote.value='删除失败，请检查浏览器的存储权限。';}
}
function activate(id,save=false){
  slot.value=id;
  if(!candidate.value)return;
  date.value=today()<first.value?first.value:today();
  tab.value='palace';
  branch.value=chart.value.palaces.find(p=>p.name==='命宫').branchIndex;
  if(save&&remember.value&&!isDemo.value){
    try{
      history.value=addHistory(localStorage,birthRecord(form.value,id,label.value));
      storageNote.value='';notice.value='已保存到本机历史排盘。';
    }catch{storageNote.value='排盘成功，但浏览器未能保存记录。';}
  }
}
function reveal(element){nextTick(()=>element.value?.scrollIntoView({block:'start'}));}
async function create(record=null){
  reset();const version=token;building.value=true;
  try{
    const input=professionalFormInput(form.value);
    const result=await buildProfessionalChartAsync(input,{
      shouldCancel:()=>version!==token,
      yieldControl:()=>new Promise(resolve=>setTimeout(resolve,0)),
    });
    if(version!==token||result.status==='cancelled')return;
    if(result.status==='failed')throw result.error;
    packet.value=result.packet;
    const rows=packet.value.candidates;
    if(record&&!rows.some(c=>c.id===record.slot)){
      error.value='原先选择的出生时段无法还原，请确认资料后再排盘。';
      packet.value=null;return;
    }
    if(record||rows.length===1)activate(record?.slot||rows[0].id,!record);
    reveal(board);
  }catch(e){if(version===token)error.value=e.message;}
  finally{if(version===token)building.value=false;}
}
function restore(row){
  form.value={...row.form};label.value=row.label;historyPanel.value.open=false;
  create(row);
}
function openPalace(p){
  tab.value='palace';branch.value=p.branchIndex;reveal(reader);
}
function changeTab(key){
  if(key==='natal'||(key==='palace'&&tab.value!=='palace'))branch.value=chart.value.palaces.find(p=>p.name==='命宫').branchIndex;
  tab.value=key;reveal(reader);
}
watch([active,scope],()=>{
  if(scope.value!=='origin')branch.value=chart.value?.palaces.find(p=>p.index===active.value?.index)?.branchIndex??null;
},{flush:'post'});
demo();
</script>

<template>
<section id="zw-chart" class="zp" aria-labelledby="zp-title">
  <header class="zp-heading"><div><p class="zp-eyebrow">观易 · 紫微斗数</p><h2 id="zp-title">紫微排盘</h2></div></header>
  <details ref="historyPanel" class="zr-history">
    <summary><History :size="17"/>历史排盘 <small>{{history.length}} 份</small><ChevronDown :size="16"/></summary>
    <p v-if="!history.length">还没有记录。生成命盘后，可以在这里重新打开。</p>
    <template v-else>
      <div v-for="row in history" :key="row.saved+'-'+row.slot">
        <button type="button" @click="restore(row)"><strong>{{row.label||birthSummary(row)}}</strong><small>{{row.label?birthSummary(row)+' · ':''}}{{new Date(row.saved).toLocaleDateString('zh-CN')}} 保存</small></button>
        <button type="button" :aria-label="'删除'+(row.label||birthSummary(row))" @click="remove(row)"><Trash2 :size="16"/></button>
      </div>
      <button type="button" @click="remove(null)">清空历史</button>
    </template>
  </details>
  <form class="zp-form" @submit.prevent="create()">
    <ZiweiBirthFields v-model="form"/>
    <div class="zr-save">
      <label><input type="checkbox" v-model="remember">保存到本机历史</label>
      <input v-if="remember" v-model.trim="label" type="text" maxlength="24" aria-label="排盘备注" placeholder="备注（选填）">
    </div>
    <p class="zp-note">{{remember?'出生资料仅存在此浏览器，保留最近 30 份。共用设备建议取消勾选。':'本次不保存出生资料。'}}</p>
    <div class="zp-form-actions">
      <button type="submit" class="zp-primary" :disabled="building">{{building?'正在排盘…':'生成命盘'}}</button>
      <button v-if="building" type="button" class="zp-text" @click="cancel">取消排盘</button>
      <button type="button" class="zp-text" @click="demo();reveal(board)">查看示例</button>
      <button type="button" class="zp-text" @click="clear">清空资料</button>
    </div>
    <p v-if="error||storageNote" role="alert" class="zp-error">{{error||storageNote}}</p>
    <p v-if="notice" role="status" class="zp-note">{{notice}}</p>
  </form>
  <div ref="board" class="zr-board">
    <p v-if="packet?.status==='held'" class="zp-message" role="alert">{{packet.reason}}</p>
    <p v-if="packet?.invalidSamples||packet?.unavailableCandidates?.length" class="zp-note">部分时段无法排盘，请确认出生时间。</p>
    <label v-if="packet?.candidates.length>1" class="zr-candidates">这个时间有多种可能，请选择一份查看
      <select :value="slot" @change="activate($event.target.value,true)">
        <option disabled value="">选择出生时段</option>
        <option v-for="c in packet.candidates" :key="c.id" :value="c.id">{{c.recordRangeStart.slice(0,19).replace('T',' ')}} · {{c.time.hour}} · {{c.time.policyLabel}} · 命宫{{c.chart.life}}</option>
      </select>
    </label>
    <template v-if="chart">
      <div class="zp-board-label">
        <span>{{isDemo?'示例命盘':label||'我的命盘'}}</span>
        <span>{{active?layer.label:'本命'}}盘</span>
        <span>点选宫位，查看本命解读</span>
      </div>
      <div class="zp-board-wrap"><div class="zp-board" role="group" aria-label="紫微十二宫命盘">
        <div v-for="p in chart.palaces" :key="p.branchIndex" class="zp-palace-slot"
          :style="{gridRow:ZIWEI_BRANCH_POSITIONS[p.branchIndex][0],gridColumn:ZIWEI_BRANCH_POSITIONS[p.branchIndex][1]}">
          <button type="button" class="zp-palace" :data-branch-index="p.branchIndex" :aria-pressed="branch===p.branchIndex" :aria-label="identity(p).accessibleName"
            :aria-describedby="'zr-support-'+p.branchIndex+' zr-misc-'+p.branchIndex"
            :class="{'is-selected':branch===p.branchIndex,'is-related':related.includes(p.branchIndex),'is-period':active?.index===p.index}"
            @click="openPalace(p)">
            <span class="zp-palace-top">{{p.ganzhi}}<i v-if="p.isBody">身</i></span>
            <span class="zp-major">
              <span v-for="s in p.majorStars" :key="s.name" class="zp-star"><strong>{{s.name}}</strong><small>{{s.brightness}}</small><b v-if="s.mutagen" :class="'mut-'+s.mutagen">{{s.mutagen}}</b><em v-for="m in marksFor(s)" :key="m.kind">{{scope==='yearly'?'年':'运'}}{{m.kind}}</em></span>
              <small v-if="!p.majorStars.length" class="zp-empty">无主星</small>
            </span>
            <span :id="'zr-support-'+p.branchIndex" class="zp-minor">
              <span v-for="s in p.supportStars" :key="s.name" :class="s.type">
                <span class="zr-star-name">{{s.name}}<small v-if="s.brightness">{{s.brightness}}</small></span>
                <b v-if="s.mutagen" :class="'mut-'+s.mutagen">{{s.mutagen}}</b>
                <em v-for="m in marksFor(s)" :key="m.kind">{{scope==='yearly'?'年':'运'}}{{m.kind}}</em>
              </span>
            </span>
            <span :id="'zr-misc-'+p.branchIndex" class="zp-adjectives zr-misc">
              <span v-for="s in p.adjectiveStars" :key="s.name">{{s.name}}<small v-if="s.brightness">{{s.brightness}}</small></span>
            </span>
            <span class="zp-palace-bottom"><strong>{{identity(p).displayName}}</strong><span v-if="active">本{{p.name}}</span><small>{{p.decadal.range.join('–')}}</small></span>
          </button>
        </div>
        <ZiweiTrineLines v-if="selected" :branch-index="branch" :related="related" label="三方四正"/>
        <div class="zp-center"><p class="zp-center-brand">观 易</p><h3>紫微斗数</h3>
          <p>{{chart.gender}}命 · {{chart.fiveElementsClass}}</p>
          <p>{{candidate.time.calculationTime.slice(0,16).replace('T',' ')}}<br>{{chart.lunarDate}} · {{chart.time}}</p>
          <p class="zp-fourpillars">{{chart.chineseDate}}</p>
          <p v-if="active" class="zp-center-period">{{date}} · {{layer.label}}<br>虚岁 {{query.periods.age.nominalAge}}</p>
        </div>
      </div></div>
      <details class="zr-levels">
        <summary>亮度说明 · {{chart.brightnessTable==='iztro'?'iztro 原表':'观易补表'}}</summary>
        <p v-if="chart.brightnessTable==='extended'">沿用 iztro 原有标注，按本命地支补充辅煞和杂曜。参照 destiny-core 通用表，左右取中州表，禄存取全书表。不同流派有差异，可在「更多设置」中改用原表。</p>
        <p>星名后的小字表示亮度。「得」指得地，「不」指不得地，「闲」指闲地。留空表示没有采用值。亮度与禄、权、科、忌分开看。</p>
      </details>
      <div ref="reader" class="zr-anchor">
        <nav class="zr-tabs" aria-label="解盘"><button v-for="(text,key) in {palace:'十二宫',natal:'本命格局',decadal:'大限',yearly:'流年'}"
          :key="key" type="button" :aria-pressed="tab===key" @click="changeTab(key)">{{text}}</button></nav>
        <ZiweiPlainReading :candidate="candidate" :tab="tab" :selected="selected" :query="query" :date="date" :first="first" :hour="hour"
          @select="openPalace" @date="date=$event" @board="reveal(board)" @tab="changeTab"/>
      </div>
      <p class="zp-privacy">解读取自传统象意，供自我观察。人生选择仍由你决定。</p>
    </template>
  </div>
</section>
</template>
<style src="./ziweiChartShell.css"></style>
<style src="./ziweiMobile.css"></style>
<style scoped>
:global(.app-shell:has(.zr-board) .global-nav){background-color:#09090bf7}
:global(.app-shell:has(.zr-board) .mobile-quick-nav){background-color:#0b0d10fc}
.zp-center>:is(h3,p){background:#140f1c;padding:0 5px;border-radius:3px}
.zp-board-label span{overflow-wrap:anywhere}
.zp-minor:empty,.zr-misc:empty{display:none}
.zr-star-name,.zr-misc>span{white-space:nowrap}
.zp-minor small{display:inline;color:#c0adca}
.zr-levels{margin:8px 0;color:#bfaecc;font-size:13px;line-height:1.7}
.zr-levels summary{cursor:pointer;padding:8px 0;width:fit-content}
.zr-levels p{margin:0 0 8px}
.zr-misc small{color:#a897b4;margin-left:2px;font-size:11px}
.zr-misc{
  display:flex;flex-wrap:wrap;gap:2px 10px;position:relative;z-index:3;
  margin:0;color:#b2a0bf;line-height:1.5;text-shadow:0 0 3px #110d17;
}
@media (max-width:700px), (max-width:960px) and (max-height:500px){
  .zp-minor{column-gap:3px}
  .zp-minor small{font-size:11px;margin-left:1px}
  .zr-misc{font-size:11px;line-height:1.35;gap:1px 3px}
  .zr-misc small{margin-left:1px;font-size:10px}
}
.zr-anchor,.zr-board{scroll-margin-top:86px}
.zr-history{border-block:1px solid #bf9e713d;margin:0 0 18px;padding:4px 0;color:#e2c697}
.zr-history summary,.zr-history div{display:flex;gap:10px;align-items:center;cursor:pointer;min-height:48px}
.zr-history summary svg:last-child{margin-left:auto}
.zr-history[open] summary svg:last-child{transform:rotate(180deg)}
.zr-history div{border-top:1px solid #c592ba21;justify-content:space-between;padding-block:6px}
.zr-history small,.zr-history p{font-size:13px;color:#c4aecb}
.zr-history button{background:none;border:0;color:#e5d5ea;text-align:left;min-height:44px;min-width:44px;cursor:pointer}
.zr-history strong{display:block;overflow-wrap:anywhere}
.zr-save{display:flex;align-items:center;flex-wrap:wrap;gap:10px 20px;margin:18px 0 4px}
.zr-save label{display:flex;gap:8px;align-items:center;cursor:pointer}
.zr-save input[type=checkbox]{width:18px;height:18px;accent-color:#e4c38d}
.zr-save input[type=text]{max-width:210px;flex:1;min-width:110px;min-height:42px;font-size:16px}
.zr-tabs{display:grid;grid-template-columns:repeat(4,1fr);border-bottom:1px solid #987fa655;margin:22px 0}
.zr-tabs button{border:0;border-bottom:2px solid transparent;background:none;color:#c6b4ce;cursor:pointer;min-height:52px}
.zr-tabs [aria-pressed=true]{border-color:#e2be82;color:#f1ce92;background:linear-gradient(transparent,#e7b7780d)}
.zr-candidates{display:grid;gap:8px;margin:16px 0;color:#edce9c}
.zr-candidates select{max-width:100%;min-width:0}
</style>
