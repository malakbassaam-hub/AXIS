import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {evidenceProfile} from '../src/evidenceProfile.ts';
import {validateEvidence} from '../src/validation.ts';
const data=JSON.parse(await readFile(new URL('../public/evidence.json',import.meta.url),'utf8'));
const english=evidenceProfile(data,'english-text-and-tools');
const unicode=evidenceProfile(data,'counted-text-and-tools');
test('English profile contains complete actual recordings without Arabic, including every protocol and request path',()=>{
 assert.equal(english.runs.length,128);assert.equal(english.coverage.applicable,32);
 assert.doesNotMatch(JSON.stringify(english),/[\u0600-\u06ff]/u);assert.equal(validateEvidence(english),english);
 for(const scenario of ['english-text-and-tools','english-missing-usage']) {
  const base=english.runs.filter(r=>r.scenario===scenario&&r.variant==='baseline');
  assert.equal(base.length,16);assert.ok(base.every(r=>r.status==='pass'));
  for(const run of base) {
   assert.equal(run.result.text,scenario==='english-text-and-tools'?'I am searching the index.':'Hello. Read Piranesi.');
   const request=run.events.find(e=>e.type.endsWith('request')&&e.type!=='run.start');assert.ok(request);
   assert.match(JSON.stringify(request.payload),/Find a calm book in the catalog\./);
  }
 }
});
test('original multilingual Unicode, nested JSON escapes and missing-usage cases remain complete',()=>{
 assert.equal(unicode.runs.length,128);assert.equal(unicode.coverage.applicable,32);
 assert.ok(unicode.runs.filter(r=>r.variant==='baseline').every(r=>r.status==='pass'));
 for(const run of unicode.runs.filter(r=>r.variant==='baseline'&&r.scenario==='counted-text-and-tools')) {
  assert.equal(run.result.text,'أبحث في الفهرس.');
  assert.equal(run.result.toolCalls[0].arguments.query,'هدوء / café');
  assert.deepEqual(run.result.toolCalls[0].arguments.options.languages,['ar','en']);
  assert.deepEqual(run.result.toolCalls[1].arguments.fields,['title','ملخص']);
  assert.deepEqual(run.result.toolCalls[1].arguments.context.tags,['a"b','line\nbreak']);
 }
 assert.ok(unicode.runs.filter(r=>r.variant==='baseline'&&r.scenario==='missing-usage').every(r=>r.result.text==='مرحبا. Read Piranesi.'));
});
test('both language profiles independently detect the same four affected cells per mutation',()=>{
 for(const profile of [english,unicode]) for(const variant of ['anthropic-cache-accounting','anthropic-missing-usage','responses-usage-details']) {
  const rows=profile.runs.filter(r=>r.variant===variant);assert.equal(rows.length,32);
  assert.equal(rows.filter(r=>r.status==='pass').length,28);assert.equal(rows.filter(r=>r.status!=='pass').length,4);
 }
});
