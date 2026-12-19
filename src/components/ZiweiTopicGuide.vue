<script setup>
import {computed} from 'vue';
import {buildTopicGuide} from '../ziweiTopicGuide.js';
const props=defineProps({report:Object,analysis:Object,candidate:Object,interpretation:Object,date:String,timeIndex:Number,count:Number});
const guide=computed(()=>buildTopicGuide(props));
</script>

<template>
 <section class="zguide" aria-label="本题解读与现实核对">
  <header><small>{{report.topic.name}} · {{guide.focus.name}}在{{guide.focus.branch}}</small>
   <h4>{{guide.title}}</h4>
   <p v-if="count>1" class="note">共有 {{count}} 份候选。以下解读仅对应当前选择，出生时间未定时请逐盘比较。</p>
   <p v-if="guide.boundary" class="caution" role="status">{{guide.boundary}} 此处只读本命。</p>
   <p v-if="guide.event"><b>{{guide.event.label}}的核对标准</b>　{{guide.event.required}}{{guide.event.separate}} 盘面联系不足以确认这个结果。</p>
  </header>
  <div class="columns">
   <div>
    <h5>盘面线索</h5>
    <p><b>{{guide.focus.name}} · {{guide.focus.stars}}</b></p>
    <p>{{guide.focus.anchor}}</p>
    <p v-if="guide.focus.question">{{guide.focus.question}}</p>
    <p v-if="guide.supports.length" class="note">同宫辅星 · {{guide.supports.join('、')}}</p>
   </div>
   <div>
    <h5>现实核对</h5>
    <p>{{guide.action}}</p>
    <p class="note"><b>另一种解释</b>　{{guide.counter}}</p>
   </div>
  </div>
  <div class="links">
   <p v-for="p in guide.links" :key="p.name">
    <small>{{p.relation}} · {{p.name}}</small><b>{{p.stars}}</b>
    <span>{{p.subject}} · {{p.anchor}}</span>
   </p>
  </div>
  <p v-if="guide.others.length" class="note">另看{{guide.others.map(p=>p.name+'（'+p.subject+'）').join('、')}}，按问题补充，不列入主宫三方四正。</p>
  <div v-if="guide.prompts.length" class="prompts">
   <h5>四化落在本命{{guide.focus.name}}，可以核对什么</h5>
   <p v-for="prompt in guide.prompts" :key="prompt.kind"><b>{{prompt.hits.join('、')}}</b>　{{prompt.text}}</p>
  </div>
  <details class="evidence">
   <summary>{{guide.date?'本命与运限四化 · '+guide.date:'本命四化联系'}}</summary>
   <p class="note">按承化星本命原位归组。生年看本命，十年大限看阶段，流年、流月看所选时间。同一星反复出现只算一条线索。</p>
   <p v-for="reason in guide.held" :key="reason" class="caution">{{reason}}</p>
   <p v-if="!guide.entries.length">已核实的层次中没有直接关联所选主题的四化，不能据此判断事件不会发生。</p>
   <div v-for="g in guide.entries" :key="g.key" class="group">
    <b>{{g.star}} · 本命{{g.palace}}在{{g.branch}}</b>
    <span v-for="m in g.marks" :key="m.layer">{{m.layer}}化{{m.kind}}<template v-if="m.layerPalace">（{{m.layer}}{{m.layerPalace}}）</template> · {{m.effect}}</span>
   </div>
  </details>
  <p v-for="conflict in guide.conflicts" :key="conflict" class="caution">{{conflict}}</p>
  <p class="note">宫位和四化可按当前排盘口径复算。生活情境是观易的提问示例，不能当作已经发生的事实或命中证据。</p>
 </section>
</template>

<style scoped>
.zguide{border-block:1px solid #9b805552;padding:24px 0;margin:18px 0 26px;color:#dfd3e4;overflow-wrap:anywhere}
.zguide header{max-width:55em}.zguide h4{font-size:clamp(21px,3vw,27px);line-height:1.6;font-weight:500;color:#edd5ab;margin:.32em 0}
.zguide h5{font-size:17px;letter-spacing:.12em;font-weight:500;color:#edd5ab;margin:0 0 10px}
.zguide p,.group{line-height:1.9;font-size:15px;margin:.55em 0}.zguide b{font-weight:500;color:#edd6b4}
.zguide small,.zguide .note{color:#c2adcc;font-size:14px}
.columns,.links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-top:20px}
.columns>div{padding:18px 21px;background:#2e20334d;border:1px solid #b194bb38;border-radius:9px}
.columns>div+div{background:#50463529;border-color:#bd955531}
.links{grid-template-columns:repeat(3,minmax(0,1fr));margin:14px 0;gap:12px}
.links p{display:grid;align-content:start;gap:3px;line-height:1.8;font-size:14px}
.zguide .caution{border-left:2px solid #d2a46b;padding-left:12px}
.prompts,.evidence{margin-top:14px;padding:12px 0 0;border-top:1px solid #ad93be40}
.prompts h5{letter-spacing:normal}
.evidence summary{font-size:15px;min-height:44px;cursor:pointer;line-height:1.8;color:#dbbf8e;padding:10px 0}
.evidence summary:focus-visible{outline:2px solid #dbc18d}.group{display:grid;border-bottom:1px solid #b294bc28;padding:8px 0}.group span{font-size:14px}
@media(max-width:700px){.columns,.links{grid-template-columns:minmax(0,1fr);gap:8px}.links p{grid-template-columns:auto 1fr;gap:2px 12px}.links span{grid-column:1/-1}.columns>div{padding:15px}}
</style>
