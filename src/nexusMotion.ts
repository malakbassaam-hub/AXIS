// Illustrative lighting schedules over existing evidence edges; these are never execution observations.
import type {NexusGraph,NexusNode} from './nexusModel.ts';
export interface SignalPath {from:number;to:number;phase:number;speed:number}
export const TRAIL_SAMPLES=5;
export function signalPaths(graph:NexusGraph):SignalPath[] {
  const candidates=graph.edges.filter(edge=>edge.kind!=='comparison');
  const count=Math.min(96,candidates.length);
  return Array.from({length:count},(_,i)=>{
    const edge=candidates[Math.floor(i*candidates.length/count)];
    return {from:edge.from,to:edge.to,phase:(i*.61803398875)%1,speed:.32+(i%7)*.027};
  });
}
// Undirected semantic hop distance: used only to reveal related evidence, never as a traffic direction.
export function propagationDistances(graph:NexusGraph,id:string,related:Set<number>):Float32Array {
  const distances=new Float32Array(graph.nodes.length).fill(Infinity);
  const start=graph.nodes.findIndex(node=>node.id===id);if(start<0)return distances;
  const adjacent=Array.from({length:graph.nodes.length},()=>[] as number[]);
  for(const edge of graph.edges)if(related.has(edge.from)&&related.has(edge.to)) {
    adjacent[edge.from].push(edge.to);adjacent[edge.to].push(edge.from);
  }
  const queue=[start];distances[start]=0;
  for(let head=0;head<queue.length;head++)for(const next of adjacent[queue[head]])if(!Number.isFinite(distances[next])) {
    distances[next]=distances[queue[head]]+1;queue.push(next);
  }
  return distances;
}
export function selectionLight(distance:number,seconds:number):number {
  if(!Number.isFinite(distance))return 0;
  const start=Math.min(1.35,distance*.065);const t=Math.max(0,Math.min(1,(seconds-start)/.34));
  return t*t*(3-2*t);
}
export function organicOffset(node:NexusNode,seconds:number,layer:number):[number,number,number] {
  const phase=layer*.83+node.u*2.4;
  const wave=(rate:number,shift:number)=>Math.sin(seconds*rate+phase+shift)-Math.sin(phase+shift);
  // Every offset is bounded; node IDs, links, rest positions, camera and evidence remain unchanged.
  return [wave(.63,0)*.055+node.x*Math.sin(seconds*.62+layer)*.008,
    wave(.79,1.3)*.11,wave(.52,2.2)*.09];
}
