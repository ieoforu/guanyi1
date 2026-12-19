<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
const props = defineProps({ text: {type:String,default:''}, speed: { type: Number, default: 95 }, delay: {type:Number,default:0}, replay:Boolean, active:{type:Boolean,default:undefined} });
const emit = defineEmits(['complete']);
const root = ref(null), shown = ref(''), done = ref(false);
const fullText = computed(() => props.text.replace(/\\n/g, '\n'));
let observer, timer, running=false, mounted=false;
function reset(){clearTimeout(timer);running=false;shown.value='';done.value=false;}
function reveal(){
    if(running||done.value)return;
    running=true;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { shown.value = fullText.value; done.value = true; emit('complete'); return; }
    const chars = Array.from(fullText.value); let i = 0;
    const step = () => {
      shown.value = chars.slice(0, ++i).join('');
      if (i < chars.length) timer = setTimeout(step, /[，。；]/.test(chars[i - 1]) ? props.speed * 3 : props.speed);
      else { done.value = true; emit('complete'); }
    };
    timer = setTimeout(step, props.delay);
}
watch(()=>props.active,value=>{if(!mounted||value===undefined)return;value?reveal():reset();});
onMounted(() => {
  mounted=true;
  if(props.active!==undefined){if(props.active)reveal();return;}
  observer = new IntersectionObserver(entries => { const inside=entries.some(e => e.isIntersecting);if(inside){reveal();if(!props.replay)observer.disconnect();}else if(props.replay)reset(); }, { threshold: .35 });
  observer.observe(root.value);
});
onUnmounted(() => { observer?.disconnect(); clearTimeout(timer); });
</script>
<template><span ref="root" class="ink-text" :aria-label="fullText"><span class="ink-reserve" aria-hidden="true">{{ fullText }}</span><span class="ink-written" aria-hidden="true">{{ shown }}<i v-if="!done" class="ink-caret"></i></span></span></template>
<style scoped>
.ink-text{display:inline-grid;position:relative;white-space:pre-line}.ink-reserve,.ink-written{grid-area:1/1}.ink-reserve{visibility:hidden}.ink-caret{display:inline-block;width:1px;height:.85em;background:#c7a775;margin-left:.15em;animation:inkBlink 1s infinite}@keyframes inkBlink{50%{opacity:0}}@media(prefers-reduced-motion:reduce){.ink-caret{display:none}}
</style>
