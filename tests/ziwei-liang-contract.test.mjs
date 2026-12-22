import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {compileContract,contractFile} from '../scripts/ziwei-reading-contract.mjs';

test('Go 内嵌飞化表、课件释义和专题必须与客户端一致，不收录争议条目',()=>{
  assert.equal(readFileSync(contractFile,'utf8'),compileContract());
  const {glossary}=JSON.parse(compileContract());
  assert.equal(glossary['官禄/权/田宅'],undefined);
  assert.equal(glossary['田宅/禄/交友'],undefined);
  assert.ok(glossary['官禄/权/命宫']);
});
