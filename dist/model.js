import * as T from './assets/three.module.js';

export { T };
const materials = new Map();
const cube = new T.BoxGeometry();
function material(color, glow = 0) {
  const key = `${color}:${glow}`;
  if (!materials.has(key)) materials.set(key, new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: glow, roughness: .66 }));
  return materials.get(key);
}

function box(parent, x, y, z, w, h, d, color, glow = 0) {
  const mesh = new T.Mesh(cube, material(color, glow));
  mesh.position.set(x,y,z);
  mesh.scale.set(w,h,d);
  parent.add(mesh);
  return mesh;
}

function roundSlab(parent, x, y, z, w, d, h, color, radius) {
  const s = new T.Shape();
  s.moveTo(0,0); s.lineTo(w,0); s.lineTo(w,d-radius);
  s.quadraticCurveTo(w,d,w-radius,d); s.lineTo(radius,d);
  s.quadraticCurveTo(0,d,0,d-radius); s.closePath();
  const mesh = new T.Mesh(new T.ExtrudeGeometry(s, {depth:h,bevelEnabled:false,curveSegments:10}), material(color));
  mesh.rotation.x = Math.PI / 2;
  mesh.position.set(x-w/2,y+h/2,z-d/2);
  parent.add(mesh);
}

const leaf = new T.IcosahedronGeometry(1,1);
function plant(parent, x, z, size = 1) {
  box(parent,x,.34*size,z,.13*size,.68*size,.13*size,0x70554b);
  for (const [dx, y, dz, s] of [[0,.83,0,.40],[-.19,.64,.12,.29],[.21,.71,-.09,.33],[.04,1.03,.07,.27]]) {
    const mesh = new T.Mesh(leaf, material(dx < 0 ? 0x46917c : 0x24685d));
    mesh.position.set(x+dx*size,y*size,z+dz*size);
    mesh.scale.set(s*size,s*size*1.12,s*size);
    parent.add(mesh);
  }
}

function label(parent, value, x, y, z, width, size, flat = false, align = 'center') {
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#caedf6'; ctx.font = '700 86px system-ui';
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(value, align === 'left' ? 9 : 384, 66, 748);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(new T.PlaneGeometry(width,size),new T.MeshBasicMaterial({ map, transparent:true, depthWrite:false }));
  sign.position.set(x,y,z);
  if (flat) sign.rotation.x = -Math.PI/2;
  parent.add(sign);
}

export function makeTower() {
  const group = new T.Group();
  const tower = new T.Group();
  group.add(tower);
  box(group,0,-.64,0,19,.72,15,0x13273b);
  box(group,0,-.26,0,18.85,.11,14.85,0x2b465c);
  box(group,0,-.17,0,18.5,.11,14.5,0x203a47);
  box(group,0,-.09,5.1,18.4,.10,3.9,0x233951);
  box(group,0,-.03,6.92,18.5,.06,.035,0x57dce2,.8);
  for(let i=-8;i<=8;i+=2) box(group,i,-.02,5.91,.81,.035,.055,0x67808d);
  for(const [x,z,s] of [[-7.5,3,2.25],[7.7,2.7,2.4],[7.6,-3,1.75],[-7,-4.1,1.65],[-5.8,4,1.3],[6.5,4,1.1]]) plant(group,x,z,s);
  box(tower,0,8.65,-.35,11.1,15.15,7.2,0x435768);
  box(tower,.18,.97,-.36,10.5,1.95,6.9,0x283b4d);
  for(const x of [-4.8,-2.7,4.7]) box(tower,x,1.05,3.62,.37,2.1,.46,0xb9c6cb);
  for(let i=0;i<9;i++) box(tower,-1.65+i*.77,.91,3.17,.73,1.62,.09,(i%3===0)?0x537f88:0x234354,.12);
  box(tower,.6,2.12,3.55,10.85,.24,2.45,0x173044);
  box(tower,.6,2.23,4.8,10.85,.045,.06,0x80e7ed,.75);
  const glass = [0x306985,0x3c798f,0x4e849d,0x275974,0x5b8a9f,0x356880,0x4284a0];
  for(let floor=1;floor<=6;floor++) {
    const y=2.25+floor*2.25-1.125;
    const featured = floor===3 || floor===6;
    box(tower,0,y+1.12,0,11.25,.085,7.63,0x9eb6c2);
    for(let col=0;col<12;col++) {
      const x=-2.78+col*.71;
      box(tower,x,y,3.34,.68,2.15,.10,glass[(floor*3+col*5)%glass.length],featured ? .27 : .10);
      if ((floor+col)%3===0) box(tower,x,y+.77,3.4,.57,.035,.03,featured ? 0x79eced : 0x9eabb1,.44);
    }
    for(let col=0;col<8;col++) {
      const z=-3.51+col*.93;
      box(tower,5.61,y,z,.10,2.13,.89,glass[(floor+col*2)%glass.length],.12);
      box(tower,-5.61,y,z,.10,2.13,.89,glass[(floor*2+col)%glass.length],.09);
    }
    box(tower,-4.55,y,3.33,1.76,2.12,.10,0x233b4d);
    box(tower,-4.5,y+.29,3.4,1.21,1.15,.10,0x578695,.15);
    roundSlab(tower,-4.48,y-.85,3.66,2.22,1.58,.19,0xaa7569,.34);
    roundSlab(tower,-4.48,y-.54,4.18,2.23,.56,.54,0x986658,.25);
    if (featured) box(tower,1.13,y-1.02,3.42,8.53,.055,.09,0x63eff2,1.3);
  }
  box(tower,0,16.08,-.35,11.42,.71,7.62,0xa6b4bd);
  box(tower,0,16.50,-.35,11.42,.14,7.62,0xc5d3d9);
  box(tower,1,16.80,-1.65,4.3,.58,2.45,0x607784);
  label(tower,'XL BUILDING',-1.52,17.03,3.53,8.2,.94,false,'left');
  return { group, tower };
}

const floorWidth = 23;
const depth = { '6':16.2, '3':21.6 };
export function floorPoint(floor, x, y, height=0) {
  return new T.Vector3((x/100-.5)*floorWidth,height,(y/100-.5)*depth[floor]);
}

export function makeOffice(floor) {
  const group = new T.Group();
  const at = (x,y) => floorPoint(floor,x,y);
  const item = (x,y,h,w,t,d,c,glow) => { const p=at(x,y); return box(group,p.x,h,p.z,w,t,d,c,glow); };
  const wall = (x,y,x2,y2,height=1.08,color=0x9bc3cf) => {
    const a=at(x,y), b=at(x2,y2);
    const part=box(group,(a.x+b.x)/2,height/2,(a.z+b.z)/2,a.distanceTo(b),height,.14,color);
    part.rotation.y = -Math.atan2(b.z-a.z,b.x-a.x);
  };
  const polygon = floor==='6' ? [[1,1],[84,5],[84,66],[99,66],[99,99],[1,99]] : [[1,37],[5,37],[5,27],[76,1],[99,1],[99,99],[1,99]];
  const outline = new T.Shape();
  polygon.forEach(([x,y],i)=>{ const p=at(x,y); if(i===0) outline.moveTo(p.x,-p.z); else outline.lineTo(p.x,-p.z); });
  outline.closePath();
  const slab=new T.Mesh(new T.ExtrudeGeometry(outline,{depth:.30,bevelEnabled:false}),material(0x365366));
  slab.rotation.x=-Math.PI/2; slab.position.y=-.32; group.add(slab);
  polygon.forEach(([x,y],i)=>{const [x2,y2]=polygon[(i+1)%polygon.length];wall(x,y,x2,y2,.48,0x79a2b0);});
  const desk = (x,y,w,places) => {
    item(x,y,.55,w,.15,1.02,0xd2a974);
    item(x,y,.23,w*.92,.46,.36,0x405562);
    for(let i=0;i<places;i++) for(const side of [-1,1]) {
      const p=at(x,y);
      const cx=p.x+w*((i+.5)/places-.5);
      box(group,cx,.24,p.z+side*.86,.31,.44,.29,0x1a3244);
      box(group,cx,.62,p.z+side*.25,.27,.035,.26,0x6a8191);
      box(group,cx,.71,p.z+side*.12,.28,.16,.035,0x182d42);
    }
  };
  const roundTable = (x,y) => {
    const p=at(x,y);
    const top=new T.Mesh(new T.CylinderGeometry(.73,.73,.16,24),material(0xd2a974)); top.position.set(p.x,.58,p.z); group.add(top);
    box(group,p.x,.22,p.z,.26,.44,.27,0x3c5062);
    for(let i=0;i<6;i++) box(group,p.x+Math.cos(i*Math.PI/3)*.94,.22,p.z+Math.sin(i*Math.PI/3)*.94,.32,.44,.32,0x213b49);
  };
  const roomLabel=(name,x,y,w=3.4)=>{const p=at(x,y);label(group,name,p.x,.075,p.z,w,.8,true);};
  const greenery=(points)=>points.forEach(([x,y])=>{const p=at(x,y);item(x,y,.12,.45,.24,.45,0x8eb2b9);plant(group,p.x,p.z,.63);});
  if(floor==='6') {
    for(const y of [24,36,47,59]) { desk(12,y,4.75,5);desk(35,y,4.8,5);desk(66,y,7.0,7); }
    desk(56,70,2.35,2);desk(76,70,2.35,2);
    wall(1,11,17,11);wall(20,11,23,11);wall(25,11,46,11);wall(23,1,23,11);wall(46,2,46,11);
    wall(1,85,41,85,.45,0xb97972);wall(41,85,41,99,.45,0xb97972);wall(41,85,48,85);wall(54,85,85,85);wall(91,85,98,85);wall(92,66,92,73,.8);
    roundTable(13,93);roundTable(28,93);roomLabel('SMART ROOM',11,7);roomLabel('SPEED ROOM',34,7);roomLabel('LỄ TÂN',68,92);roomLabel('PANTRY',95,93,1.5);
    item(67,82,.34,1.4,.65,.5,0x8aa5ac);
    greenery([[6,72],[10,72],[14,72],[48,5],[55,86],[82,86]]);
  } else {
    for(const y of [46,62]) {desk(14,y,3.05,3);desk(32,y,4.3,4);desk(52,y,3.2,3);}
    desk(39,82,3.25,3);desk(56,82,3.25,3);roundTable(70,72);
    wall(65,33,99,33);wall(65,33,65,62);wall(65,62,76,62);wall(79,33,79,70);wall(79,70,98,70);
    wall(1,80,16,80);wall(17,80,17,96);
    item(87,51,.55,1.22,.14,4.7,0xd2a974);item(70,47,.55,1.22,.14,3.2,0xd2a974);
    item(81,23,.53,.6,.16,3.15,0xc29f6e);item(89,23,.53,.6,.16,3.15,0xc29f6e);
    item(40,94,.34,9.0,.65,.54,0xb89663);
    roomLabel('PHÒNG 1',89,64,2.6);roomLabel('PHÒNG 2',71,58,2.4);roomLabel('PHÒNG 3',9,93,1.9);
    greenery([[10,33],[42,19],[61,12],[6,73]]);
  }
  return group;
}
