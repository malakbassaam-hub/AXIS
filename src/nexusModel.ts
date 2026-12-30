// Evidence graph and deterministic spatial composition. Comparison/grouping links are never traffic claims.
import { eventKind } from './continuumModel.ts';
import type { EventKind } from './continuumModel.ts';
import type { Run } from './types.ts';
export interface NexusNode { id: string; run: Run; event: number; check?: string; field?: string; kind: EventKind | 'expectation' | 'field'; x: number; y: number; z: number; u: number; failed: boolean }
export interface NexusEdge { from: number; to: number; kind: 'sequence' | 'assertion' | 'comparison' | 'category' | 'contains' }
export interface NexusGraph { nodes: NexusNode[]; edges: NexusEdge[]; guides: [number, number][] }
export const MAX_RECORDED_FIELDS=5;
function noise(value: string): number {
  let n = 2166136261;
  for (const c of value) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return (n >>> 0) / 4294967295;
}
export function recordedFields(payload: unknown): {pointer:string;value:unknown}[] {
  const output:{pointer:string;value:unknown}[]=[];let visited=0;
  const names=new Set(['text','content','arguments','partial_json','input_tokens','output_tokens','cache_read_input_tokens',
    'prompt_tokens','completion_tokens','finish_reason','stop_reason','finish','promptTokenCount','candidatesTokenCount','cachedContentTokenCount','name']);
  const walk=(value:unknown,path:string,depth:number)=>{
    if(!value||typeof value!=='object'||depth>6||output.length>=MAX_RECORDED_FIELDS||visited>160)return;
    for(const [key,item] of Object.entries(value)){
      visited++;if(output.length>=MAX_RECORDED_FIELDS||visited>160)return;
      const pointer=path+'/'+key.replaceAll('~','~0').replaceAll('/','~1');
      if(names.has(key)&&item!==undefined&&(item===null||typeof item!=='object'))output.push({pointer,value:item});
      else walk(item,pointer,depth+1);
    }
  };walk(payload,'',0);return output;
}
export function fieldValue(payload: unknown,pointer:string):unknown {
  let value=payload;for(const part of pointer.split('/').slice(1)){
    if(!value||typeof value!=='object')return undefined;
    value=(value as Record<string,unknown>)[part.replaceAll('~1','/').replaceAll('~0','~')];
  }return value;
}
export function nexusGraph(runs: Run[]): NexusGraph {
  const nodes: NexusNode[] = []; const edges: NexusEdge[] = []; const guides: [number,number][] = [];
  const comparisons = new Map<string, number>();
  runs.forEach((run, layer) => {
    const eventNodes: number[] = []; const category = new Map<string,number>();
    run.events.forEach((event,index) => {
      const u = index / Math.max(1,run.events.length-1); const kind=eventKind(event);
      const key=`${run.protocol}/${event.type}/${index}`; const failed=run.status!=='pass' && ['finish','error'].includes(kind);
      const id=nodes.length;
      nodes.push({id:`${run.id}/event/${index}`,run,event:index,kind,u,failed,
        x:-6+11.4*u+(noise(key)-0.5)*0.65,
        y:(Math.sin(u*5.5+layer*1.35)*1.45+Math.cos(u*12+layer)*0.45+(noise(key+'y')-0.5)*0.9)*1.4+(failed?0.45:0),
        z:Math.cos(u*5+layer*1.6)*2.0+Math.sin(u*11+layer*0.5)*0.65+(noise(key+'z')-0.5)*0.8});
      eventNodes.push(id);
      if(index)edges.push({from:eventNodes[index-1],to:id,kind:'sequence'});
      const previous=category.get(kind);
      if(previous!==undefined && previous!==eventNodes[index-1])edges.push({from:previous,to:id,kind:'category'});
      category.set(kind,id);
      const fields=recordedFields(event.payload);const fieldIds:number[]=[];
      fields.forEach((field,j)=>{
        const origin=nodes[id];const angle=j*2.12+noise(key+'field')*6.28;const fieldId=nodes.length;
        nodes.push({id:`${run.id}/event/${index}/field${field.pointer}`,run,event:index,field:field.pointer,kind:'field',u,failed:false,
          x:origin.x+Math.cos(angle)*.58,y:origin.y+Math.sin(angle)*.62,z:origin.z+Math.sin(angle+1.3)*.85});
        fieldIds.push(fieldId);edges.push({from:id,to:fieldId,kind:'contains'});
      });
      if(fieldIds.length>1){guides.push([fieldIds[0],fieldIds[1]]);if(fieldIds.length>2)guides.push([fieldIds[1],fieldIds[2]],[fieldIds[2],fieldIds[0]]);}
      // Fine non-semantic triangular construction guides. They are explicitly identified as spatial mesh detail.
      if(index>=2 && index%2===0)guides.push([eventNodes[index-2],id]);
    });
    const end=eventNodes.at(-1); if(end===undefined)return;
    run.checks.forEach((check,i)=>{
      const origin=nodes[end];const angle=i*1.8+layer*0.85;const id=nodes.length;
      nodes.push({id:`${run.id}/check/${check.id}`,run,event:run.events.length-1,check:check.id,kind:'expectation',u:1,
        x:origin.x+0.8+Math.cos(angle)*0.65,y:origin.y+Math.sin(angle)*1.15+(check.status!=='pass'?0.5:0),
        z:origin.z+Math.cos(angle+0.8)*1.1,failed:check.status!=='pass'});
      edges.push({from:end,to:id,kind:'assertion'});
      const other=comparisons.get(check.id);
      if(other!==undefined)edges.push({from:other,to:id,kind:'comparison'});
      comparisons.set(check.id,id);
    });
  });
  return {nodes,edges,guides};
}
export function relatedNodes(graph:NexusGraph,id:string):Set<number> {
  const node=graph.nodes.find(n=>n.id===id);const related=new Set<number>();if(!node)return related;
  graph.nodes.forEach((n,i)=>{if(n.run.id===node.run.id || (node.check && n.check===node.check))related.add(i);});
  return related;
}
