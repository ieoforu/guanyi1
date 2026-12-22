<script setup>
import {computed,ref,watch,defineAsyncComponent} from 'vue';
import {ArrowUp,ChevronLeft,ChevronRight} from 'lucide-vue-next';
import {natalReading,palaceReading,palaceTitle,decadeChoices,periodReading,decadeTimeline} from '../ziweiPlainReading.js';
import {resolveZiweiDecadeTarget} from '../ziweiDecadeYearNavigation.js';
import {shiftZiweiQuery} from '../ziweiQueryNavigation.js';
import {ZIWEI_PALACE_NAMES} from '../ziweiBase.js';

import {account,openPanel} from '../privateAccess.js';
import {chartSummary} from '../ziweiPrivateFacts.js';
const LiangReading=defineAsyncComponent(()=>import('./ZiweiLiangReading.vue'));
const showLiang=ref(false);
const props=defineProps({candidate:Object,selected:Object,tab:String,query:Object,date:String,first:String,hour:Number});
const emit=defineEmits(['select','board','date','tab']);
const chart=computed(()=>props.candidate.chart);
const inventory=computed(()=>ZIWEI_PALACE_NAMES.map(name=>{
  const p=chart.value.palaces.find(item=>item.name===name);
  const label=s=>s.name+(s.brightness?'（'+s.brightness+'）':'')+(s.mutagen?'化'+s.mutagen:'');
  return {name,branch:p.branch,main:p.majorStars.map(label).join('、')||'无主星',other:p.supportStars.map(label).join('、')};
}));
const natal=computed(()=>natalReading(chart.value));
const detail=computed(()=>props.selected&&palaceReading(chart.value,props.selected));
const work=ref('general');
const consultation=computed(()=>account.value?.ai && chartSummary(
  props.candidate,props.query,props.tab,props.date,work.value,props.selected,
));
const periods=computed(()=>periodReading(props.candidate,props.query.periods,props.tab,work.value));
const decades=computed(()=>decadeChoices(props.candidate));
const year=computed(()=>props.tab==='yearly');
const labels={禄:'可能的机会',权:'主动安排',科:'进展与认可',忌:'容易费心'};
const issue=ref('');
const timeline=ref(null);
const waiting=ref(false);
let version=0;
function expandYears(){
  const current=version;
  waiting.value=true;
  setTimeout(()=>{
    if(version!==current)return;
    try{timeline.value=decadeTimeline(props.candidate,props.date,props.hour,props.query.periods,work.value);}
    catch{timeline.value=[];}
    finally{waiting.value=false;}
  },40);
}
function visit(row){emit('date',row.date);emit('tab','yearly');}

watch(()=>props.candidate,()=>{work.value='general';});
watch(()=>[props.candidate,props.tab,props.date,work.value],()=>{version++;timeline.value=null;waiting.value=false;issue.value='';});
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
  <button v-if="consultation" type="button" class="gy-consult" @click="openPanel(consultation)">✦　AI 深度解盘　↗</button>
  <details class="zr-liang" @toggle="showLiang=$event.target.open">
    <summary>飞星专题解读 <span>十二专题 · 本地查看</span></summary>
    <LiangReading v-if="showLiang" :candidate="candidate" :date="date" :hour="hour" :periods="query?.periods" />
  </details>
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
    <p>{{natal.body}}</p>
    <h4 class="zr-sub">本命三方四正 · 命财官迁</h4>
    <p>{{natal.together}}</p>
    <button v-for="link in natal.links" :key="link.name" type="button" class="zr-link" @click="read(link.name)">
      <span><b>{{palaceTitle(link.name)}}</b><small>{{link.source}}</small></span>
      <span>{{link.line}}</span><ChevronRight :size="16"/>
    </button>
    <article v-if="natal.resources||natal.friction">
      <h4>哪些事有人帮，哪些事要多费力</h4>
      <p v-if="natal.resources">{{natal.resources}}</p><p v-if="natal.friction">{{natal.friction}}</p>
    </article>
    <h4 class="zr-sub">先天组合</h4>
    <p v-if="!natal.patterns.length">命宫这一组没有凑齐目前收录的具名组合。上面四宫各自的长处和限制仍然成立。</p>
    <article v-for="item in natal.patterns" :key="item.title">
      <h4>{{item.title}}</h4><small>{{item.facts}}</small><p>{{item.story}}</p>
      <p class="zr-light">{{item.condition}}</p>
    </article>
    <h4 class="zr-sub">生年四化</h4>
    <div class="zr-pair">
      <article v-for="s in natal.shifts" :key="s.kind"><h4>{{s.star}}化{{s.kind}} · {{palaceTitle(s.name)}}</h4><p>{{s.line}}</p></article>
    </div>
    <button type="button" class="zr-period-link" @click="emit('tab','decadal')">接着看十年大限 <ChevronRight :size="16"/></button>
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
      <h3>{{detail.headline}}</h3><p>{{detail.meaning}}</p><p>{{detail.lead}}</p>
    </header>
    <details v-if="selected.name==='命宫'">
      <summary>十二宫星曜总览</summary>
      <button v-for="p in inventory" :key="p.name" type="button" class="zr-link" @click="read(p.name)">
        <b>{{palaceTitle(p.name)}} · {{p.branch}}</b>
        <span>{{p.main}}<small v-if="p.other">{{p.other}}</small></span><ChevronRight :size="16"/>
      </button>
    </details>
    <div class="zr-stars">
      <article v-for="star in detail.stars" :key="star.name">
        <small>{{star.category}}</small><h4>{{star.name}}<i v-if="star.level">{{star.level}}</i><i v-if="star.mutagen">化{{star.mutagen}}</i><span>{{star.trait}}</span></h4>
        <p>{{star.everyday}}</p>
        <p v-if="star.light" class="zr-light">{{star.light}}</p>
        <p v-if="star.change">{{star.change}}</p>
        <p v-if="star.tip">{{star.tip}}</p>
      </article>
    </div>
    <section v-if="detail.borrowed">
      <h4 class="zr-sub">借看对宫主星</h4><p v-for="s in detail.reference" :key="s">{{s}}</p>
    </section>
    <h4 class="zr-sub">{{detail.borrowed?'本宫和对宫合看':'同宫合看'}}</h4>
    <p v-for="line in detail.blend" :key="line">{{line}}</p>
    <h4 class="zr-sub">{{palaceTitle(selected.name)}}的三方四正</h4>
    <p>{{detail.axis}}</p>
    <p v-for="item in detail.patterns" :key="item.title"><b>{{item.title}}</b> · {{item.facts}}。{{item.story}}{{item.condition}}</p>
    <button v-for="link in detail.related" :key="link.branch" type="button" class="zr-link" @click="read(link.name)">
      <span><b>{{palaceTitle(link.name)}}</b><small>{{link.role}}</small></span>
      <span><small>{{link.source}}</small>{{link.line}}</span><ChevronRight :size="16"/>
    </button>
    <button v-if="selected.name!=='父母'" type="button" class="zr-period-link" @click="adjacent(1)">继续看下一宫 <ChevronRight :size="16"/></button>
    <button type="button" class="zr-period-link" @click="emit('tab','natal')">合看本命格局 <ChevronRight :size="16"/></button>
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
          {{d.years}} · {{d.ages}} · {{palaceTitle(d.palace)}}
        </option>
      </select>
    </label>
    <p v-if="issue||query.error" role="alert">{{issue||query.error}}</p>
    <template v-if="periods">
      <header>
        <small v-if="year">{{periods.name}}年 · 虚岁 {{periods.age}} 岁</small>
        <small v-else>{{periods.decade?.ages}} · 约 {{periods.decade?.years}} 年</small>
        <h3>{{year?periods.summary.title:periods.headline}}</h3>
        <small>{{year?'流年':'大限'}}命宫落在本命{{periods.source}}</small>
        <template v-if="!periods.early">
          <p v-if="!year">{{periods.example}}</p>
          <p class="zr-primary">{{periods.summary.line}}。</p>
          <p v-if="periods.summary.second"><b>同时留意</b>　{{periods.summary.second}}。</p>
        </template>
        <p v-else>{{periods.example}}{{periods.tip}}</p>
        <p v-if="!year&&periods.early">这一天还不到虚岁十八，先讲成长和学习。逐年查看时按当年虚岁解读。</p>
      </header>
      <section v-if="periods.stories.length">
        <h4 class="zr-sub">{{year?'今年':'这十年'}}的生活情景</h4>
        <label v-if="!year||periods.stories.some(s=>['官禄','迁移'].includes(s.topic))" class="zr-lens">工作与出行举例
          <select v-model="work" aria-label="工作与出行举例">
            <option value="general">一般职场</option><option value="independent">自营与接单</option><option value="personal">生活与退休</option>
          </select>
        </label>
        <small>以下是传统象意提供的可能情景，不能确定事情会发生。</small>
        <div class="zr-pair">
          <article v-for="story in periods.stories" :key="story.key">
            <h4>{{story.title}}</h4><small>{{story.signals}}</small>
            <p>{{story.story}}</p>
            <p v-if="story.conditions">{{story.conditions}}</p>
            <small v-if="story.extra">{{story.extra}}</small>
          </article>
        </div>
      </section>
      <section v-if="!periods.early">
        <h4 class="zr-sub">{{year?'流年命宫 · '+periods.headline:'这十年的生活重心'}}</h4>
        <p v-if="year&&periods.decade">约 {{periods.decade.years}} 年，大限命宫在本命{{palaceTitle(periods.decade.palace)}}，十年重心是{{periods.decade.theme}}。</p>
        <p v-if="year">{{periods.example}}{{periods.tip}}</p>
        <p v-if="periods.pivot">{{periods.pivot}}</p>
        <p v-if="periods.turning">{{periods.turning}}</p>
      </section>
      <h4 class="zr-sub">{{year?'流年':'大限'}}三方四正</h4>
      <p v-if="periods.axis">{{periods.axis}}</p>
      <div class="zr-pair">
        <article v-for="row in periods.rows.slice(0,4)" :key="row.name">
          <small>{{row.placement}}</small><h4>{{row.source}}</h4>
          <small v-if="row.overlay">{{row.overlay}}</small><p>{{row.line}}</p>
          <p v-if="row.pair">{{row.pair}}</p><p v-if="row.bridge">{{row.bridge}}</p>
        </article>
      </div>
      <article v-for="item in periods.patterns" :key="item.id">
        <h4>{{year?'流年':'大限'}} · {{item.title}}</h4>
        <small>{{item.facts}}</small><p>{{item.story}}</p>
        <p class="zr-light">{{item.condition}}</p>
      </article>
      <details :key="tab+date">
        <summary>感情、家庭等其余八宫</summary>
        <article v-for="row in periods.rows.slice(4)" :key="row.name">
          <small>{{row.placement}}</small><h4>{{row.source}}</h4><small v-if="row.overlay">{{row.overlay}}</small>
          <p>{{row.line}}</p><p v-if="row.pair">{{row.pair}}</p><p v-if="row.bridge">{{row.bridge}}</p>
        </article>
      </details>
      <h4 class="zr-sub">{{year?'流年':'大限'}}四化 · {{year?'这一年可能遇到的事':'这十年值得留意的变化'}}</h4>
      <div class="zr-pair">
        <article v-for="event in periods.events" :key="event.kind">
          <small>{{event.placement}}</small>
          <h4>{{event.star}}化{{event.kind}} · {{labels[event.kind]}}</h4>
          <p>{{event.reason}}</p><p>{{event.scene}}</p><p>{{event.tip}}。</p>
        </article>
      </div>
      <section v-if="!year">
        <h4 class="zr-sub">这一步大限，逐年看</h4>
        <small>按所列日期查看，年初交界时可能仍在上一流年。</small>
        <button v-if="!timeline" class="zr-period-link" type="button" :disabled="waiting" @click="expandYears">{{waiting?'正在核对流年…':'展开逐年解读'}} <ChevronRight :size="16"/></button>
        <p v-else-if="!timeline.length">暂时无法核对这一限的完整年份，可以切到流年，按日期查看。</p>
        <button v-for="row in timeline" :key="row.date" type="button" class="zr-link" @click="visit(row)">
          <span><b>{{row.name}}年 · {{row.age}} 岁</b><small>{{row.date}}</small></span>
          <span><b>{{row.headline}}</b><br>{{row.line}}{{row.line.endsWith('。')?'':'。'}}<small v-if="row.second">同时留意　{{row.second}}。</small></span><ChevronRight :size="16"/>
        </button>
      </section>
      <button type="button" class="zr-period-link" @click="emit('tab',year?'decadal':'yearly')">{{year?'看这一年的大限':'看这十年里的流年'}} <ChevronRight :size="16"/></button>
    </template>
    <p v-else-if="!query.error">{{year?'当前日期没有可用的流年。':'当前日期还没有对应的大限，请从上方选择十年。'}}</p>
  </template>
  <button type="button" class="zr-up" @click="emit('board')">回到命盘 <ArrowUp :size="15"/></button>
</section>
</template>

<style scoped>
.zr-liang{border:1px solid #d8b58b33;border-radius:14px;margin:0 0 20px;background:#19151f}
.zr-liang>summary{padding:14px 16px;color:#f1d29b;cursor:pointer;font-family:var(--serif)}
.zr-liang>summary span{float:right;font:13px/30px sans-serif;color:#cbb5d1}
@media(max-width:355px){.zr-liang>summary span{float:none;display:block}}
.zr-reading{max-width:960px;margin:auto;color:#e0d7e5;line-height:1.85;letter-spacing:.025em;overflow-wrap:anywhere}
.zr-lens{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:8px 0 12px;font-size:14px;color:#cbb5d1}
.zr-lens select{width:auto;min-height:42px;color-scheme:dark;color:#eed5ab;background:#201a27;border:1px solid #bfa47966;border-radius:9px;font-size:16px;padding:6px 10px}
.zr-reading .zr-primary{margin-top:14px}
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
.zr-decade select{margin-top:6px;width:100%;max-width:100%;text-overflow:ellipsis}
.zr-reading summary{cursor:pointer;color:#e6c388;padding:16px 0}
.zr-reading details{border-bottom:1px solid #c5a6d126}
.zr-reading article p+p,.zr-reading header p+p{margin-top:12px}
.zr-reading b{color:#e6c388;font-weight:500}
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

<style scoped>
.zr-reading .gy-consult{display:block;margin:0 auto 16px;padding:10px 20px;color:#f4d391;border:1px solid #e4c69255;border-radius:28px;background:#eab35c0c;font:15px var(--serif);letter-spacing:.08em;cursor:pointer}
</style>
