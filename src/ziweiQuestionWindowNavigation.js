import {compareZiweiQuestionWindow} from './ziweiQuestionWindow.js';
// Civil-date navigation within the written constraints. No observations,
// predictions or visited dates are accumulated.
const floor='1950-01-01',ceiling='2099-12-31',pad=n=>String(n).padStart(2,'0');
function parse(value){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value||'');if(!m)return null;
 const [y,n,d]=m.slice(1).map(Number),x=new Date(Date.UTC(y,n-1,d));
 return x.getUTCFullYear()===y&&x.getUTCMonth()===n-1&&x.getUTCDate()===d?x:null;
}
const format=d=>`${d.getUTCFullYear()}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`;
function day(value,delta){const d=parse(value);d.setUTCDate(d.getUTCDate()+delta);return format(d);}
function month(value,delta){const d=parse(value),wanted=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+delta);const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(wanted,last));return {date:format(d),clamped:wanted>last};}
export function buildZiweiQuestionWindowNavigation({window,blocked=false,date,birthDate=''}={}){
 const held=reason=>({status:'held',reason,actions:[],ranges:[]});
 if(blocked||!window?.hasConstraint||['held','conflict','unclassified'].includes(window.status))return held('先明确本事件的期限及发生标准，再在期限内浏览。');
 if(!parse(date))return held('当前浏览日无效，先填写有效公历日期。');
 if(birthDate&&!parse(birthDate))return held('候选出生日期无效，暂不补猜可浏览起点。');
 const lower=birthDate&&birthDate>floor?birthDate:floor,ranges=[];
 for(const w of window.intersections||[]){
  if((w.from&&!parse(w.from))||(w.to&&!parse(w.to)))return held('已识别范围含无效公历日期。');
  const from=w.from&&w.from>lower?w.from:lower,to=w.to&&w.to<ceiling?w.to:ceiling;
  if(from<=to)ranges.push({from,to,limitedStart:!w.from||from!==w.from,limitedEnd:!w.to||to!==w.to});
 }
 ranges.sort((a,b)=>a.from.localeCompare(b.from)||a.to.localeCompare(b.to));
 const merged=[];
 for(const r of ranges){const previous=merged.at(-1);if(previous&&r.from<=day(previous.to,1)){previous.limitedStart=previous.limitedStart||r.from===previous.from&&r.limitedStart;if(r.to>previous.to){previous.to=r.to;previous.limitedEnd=r.limitedEnd;}else if(r.to===previous.to)previous.limitedEnd=previous.limitedEnd||r.limitedEnd;}else merged.push({...r});}
 if(!merged.length)return held('所写期限与候选出生日期及1950—2099排盘范围没有可浏览交集。');
 const sources=(window.sources||[]).map(s=>({id:s.id,label:s.label,window:{windows:s.windows,unresolved:false}}));
 if(!sources.length)return held('缺少原始时间范围，暂不只凭缓存交集开放入口。');
 const inside=d=>merged.some(r=>d>=r.from&&d<=r.to),actions=[];
 function add(id,label,target,{clamped=false,limit=false}={}){
  let reason='';
  if(!target)reason='这一方向已没有本事件期限内的可浏览日期。';
  else if(!inside(target))reason='该日不在本事件期限与可排盘范围的交集内。';
  else {const state=compareZiweiQuestionWindow(sources,target).status;if(state==='boundary')reason='该边界日是否包含在期限内尚未明确。';else if(state!=='inside')reason='该日尚未通过原始期限核对。';else if(target===date)reason='当前已在此日。';}
  actions.push({id,label,date:target,disabled:Boolean(reason),reason,clamped,limit});
 }
 const previous=day(date,-1),next=day(date,1);
 const before=merged.filter(r=>r.from<=previous).at(-1),after=merged.find(r=>r.to>=next);
 add('previous-day','前一可浏览日',before?(previous>before.to?before.to:previous):null);
 add('next-day','后一可浏览日',after?(next<after.from?after.from:next):null);
 for(const [id,label,delta] of [['previous-month','上个月同日',-1],['next-month','下个月同日',1]]){const m=month(date,delta);add(id,label,m.date,m);}
 for(const [i,r] of merged.entries()){
  add(`start-${i}`,`范围${i+1}${r.limitedStart?'可浏览起日':'首日'}`,r.from,{limit:r.limitedStart});
  add(`end-${i}`,`范围${i+1}${r.limitedEnd?'可浏览末日':'末日'}`,r.to,{limit:r.limitedEnd});
 }
 return {status:'ready',ranges:merged,actions,boundary:'仅切换本事件文字期限内的一日盘面；跨月同日不存在时使用月末。跨空档会跳到相邻明确范围，起点未给出时仅以出生日期及排盘范围限制入口，不补写期限。没有记录已浏览日期，也不表示整段期限已核、事件成立或日期已确定。'};
}
