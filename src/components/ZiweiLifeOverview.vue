<script setup>
import {computed} from 'vue';
import {buildZiweiLifeReading} from '../ziweiLifeReading.js';
const props = defineProps({chart:Object});
defineEmits(['read-palace']);
const areas = computed(()=>buildZiweiLifeReading(props.chart));
</script>

<template>
  <section class="zlife" aria-label="本命盘解读">
    <header><h3>本命盘解读</h3><p>按当前候选盘的星曜、宫位和生年四化读一生主题。日常情境用来理解盘面象意。</p></header>
    <div class="zlife-grid">
      <article v-for="area in areas" :key="area.title">
        <h4>{{area.title}}</h4>
        <p class="zlife-fact">{{area.headline}}</p>
        <p>{{area.intro}}</p>
        <p v-if="area.example">{{area.example}}</p>
        <p v-for="change in area.changes" :key="change">{{change}}</p>
        <p v-for="tension in area.tensions" :key="tension">{{tension}}</p>
        <p v-if="area.limit" class="zlife-note">{{area.limit}}</p>
        <details><summary>一起看的宫位</summary><ul><li v-for="palace in area.related" :key="palace">{{palace}}</li></ul></details>
        <button type="button" @click="$emit('read-palace',area.branchIndex)">细读本宫 <span aria-hidden="true">↗</span></button>
      </article>
    </div>
  </section>
</template>

<style scoped>
.zlife{margin:25px 0 0}.zlife header{margin-bottom:20px}.zlife h3{font-size:clamp(24px,4vw,34px);color:#ecd6a8;margin:0}.zlife h4{color:#ede0ee;margin:0;font-size:19px}.zlife-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:14px}.zlife article{min-width:0;padding:21px;border:1px solid #6d516a;border-radius:13px;background:linear-gradient(145deg,#251b2b,#17121d);overflow-wrap:anywhere}.zlife p,.zlife li{font-size:14px;line-height:1.9;color:#dccce0}.zlife .zlife-fact{color:#e1bd87}.zlife .zlife-note{color:#cab5ce;font-size:13px}.zlife ul{padding-left:21px;margin:0 0 10px}.zlife summary,.zlife button{min-height:44px;color:#e4cb9f;padding:8px 0;cursor:pointer}.zlife button{border:0;border-bottom:1px solid #ad8a62;background:none}.zlife :is(summary,button):focus-visible{outline:2px solid #edc994;outline-offset:2px}
</style>
