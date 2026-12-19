import {isQimenGregorianDate} from './qimenDeadline.js';
// Recorded instants require explicit timezone and valid components. Never
// let Date.parse normalise 24:00 or impossible days, or assume a host zone.
export function parseQimenTimestamp(value){
 if(typeof value!=='string')return null;
 const m=/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/.exec(value);
 if(!m||!isQimenGregorianDate(m[1])||+m[2]>23||+m[3]>59||+m[4]>59)return null;
 if(m[5]!=='Z'&&(+m[5].slice(1,3)>23||+m[5].slice(4)>59))return null;
 const parsed=Date.parse(value);return Number.isFinite(parsed)?parsed:null;
}
export function qimenBeijingDay(value){
 const instant=parseQimenTimestamp(value);
 if(instant===null)return null;
 const day=new Date(instant+8*3600000).toISOString().slice(0,10);
 return isQimenGregorianDate(day)?day:null;
}
export function parseQimenChartInput(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(value))return null;
 const precision=value.length===19?'second':'minute',normalised=precision==='minute'?value+':00':value;
 const instant=parseQimenTimestamp(normalised+'+08:00');
 return instant===null?null:{instant,precision,normalised};
}
