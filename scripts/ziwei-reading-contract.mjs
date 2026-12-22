// Public data compiled from the client rule registry. No model or private birth inputs.
import {writeFileSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {ZIWEI_PALACE_NAMES} from '../src/ziweiBase.js';
import {ZIWEI_REPRODUCTION_TRANSFORMATIONS,ZIWEI_SOFTWARE_TRANSFORMATIONS} from '../src/data/ziweiTransformations.js';
import {FEIXING_REFERENCE_TABLE} from '../src/ziweiFeixing.js';
import {teachingSections} from '../src/ziweiLiangCatalog.js';
import {liangTopics,lifeStages} from '../src/ziweiReadingPreferences.js';

export const contractFile = new URL('../server/reading_contract.json',import.meta.url);
export function compileContract() {
  const glossary={};
  for (const s of teachingSections) {
    if(s.status!=='reviewed'||s.caveat||!s.locator||!s.source?.url||!s.text||s.relevance && s.relevance!=='direct') continue;
    glossary[[s.from,s.kind,s.to].join('/')]=s.text;
  }
  return JSON.stringify({
    palaces:ZIWEI_PALACE_NAMES, teaching:FEIXING_REFERENCE_TABLE,
    charts:{软件表:ZIWEI_SOFTWARE_TRANSFORMATIONS,转录表:ZIWEI_REPRODUCTION_TRANSFORMATIONS},
    topics:Object.fromEntries(liangTopics.map(({name,from,to,check,limit})=>[name,{from,to,check,limit}])),
    stages:lifeStages,glossary,
  },null,2)+'\n';
}
if (fileURLToPath(import.meta.url)===process.argv[1]) {
  if (process.argv.includes('--write')) writeFileSync(contractFile,compileContract());
  if (readFileSync(contractFile,'utf8')!==compileContract()) throw Error('请运行 node scripts/ziwei-reading-contract.mjs --write');
}
