import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {parse,compileScript,compileTemplate} from '@vue/compiler-sfc';import * as Vue from 'vue';
import {buildProfessionalChart} from '../src/ziweiProfessional.js';import {interpretZiweiQuestion} from '../src/ziweiQuestion.js';
import * as engine from '../src/ziweiQuestionPeriodReading.js';
import * as selection from '../src/ziweiQuestionPeriodComparisonTargets.js';
const {createRenderer,h,shallowReactive,nextTick}=Vue;
const descriptor=parse(readFileSync(new URL('../src/components/ZiweiQuestionPeriodReading.vue',import.meta.url),'utf8')).descriptor,script=compileScript(descriptor,{id:'period-jump-test',genDefaultAs:'Component'}),template=compileTemplate({id:'period-jump-test',filename:'ZiweiQuestionPeriodReading.vue',source:descriptor.template.content,compilerOptions:{bindingMetadata:script.bindings}});
assert.deepEqual(template.errors,[]);
const code=(script.content+'\n'+template.code)
 .replace(/^import\s+\{([^}]+)\}\s+from ['"]vue['"];?\r?$/gm,(_,names)=>`const {${names.replace(/(\w+)\s+as\s+(\w+)/g,'$1:$2')}}=Vue;`)
 .replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/ziweiQuestionPeriodReading\.js['"];?\r?$/gm,'const {$1}=engine;')
 .replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/ziweiQuestionPeriodComparisonTargets\.js['"];?\r?$/gm,'const {$1}=selection;')
 .replace(/^import\s+(\w+)\s+from ['"][^'"]+\.vue['"];?\r?$/gm,'const $1={render:()=>null};')
 .replace('export function render','function render');
const Reader=new Function('Vue','engine','selection',code+'\nComponent.render=render;return Component;')(Vue,engine,selection);
test('实际期限段按钮发出更新日期、流月层及查询控件定位，取消结果后入口消失',async()=>{
 const node=(type,text='')=>({type,tagName:type.toUpperCase(),text,props:{},children:[],parent:null,addEventListener(){},get options(){return this.children.filter(n=>n.type==='option');}}),renderer=createRenderer({insert(n,p,anchor){if(n.parent){const old=n.parent.children.indexOf(n);if(old>=0)n.parent.children.splice(old,1);}n.parent=p;const i=p.children.indexOf(anchor);p.children.splice(i<0?p.children.length:i,0,n);},remove(n){if(n.parent)n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null;},createElement:type=>node(type),createText:text=>node('text',text),createComment:()=>node('comment'),setText(n,text){n.text=text;},setElementText(n,text){n.text=text;},parentNode:n=>n.parent,nextSibling:n=>n.parent?.children[n.parent.children.indexOf(n)+1]||null,patchProp(n,key,_old,value){n.props[key]=value;if(key==='value')n._value=n.value=value;}});
 const events=[],segment={id:'one',start:'2028-04-01',end:'2028-04-24',status:'ready',age:39,scopes:[{key:'monthly',ganzhi:'丙辰',name:'流月',summary:'本段已核位置',focus:[]}],changedLayers:[],interactions:[]};let state;
 const Wrapped={...Reader,setup(props,ctx){state=Reader.setup(props,ctx);state.result.value={year:2028,requestedDays:30,availableDays:30,segments:[segment],boundary:'分段不作事件结果'};return state;}};
 // Supply the real compiled template with controlled existing result state;
 // this test exercises its click payload, not another copy of the template.
 const packet=buildProfessionalChart({date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight'}),interpretation=interpretZiweiQuestion({question:'2028年4月能收到正式录取通知书吗？',criterion:'2028年4月实际收到正式录取通知书',referenceDate:'2026-12-11'});
 const props=shallowReactive({date:'2027-12-28',timeIndex:0,topicId:'study',interpretation,packet,candidate:packet.candidates[0]}),root=node('root');
 const app=renderer.createApp({render:()=>h(Wrapped,{...props,onSelectDate:v=>events.push(v)})});
 app.mount(root);
 const collect=(n,type)=>[...(n.type===type?[n]:[]),...n.children.flatMap(c=>collect(c,type))];
 try{
  assert.ok(state);
  const buttons=collect(root,'button');
  const jump=buttons.find(n=>n.text==='查看 2028-04-01 完整盘面与来源');
  const origin={isConnected:true};assert.ok(jump);jump.props.onClick({currentTarget:{closest:selector=>{assert.equal(selector,'.zqp');return origin;}}});assert.deepEqual(events,[{date:'2028-04-01',scope:'monthly',destination:'query',returnElement:origin}]);state.clear();await nextTick();assert.equal(collect(root,'button').some(n=>n.text==='查看 2028-04-01 完整盘面与来源'),false);
 }finally{app.unmount();}
});
