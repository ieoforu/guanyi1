import {ZIWEI_STAR_LABEL_PAIRS} from './data/ziweiStarLabelAliases.js';
// Pure label lookup: never change engine language or expand a row into other
// stars. Equivalence is limited to a single key in the pinned software files.
const aliases=new Map();
for(const [,cn,tw] of ZIWEI_STAR_LABEL_PAIRS)for(const [name,alias] of [[cn,tw],[tw,cn]]){
 if(!aliases.has(name))aliases.set(name,new Set());aliases.get(name).add(alias);
}
export function matchesZiweiStarLabel(name,text){
 if(typeof name!=='string'||typeof text!=='string'||!text)return false;
 if(name.includes(text))return true;
 return [...(aliases.get(name)||[])].some(alias=>alias.includes(text));
}
