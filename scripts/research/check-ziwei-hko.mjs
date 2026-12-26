// Run in the repo: node scripts/research/check-ziwei-hko.mjs /tmp/guanyi-hko --download > report.json
// Omit --download to replay the public HKO text files already in that directory.
// This separate text-table sweep leaves the 2023/24 PDF fixtures unchanged.
// 1950–2099: 54,757/54,787 dates matched in the initial sweep. The remaining
// 30 dates (2057-09-28 through 2057-10-27) follow the near-midnight new moon
// noted at https://www.hko.gov.hk/en/gts/time/conversion.htm. Keep differences
// visible rather than forcing a correction to either future calendar.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {ZIWEI_CALENDAR_ENGINE, ziweiLunarDate} from '../../src/ziweiCalendar.js';

const require=createRequire(import.meta.url);
const iztro=createRequire(require.resolve('iztro'));
const {solar2lunar}=iztro('lunar-lite');
const folder=process.argv[2];
if(!folder || folder.startsWith('--'))throw new Error('请指定香港天文台英文历表文本存放目录，可附加 --download 补取缺少的年份。');
const download=process.argv.includes('--download');
if(download)mkdirSync(folder,{recursive:true});

const reference='https://www.hko.gov.hk/en/gts/time/calendar/text/files/';
const sources=[],mismatches=[];
let lunarYear,month,day,leap=false,checked=0,enginesDiffer=0;
const civil=epoch=>new Date(epoch).toISOString().slice(0,10);
const same=(a,b)=>a.every((x,i)=>x===b[i]);

// Include 1949 for the previous month's identity. The English table marks
// the first day by its month number; a repeated month is intercalary.
for(let year=1949;year<=2099;year++){
  const file='T'+year+'e.txt',path=join(folder,file);
  if(download&&!existsSync(path)){
    const text=execFileSync('curl',['--fail','--silent','--show-error','--location',
      '--proto','=https','--max-time','30','--retry','2',reference+file]);
    writeFileSync(path,text,{flag:'wx'});
  }
  const bytes=readFileSync(path);
  let cursor=Date.UTC(year,0,1);
  for(const line of bytes.toString('latin1').split(/\r?\n/)){
    const row=line.trim().match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})\s+(\d{1,2})(?:(st|nd|rd|th)\s+lunar\s+month)?\s+/i);
    if(!row)continue;
    const [,y,m,d,value,ordinal]=row;
    const date=civil(cursor);
    assert.equal([y,m.padStart(2,'0'),d.padStart(2,'0')].join('-'),date,file+' 公历日期不连续');
    cursor+=86400000;
    if(!lunarYear){
      if(!ordinal||+value!==1)continue;
      lunarYear=year-1;
    }
    if(ordinal){
      assert.ok(!month||day===29||day===30,date+' 上一个农历月天数异常');
      assert.ok(!month||+value===month||+value===month%12+1,date+' 农历月不连续');
      leap=+value===month;
      month=+value;
      day=1;
      if(month===1&&!leap)lunarYear++;
    }else{
      assert.equal(+value,day+1,date+' 农历日期不连续');
      day=+value;
    }
    if(year<1950)continue;
    const hko=[lunarYear,month,day,leap],a=ziweiLunarDate(date),b=solar2lunar(date);
    const guanyi=[a.year,a.month,a.day,a.leap],iztroCalendar=[b.lunarYear,b.lunarMonth,b.lunarDay,b.isLeap];
    checked++;
    if(!same(guanyi,iztroCalendar))enginesDiffer++;
    if(!same(hko,guanyi)||!same(hko,iztroCalendar))mismatches.push({date,hko,guanyi,iztroCalendar});
  }
  assert.equal(cursor,Date.UTC(year+1,0,1),file+' 公历记录缺失');
  sources.push({file,sha256:createHash('sha256').update(bytes).digest('hex')});
}
assert.equal(checked,(Date.UTC(2100,0,1)-Date.UTC(1950,0,1))/86400000);
console.log(JSON.stringify({
  range:['1950-01-01','2099-12-31'],checked,matched:checked-mismatches.length,enginesDiffer,
  calendars:[ZIWEI_CALENDAR_ENGINE,'iztro@'+require('iztro/package.json').version+' / lunar-lite@'+iztro('lunar-lite/package.json').version],
  fields:['lunarYear','lunarMonth','lunarDay','isLeap'],mismatches,
  reference,precisionNote:'https://www.hko.gov.hk/en/gts/time/conversion.htm',sources
},null,2));
