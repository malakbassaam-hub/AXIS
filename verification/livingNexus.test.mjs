import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {nexusGraph,relatedNodes,MAX_RECORDED_FIELDS} from '../src/nexusModel.ts';
import {signalPaths,propagationDistances,selectionLight,organicOffset} from '../src/nexusMotion.ts';
const data=JSON.parse(readFileSync(new URL('../public/evidence.json',import.meta.url),'utf8'));
const runs=data.runs.filter(r=>r.scenario==='english-text-and-tools'&&r.path==='web-account'&&r.mode==='stream'&&r.variant==='baseline');
const graph=nexusGraph(runs);
test('all approved 2.1 rest positions and semantic edges survive the added real fields',()=>{
 const approved=JSON.parse(readFileSync(new URL('./approved-nexus.json',import.meta.url),'utf8'));
 const byId=new Map(graph.nodes.map(n=>[n.id,n]));
 for(const n of approved.nodes){const current=byId.get(n.id);assert.ok(current);for(const k of ['x','y','z','kind'])assert.equal(current[k],n[k]);}
 const edges=new Set(graph.edges.map(e=>JSON.stringify({from:graph.nodes[e.from].id,to:graph.nodes[e.to].id,kind:e.kind})));
 for(const e of approved.edges)assert.ok(edges.has(JSON.stringify(e)));
 assert.ok(graph.nodes.length>approved.nodes.length);assert.equal(MAX_RECORDED_FIELDS,5);
});
test('simultaneous ambient paths use only actual semantic edges and bounded staggered schedules',()=>{
 const paths=signalPaths(graph);assert.ok(paths.length>=32&&paths.length<=96);
 assert.ok(new Set(paths.map(p=>p.phase)).size>16);
 for(const path of paths){assert.ok(graph.edges.some(e=>e.from===path.from&&e.to===path.to&&e.kind!=='comparison'));assert.ok(path.speed>=.32&&path.speed<.5);}
});
test('selection illumination advances by semantic hops only within related nodes',()=>{
 const id=graph.nodes[0].id,related=relatedNodes(graph,id),distance=propagationDistances(graph,id,related);
 assert.equal(distance[0],0);assert.equal(selectionLight(0,0),0);assert.equal(selectionLight(0,.4),1);
 assert.ok(selectionLight(1,.2)<selectionLight(0,.2));assert.equal(selectionLight(Infinity,20),0);
 distance.forEach((d,i)=>{if(Number.isFinite(d))assert.ok(related.has(i));});
 assert.ok([...distance].some(d=>d>0&&Number.isFinite(d)));
});
test('organic motion remains bounded without changing evidence rest positions',()=>{
 const original=JSON.stringify(graph);
 for(let t=0;t<60;t+=.27)graph.nodes.forEach((n,i)=>assert.ok(Math.hypot(...organicOffset(n,t,i%4))<.5));
 assert.equal(JSON.stringify(graph),original);assert.notDeepEqual(organicOffset(graph.nodes[10],1,0),organicOffset(graph.nodes[10],2,0));
});
