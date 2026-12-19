<script setup>
const props=defineProps({match:Object,origins:Array});
const label=id=>props.origins.find(o=>o.id===id)?.labels.join('／')||id;
const edge=id=>props.match.edges.find(e=>e.id===id);
const route=id=>{const e=edge(id);return `${e.from}${e.stem}干 → ${e.star}化忌 → ${e.to}（${e.toBranch}）`;};
</script>
<template>
 <section class="zfo-sides" aria-label="对宫两侧的逐来源核对">
  <h6>逐来源看两侧，身份只保留一份</h6>
  <article v-for="r in match.condition.originArrivals" :key="r.originId">
   <h6>{{label(r.originId)}}</h6><p>原始关系：{{route(r.originId)}}。</p>
   <p v-if="r.left.length&&r.right.length">此原始来源先后到达两侧；不是两份新增来源。</p>
   <div v-for="(key,i) in ['left','right']" :key="key"><p>{{match.condition.sides[i].name}}（{{match.condition.sides[i].branch}}）侧：<template v-if="!r[key].length">本来源在已核路径中未到达此侧。</template></p>
    <details v-for="a in r[key]" :key="a.entryId"><summary>实际入边：{{route(a.entryId)}}</summary><p v-for="id in a.prefix" :key="id">{{route(id)}}。</p></details>
   </div>
  </article>
  <details><summary>两侧入边是否已经共路</summary>
   <p v-if="match.condition.independentPairs.length">以下不同来源在本次两侧到达之前尚未共用路段；不表示完整路径以后永不合流。</p>
   <p v-for="pair in match.condition.independentPairs" :key="pair.join(':')">{{pair.map(id=>'「'+label(id)+'」').join(' 与 ')}}。</p>
   <p v-if="!match.condition.independentPairs.length">本组没有列出尚未共路的不同来源入边；同源先后到达与已共路来源分别保留。</p>
   <p v-if="match.condition.sharedEdgeIds.length">两侧到达前缀共用以下实际边，每条仍是一份物理关系：</p>
   <p v-for="id in match.condition.sharedEdgeIds" :key="id">{{route(id)}}。</p>
   <p v-if="!match.condition.sharedEdgeIds.length">本组两侧到达前缀没有共用同一条边。</p>
  </details>
  <p class="zfo-boundary">这里只核对已纳入本次体用联系的两侧到达；未到达的一侧不补造入边。两侧合并后的运输方向、回溯取舍及事件仍需另核，不以来源数或路段数评分。</p>
 </section>
</template>
<style scoped>
.zfo-sides{margin:14px 0}.zfo-sides h6{font-size:14px;font-weight:400;line-height:1.9;color:#dec18e;margin:12px 0}.zfo-sides article{border-top:1px solid #ad8bb92b;padding:12px 0}.zfo-sides p{font-size:14px;line-height:2;color:#b7a2c6;overflow-wrap:anywhere}.zfo-sides summary{font-size:14px;line-height:1.9;min-height:44px;padding:10px 0;color:#d0b3dd;cursor:pointer;overflow-wrap:anywhere}.zfo-sides summary:focus-visible{outline:2px solid #dfbd8b;outline-offset:3px}.zfo-sides details{border-top:1px solid #ad8bb92b;padding:6px 0}.zfo-sides .zfo-boundary{font-size:12px;color:#a68cb2}
</style>
