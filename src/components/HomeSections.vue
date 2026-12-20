<script setup>
import { ArrowRight, ArrowUpRight, RotateCcw } from 'lucide-vue-next';
import InkText from './InkText.vue';
import ScrollCopy from './ScrollCopy.vue';
import FiveElementsFlow from './FiveElementsFlow.vue';
import LaterHeavenBagua from './LaterHeavenBagua.vue';
import ZiweiHomePortal from './ZiweiHomePortal.vue';
import {QIMEN_CAST_ENABLED} from '../availability.js';
const emit=defineEmits(['replay','library','qimen','ziwei']);
</script>

<template>
  <FiveElementsFlow/>
  <LaterHeavenBagua/>
  <section class="origin-qimen" aria-labelledby="qimen-home-title">
   <div class="qimen-art" aria-hidden="true"><div class="qimen-orbit orbit-one"></div><div class="qimen-orbit orbit-two"></div><div class="qimen-grid"><span v-for="v in ['巽','离','坤','震','中','兑','艮','坎','乾']" :key="v">{{ v }}</span></div><span class="qimen-axis axis-top">天</span><span class="qimen-axis axis-bottom">地</span></div>
   <ScrollCopy v-slot="{active}" class="qimen-home-copy"><span class="origin-eyebrow">BEYOND THE VISIBLE / 奇门遁甲</span><h2 id="qimen-home-title"><InkText text="观天地之变，\n察进退之机。" :active="active"/></h2><p>以九宫为地，以时间为序。<br>在天、地、人、神的交织中，认识另一种观察世界的方式。</p><button class="origin-explore" @click="emit('qimen')">探索奇门遁甲 <span><ArrowUpRight :size="16" /></span></button></ScrollCopy>
  </section>
  <section class="origin-question"><ScrollCopy v-slot="{active}"><span class="origin-eyebrow">从观天地，到观自己</span><h2><InkText text="此刻，你想问什么？" :active="active" /></h2><div class="origin-question-actions"><button class="origin-gold-button" @click="emit('qimen')">{{QIMEN_CAST_ENABLED?'奇门起局':'奇门研习'}} <ArrowUpRight :size="17" /></button><button class="origin-link" @click="emit('library')">先读一卦 <ArrowRight :size="16" /></button></div><button class="origin-replay" @click="emit('replay')"><RotateCcw :size="13" /> 再观一次天地初生</button></ScrollCopy></section>
  <ZiweiHomePortal @enter="emit('ziwei')"/>
</template>
