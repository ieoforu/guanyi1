import test,{before,after} from 'node:test';import assert from 'node:assert/strict';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp,markRaw} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import {compareZiweiTimeBases} from '../src/ziweiTimeBasisComparison.js';
let server,Pair,Main,Bases,Navigation;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Pair=(await server.ssrLoadModule('/src/components/ZiweiNatalPairComparison.vue')).default;Main=(await server.ssrLoadModule('/src/components/ZiweiProfessional.vue')).default;Bases=(await server.ssrLoadModule('/src/components/ZiweiTimeBasisComparison.vue')).default;Navigation=await server.ssrLoadModule('/src/ziweiNatalPairNavigation.js');});after(async()=>{await server?.close();});
const input={date:'2000-01-01',time:'10:59',rangeEnd:'2000-01-01T13:01',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const packet=extra=>buildProfessionalChart({...input,...extra});
async function render(p,{open=true,left=0,right=1,filter='all',allowOpen=false,alignment='branch'}={}){const App={...Pair,setup(props,context){const s=Pair.setup(props,context);s.expanded.value=open;s.leftId.value=p.candidates[left].id;s.rightId.value=p.candidates[right].id;s.alignment.value=alignment;s.state.value=filter;return s;}};return load(await renderToString(createSSRApp(App,{packet:p,allowOpen})));}
test('新入口默认折叠，不预先铺开候选资料或逐宫清单',async()=>{
 const $=await render(packet(),{open:false});assert.equal($('[aria-label="两份候选本命逐宫复查"]').length,1);assert.equal($('.znp[open]').length,0);assert.equal($('.znp select,.znp article,.znp-branch').length,0);
});
test('实际模板可并看非首位两候选，采用时间与设置分别保留，十二宫按地支排列',async()=>{
 const p=packet(),$=await render(p,{left:2,right:1});assert.equal($('.znp[open]').length,1);assert.deepEqual($('.znp-sides h4').map((_,e)=>$(e).text()).get(),['左侧 · 候选3','右侧 · 候选2']);assert.equal($('.znp-branch').length,12);assert.match($('.znp-branch').first().children('summary').text(),/^子宫/);assert.match($('.znp-branch').last().children('summary').text(),/^亥宫/);assert.equal($('.znp-branch').first().find('section').length,8);assert.equal($('.znp-sides li').length,20);assert.match($('.znp').text(),/不能据此确定出生时刻/);assert.match($('.znp-sides').text(),/原钟表记录.*本盘采用时间/s);
 const left=$('.znp-selects select').first();assert.equal(left.find('option').filter((_,e)=>$(e).attr('value')===p.candidates[1].id).is('[disabled]'),true);assert.equal(left.find('option[selected]').attr('value'),p.candidates[2].id);
});
test('筛选待核保留实际缺口，筛选无条目时仍给恢复全部地支入口',async()=>{
 const p=packet(),branch=p.candidates[0].chart.palaces[0].branch;delete p.candidates[0].chart.palaces[0].adjectiveStars;let $=await render(p,{filter:'pending'});assert.equal($('.znp-branch').length,1);assert.match($('.znp-branch summary').first().text(),new RegExp('^'+branch+'宫'));assert.match($('.znp-branch').text(),/清单缺失/);
 const same=packet({date:'1991-09-15',time:'01:30',rangeEnd:'',recordBasis:'legal-clock',calculationBasis:'local-clock'});$=await render(same,{filter:'changed'});assert.equal($('.znp-branch').length,0);assert.match($('.znp [role="status"]').text(),/当前筛选下没有地支条目/);assert.equal($('.znp-filter option[value="all"]').length,1);
});
test('主盘尚未选定出生候选时已有折叠逐宫入口，旧查星与单盘渲染条件保持各自作用',async()=>{
 const p=packet(),App={...Main,setup(props,context){const s=Main.setup(props,context);s.packet.value=markRaw(p);s.selectedId.value='';return s;}},$=load(await renderToString(createSSRApp(App)));
 assert.equal($('.zp-candidates').length,1);assert.equal($('[aria-label="两份候选本命逐宫复查"]').length,1);assert.equal($('.zp-board').length,0);assert.equal($('.znp select').length,0);
});
test('四种时间基准结果也接入同一任选两候选入口，原有分组与主题比较仍在',async()=>{
 const p=packet({rangeEnd:'',longitude:104.065735}),result=await compareZiweiTimeBases({...input,rangeEnd:'',longitude:104.065735},{yieldControl:()=>Promise.resolve()}),App={...Bases,setup(props,context){const s=Bases.setup(props,context);s.result.value=markRaw(result);return s;}},$=load(await renderToString(createSSRApp(App,{packet:p,topicId:'career',date:'2027-06-15',timeIndex:0,interpretation:null})));
 assert.equal($('[aria-label="两份候选本命逐宫复查"]').length,1);assert.equal($('.ztb-groups article').length,4);assert.ok($('.ztb-reading').length);assert.match($('.ztb').text(),/盘面第1组/);
});
test('主盘的夏令时同钟表候选也使用序号与UTC偏移区分，不再有两条相同选择名称',async()=>{
 const p=packet({date:'1991-09-15',time:'01:30',rangeEnd:'',recordBasis:'legal-clock',calculationBasis:'local-clock'}),App={...Main,setup(props,context){const s=Main.setup(props,context);s.packet.value=markRaw(p);s.selectedId.value='';return s;}},$=load(await renderToString(createSSRApp(App))),labels=$('.zp-candidates option:not([disabled])').map((_,e)=>$(e).text()).get();
 assert.equal(labels.length,2);assert.notEqual(labels[0],labels[1]);assert.match(labels[0],/^候选1.*UTC\+09:00/);assert.match(labels[1],/^候选2.*UTC\+08:00/);
});
test('普通候选显式启用逐地支主盘入口，一侧资料缺失只停用该侧；只读对照没有替换入口',async()=>{
 const p=packet();let $=await render(p);assert.equal($('.znp-actions button').length,0);$=await render(p,{allowOpen:true});assert.equal($('.znp-actions button').length,24);assert.equal($('.znp-actions button[disabled]').length,0);assert.match($('.znp-actions button').first().text(),/候选1 · 子宫：打开主盘细读/);
 delete p.candidates[0].chart.palaces[0].adjectiveStars;$=await render(p,{allowOpen:true});assert.equal($('.znp-actions button[disabled]').length,12);assert.equal($('.znp-actions button:not([disabled])').length,12);assert.match($('.znp-actions button[disabled]').first().text(),/本命资料待核/);
});
test('实际主盘打开后标明当前候选同一地支的细读并提供返回原对照入口',async()=>{
 const p=packet(),App={...Main,async setup(props,context){const s=Main.setup(props,context);s.packet.value=markRaw(p);s.selectedId.value='';s.scope.value='yearly';s.palaceReadingElement.value={isConnected:true,focus(){},scrollIntoView(){}};const request=Navigation.createZiweiNatalPairNavigation(p,p.candidates[2].id,p.candidates[1].id);await s.openNatalPairPalace({request,row:request.review.rows[0],index:0,returnElement:{isConnected:true,matches:()=>true}});return s;}},$=load(await renderToString(createSSRApp(App)));
 assert.equal($('.zp-palace[data-branch-index="0"][aria-pressed="true"]').length,1);assert.equal($('.zp-reading-target[tabindex="-1"]').length,1);assert.match($('.zp-reading-target').attr('aria-label'),/流年.*本命.*细读/);assert.equal($('.zp-detail>.zp-period-return').text(),'返回双候选对照');
});
test('同宫名模板明确列出两侧实际地支与独立主盘入口，不出现共用子宫名称',async()=>{
 const p=packet(),$=await render(p,{left:2,right:1,alignment:'palace',allowOpen:true}),career=$('[aria-label="官禄宫的两候选本命复查"]');assert.equal($('.znp-branch').length,12);assert.match($('.znp-branch').first().children('summary').text(),/^命宫 ·/);assert.equal($('[aria-label="子宫的两候选本命复查"]').length,0);assert.match($('.znp>p').text(),/逐宫列出12个本命宫名/);assert.equal($('.znp-filter option[value="all"]').text(),'全部宫名');
 for(const [i,index] of [[0,2],[1,1]]){const palace=p.candidates[index].chart.palaces.find(p=>p.name==='官禄');assert.ok(career.children('.znp-values').find('p').eq(i).text().includes(palace.ganzhi));assert.ok(career.find('.znp-actions button').eq(i).text().includes('官禄宫（'+palace.branch+'宫）'));}
});
test('同宫名的只读对照仍无主盘入口，空筛选文案保持该视角名称',async()=>{
 const p=packet({date:'1991-09-15',time:'01:30',rangeEnd:'',recordBasis:'legal-clock',calculationBasis:'local-clock'}),$=await render(p,{alignment:'palace',filter:'changed'});assert.equal($('.znp-actions button').length,0);assert.equal($('.znp-branch').length,0);assert.match($('.znp [role="status"]').text(),/没有宫名条目.*全部宫名/);
});

test('逐星明细沿本次两侧序号显示单侧列有，不把未列理解为全盘消失；待核类不生成缺席明细',async()=>{
 const p=packet(),$=await render(p,{left:2,right:1,alignment:'palace'}),career=$('[aria-label="官禄宫的两候选本命复查"]'),details=career.find('[aria-label="官禄宫的十四主星变化明细"]');
 assert.equal(details.length,1);assert.equal(details.find('li').length,4);assert.match(details.text(),/太阳 · 仅候选3列有/);assert.match(details.text(),/天府 · 仅候选2列有/);assert.match(details.text(),/不表示星曜从全盘消失/);assert.match(details.text(),/候选2本侧已核清单未列此星/);
 delete p.candidates[2].chart.palaces.find(p=>p.name==='官禄').majorStars;const held=await render(p,{left:2,right:1,alignment:'palace'}),row=held('[aria-label="官禄宫的两候选本命复查"]');assert.equal(row.find('[aria-label="官禄宫的十四主星变化明细"]').length,0);assert.match(row.text(),/不能把缺失资料当作未列星曜/);assert.ok(row.find('.znp-star-changes').length);
});

test('四化表差异在同名星下分别呈现生年标记，没有庙旺差异时不添入庙旺变化',async()=>{
 const a=packet({date:'1988-06-15',time:'12:00',rangeEnd:'',transformationTable:'software'}),b=packet({date:'1988-06-15',time:'12:00',rangeEnd:'',transformationTable:'transcription'});b.candidates[0].id='annotation:'+b.candidates[0].id;const $=await render({...a,candidates:[a.candidates[0],b.candidates[0]]}),changes=$('.znp-star-changes li');
 assert.ok(changes.length);assert.ok(changes.toArray().every(e=>$(e).find('h6').text().includes('两侧列有，生年四化标记不同')));assert.ok(changes.find('.znp-marker').length);assert.match(changes.text(),/生年四化标记：本清单未标注/);assert.equal(changes.find('h6').text().includes('庙旺标记不同'),false);
});
