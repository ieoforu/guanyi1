<script setup>
import {computed} from 'vue';
import {reviewFeixingConditionalContact,conditionalContactText} from '../ziweiFeixingConditionalContact.js';
const props=defineProps({graph:Object,roles:Object});
const report=computed(()=>reviewFeixingConditionalContact(props.graph,props.roles));
const route=e=>`${e.from}${e.stem}干 → ${e.star}化忌 → ${e.to}（${e.toBranch}）`;
const state=s=>({met:'实际路段有位置联系',held:'完整范围待核','shared-only':'共用路段另列','not-seen':'本范围未列出归属位置'}[s]||'待核对');
</script>
<template>
 <details class="zfc-contact" aria-label="继续条件下的体用归属核对"><summary>先停在条件允许处，再查体用归属</summary><p>{{report.reason}}</p><template v-if="report.status!=='held'"><details><summary>体宫{{report.body.name}}本次采用哪些路段</summary><p v-for="e in report.bodyPath.edges" :key="e.id">{{route(e)}}<template v-if="e.self"> · 自化只列停止出口</template>。</p><p>{{report.bodyPath.reason}}</p><p v-if="report.bodyPath.unadopted.length">体宫图上另有后段，未通过本次继续条件，不用于下列联系。</p></details><details v-for="row in report.rows" :key="row.index"><summary>用宫{{row.name}} · {{state(row.state)}}</summary><p>{{row.reason}}</p><p v-for="c in row.matches" :key="c.id">{{conditionalContactText(c)}}</p><details><summary>本起点实际路段与停止位置</summary><p v-for="e in row.path.edges" :key="e.id">{{route(e)}}<template v-if="e.self"> · 自化只列停止出口</template>。</p><p>{{row.path.reason}}</p></details><details v-if="row.sharedEdges.length"><summary>体用共用的同一物理关系</summary><p v-for="e in row.sharedEdges" :key="e.id">{{route(e)}}；同一条关系不新增来源。</p></details><details v-if="row.unadoptedMatches.length||row.path.unadopted.length"><summary>为什么图上后段没有参与归属</summary><p>以下是未采用的图上关系或位置，不补回本次路径；若体宫路径本身也已停止，同样不借其后段形成体用联系。</p><p v-for="e in row.path.unadopted" :key="e.id">未采用关系：{{route(e)}}。</p><p v-for="c in row.unadoptedMatches" :key="c.id">未采用后段的位置：{{conditionalContactText(c,false)}}</p></details></details></template><p class="zfc-note">{{report.boundary}}</p><p v-for="s in report.sources" :key="s.title" class="zfc-note">依据：<a :href="s.url" target="_blank" rel="noopener noreferrer">{{s.title}}</a> · {{s.locator}}。{{s.identity}}</p></details>
</template>
<style scoped>
.zfc-contact{border-top:1px solid #ad8bb935;padding:8px 0;margin-top:22px}.zfc-contact summary{min-height:44px;padding:10px 0;color:#d0b3dd;font-size:15px;line-height:1.9;cursor:pointer;overflow-wrap:anywhere}.zfc-contact p{font-size:14px;line-height:2;color:#b7a2c6;overflow-wrap:anywhere}.zfc-contact details{border-top:1px solid #ac89b82b;padding:7px 0;margin-top:14px}.zfc-contact .zfc-note{font-size:12px;color:#a68cb2}.zfc-contact a{color:#d0b3dd;text-decoration:underline;text-underline-offset:3px}.zfc-contact summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}
</style>
