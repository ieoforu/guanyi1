<script setup>
import {computed} from 'vue';
import {ziweiSourceSafeUrl} from '../ziweiSourceIdentity.js';
const props=defineProps({source:Object});
const url=computed(()=>ziweiSourceSafeUrl(props.source));
const title=computed(()=>typeof props.source?.title==='string'&&props.source.title.trim()?props.source.title:'出处待核');
</script>
<template><a v-if="url" :href="url" target="_blank" rel="noopener noreferrer">{{title}}</a><span v-else>{{title}}（链接待核）</span></template>
<style scoped>a{font-size:13px;color:#ceb0d8;text-decoration:underline;text-underline-offset:3px}span{font-size:13px;color:#bda5c9;overflow-wrap:anywhere}</style>
