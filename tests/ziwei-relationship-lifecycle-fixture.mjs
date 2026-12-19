import {readFileSync} from 'node:fs';import {parse,compileScript} from '@vue/compiler-sfc';import * as Vue from 'vue';
import * as professional from '../src/ziweiProfessionalChart.js';import * as relationship from '../src/ziweiRelationship.js';import * as natalPair from '../src/ziweiNatalPairComparison.js';
export const primaryInput={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',algorithm:'zhongzhou',leapRule:'split',transformationTable:'software',yearDivide:'normal',horoscopeDivide:'normal',ageDivide:'normal'};
export const primary=extra=>professional.buildProfessionalChart({...primaryInput,...extra}).candidates[0];
export function relationshipLifecycle({buildAsync,props:provided={}}={}){
 const script=compileScript(parse(readFileSync(new URL('../src/components/ZiweiRelationship.vue',import.meta.url),'utf8')).descriptor,{id:'relationship-lifecycle',genDefaultAs:'Component'}).content;
 const code=script.replace(/^import\s+\{([^}]+)\}\s+from ['"]vue['"];?\r?$/gm,'const {$1}=Vue;').replace(/^import\s+(\w+)\s+from ['"][^'"]+\.vue['"];?\r?$/gm,'const $1={};').replace(/^import\s+locations\s+from ['"][^'"]+\.json['"];?\r?$/gm,'const locations=deps.locations;').replace(/^import\s+\{([^}]+)\}\s+from ['"]\.\.\/([^'"]+)\.js['"];?\r?$/gm,(_,names,name)=>`const {${names}}=deps[${JSON.stringify(name)}];`);
 const deps={ziweiProfessionalChart:buildAsync?{...professional,buildProfessionalChartAsync:buildAsync}:professional,ziweiRelationship:relationship,ziweiNatalPairComparison:natalPair,locations:JSON.parse(readFileSync(new URL('../src/data/ziweiLocations.json',import.meta.url),'utf8'))};
 const C=new Function('Vue','deps',code+'\nreturn Component;')(Vue,deps),node=type=>({type,children:[],parent:null}),props=Vue.reactive({primary:primary(),primaryInput:{...primaryInput},date:'2026-12-15',timeIndex:0,...provided});let state,unmounted=false;
 const renderer=Vue.createRenderer({insert(n,p){n.parent=p;p.children.push(n);},remove(n){if(n.parent)n.parent.children.splice(n.parent.children.indexOf(n),1);n.parent=null;},createElement:node,createText:()=>node('text'),createComment:()=>node('comment'),setText(){},setElementText(){},parentNode:n=>n.parent,nextSibling:()=>null,patchProp(){}});
 const app=renderer.createApp({setup(){state=C.setup(props,{expose(){}});return ()=>null;}});app.mount(node('root'));
 return {state,props,unmount(){if(!unmounted){unmounted=true;app.unmount();}}};
}
export function secondInput(state,extra={}){state.form.value={...state.form.value,date:'2000-01-01',time:'12:00',gender:'女',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',rangeEnd:'',...extra};}
