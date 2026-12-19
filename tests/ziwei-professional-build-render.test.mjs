import test,{before,after} from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'vite';import vue from '@vitejs/plugin-vue';import {createSSRApp} from 'vue';import {renderToString} from '@vue/server-renderer';import {load} from 'cheerio';
let server,Component;before(async()=>{server=await createServer({configFile:false,plugins:[vue()],server:{middlewareMode:true,hmr:false},appType:'custom'});Component=(await server.ssrLoadModule('/src/components/ZiweiProfessional.vue')).default;});after(async()=>{await server?.close();});
test('真实主盘模板在排盘中显示独立进度与取消入口，停用提交，保留改资料/示例/清空操作且不展示旧盘',async()=>{
 const saved={requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};const frames=new Map();let serial=0,state,pending;
 globalThis.requestAnimationFrame=fn=>{const id=++serial;frames.set(id,fn);return id;};globalThis.cancelAnimationFrame=id=>frames.delete(id);
 try{
  const app={...Component,setup(props,context){state=Component.setup(props,context);state.form.value={...state.form.value,date:'2000-01-01',time:'12:00',gender:'女',recordBasis:'standard-beijing',calculationBasis:'standard-beijing'};pending=state.create();state.buildProgress.value='已核对时间范围 32/1441';return state;}};
  const $=load(await renderToString(createSSRApp(app))),form=$('form.zp-form');assert.equal(form.find('button[type="submit"]').text(),'正在排盘…');assert.notEqual(form.find('button[type="submit"]').attr('disabled'),undefined);assert.equal(form.find('button').filter((_,e)=>$(e).text()==='取消排盘').length,1);assert.match(form.find('[role="status"]').text(),/已核对时间范围 32\/1441/);assert.equal($('.zp-result-head').length,0);assert.equal($('.zp-candidates').length,0);
  for(const name of ['查看示例','清空资料'])assert.equal(form.find('button').filter((_,e)=>$(e).text()===name).attr('disabled'),undefined);assert.equal(form.find('input[type="date"]').attr('disabled'),undefined);
 }finally{state?.cancelBuild('');await pending;Object.assign(globalThis,saved);assert.equal(frames.size,0);}
});
