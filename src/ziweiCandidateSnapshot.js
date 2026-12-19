// Public comparison inputs only. Functional library stars on decade objects
// are neither needed nor cloneable; preserve the adopted decade frames.
export function snapshotZiweiComparisonCandidate(c){
 const fields=['index','name','palaceName','ageRange','yearRange','heavenlyStem','earthlyBranch','palaceNames','mutagen'];
 const decades=Array.isArray(c.decades)?c.decades.map(d=>d&&typeof d==='object'?Object.fromEntries(fields.map(k=>[k,d[k]])):d):c.decades;
 return structuredClone({id:c.id,options:c.options,chart:c.chart,time:c.time,decades});
}
