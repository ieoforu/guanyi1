// Navigation over an existing comparison, never a new reading or a vote.
export const ZIWEI_SYNTHESIS_METHOD_FILTERS=[{id:'all',label:'全部资料视图'},{id:'shared',label:'共同盘面'},{id:'wang-reference',label:'王氏相关资料'},{id:'zhang-reference',label:'张世贤网页资料'},{id:'unclassified',label:'资料视图身份待核'}];
export const ZIWEI_SYNTHESIS_STATE_FILTERS=[{id:'all',label:'全部条目'},{id:'different',label:'有已核差异'},{id:'pending',label:'仍有待核'},{id:'same',label:'所列依据一致'}];
const methodOf=row=>['shared','wang-reference','zhang-reference'].includes(row.methodId)?row.methodId:'unclassified';
const different=row=>row.hasDifferences===true||row.status==='different';
const pending=row=>!['same','different'].includes(row.status)||row.status==='same'&&different(row);
export function filterZiweiSynthesisRows(result,{method='all',state='all'}={}){
 const rows=Array.isArray(result?.rows)?result.rows:[];
 const safeMethod=ZIWEI_SYNTHESIS_METHOD_FILTERS.some(f=>f.id===method)?method:'all',safeState=ZIWEI_SYNTHESIS_STATE_FILTERS.some(f=>f.id===state)?state:'all';
 const visible=rows.filter(row=>(safeMethod==='all'||methodOf(row)===safeMethod)&&(safeState==='all'||safeState==='different'&&different(row)||safeState==='pending'&&pending(row)||safeState==='same'&&row.status==='same'&&!different(row)));
 return {rows:visible,total:rows.length,shown:visible.length,method:safeMethod,state:safeState};
}
