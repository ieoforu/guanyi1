import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';import {createRequire} from 'node:module';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {ZIWEI_STAR_LABEL_SOURCE,ZIWEI_STAR_LABEL_FILES,ZIWEI_STAR_LABEL_PAIRS} from '../src/data/ziweiStarLabelAliases.js';import {matchesZiweiStarLabel} from '../src/ziweiStarLabelMatch.js';import {buildProfessionalChart,professionalPeriods} from '../src/ziweiProfessional.js';import {buildZiweiStarLookup,filterZiweiStarLookup,resolveZiweiStarLookupSelection} from '../src/ziweiStarLookup.js';import {professionalLifecycle,setProfessionalInput} from './ziwei-professional-lifecycle-fixture.mjs';
const require=createRequire(import.meta.url),input={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'},make=()=>buildProfessionalChart(input).candidates[0];
let server,Component;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiStarLookup.vue')).default;});after(async()=>{await server?.close();});
test('简繁配对逐项对应固定本地包的同键标签，版本、内容哈希与MIT许可可复查',()=>{
 const pkg=require('iztro/package.json'),cn=require('iztro/lib/i18n/locales/zh-CN/star.js').default,tw=require('iztro/lib/i18n/locales/zh-TW/star.js').default;assert.equal(pkg.version,ZIWEI_STAR_LABEL_SOURCE.version);assert.equal(Object.keys(cn).length,ZIWEI_STAR_LABEL_SOURCE.keyCount);assert.equal(ZIWEI_STAR_LABEL_PAIRS.length,ZIWEI_STAR_LABEL_SOURCE.pairedDifferences);assert.deepEqual(ZIWEI_STAR_LABEL_PAIRS,Object.keys(cn).filter(k=>cn[k]!==tw[k]).map(k=>[k,cn[k],tw[k]]));
 for(const file of ZIWEI_STAR_LABEL_FILES)assert.equal(createHash('sha256').update(readFileSync(require.resolve('iztro/'+file.path))).digest('hex'),file.sha256);const source=readFileSync(new URL('../src/data/ziweiStarLabelAliases.js',import.meta.url),'utf8');assert.ok(source.includes(readFileSync(require.resolve('iztro/LICENSE'),'utf8').trim()));
});
test('全部同键简繁名双向匹配，仍是文字片段查找，不展开成作者组合名或其他语种别名',()=>{
 for(const [,cn,tw] of ZIWEI_STAR_LABEL_PAIRS){assert.equal(matchesZiweiStarLabel(cn,tw),true,cn);assert.equal(matchesZiweiStarLabel(tw,cn),true,tw);}assert.equal(matchesZiweiStarLabel('铃星','鈴'),true);assert.equal(matchesZiweiStarLabel('鈴星','铃'),true);assert.equal(matchesZiweiStarLabel('未知清单名','未知'),true);assert.equal(matchesZiweiStarLabel('贪狼','火贪'),false);assert.equal(matchesZiweiStarLabel('劫杀','Kiếp Sát(劫殺)'),false);assert.equal(matchesZiweiStarLabel('紫微',''),false);
});
test('繁体全名与部分字返回原有相同记录及身份，覆盖主辅星和十二神且不改名或条数',()=>{
 const m=buildZiweiStarLookup(make()),before=JSON.stringify(m);for(const [cn,tw] of [['铃星','鈴星'],['贪狼','貪狼'],['禄存','祿存'],['冠带','冠帶'],['青龙','青龍'],['龙','龍']]){const a=filterZiweiStarLookup(m,cn),b=filterZiweiStarLookup(m,tw);assert.ok(a.length,cn);assert.deepEqual(b.map(r=>r.id),a.map(r=>r.id),tw);assert.ok(b.every(r=>m.rows.includes(r)));}assert.equal(JSON.stringify(m),before);assert.equal(m.rows.length,116);
});
test('不同软件键的近似名字不被繁简配对混同，劫杀/劫煞与飞廉/蜚廉各自保留',()=>{
 for(const [name,query] of [['劫煞','劫殺'],['蜚廉','飛廉'],['官符','官府'],['天月','天鉞']])assert.equal(matchesZiweiStarLabel(name,query),false,name);assert.equal(matchesZiweiStarLabel('飞廉','飛廉'),true);assert.equal(matchesZiweiStarLabel('劫杀','劫殺'),true);
 const m=buildZiweiStarLookup(make());assert.deepEqual(filterZiweiStarLookup(m,'飛廉').map(r=>r.name),['飞廉']);assert.ok(filterZiweiStarLookup(m,'蜚廉').every(r=>r.name==='蜚廉'));assert.deepEqual(filterZiweiStarLookup(m,'流祿'),[]);
});
test('名称能匹配不等于原位已核，繁体命中的坏原位仍待核且不可跳转',()=>{
 const c=make(),s=c.chart.palaces.flatMap(p=>p.supportStars).find(s=>s.name==='铃星');s.branchIndex=-1;const m=buildZiweiStarLookup(c),rows=filterZiweiStarLookup(m,'鈴星');assert.equal(rows.length,1);assert.equal(rows[0].status,'held');assert.equal(resolveZiweiStarLookupSelection(c,m,rows[0]),null);
});
test('查找不改全局语言或后续排盘与运限，所有查找状态只引用已有清单',()=>{
 const i18n=require('iztro/lib/i18n/index.js'),beforeLanguage=i18n.getGlobalLanguage(),a=make(),before=JSON.stringify([a.chart,a.options,professionalPeriods(a,'2028-06-15')]),m=buildZiweiStarLookup(a);for(const [,cn,tw] of ZIWEI_STAR_LABEL_PAIRS){filterZiweiStarLookup(m,cn);filterZiweiStarLookup(m,tw);}assert.equal(i18n.getGlobalLanguage(),beforeLanguage);const b=make();assert.equal(JSON.stringify([b.chart,b.options,professionalPeriods(b,'2028-06-15')]),before);
});
test('真实主界面接收繁体匹配的原记录完成定位，保留问题原文和原始清单名',async()=>{
 const {state:s,unmount}=professionalLifecycle();try{await setProfessionalInput(s);s.question.value='想核对鈴星的原位';const row=filterZiweiStarLookup(s.starLookup.value,'鈴星')[0];assert.equal(row.name,'铃星');await s.selectStar(row);assert.equal(s.selectedBranch.value,row.branchIndex);assert.equal(s.question.value,'想核对鈴星的原位');assert.ok(s.selected.value.supportStars.some(x=>x.name==='铃星'));}finally{unmount();}
});
test('真实查星模板接受繁体输入但显示本次原名与对应宫位，并说明软件名录范围',async()=>{
 const model=buildZiweiStarLookup(make()),App={...Component,setup(props,context){const s=Component.setup(props,context);s.query.value='鈴星';return s;}},$=load(await renderToString(createSSRApp(App,{model})));assert.equal($('.zsl li').length,1);assert.equal($('.zsl li strong').text(),'铃星');assert.equal($('.zsl input').attr('value'),'鈴星');assert.match($('.zsl').text(),/支持软件名录中的简繁星名/);assert.equal($('.zsl li button[disabled]').length,0);
});
