<script setup>
import {computed} from 'vue';
import ZiweiDocumentIdentityReview from './ZiweiDocumentIdentityReview.vue';
const props=defineProps({method:{type:Object,required:true}});
defineEmits(['locate']);
const roleLabel=roles=>roles.includes('finding')?(roles.includes('evidence')?'条目与依据出处':'条目出处'):'依据出处';
// One button per reading, while retaining all evidence references in the model.
const uses=citation=>{
 const rows=new Map();
 for(const use of citation.uses){
  if(!rows.has(use.findingId))rows.set(use.findingId,{...use,roles:[],ambiguous:false});
  const row=rows.get(use.findingId);if(!row.roles.includes(use.via))row.roles.push(use.via);row.ambiguous||=use.ambiguous;
 }
 return [...rows.values()];
};
const missing=computed(()=>props.method.missingSources||[]);
</script>
<template>
 <details v-if="method.sources?.length" class="zms" aria-label="本次实际引用的资料">
  <summary>本次实际引用的资料</summary>
  <p>{{method.sourceInventoryNote}}</p>
  <p class="zms-note">展开条目定位，可查看这段出处用于哪些阅读，并返回对应阅读核对条件。用于阅读不代表专属事件规则已经齐备。</p>
  <ul class="zms-documents">
   <li v-for="document in method.sources" :key="document.id">
    <a v-if="document.safeUrl" :href="document.safeUrl" target="_blank" rel="noopener noreferrer">{{document.title}}</a><span v-else>{{document.title}}</span>
    <small>{{roleLabel(document.roles)}} · {{document.identityNote}}</small>
    <small v-if="document.sha256">已登记 SHA-256：{{document.sha256}}</small>
    <small v-if="document.version">已登记版本：{{document.version}}</small>
    <ul v-if="document.issues.length"><li v-for="issue in document.issues" :key="issue">{{issue}}</li></ul>
    <ZiweiDocumentIdentityReview :source="document"/>
    <details><summary>本资料的条目与定位</summary><ul class="zms-citations">
     <li v-for="(citation,index) in document.citations" :key="index">
      {{citation.title}}<span v-if="citation.locator"> · {{citation.locator}}</span><span v-if="citation.pages.length"> · PDF 文件页 {{citation.pages.join('、')}}</span>
      <small v-if="citation.identity">{{citation.identity}}</small>
      <ul class="zms-uses" aria-label="这段出处用于哪些阅读"><li v-for="use in uses(citation)" :key="use.findingId">
       <button type="button" :data-finding-id="use.findingId" @click="$emit('locate',{findingId:use.findingId,returnElement:$event.currentTarget})">查看阅读：{{use.title}}</button>
       <small>{{roleLabel(use.roles)}}<span v-if="use.productOrganization"> · 观易衔接整理，非作者规则</span><span v-if="use.status!=='ready'"> · {{use.status==='not-started'?'尚未进入':'条件待核'}}</span><span v-if="use.ambiguous"> · 依据标识重复，来源对应待核</span></small>
      </li></ul>
     </li>
    </ul></details>
   </li>
  </ul>
 </details>
 <p v-for="(row,index) in missing" :key="index" class="zms-missing">{{row.title||'引用条目'}}：{{row.reason}}</p>
</template>
<style scoped>
.zms{min-width:0;overflow-wrap:anywhere}.zms summary{font-size:14px;line-height:1.9;color:#d1b4dc;cursor:pointer;min-height:44px;padding:9px 0}.zms p,.zms-missing{font-size:14px;line-height:1.9;color:#bda5c9;overflow-wrap:anywhere}.zms .zms-note{font-size:13px;color:#a48bad}.zms ul{padding-left:18px;min-width:0}.zms li{font-size:14px;line-height:1.9;color:#bda5c9;margin:15px 0;min-width:0;overflow-wrap:anywhere}.zms a{font-size:13px;color:#cdb0d8;text-decoration:underline;text-underline-offset:3px}.zms small{display:block;font-size:12px;line-height:1.8;color:#a48bad;margin-top:5px;overflow-wrap:anywhere}.zms .zms-uses{list-style:none;padding-left:0;border-left:1px solid #b699c42e;margin-top:12px}.zms-uses li{padding-left:10px;margin:10px 0}.zms button{display:block;max-width:100%;background:#b49bc311;border:1px solid #b699c43d;border-radius:4px;color:#dfc6e7;font:inherit;font-size:13px;line-height:1.8;text-align:left;min-height:44px;padding:7px 10px;overflow-wrap:anywhere;cursor:pointer}.zms button:focus-visible{outline:2px solid #deb98b;outline-offset:3px}@media(max-width:600px){.zms .zms-documents{padding-left:14px}.zms .zms-citations{padding-left:12px}}
.zms button{scroll-margin-top:90px}
</style>
