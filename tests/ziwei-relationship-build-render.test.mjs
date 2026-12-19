import test,{before,after} from 'node:test';import assert from 'node:assert/strict';
import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp,onServerPrefetch} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
import {primary,primaryInput} from './ziwei-relationship-lifecycle-fixture.mjs';
let server,C;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});C=(await server.ssrLoadModule('/src/components/ZiweiRelationship.vue')).default;});after(async()=>{await server?.close();});
const second={date:'2000-01-01',time:'12:00',gender:'女',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'};
const props=()=>({primary:primary(),primaryInput:{...primaryInput},date:'2026-12-15',timeIndex:0});
async function ready(extra){let state;const Wrapped={...C,setup(p,ctx){state=C.setup(p,ctx);state.form.value={...state.form.value,...second,...extra};onServerPrefetch(()=>state.create());return state;}};const $=load(await renderToString(createSSRApp(Wrapped,props())));return {$,state};}

test('真实双人模板排盘中显示进度及取消入口，停用提交而保留编辑和清空',async()=>{
 const saved={requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame},frames=new Map();let serial=0,state,pending;
 globalThis.requestAnimationFrame=fn=>{const id=++serial;frames.set(id,fn);return id;};globalThis.cancelAnimationFrame=id=>frames.delete(id);
 try{const Wrapped={...C,setup(p,ctx){state=C.setup(p,ctx);state.form.value={...state.form.value,...second};pending=state.create();state.buildProgress.value='已核对另一人时间范围 32/1441';return state;}};
  const $=load(await renderToString(createSSRApp(Wrapped,props()))),form=$('.zr form');assert.equal(form.find('button[type=submit]').text(),'正在排另一人的盘…');assert.notEqual(form.find('button[type=submit]').attr('disabled'),undefined);assert.equal(form.find('button').filter((_,e)=>$(e).text()==='取消另一人排盘').length,1);assert.equal(form.find('button').filter((_,e)=>$(e).text()==='清空另一人资料').attr('disabled'),undefined);assert.equal(form.find('input[type=date]').attr('disabled'),undefined);assert.match(form.find('[role=status]').text(),/32\/1441/);assert.equal($('.zr-identities').length,0);assert.equal($('.zrc').length,0);
 }finally{state?.cancelBuild('');await pending;Object.assign(globalThis,saved);assert.equal(frames.size,0);}
});
test('实际单候选完成后列双方身份和四宫对读，查询运限仍各自独立',async()=>{
 const {$,state}=await ready();assert.equal($('.zr-identities>article').length,2);assert.equal($('.zr-row').length,4);assert.match($('.zr-identities>article').eq(0).text(),/甲方.*男命/s);assert.match($('.zr-identities>article').eq(1).text(),/乙方.*女命/s);assert.equal($('.zr-periods article').length,2);assert.equal($('.zr>label select').length,0);assert.equal(state.candidate.value.options.dateStr,'2000-01-01');assert.equal($('.zr button').filter((_,e)=>$(e).text()==='取消另一人排盘').length,0);
});
test('全部时刻不存在仍可展开逐段覆盖，不显示对读或代选候选',async()=>{
 const {$,state}=await ready({date:'1991-04-14',time:'02:30',rangeEnd:'1991-04-14T02:59',recordBasis:'legal-clock'});assert.equal(state.packet.value.status,'held');assert.equal($('.zrc').length,1);assert.match($('.zrc').text(),/无对应时刻 30 点/);assert.equal($('.zr-identities').length,0);assert.match($('.zr>[role=status]').text(),/30 个采样点/);assert.doesNotMatch($('.zr>[role=status]').text(),/分钟采样/);
});
test('回拨重复钟表的候选原记录偏移不同，模板保留空选择',async()=>{
 const {$,state}=await ready({date:'1991-09-15',time:'01:30',recordBasis:'legal-clock',calculationBasis:'local-clock'}),options=$('.zr>label select option').map((_,e)=>$(e).text()).get();assert.equal(options.length,3);assert.match(options[1],/候选1.*原记录UTC\+09:00/);assert.match(options[2],/候选2.*原记录UTC\+08:00/);assert.equal(state.selectedId.value,'');assert.equal($('.zr-identities').length,0);
});
test('农历输入不执行隐藏范围，甲方尚未选择时提交入口停用',async()=>{
 const {$,state}=await ready({calendarType:'lunar',lunarYear:2023,lunarMonth:2,lunarDay:16,isLeapMonth:true,rangeEnd:'2000-01-02T00:00'});assert.equal(state.packet.value.input.rangeEnd,'');assert.equal($('.zrc').length,0);assert.equal($('.zr-identities>article').length,2);const empty=load(await renderToString(createSSRApp(C,{...props(),primary:null})));assert.notEqual(empty('.zr button[type=submit]').attr('disabled'),undefined);assert.equal(empty('.zr-identities').length,0);
});
