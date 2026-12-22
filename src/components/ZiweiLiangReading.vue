<script setup>
import {computed,ref} from 'vue';
import {adaptLiangCandidate} from '../ziweiLiangAdapter.js';
import {readLiangTopic} from '../ziweiLiangTopics.js';
import {liangTopics, lifeStages, modernReading} from '../ziweiReadingPreferences.js';
import {selectLiangScope} from '../ziweiLiangScope.js';
import {projectLiangLayers} from '../ziweiLiangLayers.js';

const props=defineProps({candidate:Object,date:String,hour:Number,periods:Object});
const topic=ref('事业与职业'),stage=ref('不指定'),timeOpen=ref(false);
const reference=computed(()=>adaptLiangCandidate(props.candidate));
const reading=computed(()=>readLiangTopic(reference.value,topic.value));
const scope=computed(()=>reading.value.topic?.question && selectLiangScope(reference.value,reading.value.topic.question));
const time=computed(()=>projectLiangLayers(props.candidate,props.date,props.hour,props.periods,reading.value.topic.from));
const observations=computed(()=>reading.value.links?.filter(r=>r.reading&&!r.section.caveat&&
  (!r.section.relevance||r.section.relevance==='direct'))||[]);
const example=computed(()=>modernReading(reading.value.topic,stage.value));
const describe=e=>e.from+e.stem+'干 · '+e.star+'化'+e.kind+' → '+e.to+'（'+e.toBranch+'）';
</script>
<template>
<div class="fx-reader">
  <p v-if="reading.status==='held'">{{reading.reason}}</p>
  <template v-else>
    <div class="fx-select">
      <label>想看什么<select v-model="topic"><option v-for="t in liangTopics" :key="t.name">{{t.name}}</option></select></label>
      <label>举例情境<select v-model="stage"><option v-for="s in Object.keys(lifeStages)" :key="s">{{s}}</option></select></label>
    </div>
    <h4>本命 · {{reading.topic.from}}与{{reading.topic.to}}</h4>
    <p>{{reading.summary}}</p>
    <template v-if="observations.length">
      <small>课件中的观察角度</small>
      <p v-for="r in observations" :key="r.edge.key">{{r.edge.star}}化{{r.edge.kind}} · {{r.reading}}</p>
    </template>
    <small>观易生活对照</small>
    <p>{{example}}</p>
    <details>
      <summary>逐条查依据 · {{reading.rows.length}} 条</summary>
      <article v-for="r in reading.rows" :key="r.edge.key">
        <strong>{{describe(r.edge)}}</strong>
        <small>{{r.type}} · {{r.fromGroup||'生年'}} → {{r.toGroup}} · {{r.status}}</small>
        <template v-if="r.section">
          <p v-if="r.reading">{{r.reading}}</p>
          <p v-if="r.section.caveat">{{r.section.caveat}}</p>
          <small v-if="r.section.relevance && r.section.relevance!=='direct'">只作背景参照，不判断考试。</small>
          <a :href="r.section.source.url" target="_blank" rel="noopener noreferrer">{{r.section.locator}} ↗</a>
        </template>
      </article>
      <p>双向只表明彼此有直接飞化。同宫异星分列，不能据此推断同曜交会。</p>
    </details>
    <details v-if="scope?.status==='ready'">
      <summary>另看{{reading.topic.question}} · 体用与串联</summary>
      <p>{{scope.profile.description}}</p><p>{{scope.summary}}</p>
      <a :href="scope.profile.source.url" target="_blank" rel="noopener noreferrer">{{scope.profile.source.locator}} ↗</a>
      <article v-for="p in scope.paths" :key="p.id">
        <strong>{{describe(p.start)}}</strong>
        <p v-for="s in p.steps" :key="s.transport.key">{{s.active?'经':'止于'}} {{describe(s.transport)}}
          <small v-if="s.donors.length">来会来源 · {{s.donors.map(d=>d.from+d.star+d.kind).join('、')}}</small>
          <small v-if="s.powers.length">同曜权 · {{s.powers.map(d=>d.from+d.star+d.kind).join('、')}}</small>
        </p>
        <small>{{p.reason}}</small>
      </article>
      <p>禄路所经的忌只作传递。共用的原位不会重复增加判断分量。</p>
    </details>
    <details v-if="periods" @toggle="timeOpen=$event.target.open">
      <summary>本命、大限与流年 · {{date}}</summary>
      <template v-if="timeOpen">
        <article v-for="l in time.layers" :key="l.label">
          <strong>{{l.label}}{{reading.topic.from}}</strong>
          <template v-if="l.status==='ready'">
            <span> · 踏本命{{l.origin.name}}（{{l.origin.ganzhi}}）</span>
            <p v-for="r in l.rows" :key="r.key">{{r.edge.star}}化{{r.edge.kind}} → {{l.label}}{{r.dest}}（{{r.edge.toBranch}}）</p>
            <small v-if="l.comparison==='held'">当前软件层资料不足，暂停表间对照。</small>
          </template>
          <p v-else>{{l.reason}}</p>
        </article>
        <p v-if="time.reason">{{time.reason}}</p>
        <small>查询日按子时定位</small>
        <p v-for="r in time.timing" :key="r.key">{{r.label}}命宫 · {{r.referenceLanding?.ganzhi||r.reason}}</p>
        <p>{{time.boundary}}</p>
      </template>
    </details>
    <small>{{reference.profile.version}} · 当前{{reference.table}} · {{candidate.time?.policyLabel}}</small>
    <small>{{reference.profile.boundary}} <a :href="reference.graph.sources[0].url" target="_blank" rel="noopener noreferrer">查看教学表 ↗</a></small>
  </template>
</div>
</template>
<style scoped>
.fx-reader{padding:0 clamp(12px,3vw,24px) 18px;line-height:1.75;color:#e0d7e5}
.fx-select{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:10px}
label,small{display:block;color:#cbb5d1;font-size:14px}
select{display:block;margin-top:4px;width:100%;font-size:16px;min-height:44px;border:1px solid #bfa47966;padding:6px 10px;border-radius:9px;background:#241d2b;color:#f5d9ab;color-scheme:dark}
summary,a,strong,h4{color:#efd0a4;font-weight:500}
h4{font:20px/1.5 var(--serif);margin:22px 0 6px}
summary{cursor:pointer;padding:12px 0}
details,article{border-top:1px solid #c5a6d126}
article{padding:12px 0}
p{margin:4px 0 12px}
a{font-size:14px;text-underline-offset:3px}
details:last-of-type{margin-bottom:10px}
</style>
