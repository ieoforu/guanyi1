<script setup>
import {ref,onMounted,onBeforeUnmount} from 'vue';
const props=defineProps({section:Object,active:Boolean});const emit=defineEmits(['heading','return-navigation']);const heading=ref(null);
onMounted(()=>emit('heading',{id:props.section.id,element:heading.value}));
onBeforeUnmount(()=>emit('heading',{id:props.section.id,element:null}));
</script>
<template><header class="ztrs"><h3 ref="heading" :data-reading-section="section.id" tabindex="-1">{{section.title}}</h3><button v-if="active" type="button" @click="$emit('return-navigation')">返回章节导航</button></header></template>
<style scoped>.ztrs{min-width:0;display:flex;flex-wrap:wrap;align-items:center;gap:10px 20px;padding:22px 0 12px;margin-top:16px;border-top:1px solid #ae8dbe30}.ztrs h3{font:400 23px/1.8 var(--serif);color:#e2c991;margin:0;overflow-wrap:anywhere;scroll-margin-top:90px}.ztrs h3:focus{outline:2px solid #dfbd8b;outline-offset:4px}.ztrs button{min-height:44px;max-width:100%;padding:8px 12px;font:inherit;font-size:13px;line-height:1.9;white-space:normal;overflow-wrap:anywhere;color:#dac1e3;background:#2c2034;border:1px solid #b49ac04a;border-radius:4px;cursor:pointer}.ztrs button:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}</style>
