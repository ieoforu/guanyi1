import {indexLiangFacts} from './ziweiLiangCatalog.js';

import {liangTopics} from './ziweiReadingPreferences.js';
export {liangTopics};

export function readLiangTopic(ref,name) {
  const topic=liangTopics.find(t=>t.name===name);
  if(!topic||ref.status!=='ready') return {status:'held',reason:ref.reason||'请选择专题。',rows:[]};
  const {from,to}=topic;
  const rows=indexLiangFacts(ref).filter(({edge:e})=>e.from===from||e.from===to&&e.to===from||e.from==='生年'&&e.to===from);
  const links=rows.filter(({edge:e})=>e.from===from&&e.to===to||e.from===to&&e.to===from);
  const sameStar=links.filter(({edge:e},i)=>links.some(({edge:b},j)=>i!==j&&e.star===b.star&&e.to===b.to));
  return {topic,rows,links,sameStar,status:links.length?'linked':'no-direct',
    summary:links.length?links.map(({edge:e})=>e.from+'的'+e.star+'化'+e.kind+'入'+e.to).join('，')+'。':
      '按张世贤教学表，'+from+'与'+to+'之间未见直接宫干飞化。不能据此排除现实联系。'};
}
