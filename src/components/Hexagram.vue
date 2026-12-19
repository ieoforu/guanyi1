<script setup>
defineProps({bits:{type:Array,required:true},moving:{type:Array,default:()=>[]},size:{type:String,default:'normal'}});
</script>
<template><div class="hexagram" :class="size" role="img" :aria-label="'卦画，自下而上：'+bits.map(b=>b?'阳':'阴').join('、')"><div v-for="i in [5,4,3,2,1,0]" :key="i" class="hex-line" :class="{yin:!bits[i],changing:moving.includes(i)}"><i></i><i v-if="!bits[i]"></i><b v-if="moving.includes(i)">{{bits[i]?'○':'×'}}</b></div></div></template>
