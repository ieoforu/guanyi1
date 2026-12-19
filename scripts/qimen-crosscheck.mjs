import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const referenceRoot=process.argv[2];
if(!referenceRoot){process.stderr.write('Usage: node scripts/qimen-crosscheck.mjs <isolated-reference-directory> [output-directory]\n');process.exit(1);}
const requireReference=createRequire(path.resolve(referenceRoot,'package.json'));
const pkgRoot=path.dirname(requireReference.resolve('@spensercai/qimen-rs'));
if(JSON.parse(fs.readFileSync(path.join(pkgRoot,'package.json'),'utf8')).version!=='0.2.1')throw new Error('Reference version must be 0.2.1');
const {calculate}=requireReference('@spensercai/qimen-rs');
const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const output=path.resolve(process.argv[3]||path.join(project,'work','qimen-crosscheck'));fs.mkdirSync(output,{recursive:true});process.chdir(output);
const {castQimen}=await import(pathToFileURL(path.join(project,'src/qimen.js')));
const stems={jia:'甲',yi:'乙',bing:'丙',ding:'丁',wu:'戊',ji:'己',geng:'庚',xin:'辛',ren:'壬',gui:'癸'};
const branches={zi:'子',chou:'丑',yin:'寅',mao:'卯',chen:'辰',si:'巳',wu:'午',wei:'未',shen:'申',you:'酉',xu:'戌',hai:'亥'};
const stars={tian_peng:'天蓬',tian_rui:'天芮',tian_chong:'天冲',tian_fu:'天辅',tian_qin:'天禽',tian_xin:'天心',tian_zhu:'天柱',tian_ren:'天任',tian_ying:'天英'};
const doors={xiu:'休',sheng:'生',shang:'伤',du:'杜',scene:'景',si:'死',jing:'惊',kai:'开'};
const deities={zhi_fu:'值符',teng_she:'腾蛇',tai_yin:'太阴',liu_he:'六合',bai_hu:'白虎',xuan_wu:'玄武',jiu_di:'九地',jiu_tian:'九天'};
const gz=p=>stems[p.stem]+branches[p.branch];
export function external(c){return {ju:c.ju,dun:c.dun==='yang'?'阳':'阴',yearGz:gz(c.calendar.four_pillars.year),monthGz:gz(c.calendar.four_pillars.month),dayGz:gz(c.calendar.four_pillars.day),hourGz:gz(c.calendar.four_pillars.hour),term:c.calendar.solar_term.name,yuan:{upper:'上',middle:'中',lower:'下'}[c.yuan],head:gz(c.yuan_head),xun:gz(c.xun.head),hidden:stems[c.xun.hidden_stem],voids:c.xun.void_branches.map(b=>branches[b]).join(''),chief:{star:stars[c.leaders.star],door:doors[c.leaders.door],origin:c.leaders.original_palace,starTarget:c.leaders.star_palace,doorTarget:c.leaders.door_palace,doorNumeric:c.leaders.door_raw_palace},cells:Object.fromEntries(c.palaces.map(p=>[p.number,{earth:stems[p.earth_stem],earthExtra:p.hosted_earth_stem?stems[p.hosted_earth_stem]:null,heaven:p.heaven_stems.find(s=>!s.is_center_hosted)?stems[p.heaven_stems.find(s=>!s.is_center_hosted).stem]:null,heavenExtra:p.heaven_stems.find(s=>s.is_center_hosted)?stems[p.heaven_stems.find(s=>s.is_center_hosted).stem]:null,star:p.stars.length?stars[p.stars.find(s=>s!=='tian_qin')]:null,companion:p.stars.includes('tian_qin')?'天禽':null,door:p.door?doors[p.door]:null,spirit:p.deity?deities[p.deity]:null,voidBranches:p.void_branches.map(b=>branches[b])}]))};}
export function internal(c){return Object.fromEntries(Object.keys(externalKeys).map(k=>[k,k==='cells'?Object.fromEntries(Object.values(c.cells).map(p=>[p.number,{earth:p.earth,earthExtra:p.earthExtra,heaven:p.heaven,heavenExtra:p.heavenExtra,star:p.star,companion:p.companion||null,door:p.door,spirit:p.spirit,voidBranches:p.voidBranches||[]}] )):c[k]]));}
const externalKeys={ju:1,dun:1,yearGz:1,monthGz:1,dayGz:1,hourGz:1,term:1,yuan:1,head:1,xun:1,hidden:1,voids:1,chief:1,cells:1};
function differences(a,b,root=''){const out=[];for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const x=a[k],y=b[k],field=root?root+'.'+k:k;if(x&&y&&typeof x==='object'&&typeof y==='object')out.push(...differences(x,y,field));else if(x!==y)out.push({field,local:x,external:y});}return out;}
const seen=new Map(),failures=[],counts={},rawFailures=[];
let total=0,passed=0;
function check(input){const [year,month,day,hour,minute]=input.split(/[-T:]/).map(Number),request={year,month,day,hour,minute,second:0,utc_offset_minutes:480,day_boundary:'zi_start'};const raw=calculate(request),expected=external(raw),local=internal(castQimen(input)),diff=differences(local,expected);total++;if(!diff.length)passed++;else {failures.push({input,diff});diff.forEach(d=>counts[d.field]=(counts[d.field]||0)+1);if(rawFailures.length<20)rawFailures.push({request,raw,local,diff});}const key=`${expected.dun}${expected.ju}-${expected.hourGz}`;if(!seen.has(key))seen.set(key,{input,expected});}
for(let year=2026;year<=2027;year++){
 const start=Date.UTC(year,0,1),end=Date.UTC(year+1,0,1);for(let day=start;day<end;day+=86400000){for(let hour=0;hour<24;hour+=2)check(new Date(day+hour*3600000).toISOString().slice(0,16));}
 process.stdout.write(JSON.stringify({year,total,passed,covered:seen.size,failures:failures.length})+'\n');
}
for(const year of [1901,1912,1949,1984,2000,2024,2050,2099])for(const month of [1,3,6,9,12])for(const hour of ['00:00','22:59','23:00','23:59'])check(`${year}-${String(month).padStart(2,'0')}-15T${hour}`);
const termTimes=new Map();
for(let day=Date.UTC(2026,0,1);day<Date.UTC(2027,0,1);day+=864000000){const d=new Date(day),c=calculate({year:d.getUTCFullYear(),month:d.getUTCMonth()+1,day:d.getUTCDate(),hour:12,utc_offset_minutes:480,day_boundary:'zi_start'});for(const term of [c.calendar.solar_term,c.calendar.next_solar_term])if(term.start.year===2026)termTimes.set(term.name,term.start);}
for(const q of termTimes.values()){const minute=Date.UTC(q.year,q.month-1,q.day,q.hour,q.minute);check(new Date(minute-60000).toISOString().slice(0,16));check(new Date(minute+60000).toISOString().slice(0,16));}
const summary={schema:1,checkedAt:new Date().toISOString(),external:{name:'@spensercai/qimen-rs',version:'0.2.1',source:'https://github.com/SpenserCai/qimen-rs',license:'MIT',integrity:'sha512-Clb00OnOFuA6nZeH5gcJKbNcSS1fmsjMUBTJ8j7QMmNMJ08LpTT4J26S1ckG4C0iyqPMRognQ5DMoBeVwuNaCQ=='},conventions:{method:'shi_jia_chai_bu_zhuan_pan',utc_offset_minutes:480,day_boundary:'zi_start',center:'always_kun',tian_qin:'follows_tian_rui'},total,passed,failed:failures.length,combinations:seen.size,differences:counts};
fs.writeFileSync('cross-summary.json',JSON.stringify(summary,null,2));fs.writeFileSync('cross-fixtures.json',JSON.stringify({provenance:summary,fixtures:[...seen.values()]},null,2));fs.writeFileSync('cross-differences.json',JSON.stringify({failures,rawFailures},null,2));process.stdout.write(JSON.stringify(summary)+'\n');
