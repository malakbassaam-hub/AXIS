import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {nexusGraph,relatedNodes,recordedFields,fieldValue} from '../src/nexusModel.ts';
const data=JSON.parse(readFileSync(new URL('../public/evidence.json',import.meta.url),'utf8'));
const runs=data.runs.filter(r=>r.variant==='baseline'&&r.scenario==='counted-text-and-tools'&&r.path==='web-account'&&r.mode==='stream');
test('Nexus vertices map one-to-one to actual events and independent checks',()=>{
 const g=nexusGraph(runs);assert.equal(g.nodes.filter(n=>n.kind!=='field').length,runs.reduce((n,r)=>n+r.events.length+r.checks.length,0));
 for(const n of g.nodes){assert.ok(n.run.events[n.event]);if(n.check)assert.ok(n.run.checks.find(c=>c.id===n.check));assert.ok([n.x,n.y,n.z].every(Number.isFinite));}
});
test('field vertices contain actual addressable payload values, with a bounded traversal',()=>{
 const g=nexusGraph(runs);for(const n of g.nodes.filter(n=>n.field))assert.notEqual(fieldValue(n.run.events[n.event].payload,n.field),undefined);
 const input={text:'Arabic fixture',usage:{input_tokens:10,output_tokens:5,cache_read_input_tokens:2}};
 const fields=recordedFields(input);assert.equal(fields.length,4);for(const f of fields)assert.deepEqual(fieldValue(input,f.pointer),f.value);
});
test('only comparison edges cross runs, and they join actual matching assertion categories',()=>{
 const g=nexusGraph(runs);for(const e of g.edges){const a=g.nodes[e.from],b=g.nodes[e.to];
  if(a.run.id!==b.run.id){assert.equal(e.kind,'comparison');assert.equal(a.check,b.check);}else if(e.kind==='sequence')assert.equal(b.event,a.event+1);}
});
test('identical input has deterministic positions; a variant label alone does not rearrange geometry',()=>{
 const shape=g=>g.nodes.map(n=>[n.kind,n.x,n.y,n.z,n.failed]);assert.deepEqual(shape(nexusGraph(runs)),shape(nexusGraph(runs)));
 assert.deepEqual(shape(nexusGraph(runs)),shape(nexusGraph(runs.map(r=>({...r,variant:'anthropic-cache-accounting'})))));
});
test('whole versus stream changes the evidence topology rather than only its color',()=>{
 const whole=data.runs.filter(r=>r.variant==='baseline'&&r.scenario==='counted-text-and-tools'&&r.path==='web-account'&&r.mode==='whole');
 assert.notEqual(nexusGraph(whole).nodes.length,nexusGraph(runs).nodes.length);
});
test('a selected event relates to its real run without swallowing unrelated protocols',()=>{
 const g=nexusGraph(runs);const focus=relatedNodes(g,g.nodes[2].id);assert.ok(focus.size>1&&focus.size<g.nodes.length);
 for(const i of focus)assert.equal(g.nodes[i].run.id,g.nodes[2].run.id);
});
test('controlled cached-input failure localizes to the actual failed usage assertion',()=>{
 const mutant=data.runs.filter(r=>r.variant==='anthropic-cache-accounting'&&r.scenario==='counted-text-and-tools'&&r.path==='web-account'&&r.mode==='stream');
 const failures=nexusGraph(mutant).nodes.filter(n=>n.failed&&n.check);assert.equal(failures.length,1);assert.equal(failures[0].check,'usage');assert.equal(failures[0].run.protocol,'anthropic');
});
