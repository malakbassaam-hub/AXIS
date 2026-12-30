// Protocol Nexus — fine, luminous evidence topology. Ambient motion is distinct from recorded-time replay.
import * as THREE from 'three';
import { nexusGraph, relatedNodes } from './nexusModel.ts';
import type { NexusGraph } from './nexusModel.ts';
import {signalPaths,propagationDistances,selectionLight,organicOffset,TRAIL_SAMPLES} from './nexusMotion.ts';
import type {SignalPath} from './nexusMotion.ts';
import { createSceneUi } from './sceneUi.ts';
import type { Run } from './types.ts';
export interface Observatory {
  setRuns(runs:Run[]):void;setProgress(progress:number):void;select(id:string,event:number,check?:string):void;
  clearSelection():void;isolate(id:string|undefined):void;focusDivergence():void;setAmbient(enabled:boolean):void;dispose():void;
}
const DEFAULT={yaw:-.12,pitch:.18,zoom:1};
const CYAN=new THREE.Color('#0AB9F7');const COPPER=new THREE.Color('#D9915B');const WHITE=new THREE.Color('#EAF2FF');
export function createObservatory(host:HTMLElement,onSelect:(run:Run,event:number,check?:string)=>void,
  reducedMotion:boolean,onClear:()=>void=()=>{}):Observatory {
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x090f20,0);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('role','group');canvas.setAttribute('aria-roledescription','Interactive evidence network');
  canvas.setAttribute('aria-label',document.documentElement.lang==='ar'
    ?'شبكة أدلة ثلاثية الأبعاد. اختر حدثًا أو استخدم قائمة الأحداث. الأسهم للكاميرا وHome لإعادتها.'
    :'Three-dimensional evidence network. Select a node or use the event picker. Arrows rotate; Home resets.');
  host.append(canvas);const scene=new THREE.Scene();const group=new THREE.Group();scene.add(group);
  const camera=new THREE.PerspectiveCamera(39,1,0.1,100);const state={...DEFAULT};const pan=new THREE.Vector3();
  const ui=createSceneUi(host,onSelect,changeCamera);
  let graph:NexusGraph={nodes:[],edges:[],guides:[]};let runs:Run[]=[];let duration=1;let progress=1;
  let paths:SignalPath[]=[];let edgePairs:[number,number][]=[];let nodeColors:THREE.Color[]=[];
  let distances:Float32Array=new Float32Array();let arrival=new Float32Array();let selectedAt=0;let revealedAt=0;
  let layers:number[]=[];let rebuilds=0;let disposedResources=0;
  let selected='';let protocolFocus:string|undefined;let related=new Set<number>();let ambient=!reducedMotion;
  let disposed=false;let frame=0;let cameraFrame=0;let previous=0;let elapsed=0;let ticks=0;
  let settleUntil=0;
  let drag:{x:number;y:number;moved:boolean;pan:boolean}|undefined;
  let nodes:THREE.InstancedMesh|undefined;let halos:THREE.Points|undefined;let signals:THREE.Points|undefined;
  let lines:THREE.LineSegments|undefined;let guides:THREE.LineSegments|undefined;
  let opacity=new Float32Array();let positions=new Float32Array();
  const resources:{dispose():void}[]=[];const dummy=new THREE.Object3D();const color=new THREE.Color();
  const glow=document.createElement('canvas');glow.width=64;glow.height=64;
  const ctx=glow.getContext('2d')!;const gradient=ctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'rgba(255,255,255,1)');gradient.addColorStop(.13,'rgba(255,255,255,.9)');
  gradient.addColorStop(.35,'rgba(255,255,255,.18)');gradient.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);const texture=new THREE.CanvasTexture(glow);
  function keep<T extends {dispose():void}>(resource:T):T{resources.push(resource);return resource;}
  function baseColor(i:number):THREE.Color { return nodeColors[i]; }
  function lineObject(pairs:[number,number][],isGuide=false):THREE.LineSegments {
    const geometry=keep(new THREE.BufferGeometry());const p=new Float32Array(pairs.length*6);
    const c=new Float32Array(pairs.length*6);const alpha=new Float32Array(pairs.length*2);
    const along=new Float32Array(pairs.length*2),phase=new Float32Array(pairs.length*2),energy=new Float32Array(pairs.length*2);
    pairs.forEach(([a,b],i)=>{for(const [j,n] of [[0,a],[1,b]]){const node=graph.nodes[n];p.set([node.x,node.y,node.z],i*6+j*3);
      baseColor(n).toArray(c,i*6+j*3);alpha[i*2+j]=isGuide?.13:.78;along[i*2+j]=j;phase[i*2+j]=(i*.618)%1;}});
    geometry.setAttribute('position',new THREE.BufferAttribute(p,3));geometry.setAttribute('color',new THREE.BufferAttribute(c,3));
    geometry.setAttribute('alpha',new THREE.BufferAttribute(alpha,1));geometry.setAttribute('along',new THREE.BufferAttribute(along,1));
    geometry.setAttribute('phase',new THREE.BufferAttribute(phase,1));geometry.setAttribute('energy',new THREE.BufferAttribute(energy,1));
    const material=keep(new THREE.ShaderMaterial({transparent:true,depthWrite:false,
      uniforms:{time:{value:0},flow:{value:0},guide:{value:isGuide?1:0}},
      vertexShader:`attribute vec3 color;attribute float alpha;attribute float along;attribute float phase;attribute float energy;
        varying vec3 vColor;varying float vAlpha;varying float vAlong;varying float vPhase;varying float vEnergy;varying float vDepth;
        void main(){vColor=color;vAlpha=alpha;vAlong=along;vPhase=phase;vEnergy=energy;
          vec4 mv=modelViewMatrix*vec4(position,1.);vDepth=clamp((30.-(-mv.z))/18.,0.,1.);gl_Position=projectionMatrix*mv;}`,
      fragmentShader:`uniform float time;uniform float flow;uniform float guide;varying vec3 vColor;varying float vAlpha;
        varying float vAlong;varying float vPhase;varying float vEnergy;varying float vDepth;
        void main(){float band=fract(vAlong-time*(.42+vPhase*.16)+vPhase);
          float pulse=exp(-pow((band-.5)/.14,2.))*flow*(1.-guide);
          vec3 light=mix(vColor,vec3(.83,.93,1.),min(.7,pulse*.55+vEnergy*.28));
          light*=.92+pulse*.8+vEnergy*.45;
          gl_FragColor=vec4(light,min(.98,vAlpha*(.78+vDepth*.22)+pulse*.25*vAlpha));
          #include <colorspace_fragment>
        }`,
    }));return new THREE.LineSegments(geometry,material);
  }
  function pointCloud(count:number,size:number):THREE.Points {
    const geometry=keep(new THREE.BufferGeometry());geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*3),3));
    geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(count*3),3));
    return new THREE.Points(geometry,keep(new THREE.PointsMaterial({size,map:texture,transparent:true,opacity:.95,
      depthWrite:false,vertexColors:true,blending:THREE.AdditiveBlending,sizeAttenuation:true})));
  }
  function frameCamera():void {
    const box=host.getBoundingClientRect();if(!box.width||!box.height)return;
    camera.aspect=box.width/box.height;camera.updateProjectionMatrix();
    // Fit the complete evidence volume on viewport/scenario/camera changes only. Selection never calls this.
    let low=5,high=55;
    for(let iteration=0;iteration<14;iteration++){
      const d=(low+high)/2;
      camera.position.set(Math.sin(state.yaw)*d,Math.sin(state.pitch)*d,Math.cos(state.yaw)*Math.cos(state.pitch)*d);
      camera.lookAt(0,0,0);camera.updateMatrixWorld();
      const fits=graph.nodes.every(n=>{const p=new THREE.Vector3(n.x,n.y,n.z).project(camera);return Math.abs(p.x)<.91&&Math.abs(p.y)<.69&&p.z<1;});
      if(fits)high=d;else low=d;
    }
    const distance=Math.max(9,high)/state.zoom;
    camera.position.set(pan.x+Math.sin(state.yaw)*distance,pan.y+Math.sin(state.pitch)*distance,
      Math.cos(state.yaw)*Math.cos(state.pitch)*distance);camera.lookAt(pan);camera.updateProjectionMatrix();
    canvas.dataset.cameraState=JSON.stringify({...state,panX:pan.x,panY:pan.y});
    pickTargets();
  }
  function pickTargets():void {
    const box=host.getBoundingClientRect();if(!box.width||!box.height||positions.length<graph.nodes.length*3)return;
    camera.updateMatrixWorld();canvas.dataset.pickTargets=JSON.stringify(graph.nodes.flatMap((n,i)=>{
      if(n.kind==='field'||n.kind==='expectation')return [];
      const p=new THREE.Vector3().fromArray(positions,i*3).project(camera);
      return [{id:n.id,x:(p.x+1)*box.width/2,y:(1-p.y)*box.height/2}];}));
  }
  function update(delta:number):void {
    if(!nodes||!halos||!lines||!signals)return;
    const active=Boolean(selected||protocolFocus);const haloPositions=halos.geometry.getAttribute('position') as THREE.BufferAttribute;
    const haloColors=halos.geometry.getAttribute('color') as THREE.BufferAttribute;
    const reveal=ambient?Math.min(1,.2+(elapsed-revealedAt)*1.8):1;
    for(let i=0;i<arrival.length;i++)arrival[i]*=Math.exp(-delta*2.8);
    if(ambient)for(const path of paths){
      const t=(elapsed*path.speed+path.phase)%1;
      // Smooth arrival envelope; no flash, strobe or claim of a recorded event.
      arrival[path.to]=Math.max(arrival[path.to],Math.exp(-(((t-.94)/.13)**2)));
      arrival[path.from]=Math.max(arrival[path.from],Math.exp(-((t/.12)**2))*.6);
    }
    let dimmed=0,lit=0,displacement=0;
    graph.nodes.forEach((node,i)=>{
      const important=!active||related.has(i)||(protocolFocus===node.run.id);const past=(node.run.events[node.event]?.t??0)<=progress*duration;
      const propagation=selected&&important&&ambient?selectionLight(distances[i],elapsed-selectedAt):1;
      const target=important?(past||selected?.startsWith(node.run.id)?1:.54):.12;
      opacity[i]+=(target-opacity[i])*Math.min(1,delta*7);if(opacity[i]<.5)dimmed++;
      const offset=organicOffset(node,elapsed,layers[i]);
      displacement=Math.max(displacement,Math.hypot(...offset));
      positions.set([node.x+offset[0],node.y+offset[1],node.z+offset[2]],i*3);dummy.position.fromArray(positions,i*3);
      const energy=arrival[i]*(important?1:.14),light=important?(.52+propagation*.48):1;
      if(energy>.35&&important)lit++;
      dummy.scale.setScalar((node.kind==='field'?.63:node.kind==='expectation'?1.02:1.16)*(1+energy*.17));dummy.updateMatrix();nodes!.setMatrixAt(i,dummy.matrix);
      const depth=THREE.MathUtils.clamp(.84+(node.z+4)*.025,.8,1.08);
      color.copy(baseColor(i)).lerp(WHITE,node.id===selected?.98:.32+energy*.55).multiplyScalar(opacity[i]*light*depth*reveal);
      nodes!.setColorAt(i,color);haloPositions.setXYZ(i,dummy.position.x,dummy.position.y,dummy.position.z);
      color.copy(baseColor(i)).lerp(WHITE,energy*.3).multiplyScalar(opacity[i]*light*reveal*(.6+energy*1.25+(node.id===selected?.55:0)));
      haloColors.setXYZ(i,color.r,color.g,color.b);
    });
    nodes.instanceMatrix.needsUpdate=true;if(nodes.instanceColor)nodes.instanceColor.needsUpdate=true;
    haloPositions.needsUpdate=true;haloColors.needsUpdate=true;
    const applyLines=(object:THREE.LineSegments,pairs:[number,number][],guide:boolean)=>{
      const p=object.geometry.getAttribute('position') as THREE.BufferAttribute,a=object.geometry.getAttribute('alpha') as THREE.BufferAttribute;
      const e=object.geometry.getAttribute('energy') as THREE.BufferAttribute;
      pairs.forEach(([from,to],i)=>{
        const strength=Math.min(opacity[from],opacity[to]);
        const selectedEdge=active&&(related.has(from)&&related.has(to)||protocolFocus===graph.nodes[from].run.id&&protocolFocus===graph.nodes[to].run.id);
        const propagation=selectedEdge&&selected&&ambient?Math.min(selectionLight(distances[from],elapsed-selectedAt),selectionLight(distances[to],elapsed-selectedAt)):1;
        const alpha=(guide?.12:graph.edges[i]?.kind==='comparison'?.57:.81)*strength*reveal*(selectedEdge?.68+propagation*.32:1);
        for(const [j,n] of [[0,from],[1,to]]){
          p.setXYZ(i*2+j,positions[n*3],positions[n*3+1],positions[n*3+2]);a.setX(i*2+j,alpha);
          e.setX(i*2+j,(arrival[n]*.6+(selectedEdge?propagation*.65:0))*strength);
        }
      });p.needsUpdate=true;a.needsUpdate=true;e.needsUpdate=true;
      const material=object.material as THREE.ShaderMaterial;material.uniforms.time.value=elapsed;material.uniforms.flow.value=ambient?1:0;
    };
    applyLines(lines,edgePairs,false);if(guides)applyLines(guides,graph.guides,true);
    const sp=signals.geometry.getAttribute('position') as THREE.BufferAttribute,sc=signals.geometry.getAttribute('color') as THREE.BufferAttribute;
    let activePulses=0;
    paths.forEach((path,i)=>{
      const t=(elapsed*path.speed+path.phase)%1,a=path.from*3,b=path.to*3;
      const strength=Math.min(opacity[path.from],opacity[path.to]);if(strength>.5)activePulses++;
      for(let k=0;k<TRAIL_SAMPLES;k++){
        const at=Math.max(0,t-k*.035),index=i*TRAIL_SAMPLES+k;
        sp.setXYZ(index,THREE.MathUtils.lerp(positions[a],positions[b],at),THREE.MathUtils.lerp(positions[a+1],positions[b+1],at),THREE.MathUtils.lerp(positions[a+2],positions[b+2],at));
        color.copy(baseColor(path.to)).lerp(WHITE,k===0?.85:.35).multiplyScalar(strength*reveal*(ambient?1.8*Math.exp(-k*.64):0));
        sc.setXYZ(index,color.r,color.g,color.b);
      }
    });sp.needsUpdate=true;sc.needsUpdate=true;
    canvas.dataset.dimmedNodes=String(dimmed);canvas.dataset.selectedNode=selected;canvas.dataset.ambient=String(ambient);
    canvas.dataset.minNodeOpacity=String(opacity.length?Math.min(...opacity):1);
    canvas.dataset.activePulses=String(ambient?activePulses:0);canvas.dataset.illuminatedNodes=String(lit);
    canvas.dataset.motionTime=elapsed.toFixed(3);canvas.dataset.geometryDisplacement=displacement.toFixed(4);
    canvas.dataset.selectionWave=(elapsed-selectedAt).toFixed(3);canvas.dataset.resourceDisposals=String(disposedResources);
  }
  function draw(delta=.016):void {
    if(disposed)return;update(delta);renderer.render(scene,camera);ui.project(camera);ticks++;
    canvas.dataset.renderFrame=String(ticks);canvas.dataset.renderCalls=String(renderer.info.render.calls);
    canvas.dataset.triangles=String(renderer.info.render.triangles);canvas.dataset.geometryCount=String(renderer.info.memory.geometries);
    canvas.dataset.recordedEvents=String(graph.nodes.filter(n=>n.kind!=='expectation'&&n.kind!=='field').length);
    canvas.dataset.fieldNodes=String(graph.nodes.filter(n=>n.kind==='field').length);
    canvas.dataset.totalNodes=String(graph.nodes.length);canvas.dataset.totalEdges=String(graph.edges.length);
  }
  function loop(time:number):void {
    if(disposed)return;frame=requestAnimationFrame(loop);if(document.hidden||host.hidden||host.offsetParent===null)return;
    if(!ambient&&time>settleUntil)return;
    const delta=previous?Math.min(.1,(time-previous)/1000):.033;if(previous&&time-previous<32)return;previous=time;
    if(ambient)elapsed+=delta;draw(delta);
  }
  function transition(target:typeof DEFAULT):void {
    cancelAnimationFrame(cameraFrame);const start={...state};const started=performance.now();
    const step=(time:number)=>{const t=reducedMotion?1:THREE.MathUtils.clamp((time-started)/1000*3,0,1),e=1-(1-t)**3;
      for(const key of ['yaw','pitch','zoom'] as const)state[key]=start[key]+(target[key]-start[key])*e;
      if(t===1)Object.assign(state,target);frameCamera();draw();if(t<1)cameraFrame=requestAnimationFrame(step);};cameraFrame=requestAnimationFrame(step);
  }
  function changeCamera(action:string):void {
    const target={...state};if(action==='reset'){Object.assign(target,DEFAULT);pan.set(0,0,0);}
    if(action==='left')target.yaw-=.2;if(action==='right')target.yaw+=.2;if(action==='top')target.pitch=target.pitch>.9?.12:1.2;
    if(action==='zoom-in')target.zoom=Math.min(1.6,target.zoom+.12);if(action==='zoom-out')target.zoom=Math.max(.7,target.zoom-.12);transition(target);
  }
  function clear():void{group.clear();resources.splice(0).forEach(r=>{r.dispose();disposedResources++;});nodes=undefined;halos=undefined;signals=undefined;lines=undefined;guides=undefined;}
  function setRuns(value:Run[]):void {
    clear();runs=value;duration=Math.max(.001,...runs.map(r=>r.durationMs));graph=nexusGraph(runs);selected='';related.clear();
    positions=new Float32Array(graph.nodes.length*3);opacity=new Float32Array(graph.nodes.length).fill(1);
    arrival=new Float32Array(graph.nodes.length);distances=new Float32Array(graph.nodes.length).fill(Infinity);
    layers=graph.nodes.map(n=>runs.findIndex(r=>r.id===n.run.id));
    nodeColors=graph.nodes.map(n=>CYAN.clone().lerp(COPPER,THREE.MathUtils.smoothstep(n.u,.32,1)).lerp(WHITE,n.kind==='expectation'?.18:0));
    nodes=new THREE.InstancedMesh(keep(new THREE.SphereGeometry(.049,8,6)),keep(new THREE.MeshBasicMaterial({color:0xffffff})),graph.nodes.length);
    nodes.frustumCulled=false;nodes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(nodes);
    halos=pointCloud(graph.nodes.length,.52);halos.frustumCulled=false;group.add(halos);
    edgePairs=graph.edges.map(e=>[e.from,e.to]);lines=lineObject(edgePairs);group.add(lines);guides=lineObject(graph.guides,true);group.add(guides);
    paths=signalPaths(graph);signals=pointCloud(paths.length*TRAIL_SAMPLES,.38);signals.frustumCulled=false;group.add(signals);
    revealedAt=elapsed;rebuilds++;settleUntil=performance.now()+750;
    canvas.dataset.rebuilds=String(rebuilds);canvas.dataset.signalPaths=String(paths.length);canvas.dataset.trailSamples=String(TRAIL_SAMPLES);
    canvas.dataset.fabricFingerprint=JSON.stringify(graph.nodes.map(n=>[n.kind,n.x,n.y,n.z,n.failed]));
    canvas.dataset.topologyFingerprint=JSON.stringify(graph.edges);
    ui.setRuns(runs,duration);frameCamera();draw();pickTargets();
  }
  const resize=()=>{const box=host.getBoundingClientRect();if(box.width&&box.height)renderer.setSize(box.width,box.height);frameCamera();draw();};
  const observer=new ResizeObserver(resize);observer.observe(host);
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;cancelAnimationFrame(cameraFrame);
    drag={x:e.clientX,y:e.clientY,moved:false,pan:e.shiftKey};canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)<4)return;
    drag.moved=true;drag.x=e.clientX;drag.y=e.clientY;if(drag.pan){pan.x-=dx*.012;pan.y+=dy*.012;}
    else{state.yaw-=dx*.004;state.pitch=THREE.MathUtils.clamp(state.pitch+dy*.003,-.5,1.2);}frameCamera();draw();});
  canvas.addEventListener('pointerup',e=>{const moved=drag?.moved;drag=undefined;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(moved)return;
    const box=canvas.getBoundingClientRect();const hit=graph.nodes.map((n,i)=>{const p=new THREE.Vector3().fromArray(positions,i*3).project(camera);
      return {n,d:Math.hypot((p.x+1)*box.width/2+box.left-e.clientX,(1-p.y)*box.height/2+box.top-e.clientY)};}).filter(v=>v.d<17).sort((a,b)=>a.d-b.d)[0];
    if(hit)onSelect(hit.n.run,hit.n.event,hit.n.field?'field:'+hit.n.field:hit.n.check);else onClear();});
  canvas.addEventListener('pointercancel',()=>{drag=undefined;});
  canvas.addEventListener('keydown',e=>{const action=({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'top',ArrowDown:'top',Home:'reset','+':'zoom-in','=':'zoom-in','-':'zoom-out'} as Record<string,string>)[e.key];if(action){e.preventDefault();changeCamera(action);}if(e.key==='Escape')onClear();});
  frame=requestAnimationFrame(loop);resize();
  return {setRuns,setProgress(value){progress=value;if(!ambient)draw();},select(id,event,check){const hit=graph.nodes.find(n=>n.run.id===id&&n.event===event&&(check?.startsWith('field:')?n.field===check.slice(6):check?n.check===check:!n.check&&!n.field));
      settleUntil=performance.now()+750;
      const next=hit?.id??'';if(next!==selected)selectedAt=elapsed;selected=next;related=relatedNodes(graph,selected);distances=propagationDistances(graph,selected,related);ui.select(id,event,check);draw();},
    clearSelection(){selected='';protocolFocus=undefined;related.clear();ui.select('',-1);settleUntil=performance.now()+750;draw();},
    isolate(id){protocolFocus=id;ui.focus(id??'');canvas.dataset.isolated=id??'';settleUntil=performance.now()+750;draw();},
    focusDivergence(){const hit=graph.nodes.find(n=>n.failed&&n.kind==='expectation');if(hit)onSelect(hit.run,hit.event,hit.check);},
    setAmbient(value){ambient=value&&!matchMedia('(prefers-reduced-motion: reduce)').matches;previous=0;draw();},
    dispose(){disposed=true;cancelAnimationFrame(frame);cancelAnimationFrame(cameraFrame);observer.disconnect();ui.dispose();clear();texture.dispose();renderer.dispose();renderer.forceContextLoss();canvas.remove();},
  };
}
