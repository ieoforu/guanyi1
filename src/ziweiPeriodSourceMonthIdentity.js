import {ziweiSourceIdentity} from './ziweiSourceIdentity.js';
const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
// A different cited file is a segmentation boundary even when the position
// formula has not changed. Citation titles/pages do not invent new versions.
export const ziweiPeriodSourceMonthKey=r=>r&&JSON.stringify(canonical([r.status,r.hasDifferences,Array.isArray(r.values)?r.values.map(v=>[v.id,v.status,v.position,v.rule,v.text,ziweiSourceIdentity(v.source)]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))):null]));
