import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fabricPoints, correspondingEvent, playbackOrdinal } from '../src/continuumModel.ts';
const data = JSON.parse(readFileSync(new URL('../public/evidence.json', import.meta.url),'utf8'));
const baseline = data.runs.find(r => r.protocol === 'anthropic' && r.scenario === 'counted-text-and-tools'
  && r.path === 'wallet' && r.mode === 'stream' && r.variant === 'baseline');
const mutation = data.runs.find(r => r.id === baseline.id.replace('baseline/','anthropic-cache-accounting/'));
test('event order is monotone, original times and event cardinality survive spatial mapping', () => {
  const p = fabricPoints(baseline, 2, baseline.durationMs);
  assert.equal(p.length,baseline.events.length); assert.deepEqual(p.map(x=>x.t),baseline.events.map(x=>x.t));
  assert.equal(p[0].x,-6); assert.equal(p.at(-1).x,6); assert.ok(p.every((v,i)=>!i||v.x>p[i-1].x));
});
test('a variant label alone cannot manufacture divergent geometry', () => {
  assert.deepEqual(fabricPoints(baseline,2,1),fabricPoints({...baseline,variant:'anthropic-cache-accounting'},2,1));
});
test('verified failure adds separation only at the recorded terminal observation', () => {
  const a=fabricPoints(baseline,2,1); const failed={...baseline,checks:mutation.checks,status:'fail'};
  const b=fabricPoints(failed,2,1); assert.deepEqual(a.slice(0,-1),b.slice(0,-1));
  assert.equal(Number((b.at(-1).y-a.at(-1).y).toFixed(2)),1.45);
});
test('stream and whole recordings generate different structures from their actual observations',()=>{
  const whole=data.runs.find(r=>r.id===baseline.id.replace('/stream','/whole'));
  assert.notDeepEqual(fabricPoints(baseline,2,1),fabricPoints(whole,2,1));
});
test('correspondence uses event type and occurrence even when timestamps differ',()=>{
  const shifted={...baseline,events:baseline.events.map(e=>({...e,t:e.t+100}))};
  for(let i=0;i<baseline.events.length;i++) assert.equal(correspondingEvent(baseline,shifted,i),i);
  assert.equal(correspondingEvent(baseline,{...baseline,events:[]},0),-1);
});
test('playback clips by recorded time, with a partial interval between two observations',()=>{
  const run={...baseline,events:[{t:2},{t:6},{t:10}]};
  assert.ok(playbackOrdinal(run,0)<0); assert.equal(playbackOrdinal(run,2),0);
  assert.equal(playbackOrdinal(run,4),0.5); assert.equal(playbackOrdinal(run,20),2);
});
