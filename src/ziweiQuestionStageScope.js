// Keep each event's phase rows in its own recursive view. Legacy study rows
// without an explicit parent remain study rows, never all non-move rows.
export function collectZiweiQuestionStageTimes(result){
 return [...(result?.studyStageTimes||[]).map(row=>({...row,parentEventId:row.parentEventId||'exam'})),...(result?.moveStageTimes||[]),...(result?.homeStageTimes||[]),...(result?.productStageTimes||[])];
}
export function scopeZiweiQuestionStageTimes(rows=[],eventId=''){
 const own=eventId?rows.filter(row=>row.parentEventId===eventId):[];
 return {studyStageTimes:eventId==='exam'?own:[],moveStageTimes:eventId==='move'?own:[],homeStageTimes:eventId==='home'?own:[],productStageTimes:['exam','move','home'].includes(eventId)?[]:own};
}
