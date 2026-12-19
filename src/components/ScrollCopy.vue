<script setup>
import {ref,onMounted,onUnmounted} from 'vue';
import {ScrollTrigger} from 'gsap/ScrollTrigger';
const root=ref(null),active=ref(false),opacity=ref(0);let trigger;
const smooth=(a,b,p)=>{const u=Math.max(0,Math.min(1,(p-a)/(b-a)));return u*u*(3-2*u);};
onMounted(()=>{trigger=ScrollTrigger.create({trigger:root.value,start:'top bottom',end:'bottom top',onUpdate:self=>{active.value=self.progress>.13&&self.progress<.94;opacity.value=smooth(.08,.29,self.progress)*(1-smooth(.7,.97,self.progress));}});});
onUnmounted(()=>trigger?.kill());
</script>
<template><div ref="root" :style="{opacity}"><slot :active="active"/></div></template>
