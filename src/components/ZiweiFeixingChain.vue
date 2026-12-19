<script setup>
import {computed} from 'vue';
import {reviewFeixingChainRelations} from '../ziweiFeixingChainRelations.js';
const props=defineProps({graph:Object,branchIndex:Number});
const report=computed(()=>reviewFeixingChainRelations(props.graph,props.branchIndex));
</script>
<template>
 <details class="zf-chain" aria-label="两段转忌的四种关系核对"><summary>两段转忌，分成四种关系视角</summary><p v-if="report.status==='held'" role="status">{{report.reason}}</p><template v-else><p>当前起点：{{report.start.name}}。以下把连续两条宫干边分别列为直接关系与经由联系。</p><details v-for="p in report.pairs" :key="p.id"><summary>第{{p.step}}段 · {{p.a.name}} → {{p.b.name}} → {{p.c.name}}</summary><article v-for="v in p.views" :key="v.id"><h5>{{v.title}} · {{v.basisType==='direct'?'原始宫干边':'两边推得的关系'}}</h5><p>{{v.text}}</p><p v-if="v.caveat" class="zf-chain-note">{{v.caveat}}</p></article><p v-if="p.returnsToStart" class="zf-chain-note">此两段返回起点，仍是已列宫干路径；不将它称作作者的串连回溯。</p></details><p v-if="report.terminal" role="status">{{report.terminal.text}}</p><p>{{report.stopReason}}</p></template><p class="zf-chain-note">{{report.boundary}}</p><p class="zf-chain-note">依据：<a :href="report.source.url" target="_blank" rel="noopener noreferrer">{{report.source.title}}</a> · {{report.source.locator}}。{{report.source.identity}}</p></details>
</template>
<style scoped>
.zf-chain{border-top:1px solid #ad8bb935;padding:8px 0;margin-top:22px}.zf-chain summary{min-height:44px;padding:10px 0;color:#d0b3dd;font-size:15px;line-height:1.9;cursor:pointer;overflow-wrap:anywhere}.zf-chain summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.zf-chain p{font-size:14px;line-height:2;color:#b7a2c6;overflow-wrap:anywhere}.zf-chain h5{font-weight:400;font-size:14px;line-height:1.9;color:#dfc08d;margin:15px 0 8px}.zf-chain article,.zf-chain details{border-top:1px solid #ac89b82b;padding:7px 0;margin-top:14px}.zf-chain .zf-chain-note{font-size:12px;color:#a68cb2}.zf-chain a{color:#d0b3dd;text-decoration:underline;text-underline-offset:3px}
</style>
