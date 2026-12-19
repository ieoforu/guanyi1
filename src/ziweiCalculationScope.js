import {astro} from 'iztro';
import {natalEngine,periodEngine} from './ziweiEngine.js';

// Only a synchronous reading owns this map. Never retain a birth record across
// calls, yield points, candidates or edits, and never cache a caller's chart.
let activeScope=null;
export function withZiweiCalculationScope(read){
 const previous=activeScope;activeScope=new Map();
 try{
  const result=read();
  if(result&&typeof result.then==='function')throw new TypeError('紫微计算复用只用于一次同步阅读。');
  return result;
 }finally{activeScope.clear();activeScope=previous;}
}
function plainSnapshot(value,seen=new Set()){
 if(value===null||typeof value==='string'||typeof value==='boolean')return value;
 if(typeof value==='number'&&Number.isFinite(value))return value;
 if(!value||typeof value!=='object'||seen.has(value)||Object.getOwnPropertySymbols(value).length)throw new TypeError('not plain calculation data');
 if(!Array.isArray(value)&&Object.getPrototypeOf(value)!==Object.prototype)throw new TypeError('not plain calculation data');
 seen.add(value);
 try{
  const entries=Object.entries(Object.getOwnPropertyDescriptors(value)).filter(([key])=>!(Array.isArray(value)&&key==='length'));
  if(entries.some(([,d])=>!Object.hasOwn(d,'value')||!d.enumerable))throw new TypeError('not plain calculation data');
  if(Array.isArray(value)){if(entries.length!==value.length||entries.some(([key],i)=>key!==String(i)))throw new TypeError('sparse calculation data');return entries.map(([,d])=>plainSnapshot(d.value,seen));}
  return Object.fromEntries(entries.sort(([a],[b])=>a.localeCompare(b)).map(([key,d])=>[key,plainSnapshot(d.value,seen)]));
 }finally{seen.delete(value);}
}
function calculate(kind,options,date,timeIndex){
 const fresh=()=>kind==='natal'?natalEngine(options).toJSON():periodEngine(options).periods(date,timeIndex);
 if(!activeScope)return fresh();
 let key;
 // An unusual input bypasses reuse; the original engine still validates it.
 // Include engine configuration because omitted option fields can inherit it.
 try{key=JSON.stringify([kind,plainSnapshot(options),plainSnapshot(astro.getConfig()),...(kind==='natal'?[]:[plainSnapshot(date),plainSnapshot(timeIndex)])]);}catch{return fresh();}
 if(!activeScope.has(key))activeScope.set(key,fresh());
 // Readers may annotate their own result, never another reader's copy.
 return structuredClone(activeScope.get(key));
}
export const calculateZiweiNatal=options=>calculate('natal',options);
export const calculateZiweiHoroscope=(options,date,timeIndex)=>calculate('horoscope',options,date,timeIndex);
