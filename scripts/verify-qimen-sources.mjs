import {readFileSync,existsSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,join} from 'node:path';
import manifest from '../src/data/qimenWitnesses.json' with {type:'json'};
import {MODERN_STUDY} from '../src/data/qimenModernStudy.js';
if(!process.argv[2]){console.error('Usage: node scripts/verify-qimen-sources.mjs <downloaded-PDF-directory> [--modern]');process.exit(2);}
const root=resolve(process.argv[2]);let failed=false;
for(const s of process.argv.includes('--modern')?MODERN_STUDY.sources:manifest.sources){
 const official=join(root,s.filename),local=join(root,`dunjia-yanyi-v${s.id.split('-').at(-1)}.pdf`),file=existsSync(official)?official:local;
 if(!existsSync(file)||!statSync(file).isFile()){failed=true;console.error(`${s.id}: missing ${s.filename}`);continue;}
 const data=readFileSync(file),hash=createHash('sha256').update(data).digest('hex'),ok=hash===s.sha256&&data.length===s.bytes;
 console.log(`${s.id}: ${ok?'MATCH':'MISMATCH'} ${data.length} bytes SHA-256 ${hash}`);if(!ok)failed=true;
}
if(failed)process.exitCode=1;
