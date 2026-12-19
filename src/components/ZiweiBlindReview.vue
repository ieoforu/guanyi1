<script setup>
import {ref,computed,onBeforeUnmount,watch} from 'vue';
import {experiment,MAX_FILE_BYTES} from '../ziweiForecast.js';
import {exportBlindSheet,readBlindSheet,answerBlindSheet,applyBlindAnswers} from '../ziweiBlindReview.js';

const props=defineProps({day:String,records:Array,disabled:Boolean});
const emit=defineEmits(['update-records','mask']);
const rows=ref([]),answers=ref({}),error=ref(''),notice=ref(''),working=ref(false),finished=ref(false);
const due=computed(()=>props.records.filter(r=>!r.result&&props.day>r.end).length);
let token=0;
function clear(){
 token++;working.value=false;rows.value=[];answers.value={};finished.value=false;notice.value='';error.value='';emit('mask',false);
}
onBeforeUnmount(()=>{token++;});
watch(()=>props.day,clear);
function download(text,name){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
 a.href=url;a.download='guanyi-'+name+'-'+props.day+'.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function run(mode,e){
 const file=e?.target?.files?.[0];
 if(e?.target)e.target.value='';
 if(working.value||props.disabled||(!file&&['load','merge'].includes(mode)))return;
 const n=++token,original=props.records,day=props.day;
 const active=()=>token===n&&original===props.records&&!props.disabled;
 working.value=true;error.value='';notice.value='';
 try{
  if(file&&file.size>MAX_FILE_BYTES)throw new Error('文件超过 2 MB。');
  if(mode==='export'){
   const text=await exportBlindSheet(original,day);
   if(active()){download(text,'blind');notice.value='请保留个人记录原件，只将盲核题单交给核对人。';}
  }else if(mode==='load'){
   const cases=readBlindSheet(await file.text(),day);
   if(!active()||original.length)return;
   answers.value=Object.fromEntries(cases.map(c=>[c.id,{answer:'',occurred:'',checked:false}]));
   rows.value=cases;emit('mask',true);
  }else if(mode==='save'){
   download(answerBlindSheet(rows.value,answers.value,day),'return');finished.value=true;
   notice.value='回执已生成。由持有个人原件的登记人合并，核对页不显示预测。';
  }else if(mode==='merge'){
   const records=await applyBlindAnswers(await file.text(),original,day);
   if(active()){
    emit('update-records',records);
    notice.value='回执已核对并合并。请在上方重新导出个人记录。';
   }
  }
 }catch(err){if(n===token)error.value=err.message;}
 finally{if(n===token)working.value=false;}
}
</script>

<template>
 <details class="blind" :open="rows.length>0||undefined">
  <summary>独立盲核 · 隐藏两种判断</summary>
  <p v-if="!rows.length" class="note">先保存完整个人记录。登记人只分享题单和必要的经同意的核对材料，核对人在空白页面导入题单，逐项核实后交回回执。文件全程在本机处理。</p>
  <div v-if="records.length" class="actions">
   <button type="button" :disabled="!due||working||disabled" @click="run('export')">导出到期题单（{{due}}）</button>
   <label class="upload">合并盲核回执<input type="file" accept=".json,application/json" :disabled="working||disabled" @change="run('merge',$event)"></label>
  </div>
  <template v-else-if="!rows.length">
   <label class="upload">打开盲核题单<input type="file" accept=".json,application/json" :disabled="working||disabled" @change="run('load',$event)"></label>
   <p class="note">核对人可从教学示例进入，无需填写出生资料。登记人请先在上方导入原件，再合并回执。</p>
  </template>
  <template v-else>
   <p>已隐藏现实判断与盘面判断。核对人只按原来的事件定义和证据填答，不能确认的请选资料不足。</p>
   <form @submit.prevent="run('save')">
    <fieldset v-for="c in rows" :key="c.id" :disabled="finished">
     <legend>{{experiment(c.event).title}} · {{c.start}} 至 {{c.end}}</legend>
     <p>以下“下月”指上方观察期。{{experiment(c.event).eligible}}{{experiment(c.event).outcome}}</p>
     <label>材料核对结果<select required v-model="answers[c.id].answer" @change="answers[c.id].checked=false">
      <option disabled value="">请选择</option><option value="yes">发生</option><option value="no">未发生</option><option value="unknown">资料不足</option>
     </select></label>
     <label v-if="answers[c.id].answer==='yes'">实际发生日期<input type="date" required v-model="answers[c.id].occurred" :min="c.start" :max="c.end"></label>
     <label class="tick"><input type="checkbox" required v-model="answers[c.id].checked">已按{{experiment(c.event).proof}}核对整段时间，不能确认时已标记资料不足。</label>
    </fieldset>
    <div class="actions">
     <button type="submit">{{finished?'重新下载回执':'生成盲核回执'}}</button>
     <button type="button" @click="clear">退出并清空本次填答</button>
    </div>
   </form>
  </template>
  <p v-if="error" role="alert">{{error}}</p><p v-if="notice" role="status">{{notice}}</p>
  <p v-if="!rows.length" class="note">题单只含事件、起止日期和配对校验值。校验能发现错配，无法验证核对人身份、材料真实性或是否看过预测。</p>
 </details>
</template>

<style scoped>
.blind{margin:15px 0 24px;border-block:1px solid #ab8faa52;padding:6px 0;overflow-wrap:anywhere;color:#dcd1e0}
.blind summary{cursor:pointer;color:#edd4ab;line-height:2;min-height:44px;padding:6px 0}
.blind .note{font-size:14px;color:#c6b3ce}.blind [role=alert]{color:#ffb8a0}
.blind .actions{display:flex;align-items:center;flex-wrap:wrap;gap:10px}
.blind .upload,.blind button,.blind select,.blind input[type=date]{position:relative;font:inherit;display:inline-flex;align-items:center;max-width:100%;min-height:44px;color:#efdeb0;background:#2a2034;border:1px solid #b595ac80;border-radius:6px;cursor:pointer;padding:7px 14px}
.blind input[type=file]{opacity:0;position:absolute;inset:0;width:100%;cursor:pointer}.blind button:disabled{opacity:.5;cursor:default}
.blind fieldset{min-width:0;padding:16px;margin:16px 0;border:1px solid #b890594d;border-radius:8px}
.blind fieldset label{display:flex;flex-wrap:wrap;align-items:center;gap:10px;min-height:46px;margin:8px 0}.blind input[type=checkbox]{accent-color:#debc86;width:18px;height:18px}
.blind :focus-visible,.blind .upload:focus-within{outline:2px solid #edcf96}
</style>
