<script setup>
import ZiweiCitationLink from './ZiweiCitationLink.vue';
import ZiweiSourceChecks from './ZiweiSourceChecks.vue';
import ZiweiMethodChoices from './ZiweiMethodChoices.vue';
import {onBeforeUnmount} from 'vue';
import {revealZiweiReading} from '../ziweiReadingNavigation.js';
const props=defineProps({argument:Object});
const entryNodes=new Map();
function setEntryNode(id,node){if(node)entryNodes.set(id,node);else entryNodes.delete(id);}
function locateEntry(id){if(!props.argument?.steps?.some(s=>s.entries.some(e=>e.id===id)))return false;return revealZiweiReading(entryNodes.get(id));}
onBeforeUnmount(()=>entryNodes.clear());
const methodStatus=s=>({limited:'有限条件可核对',partial:'部分引用或前提待核','shared-only':'仅通用关系可核对','not-covered':'本题尚未接入'}[s]||'待核');
const entryStatus=e=>e.coverageKind==='product-organization'?(e.status==='limited'?'衔接依据可核对':'衔接依据仍待核'):(e.status==='limited'?'有限条件可核对':'尚有待核条件');
</script>
<template>
 <details v-if="argument?.status==='ready'" class="zca" :aria-label="argument.topicName+'事件的论证链'"><summary>{{argument.title}}</summary>
  <p>{{argument.retained}}</p>
  <details v-if="argument.gapReview" class="zca-gaps" aria-label="本次论证的待核与接入缺口"><summary>本次尚缺什么：按原因核对</summary><details v-for="g in argument.gapReview.groups" :key="g.id" :aria-label="g.title"><summary>{{g.title}}</summary><ul><li v-for="row in g.rows" :key="row.id"><strong>{{row.title}}</strong><small v-if="row.methodTitle">{{row.methodTitle}} · {{row.stepTitle}}</small><ul><li v-for="(issue,i) in row.issues" :key="i"><span v-if="issue.title">{{issue.title}}：</span>{{issue.text}}</li></ul><button v-if="row.findingId" type="button" @click="locateEntry(row.findingId)">查看对应条目</button></li></ul><p class="zca-note">{{g.boundary}}</p></details><p class="zca-note">{{argument.gapReview.boundary}}</p></details>
  <ZiweiMethodChoices :review="argument.methodChoices"/>
  <section aria-label="两份资料各自的论证范围"><h5>先分开核对每份资料能读到哪一步</h5><p class="zca-note">共同盘面与软件年月另列。以下只整理各资料自己的条目，不把一份资料的已核条件补到另一份里。</p><details v-for="m in argument.methodArguments" :key="m.id" :aria-label="m.title+'的独立论证范围'"><summary>{{m.title}} · {{methodStatus(m.status)}}</summary><p>{{m.summary}}</p><p class="zca-note">{{m.identity}}</p><section v-for="s in m.steps" :key="s.id"><h6>{{s.title}}</h6><p v-if="s.status==='not-covered'" class="zca-note">本资料未列出这一步的独立条目。</p><ul v-else><li v-for="e in s.entries" :key="e.id">{{e.title}} · {{e.status==='limited'?'有限条件可核对':'仍有待核条件'}}<ZiweiSourceChecks :checks="e.sourceChecks"/></li></ul></section><p v-if="m.organizationEntries?.length" class="zca-note">观易衔接整理（不计作者规则）：{{m.organizationEntries.map(e=>e.title).join('、')}}。</p><p class="zca-note">{{m.missingStepNote}}</p><p class="zca-note">本资料的事件结果仍保留未决。</p></details></section>
  <section v-for="s in argument.steps" :key="s.id" :aria-label="s.title"><h5>{{s.title}}</h5><p class="zca-note">{{s.boundary}}</p><p v-if="s.id==='time'" class="zca-note">{{argument.timingNote}}</p><p v-if="!s.entries.length">本步资料尚未形成，保留待核。</p>
   <details v-for="e in s.entries" :key="e.id" :ref="node=>setEntryNode(e.id,node)" tabindex="-1"><summary>{{e.title}} · {{entryStatus(e)}}</summary><p class="zca-note">{{e.methodTitle}}</p><p v-if="e.coverageKind==='product-organization'" class="zca-note">观易衔接整理 · 非作者规则。这里只组织已列事实与查阅顺序，不补齐所引资料缺少的组合或事件条件。</p>
    <details v-if="e.facts.length"><summary>这一步采用的事实与原位</summary><ul><li v-for="f in e.facts" :key="f.id">{{f.text}}<small>{{f.roles.join('／')}}</small><ZiweiCitationLink :source="f.source"/></li></ul></details><p v-else class="zca-note">本条尚无完整的事实引用，不能把标题或解释当作已核依据。</p>
    <p v-if="e.source" class="zca-note">条文出处：<ZiweiCitationLink :source="e.source"/><span v-if="e.source.pages?.length"> · PDF文件页 {{e.source.pages.join('、')}}；与印本版次对应未核</span><span v-if="e.source.locator"> · {{e.source.locator}}</span>。</p>
    <details v-if="e.checks?.length"><summary>逐项位置与条文条件</summary><ul><li v-for="c in e.checks" :key="c.id">{{c.text}}</li></ul></details>
    <ZiweiSourceChecks :checks="e.sourceChecks"/><p v-if="e.unresolvedFacts" class="zca-note">本条引用中仍有明确待核的事实状态，不能以条目可读代替前提齐备。</p><p><strong>目前能读到：</strong>{{e.reading}}</p><p><strong>本条取舍：</strong>{{e.qualification}}</p>
    <ul v-if="e.pending.length"><li v-for="p in e.pending" :key="p.id+'|'+p.text">仍待核：{{p.text}}</li></ul><p v-if="e.missingRefs.length" class="zca-note">本条部分引用不足，已知事实单独保留；尚缺内容没有补成条件通过。</p>
   </details>
  </section>
  <section aria-label="本次论证的制约与相反依据"><h5>保留制约，检查概括是否过宽</h5><p>{{argument.restrictions.summary}}</p><ul><li v-for="f in argument.restrictions.facts" :key="f.id">{{f.text}}<ZiweiCitationLink :source="f.source"/></li></ul><p class="zca-note">{{argument.restrictions.boundary}}</p></section>
  <section aria-label="本次论证中尚未排除的结果"><h5>比较其他结果，说明区分缺口</h5><ul><li v-for="a in argument.alternatives" :key="a.label">{{a.label}}：尚未排除。</li></ul><p class="zca-note">这些结果由产品按现实完成方式梳理。现有条目未排除它们，也没有因此证明它们会发生。</p></section>
  <section aria-label="本次论证的候选范围"><h5>再查出生资料与口径敏感性</h5><p class="zca-note">{{argument.candidateNote}}</p></section>
  <section aria-label="本次论证的最终取舍"><h5>本次保留与暂缓</h5><p>{{argument.conclusion}}</p><ul v-if="argument.contextBlockers.length"><li v-for="b in argument.contextBlockers" :key="b">{{b}}</li></ul><p class="zca-note">{{argument.boundary}}</p></section>
 </details>
</template>
<style scoped>
.zca{min-width:0}.zca summary{font-size:14px;line-height:1.9;color:#d0b3da;min-height:44px;padding:9px 0;cursor:pointer;overflow-wrap:anywhere}.zca p,.zca li{font-size:14px;line-height:1.95;color:#c2a9cd;overflow-wrap:anywhere}.zca section{margin:18px 0;border-top:1px solid #ad8cbd30;padding-top:18px}.zca h6{font-size:14px;font-weight:500;color:#d8bfdf;margin:8px 0}.zca h5{font-size:16px;line-height:1.8;font-weight:500;color:#dfc18f;margin:0 0 12px}.zca section details{border-top:1px solid #ad8cbd25;margin-top:12px;padding-top:5px}.zca ul{padding-left:20px}.zca li{margin:12px 0}.zca li small{display:block;font-size:12px;color:#a88db5}.zca a{font-size:12px;margin-left:5px;color:#ceb0d8;text-decoration:underline;text-underline-offset:3px}.zca strong{font-weight:500;color:#d5bbdf}.zca .zca-note{font-size:13px;color:#a58bb2}
.zca-gaps button{font:inherit;font-size:13px;max-width:100%;min-height:44px;padding:8px 12px;color:#dec5e8;background:#302137;border:1px solid #b49cc83c;border-radius:4px;cursor:pointer}.zca-gaps button:focus-visible{outline:2px solid #d1acd4;outline-offset:2px}.zca details[tabindex]{scroll-margin-top:90px}.zca details[tabindex]:focus-visible{outline:2px solid #d1acd4;outline-offset:3px}
</style>
