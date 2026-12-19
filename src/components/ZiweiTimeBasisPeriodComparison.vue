<script setup>
import ZiweiPeriodComparisonControls from './ZiweiPeriodComparisonControls.vue';
defineProps({packet:Object,interpretation:Object,topicId:String,date:String,timeIndex:Number});
</script>
<template><ZiweiPeriodComparisonControls :packet="packet" :interpretation="interpretation" :topic-id="topicId" :date="date" :time-index="timeIndex" mode="time-basis"/></template>
