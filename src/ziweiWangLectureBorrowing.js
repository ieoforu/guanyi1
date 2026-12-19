import {reviewWangBorrowingPositions} from './ziweiWangBorrowing.js';
import {WANG_LECTURE_HOUR_SOURCE} from './ziweiWangLectureHour.js';
import {ZIWEI_MAJOR_GROUPS} from './data/ziweiMajor.js';

export const WANG_LECTURE_BORROWING_SOURCE=Object.freeze({...WANG_LECTURE_HOUR_SOURCE,id:'WANG-LECTURE-BORROWING-SCRIBD-761380840',title:'《中州派紫微斗数初级讲义》网页转录 · 借星安宫',locator:'转录标页59—60基本术语第33项、63—64观察技巧第一项的两条借星说明；标页未与印本对应',identity:'本节独立核到这份网页转录明示须参照对宫完整星系，并逐宫检查四正中的空宫。复用的是位置计算，不以另一重排本的书目身份替代本转录，也不采用该页婚姻或考试例题的结果。',review:Object.freeze({transcription:true,sectionContext:true,facsimile:false,edition:false})});
const names=new Set(ZIWEI_MAJOR_GROUPS.flatMap(g=>g.stars.map(s=>s[0])));

export function reviewWangLectureBorrowing(chart,branchIndex){
 const source=WANG_LECTURE_BORROWING_SOURCE,ps=chart?.palaces,major=Array.isArray(ps)?ps.flatMap(p=>Array.isArray(p?.majorStars)?p.majorStars:[]):[];
 if(major.length!==14||new Set(major.map(s=>s?.name)).size!==14||major.some(s=>!names.has(s?.name)))return {status:'held',reason:'十四主星清单不齐、重复或未知，不能确认哪些宫位确为无正曜。',source,rows:[],evidence:[]};
 const r=reviewWangBorrowingPositions(chart,branchIndex,source);
 return {...r,boundary:'按本网页转录独立核过的两条借星说明列出当前已排星系的参照路径；不改写原星位置，不把借入参照改称原位同度。'+(r.boundary||'')};
}
