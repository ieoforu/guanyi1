const layerLabels={origin:'本命生年',palace:'主题主宫',decadal:'大限',yearly:'流年',monthly:'流月'};
const ids=['active','wang-annotation','zhang-reference'],titles=['当前配置','王氏补注采用表','张世贤网页表'];
const validPosition=p=>p&&Number.isInteger(p.branchIndex)&&p.branchIndex>=0&&p.branchIndex<12&&typeof p.palace==='string'&&typeof p.branch==='string';
// Bring the already-computed lookups into the argument's adoption decision.
// A common lookup is not a common complete school, and no table wins by count.
export function reviewZiweiMethodChoices(transformations,flows,date){
 const rows=[],notStarted=[],queryMatches=Boolean(date)&&transformations?.queryDate===date;
 for(const [key,label]of Object.entries(layerLabels)){
  const found=(Array.isArray(transformations?.layers)?transformations.layers:[]).filter(l=>l?.key===key),layer=found.length===1?found[0]:null;
  const stale=!['origin','palace'].includes(key)&&!queryMatches;
  if(!stale&&layer?.status==='not-started'&&key==='decadal'){notStarted.push({key,label,reason:layer.reason});continue;}
  if(!layer||stale||!Array.isArray(layer.rows)||!layer.rows.length||!(/^[甲乙丙丁戊己庚辛壬癸]$/u).test(layer.stem)){rows.push({id:key,key,label,status:'held',hasDifferences:false,reason:stale?'四化对照日期与本次浏览日不对应，暂不用于当前事件。':layer?.reason||'本层天干或四化对照资料不足。',values:[]});continue;}
  for(const kind of ['禄','权','科','忌']){
   const rr=layer.rows.filter(r=>r?.kind===kind),r=rr.length===1?rr[0]:null;
   const values=ids.map((id,i)=>{
    const found=(Array.isArray(r?.values)?r.values:[]).filter(v=>v?.id===id),v=found.length===1?found[0]:null;
    const ready=v?.status==='ready'&&typeof v.star==='string'&&v.star.trim()&&validPosition(v.position)&&typeof v.source?.url==='string'&&/^https?:\/\//.test(v.source.url);
    return {id,title:v?.title||titles[i],status:ready?'ready':'held',star:v?.star||null,position:ready?{...v.position}:null,source:v?.source?{...v.source}:null,reason:ready?'':v?.reason||'本表承化星或原位对照不足。'};
   });
   const known=values.filter(v=>v.status==='ready'),hasDifferences=new Set(known.map(v=>v.star)).size>1;
   rows.push({id:key+':'+kind,key,label,stem:layer.stem,kind,values,hasDifferences,status:known.length===3?hasDifferences?'different':'same':known.length?'partial':'held',reason:hasDifferences?'承化星不同；即使落在同一宫位，也不合并成同一项。':known.length===3?'本次同干查表承化星相同，完整体系与事件规则仍分别核对。':'部分表项待核，未把缺资料算作一致。'});
  }
 }
 const differences=rows.filter(r=>r.hasDifferences),pending=rows.filter(r=>['partial','held'].includes(r.status)),timeCurrent=flows?.query?.date===date&&flows?.query?.timeIndex===transformations?.queryTimeIndex&&typeof flows?.summary==='string'&&typeof flows?.decision==='string';
 return {status:pending.length?'partial':differences.length?'different':'no-known-difference',activeTable:transformations?.activeTable||'当前所选表身份待核',rows,differences,pending,notStarted,
  summary:differences.length?'本题存在同干四化承星差异，采用范围需要分开。':pending.length?'本题部分查表或原位仍待核，不能据此认定各表一致。':'本题已核同干查表未见承化星差异；这不证明完整体系一致。',
  adopted:'当前盘面及软件运限采用'+(transformations?.activeTable||'当前已选配置')+'；指定王氏补注与张世贤网页各自保留查表结果。这里的同干查表对照没有替任何参考资料建立完整运限盘。',
  timeNote:timeCurrent?flows.summary+' '+flows.decision:'时间公式对照的日期或时辰不足、不对应，当前事件暂不采用其合读结论。',
  crossMethodStatus:'held',decision:'保留各来源内部已核的位置和有限阅读；跨表、跨公式的事件及应期合读暂缓。不按多数、吉凶偏好或落宫相同挑表，也不在同一层拼接不同表项。',
  boundary:'这是观易按既定方案整理的采用记录，只在当前页面使用。差异、缺资料及本次未见差异分别呈现；没有据此裁定哪套传统体系正确，没有新增事件区分规则。'};
}
