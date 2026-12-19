<script setup>
import {computed,ref,watch} from 'vue';
import {buildFeixingGraph} from '../ziweiFeixing.js';
import {reviewFeixingPartnership} from '../ziweiFeixingPartnership.js';
const props=defineProps({candidate:Object,question:String});
const scope=ref('unknown'),review=computed(()=>reviewFeixingPartnership(buildFeixingGraph(props.candidate),{scope:scope.value}));
watch(()=>props.question,()=>{scope.value='unknown';});
const label=s=>({'reference-held':'生年资料待核','position-not-formed':'未形成指定原位','outside-scope':'当前经营范围不适用','scope-held':'原位成立，经营范围待确认','conditions-held':'原位成立，串连前提待核','limited-caution':'有限传统限制，仍须综合核对'}[s]||'待核对');
</script>
<template>
 <details class="zps" aria-label="合伙原位与条文前提核对"><summary>合伙：先分经营范围，再核原位与前提</summary><p>本节按张世贤网页课件独立核对。生年权、子女宫干权及生年忌各有身份，不把一条权或忌当作创业成败。</p><label>本节所问经营范围<select v-model="scope"><option value="unknown">尚未确认</option><option value="small-team">少数人共同经营</option><option value="independent">本人独立经营</option><option value="securities">上市证券投资</option></select></label><p role="status">{{review.reason}}</p><p class="zps-note">选择只控制本节的适用范围，不改写上方综合阅读、盘面或其他候选的条件。</p><article v-for="row in review.rows" :key="row.id"><h4>{{row.title}}</h4><p class="zps-state">{{label(row.interpretation)}}</p><p v-if="row.edge">{{row.edge.from}}{{row.edge.stem}}干 → {{row.edge.star}}化{{row.edge.kind}} → 本命{{row.edge.to}}（{{row.edge.toBranch}}）</p><p>{{row.text}}</p><ul v-if="row.requirements.length"><li v-for="c in row.requirements" :key="c.id">{{c.text}}</li></ul><p class="zps-note">条文出处：<a :href="row.source.url" target="_blank" rel="noopener noreferrer">{{row.source.title}}</a> · {{row.source.locator}}。</p></article><details><summary>范围、来源与尚未采用的内容</summary><p v-for="s in review.sources" :key="s.url"><a :href="s.url" target="_blank" rel="noopener noreferrer">{{s.title}}</a> · {{s.locator}}。{{s.identity}}</p><p>未将条文中的亲子、身体、人员品质或生育说法迁移到本题；未采用禄或忌的数量分级、完整串连强度及其事件结果。</p></details><p class="zps-note">{{review.boundary}}</p></details>
</template>
<style scoped>
.zps{margin:25px 0;padding:8px 0;border-block:1px solid #ad8cbd30;min-width:0}.zps summary{min-height:44px;padding:9px 0;cursor:pointer;font-size:15px;color:#d0b5da;line-height:1.9}.zps p,.zps li{font-size:14px;line-height:1.95;color:#bfa6cb;overflow-wrap:anywhere}.zps label{display:grid;gap:8px;font-size:14px;color:#cbb4d4;max-width:450px;margin:20px 0}.zps select{font:inherit;font-size:16px;min-height:46px;min-width:0;width:100%;max-width:100%;padding:10px;background:#0c0b12;color:#e4cfea;border:1px solid #a88db23d;border-radius:5px;color-scheme:dark}.zps select:focus{outline:2px solid #d1acd4;outline-offset:2px}.zps article{border-top:1px solid #ad8cbd25;padding:20px 0}.zps h4{font-size:16px;font-weight:500;color:#dfc18f;margin:0}.zps .zps-state{color:#d1b5db}.zps .zps-note{font-size:13px;color:#a58bb3}.zps a{font-size:13px;color:#c8a9d4;text-decoration:underline;text-underline-offset:3px}.zps ul{padding-left:22px}.zps li{margin:12px 0}
</style>
