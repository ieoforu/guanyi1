<script setup>
import {ENGINE_VERSION,PROFESSIONAL_VERSION} from '../ziweiProfessionalChart.js';
import locations from '../data/ziweiLocations.json';
import ZiweiMethodComparison from './ZiweiMethodComparison.vue';
import ZiweiMethodPeriodComparison from './ZiweiMethodPeriodComparison.vue';
import ZiweiTimeBasisComparison from './ZiweiTimeBasisComparison.vue';
import ZiweiLuMutagenReview from './ZiweiLuMutagenReview.vue';
import ZiweiLuBrightnessReview from './ZiweiLuBrightnessReview.vue';
import ZiweiLuGroundReview from './ZiweiLuGroundReview.vue';
defineProps({candidate:Object,packet:Object,interpretation:Object,topicId:String,date:String,timeIndex:Number});
defineEmits(['select-topic']);
</script>
<template><ZiweiMethodComparison :candidate="candidate"/><ZiweiMethodPeriodComparison :candidate="candidate" :date="date" :time-index="Number(timeIndex)"/><ZiweiTimeBasisComparison :interpretation="interpretation" :packet="packet" :topic-id="topicId" :date="date" :time-index="Number(timeIndex)" @select-topic="$emit('select-topic',$event)"/><ZiweiLuMutagenReview :candidate="candidate"/><ZiweiLuBrightnessReview :candidate="candidate"/><ZiweiLuGroundReview :candidate="candidate"/><p>四化表在戊、庚、壬干的化科星有已登记差异。需要比较时，可在上方“排盘口径”切换并重新排盘，生年、宫干与运限四化一起采用同一张表。</p><details><summary>本次采用的规则与来源</summary><dl class="zp-config"><div><dt>计算引擎</dt><dd>{{ENGINE_VERSION}} · {{PROFESSIONAL_VERSION}}</dd></div><div><dt>安星算法</dt><dd>{{candidate.options.config.algorithm}}</dd></div><div><dt>闰月</dt><dd>{{candidate.options.fixLeap?'十五日前后分月':'整月作同名月份'}}</dd></div><div><dt>本命年界</dt><dd>{{candidate.options.config.yearDivide==='normal'?'农历正月初一':'立春'}}</dd></div><div><dt>运限年月界</dt><dd>{{candidate.options.config.horoscopeDivide==='normal'?'农历年月':'立春与节气月'}}</dd></div><div><dt>四化表</dt><dd>{{packet.input.transformationTable==='transcription'?'王氏补注采用表（指定扫描页）':'iztro 通行表（与陆氏正文表相同）'}}</dd></div></dl><p><a href="https://docs.iztro.com/posts/config-n-plugin" target="_blank" rel="noopener noreferrer">安星与口径配置说明</a> · <a href="https://docs.iztro.com/posts/horoscope" target="_blank" rel="noopener noreferrer">运限计算说明</a> · <a href="https://gml.noaa.gov/grad/solcalc/calcdetails.html" target="_blank" rel="noopener noreferrer">太阳时计算依据</a> · <a :href="locations.source" target="_blank" rel="noopener noreferrer">地区代表坐标</a></p><p>中州选项指该计算库的中州安星算法。宫干飞化展示计算关系，尚不等于已实现梁若瑜等作者完整的事件推断体系。</p></details></template>

<style scoped>
p,li{font-size:15px;line-height:2.05;color:#baa8c6;max-width:1000px;overflow-wrap:anywhere}h4{font-size:18px;font-weight:500;color:#dfc18f;line-height:1.9}details{border-top:1px solid #a689b52b;padding-top:8px;margin-top:22px;min-width:0}summary{min-height:44px;padding:10px 0;font-size:15px;line-height:1.9;color:#ccb0d5;cursor:pointer;overflow-wrap:anywhere}summary:focus-visible,button:focus-visible{outline:2px solid #deb98b;outline-offset:3px}a{color:#d3b3df;text-decoration:underline;text-underline-offset:3px}.zp-note{font-size:13px}.zp-lead{font-size:17px;color:#dbc9e4}.zp-message{padding:24px;border-left:2px solid #d6b386;background:#251b2133;margin-top:24px}.zp-config>div{display:grid;grid-template-columns:150px 1fr;font-size:14px;margin:12px 0;line-height:1.9}.zp-config dt{color:#a58cb4}.zp-config dd{margin:0;color:#d1bcdf;overflow-wrap:anywhere}@media(max-width:600px){.zp-config>div{grid-template-columns:1fr;gap:3px}}
</style>
