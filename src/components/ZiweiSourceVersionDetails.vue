<script setup>
import ZiweiDocumentIdentityReview from './ZiweiDocumentIdentityReview.vue';
defineProps({source:Object});
</script>
<template><details v-if="source&&(source.sha256!==undefined||source.version!==undefined)" class="zsv"><summary>核对本条引用的文件与版本</summary><p v-if="source.sha256!==undefined">文件 SHA-256：{{source.sha256}}</p><p v-if="source.version!==undefined">已登记版本：{{source.version}}</p><p>标识只用于区分当前引用的文件或已登记版本，不确认未核定的印本版次，也不证明定位或事件判法正确。</p><ZiweiDocumentIdentityReview :source="source"/></details><ZiweiDocumentIdentityReview v-else :source="source"/></template>
<style scoped>.zsv{min-width:0;border-top:1px solid #ad8cbd25;padding-top:6px;margin-top:10px}.zsv summary{min-height:44px;padding:9px 0;font-size:14px;line-height:1.9;color:#d0b3da;cursor:pointer;overflow-wrap:anywhere}.zsv p{font-size:13px;line-height:1.95;color:#bda5c9;overflow-wrap:anywhere}</style>
