<script setup>
import {computed,ref,watch} from 'vue';
import {ArrowUp,ChevronLeft,ChevronRight} from 'lucide-vue-next';
import {natalReading,palaceReading,palaceTitle,decadeChoices,periodReading} from '../ziweiPlainReading.js';
import {resolveZiweiDecadeTarget} from '../ziweiDecadeYearNavigation.js';
import {shiftZiweiQuery} from '../ziweiQueryNavigation.js';
import {ZIWEI_PALACE_NAMES} from '../ziweiBase.js';

const props=defineProps({candidate:Object,selected:Object,tab:String,query:Object,date:String,first:String,hour:Number});
const emit=defineEmits(['select','board','date','tab']);
const chart=computed(()=>props.candidate.chart);
const natal=computed(()=>natalReading(chart.value));
const detail=computed(()=>props.selected&&palaceReading(chart.value,props.selected));
const periods=computed(()=>periodReading(props.candidate,props.query.periods,props.tab));
const decades=computed(()=>decadeChoices(props.candidate));
const year=computed(()=>props.tab==='yearly');
const labels={禄:'可能的机会',权:'主动安排',科:'进展与认可',忌:'容易费心'};
const issue=ref('');
watch(()=>[props.candidate,props.tab,props.date],()=>{issue.value='';});
function read(name){emit('select',chart.value.palaces.find(p=>p.name===name));}
function adjacent(n){read(ZIWEI_PALACE_NAMES[(ZIWEI_PALACE_NAMES.indexOf(props.selected.name)+n+12)%12]);}
function choose(e){
  const index=Number(e.target.value);
  e.target.value=periods.value?.decade?.index??'';
  const target=resolveZiweiDecadeTarget(props.candidate,index,props.hour);
  if(target.status!=='ready'){issue.value='这个十年超出了可查询的日期范围。';return;}
  issue.value='';emit('date',target.entry.date);
}
function shift(n){
  try{
    const next=shiftZiweiQuery(props.date,props.hour,'year',n).date;
    if(next<props.first)throw new Error();
    issue.value='';emit('date',next);
  }catch{issue.value='只能查询出生以后、2099 年以内的日期。';}
}
function setDate(e){
  const input=e.target;
  if(!input.value||!input.validity.valid){
    input.value=props.date;issue.value='请选择出生以后、2099 年以内的日期。';return;
  }
  issue.value='';emit('date',input.value);
}
</script>

<template>
<section class="zr-reading" aria-label="白话解读">
  <template v-if="tab==='natal'">
    <header>
      <small>本命 · 你做事的底色</small>
      <h3>{{natal.title}}</h3>
      <p>{{natal.portrait}}</p>
    </header>
    <div class="zr-pair">
      <article><h4>你的优势</h4><p>{{natal.strength}}</p></article>
      <article><h4>容易吃亏的地方</h4><p>{{natal.watch}}</p></article>
      <article><h4>工作与收入</h4><p>{{natal.path}}</p></article>
      <article><h4>感情与日常</h4><p>{{natal.life}}</p></article>
    </div>
    <h4 class="zr-sub">本命三方四正</h4>
    <p>{{natal.together}}</p>
    <button v-for="link in natal.links" :key="link.name" type="button" class="zr-link" @click="read(link.name)">
      <span><b>{{palaceTitle(link.name)}}</b><small>{{link.source}}</small></span>
      <span>{{link.line}}</span><ChevronRight :size="16"/>
    </button>
  </template>

  <template v-else-if="tab==='palace'&&detail">
    <div class="zr-step">
      <button type="button" aria-label="上一宫" @click="adjacent(-1)"><ChevronLeft :size="18"/></button>
      <select aria-label="选择宫位" :value="selected.name" @change="read($event.target.value)">
        <option v-for="name in ZIWEI_PALACE_NAMES" :key="name" :value="name">{{palaceTitle(name)}}</option>
      </select>
      <button type="button" aria-label="下一宫" @click="adjacent(1)"><ChevronRight :size="18"/></button>
    </div>
    <header><small>{{palaceTitle(selected.name)}} · {{selected.branch}}</small>
      <h3>{{detail.headline}}</h3><p>{{detail.lead}}</p>
    </header>
    <div class="zr-stars">
      <article v-for="star in detail.stars" :key="star.name">
        <h4>{{star.name}}<i v-if="star.level">{{star.level}}</i><i v-if="star.mutagen">化{{star.mutagen}}</i><span>{{star.trait}}</span></h4>
        <p>{{star.everyday}}</p>
        <p v-if="star.light" class="zr-light">{{star.light}}</p>
        <p v-if="star.change">{{star.change}}</p>
        <p v-if="star.tip">{{star.tip}}</p>
      </article>
    </div>
    <h4 class="zr-sub">一起看这三宫</h4>
    <button v-for="link in detail.related" :key="link.branch" type="button" class="zr-link" @click="read(link.name)">
      <span><b>{{palaceTitle(link.name)}}</b><small>{{link.role}}</small></span>
      <span>{{link.line}}。</span><ChevronRight :size="16"/>
    </button>
  </template>

  <template v-else-if="tab==='decadal'||year">
    <div v-if="year" class="zr-step">
      <button type="button" aria-label="前一年" @click="shift(-1)"><ChevronLeft :size="18"/></button>
      <label class="zr-date"><input aria-label="流年查询日期" type="date" lang="zh-CN" :min="first" max="2099-12-31" :value="date" @change="setDate"></label>
      <button type="button" aria-label="后一年" @click="shift(1)"><ChevronRight :size="18"/></button>
    </div>
    <label v-else class="zr-decade">每十年的主题 · 虚岁
      <select aria-label="选择大限" :value="periods?.decade?.index??''" @change="choose">
        <option value="" disabled>选择十年</option>
        <option v-for="d in decades" :key="d.index" :value="d.index" :disabled="d.start>2099">
          {{d.ages}} · {{d.theme}}
        </option>
      </select>
    </label>
    <p v-if="issue||query.error" role="alert">{{issue||query.error}}</p>
    <template v-if="periods">
      <header>
        <small v-if="year">{{periods.name}}年 · 虚岁 {{periods.age}} 岁</small>
        <small v-else>{{periods.decade?.ages}} · 约 {{periods.decade?.years}} 年</small>
        <h3>{{periods.headline}}</h3>
        <p v-if="year&&periods.decade">{{periods.decade.ages}}这十年的重心是{{periods.decade.theme}}。{{periods.decade.theme===periods.headline?'这一年可以把这件事再往前推一步。':'这一年尤其值得留意'+periods.headline+'。'}}</p>
        <p>{{periods.example}}{{periods.tip}}</p>
        <small>{{year?'流年':'大限'}}命宫落在本命{{periods.source}}</small>
      </header>
      <h4 class="zr-sub">{{year?'这一年可能遇到的事':'这十年值得留意的变化'}}</h4>
      <div class="zr-pair">
        <article v-for="event in periods.events" :key="event.kind">
          <small>{{labels[event.kind]}} · {{event.field}}</small>
          <h4>{{event.line}}</h4><p>{{event.tip}}。</p>
          <small>{{event.star}}化{{event.kind}} · 本命{{palaceTitle(event.palace)}}</small>
        </article>
      </div>
      <button type="button" class="zr-period-link" @click="emit('tab',year?'decadal':'yearly')">{{year?'看这一年的大限':'看这十年里的流年'}} <ChevronRight :size="16"/></button>
    </template>
    <p v-else-if="!query.error">{{year?'当前日期没有可用的流年。':'当前日期还没有对应的大限，请从上方选择十年。'}}</p>
  </template>
  <button type="button" class="zr-up" @click="emit('board')">回到命盘 <ArrowUp :size="15"/></button>
</section>
</template>

<style scoped>
.zr-reading{max-width:960px;margin:auto;color:#e0d7e5;line-height:1.85;letter-spacing:.025em;overflow-wrap:anywhere}
.zr-reading header{padding:28px 32px;background:linear-gradient(116deg,#2f2235,#15121e);border-radius:14px;border:1px solid #d8b58b33}
.zr-reading h3{font:400 clamp(24px,3vw,32px)/1.5 var(--serif);color:#f5d9ab;letter-spacing:.07em;margin:8px 0}
.zr-reading h4{display:flex;flex-wrap:wrap;align-items:center;gap:8px;color:#ecd1a7;font:500 19px/1.55 var(--serif);margin:6px 0}
.zr-reading h4 span{margin-left:auto;font:400 14px/1.6 sans-serif;color:#c6aed1}
.zr-reading h4 i{font:400 14px/1.65 sans-serif;border:1px solid #bfa47966;padding:0 7px;border-radius:6px}
.zr-reading p{margin:6px 0;font-size:16px}
.zr-reading small,.zr-reading .zr-light,.zr-decade{display:block;font-size:14px;color:#cbb5d1}
.zr-reading .zr-sub{margin:30px 0 10px}
.zr-pair,.zr-stars{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 36px}
.zr-reading article{padding:20px 0;border-bottom:1px solid #c5a6d126}
.zr-stars article:only-child{grid-column:1/-1}
.zr-reading button{background:none;border:0;color:#dacddd;min-height:46px;padding:0}
.zr-reading .zr-link{width:100%;display:grid;grid-template-columns:180px 1fr 18px;gap:20px;align-items:center;text-align:left;border-bottom:1px solid #c5a6d126;padding-block:15px}
.zr-link b,.zr-link:hover,.zr-reading .zr-period-link{color:#e6c388}
.zr-reading .zr-up,.zr-period-link{display:flex;align-items:center;gap:9px;margin:20px auto 0}
.zr-step{display:grid;grid-template-columns:48px minmax(0,1fr) 48px;gap:8px;margin:0 auto 18px;max-width:410px}
.zr-date{display:grid;min-width:0}
.zr-step button{display:grid;place-items:center;border:1px solid #ad94bd60;border-radius:9px}
.zr-step :is(select,input),.zr-decade select{background:#18121f;color:#f1d3a3;font-size:16px;border-radius:9px;color-scheme:dark;text-align:center}
.zr-step select,.zr-decade select{appearance:none;padding-inline:29px;background-image:linear-gradient(45deg,transparent 50%,#e2be82 50%),linear-gradient(135deg,#e2be82 50%,transparent 50%);background-position:calc(100% - 17px) center,calc(100% - 12px) center;background-size:5px 5px;background-repeat:no-repeat}
.zr-decade{margin:0 auto 18px;max-width:460px}
.zr-decade select{margin-top:6px}
@media(max-width:700px){
  .zr-reading header{padding:19px}
  .zr-pair,.zr-stars{grid-template-columns:minmax(0,1fr)}
  .zr-reading .zr-link{grid-template-columns:minmax(0,1fr) 16px;gap:4px}
  .zr-link span:first-child{display:flex;flex-wrap:wrap;gap:5px 10px;align-items:center}
  .zr-link svg{grid-column:2;grid-row:1/3}
  .zr-reading p{line-height:1.85}
  .zr-reading h4{font-size:18px}
}
</style>
