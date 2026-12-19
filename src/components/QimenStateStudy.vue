<script setup>
import {computed,ref,watch} from 'vue';
const props=defineProps({states:Object,roles:{type:Array,default:()=>[]}});
const selected=ref(1);
watch(()=>props.states,()=>{selected.value=props.roles[0]?.palace||props.states?.palaces[0]?.number||1;},{immediate:true});
const current=computed(()=>props.states?.palaces.find(p=>p.number===Number(selected.value)));
const roleNames=n=>props.roles.filter(r=>r.palace===n).map(r=>r.label).join('、');
</script>

<template>
 <details v-if="states&&current" class="qm-states">
  <summary>月令、星门与天干状态</summary>
  <p>{{ states.monthGz }}月 · 月支{{ states.monthBranch }}属{{ states.monthElement }}。{{ states.basis }}</p>
  <article v-for="i in states.identities||[]" :key="i.roleId" class="qm-state-stem qm-identity"><h5>{{i.roleLabel}} · 真实干与定位仪</h5><p>{{i.palaceName}}宫 · {{i.note}}</p><div class="qm-state-grid"><article v-for="[label,s] in [['真实天干',i.real],['定位仪',i.position]]" :key="label"><b>{{label}} {{s.stem}} · {{s.element}}</b><p>五行月令{{s.monthState}}；月支{{i.monthBranch}}十二状态{{s.monthLife}}。</p><p>落宫{{s.branchStates.map(x=>x.branch+'：'+x.state).join('、')}}。</p></article></div><small>{{i.sourceIds.join(' / ')}}<span v-if="i.sourceIds.includes('SQ-JIA-EXAMPLES')"> · 甲日原例见主本244—246页</span></small></article>
  <label>选择宫位查看<select v-model="selected"><option v-for="p in states.palaces" :key="p.number" :value="p.number">{{ p.name }}宫{{ roleNames(p.number)?' · '+roleNames(p.number):'' }}</option></select></label>
  <h4>{{ current.name }}宫 · {{ current.element }}<small>本宫五行季态：{{ current.elementMonthState }} · 含支{{ current.branches }}</small></h4>
  <div class="qm-state-grid">
   <article><h5>天盘星</h5><div v-for="star in [current.star,current.companion].filter(Boolean)" :key="star.name"><b>{{ star.name }} · {{ star.element }}</b><dl :class="{'qm-star-three':star.elementMonthState}"><div><dt>九星月令</dt><dd>{{ star.monthState }}</dd></div><div><dt>九星落宫</dt><dd>{{ star.palaceState }}</dd></div><div v-if="star.elementMonthState"><dt>星五行季态</dt><dd>{{star.elementMonthState}}</dd></div></dl></div><small>SQ-STAR · 主本106—107、146页<span v-if="current.star.elementMonthState">；星五行季态另列，原例见246页，不替换九星专用表。</span></small></article>
   <article><h5>八门</h5><b>{{ current.door.name }} · {{ current.door.element }}</b><dl><div><dt>五行季态</dt><dd>{{ current.door.elementMonthState }}</dd></div><div><dt>本节季态</dt><dd>{{ current.door.publishedSeasonState||'未列齐' }}</dd></div></dl><p>{{ current.door.relation.text }}；本位月{{ current.door.nativeMonths.join('、') }}，{{ current.door.nativeMonthMatched?'本月匹配':'本月未匹配' }}。</p><p>{{ current.door.note }}</p><small>SQ-DOOR · 主本101—104页</small></article>
  </div>
  <h5>盘面天干 · 逐支十二状态</h5>
  <article v-for="s in current.stems" :key="s.stem+s.hosted" class="qm-state-stem"><b>{{ s.stem }} · {{ s.hosted?'随禽寄干':'天盘主干' }}</b><p>月支{{ s.monthBranch }}：{{ s.monthLife }}；落宫{{ s.branchStates.map(x=>x.branch+'：'+x.state).join('、') }}。</p></article>
  <p class="qm-state-foot">{{ states.boundary }}</p><small>SQ-STEM · 主本96—97页；KW-LIFE · 配套正文40—48页。来源版本与图文差异见下方登记。</small>
 </details>
</template>

<style scoped>
.qm-states{border-top:1px solid #a1824438;margin:24px 0;padding-top:18px;color:#a99b81}.qm-states>summary{font-size:12px;color:#c1a572;line-height:2.5;cursor:pointer;min-height:36px}.qm-states p{font-size:12px;line-height:2.2;margin:14px 0;color:#a99b81}.qm-states label{display:block;font-size:11px;color:#b29a72;margin:24px 0 18px}.qm-states select{display:block;max-width:100%;width:100%;min-height:44px;padding:9px 12px;margin:9px 0 0;border:1px solid #9c7c433d;border-radius:2px;background:#0d0e0b;color:#c5ae83;font-size:12px}.qm-states h4{font:20px/1.8 'SimSun',serif;color:#ccb58a;margin:25px 0 18px}.qm-states h5{font-size:12px;line-height:2;color:#b99f71;font-weight:400;margin:0 0 15px}.qm-states small{display:block;font:10px/2 sans-serif;color:#8d7d61;margin-top:8px}.qm-states b{font:400 15px/2 'SimSun',serif;color:#c6af83}.qm-state-grid{display:grid;grid-template-columns:1fr 1fr;gap:15px;margin-bottom:25px}.qm-state-grid>article{border:1px solid #9c7c432b;padding:18px;min-width:0}.qm-state-grid dl{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:15px 0 20px}.qm-state-grid dl>div{border-left:1px solid #9c7c433d;padding-left:12px}.qm-state-grid dt{font-size:10px;color:#928267}.qm-state-grid dd{font:22px/1.8 'SimSun',serif;color:#ccb386;margin:6px 0 0}.qm-state-stem{border-bottom:1px solid #9c7c4326;padding:15px 0}.qm-state-stem p{margin:6px 0}.qm-state-foot{border-left:1px solid #9c7c4355;padding-left:13px}
.qm-state-grid dl.qm-star-three{grid-template-columns:repeat(3,minmax(0,1fr))}
@media(max-width:760px){.qm-state-grid{grid-template-columns:1fr;gap:12px}.qm-state-grid>article{padding:16px}.qm-states p{font-size:12px}.qm-states h4{font-size:20px}.qm-states small{font-size:10px}.qm-state-grid dl.qm-star-three{gap:8px}.qm-star-three>div{padding-left:8px}}
</style>
