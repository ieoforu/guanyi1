<script setup>
import {computed} from 'vue';
const props=defineProps({methods:{type:Array,default:()=>[]},reviews:{type:Array,default:()=>[]}});
defineEmits(['locate-method']);
const statusLabel=status=>({'not-covered':'本题尚未接入','partial':'部分条件待核','shared-only':'仅通用关系可核对','limited-ready':'有限条件可核对'}[status]||'视图状态待核');
const rows=computed(()=>props.methods.map(method=>{
 const reviews=props.reviews.filter(r=>(method.findingIds||[]).includes(r.findingId));
 return {id:method.id,title:method.title,status:statusLabel(method.status),
  coverage:!['not-covered','partial','shared-only','limited-ready'].includes(method.status)?'当前条目覆盖范围待核。':method.status==='not-covered'?'本主题尚无本视图条目。':method.onlyCommon?(method.sourceFindingIds?.length?'目前仅通用位置关系；本主题专属组合取舍与事件规则待核。':'目前仅观易衔接整理，尚无本资料独立条目。'):'本主题已接入有限条目，完整取舍与事件规则仍须另核。',
  flags:[...(reviews.some(r=>r.referenceState==='held')?['部分引用或事实待核']:[]),...(reviews.some(r=>r.premiseState==='held')?['必要前提仍待核']:[]),...(reviews.some(r=>r.readingStatus==='not-started')?['尚未进入的层次另列']:[])],
  limitation:method.limitations?.[0]||'当前覆盖范围与限制须在视图内逐项核对。'};
}));
</script>
<template>
 <nav v-if="rows.length" class="zmo" aria-label="本题资料覆盖">
  <h4>本题资料覆盖</h4><p class="zmo-note">各视图分别核对当前候选与浏览日期；可核对已列条件，不表示作者体系或事件规则已齐备。实际文件与章节在各视图内分别列出。</p>
  <ul><li v-for="row in rows" :key="row.id" :aria-label="row.title+'的覆盖范围'"><h5>{{row.title}}</h5><p class="zmo-status">视图状态：{{row.status}}</p><p>{{row.coverage}}</p><p v-for="flag in row.flags" :key="flag" class="zmo-flag">{{flag}}</p><p class="zmo-note">{{row.limitation}}</p><button type="button" :data-method-id="row.id" :aria-label="'查看'+row.title+'的阅读与限制'" @click="$emit('locate-method',{id:row.id,returnElement:$event.currentTarget})">查看本视图的阅读与限制</button></li></ul>
  <p class="zmo-note">逐条引用和必要前提在阅读中分别核对；软件年月层次与文献规则各自保留。</p>
 </nav>
</template>
<style scoped>
.zmo{min-width:0;margin:24px 0;border-block:1px solid #b699c42e;padding:20px 0}.zmo h4{font-size:17px;line-height:1.8;font-weight:500;color:#dfc28e;margin:0 0 12px}.zmo ul{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;list-style:none;padding:0;margin:18px 0}.zmo li{min-width:0;padding:18px;border:1px solid #b699c42e;border-radius:5px}.zmo h5{font-size:15px;line-height:1.9;font-weight:500;color:#dec6e7;margin:0 0 12px;overflow-wrap:anywhere}.zmo p{font-size:14px;line-height:1.95;color:#bea6cc;overflow-wrap:anywhere;margin:10px 0}.zmo .zmo-note{font-size:13px;color:#a78bb5}.zmo .zmo-status,.zmo .zmo-flag{font-size:13px;color:#d0b3be}.zmo button{min-height:44px;max-width:100%;padding:8px 12px;color:#dec5e7;background:#2d2035;border:1px solid #b699c43d;border-radius:4px;font:inherit;font-size:14px;line-height:1.9;overflow-wrap:anywhere;cursor:pointer}.zmo button:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}@media(max-width:600px){.zmo ul{grid-template-columns:1fr}.zmo li{padding:16px}}
.zmo button{scroll-margin-top:90px}
</style>
