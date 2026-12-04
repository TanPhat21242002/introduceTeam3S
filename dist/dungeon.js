import { T } from './model.js';

export function makeDungeon() {
  const scene = new T.Scene();
  scene.background = new T.Color(0x100d16);
  scene.fog = new T.FogExp2(0x191521, .054);
  const camera = new T.PerspectiveCamera(37, 1, .1, 55);
  const stone = new T.MeshStandardMaterial({color:0x3c3442, roughness:1});
  const trim = new T.MeshStandardMaterial({color:0x5a4650, roughness:.88});
  const dark = new T.MeshStandardMaterial({color:0x201b28, roughness:1});
  const gold = new T.MeshStandardMaterial({color:0xff934a, emissive:0xf46a25, emissiveIntensity:.58, roughness:.68});
  const block = new T.BoxGeometry(1,1,1);
  function sculpt(geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    scene.add(mesh);
    return mesh;
  }
  function brick(x,y,z,w,h,d,material=stone) {
    const mesh = sculpt(block,material,x,y,z);
    mesh.scale.set(w,h,d);
    return mesh;
  }
  const shell = [];
  for (let row=0;row<11;row++) {
    for (let col=-7;col<=7;col++) shell.push([col*1.18+row%2*.59,row*.66+.30,-6.8,1.15,.63,.50]);
  }
  for (let row=0;row<13;row++) {
    for (let col=-7;col<=7;col++) shell.push([col*1.18+row%2*.59,-.16,row*1.16-6.8,1.15,.30,1.13]);
  }
  const masonry = new T.InstancedMesh(block,new T.MeshStandardMaterial({roughness:.96}),shell.length);
  const transform = new T.Object3D();
  const tints = [0x2e2937,0x39313c,0x493c44,0x302b36,0x372f38].map(color=>new T.Color(color));
  shell.forEach(([x,y,z,w,h,d],index)=>{
    transform.position.set(x,y,z);
    transform.scale.set(w,h,d);
    transform.updateMatrix();
    masonry.setMatrixAt(index,transform.matrix);
    masonry.setColorAt(index,tints[(index*17+Math.floor(index/15))%tints.length]);
  });
  scene.add(masonry);

  for (const side of [-1,1]) {
    brick(side*7.4,3.3,-2.4,.57,6.6,9.25,dark);
    for (const [x,z] of [[4.65,-3.9],[6.05,-.5]]) {
      for (let course=0;course<10;course++) brick(side*x,.57+course*.49,z,.59,.47,.65);
      for (const [y,w,h] of [[.13,1.00,.25],[.34,.83,.15],[5.45,.88,.20],[5.64,1.03,.13]]) brick(side*x,y,z,w,h,w,trim);
    }
  }

  // Dark opening framed by individual voussoirs.
  const archZ = -6.43;
  brick(0,1.1,archZ,3.06,2.2,.13,dark);
  const archShape = new T.Shape();
  archShape.absarc(0,0,1.53,0,Math.PI,false);
  archShape.closePath();
  sculpt(new T.ShapeGeometry(archShape),dark,0,2.19,archZ+.07);
  for (const side of [-1,1]) {
    for(let i=0;i<5;i++) brick(side*1.65,.23+i*.47,archZ+.15,.46,.45,.45,trim);
  }
  for(let i=0;i<=10;i++) {
    const angle=i*Math.PI/10;
    const slab=brick(Math.cos(angle)*1.66,2.52+Math.sin(angle)*1.66,archZ+.17,.45,.42,.49,trim);
    slab.rotation.z=angle-Math.PI/2;
  }

  sculpt(new T.CylinderGeometry(2.02,2.20,.30,32),dark,0,.16,.2);
  sculpt(new T.CylinderGeometry(1.93,2.01,.15,32),trim,0,.36,.2);
  const seal = sculpt(new T.TorusGeometry(1.68,.016,8,80),gold,0,.442,.2);
  seal.rotation.x = -Math.PI/2;
  for (let i=0;i<20;i++) {
    const angle=i*Math.PI/10;
    const mark = brick(Math.cos(angle)*1.75,.448,.2+Math.sin(angle)*1.75,.03,.015,.17,gold);
    mark.rotation.y = -angle;
  }

  const fill = new T.DirectionalLight(0x9c9bdb,1.45);
  fill.position.set(1,4,6);
  const back = new T.PointLight(0x7c67ee,48,13,2);
  back.position.set(0,3.4,-4.6);
  scene.add(fill,back,new T.HemisphereLight(0x786d99,0x3c2532,1.25));

  const flameShape = new T.IcosahedronGeometry(.25,1);
  const flameMaterial = new T.MeshBasicMaterial({color:0xffbc69, transparent:true, opacity:.92});
  const coreMaterial = new T.MeshBasicMaterial({color:0xffe4a8});
  const torches = [-1,1].map((side,index)=>{
    const x=side*4.05, z=-3.66, y=2.74;
    brick(x,y-.38,z,.13,.65,.15,dark).rotation.z = side*.15;
    sculpt(new T.CylinderGeometry(.21,.10,.18,10),trim,x,y-.15,z);
    const flame = sculpt(flameShape,flameMaterial,x,y+.17,z);
    const core = sculpt(flameShape,coreMaterial,x,y+.10,z+.10);
    const light = new T.PointLight(0xff8a49,28,9,2);
    light.position.set(x,y+.26,z+.34);
    scene.add(light);
    return {flame,core,light,index};
  });

  const emberMap = document.createElement('canvas');
  emberMap.width=emberMap.height=32;
  const pen=emberMap.getContext('2d');
  const glow=pen.createRadialGradient(16,16,0,16,16,16);
  glow.addColorStop(0,'#fff9d9'); glow.addColorStop(.25,'#ffb06e'); glow.addColorStop(1,'#ff783000');
  pen.fillStyle=glow; pen.fillRect(0,0,32,32);
  const texture=new T.CanvasTexture(emberMap);
  texture.colorSpace=T.SRGBColorSpace;
  const positions=new Float32Array(57*3);
  const particles=new T.BufferGeometry();
  particles.setAttribute('position',new T.BufferAttribute(positions,3));
  const embers=new T.Points(particles,new T.PointsMaterial({
    map:texture, size:.102, transparent:true, opacity:.74, blending:T.AdditiveBlending, depthWrite:false,
  }));
  embers.frustumCulled=false;
  scene.add(embers);

  return {
    draw(renderer,aspect,time,x,y,entry) {
      camera.aspect=aspect;
      camera.fov=aspect<.85 ? 43 : 37;
      camera.updateProjectionMatrix();
      camera.position.set(x*.8,3.22+y*.40,10.3+entry*2.1+Math.max(0,1-aspect)*1.8);
      camera.lookAt(x*.12,2.03,-1.1);
      for (const {flame,core,light,index} of torches) {
        const flicker=Math.sin(time*12+index*3)*.11+Math.sin(time*19+index)*.08;
        flame.scale.set(.64-flicker*.25,1.21+flicker,.64);
        flame.rotation.z=Math.sin(time*5+index)*.16;
        core.scale.set(.36,.68+flicker,.42);
        light.intensity=29+flicker*42;
      }
      for(let i=0;i<positions.length;i+=3) {
        const n=i/3;
        positions[i]=Math.sin(n*8.84+time*.13)*6.4;
        positions[i+1]=.28+(n*.271+time*(.19+n%5*.058))%4.77;
        positions[i+2]=Math.cos(n*7.5)*5.4;
      }
      particles.attributes.position.needsUpdate=true;
      renderer.render(scene,camera);
    },
  };
}
