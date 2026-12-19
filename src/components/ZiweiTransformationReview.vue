<script setup>
defineProps({review:{type:Object,required:true},branchIndex:Number});
</script>
<template>
  <section class="z-transform-review" aria-labelledby="z-transform-title">
    <h4 id="z-transform-title">生年四化 · 资料对照</h4>
    <p>当前候选采用{{review.yearStem}}年干。四化是附在星曜上的标记；这里分别展示两份资料，不把它们合成一张盘。</p>
    <p v-if="review.status==='held'" role="status">{{review.reason}}</p>
    <template v-else>
      <div v-for="row in review.rows" :key="row.name" class="z-transform-row"><header><b>{{row.label}}</b><span>{{row.meaning}}</span><small :class="{'has-difference':!row.agrees}">{{row.agrees?'两表相同':'资料有分歧'}}</small></header><dl><div :class="{'is-current':row.reproduction.branchIndex===branchIndex}"><dt>所用重排本</dt><dd>{{row.reproduction.name}} · {{row.reproduction.palace}}<small>{{row.reproduction.branch}}位{{row.reproduction.branchIndex===branchIndex?' · 当前宫位':''}}</small></dd></div><div :class="{'is-current':row.software.branchIndex===branchIndex}"><dt>软件默认表</dt><dd>{{row.software.name}} · {{row.software.palace}}<small>{{row.software.branch}}位{{row.software.branchIndex===branchIndex?' · 当前宫位':''}}</small></dd></div></dl></div>
      <p class="z-transform-note">四化名称是传统象意。化权不直接等于晋升，化忌也不直接等于坏事；这里没有据此生成个人结论。</p>
    </template>
    <p class="z-transform-note">{{review.scope}}</p><p class="z-transform-source">依据：{{review.sources.reproduction.title}}，{{review.sources.reproduction.locator}} 对照 {{review.sources.software.title}}，{{review.sources.software.locator}}</p>
  </section>
</template>
<style scoped>
.z-transform-review{margin-top:25px;border-top:1px solid #b18abc2a;padding-top:20px}.z-transform-review h4{font:400 17px var(--serif);color:#c9b2d3;margin:0 0 15px}.z-transform-review>p{font-size:12px;line-height:1.9;color:#a28eae}.z-transform-row{padding:15px 0;border-bottom:1px solid #a582af1c}.z-transform-row header{display:flex;align-items:center;gap:12px;font-size:11px}.z-transform-row b{color:#d5b992;font-weight:400;font-size:14px}.z-transform-row header>span{color:#a993b5}.z-transform-row header>small{margin-left:auto;color:#8b8096;font-size:10px}.z-transform-row .has-difference{color:#d8b17f}.z-transform-row dl{margin:14px 0 0;display:grid;grid-template-columns:1fr 1fr;gap:13px}.z-transform-row dl>div{padding:11px 12px;border:1px solid #9f81ac20;border-radius:5px;background:#1b142180}.z-transform-row dl>div.is-current{border-color:#b99a6c66}.z-transform-row dt{font-size:10px;color:#8e7b9a}.z-transform-row dd{font-size:13px;color:#cab4d3;margin:7px 0 0}.z-transform-row dd small{display:block;font-size:10px;color:#a28caa;margin-top:4px}.z-transform-review .z-transform-note,.z-transform-review .z-transform-source{font-size:11px;color:#8c7797}@media(max-width:480px){.z-transform-row dl{gap:8px}.z-transform-row dl>div{padding:10px 8px}.z-transform-row dd{font-size:12px}.z-transform-row header{gap:8px}.z-transform-row header>span{font-size:10px}}
</style>
