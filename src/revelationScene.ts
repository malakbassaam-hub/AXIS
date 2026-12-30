// Explicitly illustrative, bounded seven-second optical study. Shares Three.js with the investigation scene.
import * as THREE from 'three';
export function mountRevelation(host: HTMLElement): () => void {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.2)); renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  host.append(renderer.domElement);
  const scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 100);
  const dark = new THREE.Color(0x0b1020); const light = new THREE.Color(0x090f20); scene.background = dark.clone();
  scene.add(new THREE.HemisphereLight(0xe6f8ff, 0x17233a, 3));
  const key = new THREE.DirectionalLight(0x83e5e4, 4); key.position.set(0, 8, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 5); rim.position.set(-7, 2, -2); scene.add(rim);
  const surfaces: THREE.Group[] = []; const curves: THREE.CatmullRomCurve3[] = [];
  for (let layer = 0; layer < 9; layer++) {
    const points = Array.from({ length: 45 }, (_, i) => {
      const u = i / 44;
      return new THREE.Vector3(-11 + u * 22, Math.sin(u * Math.PI * 2 + layer * 0.32) * 1.15,
        (layer - 4) * 0.4 + Math.sin(u * Math.PI * 2 + layer * 0.58) * 1.2);
    });
    const curve = new THREE.CatmullRomCurve3(points); curves.push(curve); const group = new THREE.Group(); surfaces.push(group); scene.add(group);
    const color = layer === 5 ? 0xd8aa59 : layer % 2 ? 0x168dcd : 0x14b8a6;
    group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 110, 0.018, 5, false),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5, metalness: 0.5, roughness: 0.25 })));
    const vertices: number[] = []; const indices: number[] = [];
    for (let i = 0; i <= 100; i++) {
      const p = curve.getPoint(i / 100); vertices.push(p.x,p.y,p.z-0.13,p.x,p.y,p.z+0.13);
      if (i < 100) { const a=i*2; indices.push(a,a+1,a+2,a+1,a+3,a+2); }
    }
    const shape = new THREE.BufferGeometry(); shape.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    shape.setIndex(indices); shape.computeVertexNormals();
    group.add(new THREE.Mesh(shape,new THREE.MeshPhysicalMaterial({color,metalness:0.35,roughness:0.2,
      clearcoat:1,transparent:true,opacity:0.24,side:THREE.DoubleSide,depthWrite:false})));
  }
  const signal = new THREE.Mesh(new THREE.SphereGeometry(0.065,12,8),new THREE.MeshBasicMaterial({color:0xffffff})); scene.add(signal);
  let frame=0; let disposed=false; const started=performance.now(); let previous=0;
  const animate=(time:number)=>{
    if(disposed)return; frame=requestAnimationFrame(animate); if(time-previous<32)return; previous=time;
    // A RAF timestamp describes the start of its frame and can predate initialization within that frame.
    const t=Math.max(0,(time-started)/1000); const u=Math.min(1,t/4.8);
    camera.position.set(-5*(1-u),2+3*u,10+3*u); camera.lookAt(-3*(1-u),0,0);
    signal.position.copy(curves[3].getPoint(Math.min(1,t/2.6)));
    surfaces[5].position.y=t>3?Math.sin(Math.min(1,(t-3)/1.1)*Math.PI/2)*0.85:0;
    (scene.background as THREE.Color).lerpColors(dark,light,THREE.MathUtils.smoothstep(t,4.1,6));
    renderer.render(scene,camera);
  }; frame=requestAnimationFrame(animate);
  return ()=>{disposed=true;cancelAnimationFrame(frame);scene.traverse(o=>{const m=o as THREE.Mesh;m.geometry?.dispose();
    if(m.material)(Array.isArray(m.material)?m.material:[m.material]).forEach(v=>v.dispose());});
    renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove();};
}
