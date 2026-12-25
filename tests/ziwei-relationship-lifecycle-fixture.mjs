import {fixture,lifecycle,reactive} from './solid-harness.mjs';
import {readFileSync} from 'node:fs';
import * as professional from '../src/ziweiProfessionalChart.js';import * as relationship from '../src/ziweiRelationship.js';import * as natalPair from '../src/ziweiNatalPairComparison.js';
export const primaryInput={date:'1990-06-15',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',algorithm:'zhongzhou',leapRule:'split',transformationTable:'software',yearDivide:'normal',horoscopeDivide:'normal',ageDivide:'normal'};
export const primary=extra=>professional.buildProfessionalChart({...primaryInput,...extra}).candidates[0];
export function relationshipLifecycle({buildAsync,props:provided={}}={}){

 const deps={ziweiProfessionalChart:buildAsync?{...professional,buildProfessionalChartAsync:buildAsync}:professional,ziweiRelationship:relationship,ziweiNatalPairComparison:natalPair,locations:JSON.parse(readFileSync(new URL('../src/data/ziweiLocations.json',import.meta.url),'utf8'))};
 const C=fixture('ZiweiRelationship',Object.assign({},...Object.values(deps))),node=type=>({type,children:[],parent:null}),props=reactive({primary:primary(),primaryInput:{...primaryInput},date:'2026-12-15',timeIndex:0,...provided});let state,unmounted=false;
 const renderer=lifecycle();
 const app=renderer.createApp({setup(){state=C.setup(props,{expose(){}});return ()=>null;}});app.mount(node('root'));
 return {state,props,unmount(){if(!unmounted){unmounted=true;app.unmount();}}};
}
export function secondInput(state,extra={}){state.form.value={...state.form.value,date:'2000-01-01',time:'12:00',gender:'女',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',rangeEnd:'',...extra};}
