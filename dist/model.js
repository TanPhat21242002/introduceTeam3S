import * as T from './assets/three.module.js';
import { floorSixTables, floorSixRoundTables, officeWidth, floorSixDepth, roundTableChairRadius } from './floor-six.js';
import { floorThreePlanSize, floorThreeTables } from './floor-three.js';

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

const depth = { '6':floorSixDepth, '3':21.6 };
export function floorPoint(floor, x, y, height=0) {
  return new T.Vector3((x/100-.5)*officeWidth,height,(y/100-.5)*depth[floor]);
}

export function floorThreePoint({x,y},height=.62) {
  return floorPoint('3',x/floorThreePlanSize.width*100,y/floorThreePlanSize.height*100,height);
}

const chairOffset = .86;

export function floorSixSeatPoint(table, side, column) {
  const point = floorPoint('6',table.x,table.y,.62);
  if (table.round) {
    const angle = column*Math.PI/3;
    point.x += Math.cos(angle)*roundTableChairRadius;
    point.z += Math.sin(angle)*roundTableChairRadius;
    return point;
  }
  if (table.solo) {
    point.x += table.chairSide * .72;
    return point;
  }
  point.x += table.width*((column+.5)/table.seats[side].length-.5);
  point.z += (side === 0 ? -1 : 1)*chairOffset;
  return point;
}

const shirtColors = [0x3f7fd6,0xe0645a,0x4fb27a,0xf0b84a,0x8a6fd1,0x3fc0cc,0xd9769f,0x6f8296,0xe58a3c,0x2f9e8f];
const hairColors = [0x1b1512,0x2a1c14,0x45301f,0x141b26,0x5f4129];
const skinColors = [0xf2cba4,0xe6b98d,0xd8a574,0xf6d6b6];
const pantColors = [0x2d3b4f,0x39495d,0x4a4f5c,0x242f3f];
const ball = new T.SphereGeometry(1,16,12);

// A small chibi figure sitting on a chair, built from boxes and spheres; it faces +z and stands on y=0.
// style: 'f' (long hair + bow + skirt), 'm' (spiky hair), anything else (headphones). Chibi proportions, big smiling head.
export function makeSeatedFigure(seed, style) {
  let hash = 7;
  for (const char of String(seed)) hash = (hash*31+char.charCodeAt(0))>>>0;
  const pick = (list,shift) => list[(hash>>>shift)%list.length];
  const shirt = pick(shirtColors,0), hair = pick(hairColors,5), skin = pick(skinColors,9), pants = pick(pantColors,13);
  const figure = new T.Group();
  const part = (geometry,color,x,y,z,sx,sy,sz,rx=0) => {
    const mesh = new T.Mesh(geometry,material(color));
    mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz); mesh.rotation.x = rx;
    figure.add(mesh); return mesh;
  };
  const arms = [], hands = [];
  for (const side of [-1,1]) {
    part(cube,pants,side*.075,.5,.12,.13,.11,.30);          // thigh
    part(cube,pants,side*.075,.27,.28,.12,.50,.12);         // shin
    part(cube,0x182130,side*.075,.035,.33,.13,.07,.19);     // shoe
    arms.push(part(cube,shirt,side*.2,.76,.15,.085,.085,.38,.62));     // arm reaching toward the desk
    hands.push(part(ball,skin,side*.15,.64,.31,.05,.05,.05));           // hand
  }
  part(cube,shirt,0,.74,-.03,.33,.38,.21);                  // torso
  const headY = 1.15, R = .2;
  part(ball,skin,0,headY,0,R,R*.95,R);                      // big round head
  part(ball,hair,0,headY+.05,-.02,R*1.06,R*.88,R*1.06);     // hair cap
  part(cube,hair,0,headY-.02,-.13,.34,.3,.1);               // back of the hair
  const kind = (hash>>>21)%3, accent = [0xff6fa5,0xffd54f,0x7cf0c9,0xb28dff,0xff8a65][(hash>>>11)%5];
  if (style==='f') {
    part(cube,pants,0,.57,.13,.36,.07,.4);                   // skirt over the lap
    if (kind===0) {                                          // long hair + bow
      part(cube,hair,0,.93,-.15,.36,.5,.1);
      for (const side of [-1,1]) { part(cube,hair,side*.19,.99,-.03,.06,.36,.13); part(ball,accent,side*.09,headY+.2,.02,.065,.05,.05); }
      part(ball,accent,0,headY+.2,.02,.04,.04,.04);
    } else if (kind===1) {                                   // ponytail with a scrunchie
      part(ball,hair,0,headY+.07,-.21,.09,.09,.09);
      part(cube,hair,0,headY-.12,-.27,.07,.34,.07);
      part(ball,accent,0,headY+.07,-.21,.055,.055,.055);
    } else {                                                 // twin buns and a bob
      for (const side of [-1,1]) { part(ball,hair,side*.14,headY+.19,-.02,.085,.085,.085); part(ball,accent,side*.14,headY+.12,-.02,.04,.04,.04); part(cube,hair,side*.19,headY-.04,-.02,.06,.24,.16); }
    }
  } else if (style==='m') {
    if (kind===0) {                                          // spiky tuft
      part(ball,hair,0,headY+.2,.0,.075,.11,.075);
      part(ball,hair,.08,headY+.17,.02,.06,.09,.06);
      part(ball,hair,-.07,headY+.17,.0,.06,.09,.06);
    } else if (kind===1) {                                   // baseball cap, brim forward
      part(ball,accent,0,headY+.1,-.01,.215,.13,.215);
      part(cube,accent,0,headY+.09,.2,.3,.03,.17);
    } else {                                                 // big curly puff
      part(ball,hair,0,headY+.12,-.02,.25,.17,.25);
      part(ball,hair,.12,headY+.08,.0,.1,.1,.1);
      part(ball,hair,-.12,headY+.08,.0,.1,.1,.1);
    }
  } else {
    part(cube,0x2b2f3a,0,headY+.19,0,.37,.04,.07);           // headphones band
    for (const side of [-1,1]) part(cube,0xff7a59,side*.2,headY,0,.07,.13,.12);
  }
  if (style && (hash>>>19)&1) {                              // some wear headphones around the neck
    part(cube,0x2b2f3a,0,.95,.1,.3,.03,.03);
    for (const side of [-1,1]) part(cube,accent,side*.15,.93,.11,.06,.09,.07);
  }
  const glasses = style!=='f' && ((hash>>>17)&1);
  for (const side of [-1,1]) {
    if (glasses) {
      part(cube,0x2a2a33,side*.075,headY-.005,.188,.115,.095,.01);   // frame
      part(cube,0xcdeeff,side*.075,headY-.005,.194,.09,.07,.01);     // lens
    }
    part(ball,0x1a1620,side*.075,headY-.005,.186,.034,.05,.02);      // eye
    part(ball,0xffffff,side*.075+.01,headY+.015,.2,.011,.011,.008);  // sparkle
    part(ball,0xff9aa8,side*.125,headY-.07,.148,.04,.024,.012);      // blush
  }
  part(cube,0x7a2f3a,0,headY-.09,.178,.075,.016,.01);                // smile
  figure.userData.rig = {arms,hands,baseHands:hands.map(h=>h.position.y),phase:(hash%628)/100};
  return figure;
}

// Sit-and-type loop: hands tap the keys in bursts, with short pauses where the head dips to read.
export function animateSeatedFigure(figure, time) {
  const rig = figure.userData.rig;
  if (!rig) return;
  const t = time/1000+rig.phase;
  const burst = Math.max(0,Math.sin(t*.55)*1.4);       // typing now and then
  const amp = Math.min(1,burst)*.09;
  rig.arms.forEach((arm,i)=>{ arm.rotation.x = .62+Math.sin(t*13+i*2.2)*amp; });
  rig.hands.forEach((hand,i)=>{ hand.position.y = rig.baseHands[i]+Math.sin(t*13+i*2.2)*amp*.28; });
}

// Where the beach visitor stands, and the point her player tag floats at.
export const beachSpot = new T.Vector3(-6,-1,10.6);
export const beachFigureScale = 2.1;

// A standing figure holding the team flag up beside her, for the beach.
export function makeBeachFigure(onFlagLoaded = () => {}) {
  const figure = new T.Group();
  const skin = 0xf2cba4, hair = 0x5a3b28, shirt = 0xe9dcc2, pants = 0x3b4a5e;
  const part = (geometry,color,x,y,z,sx,sy,sz,rx=0,rz=0) => {
    const mesh = new T.Mesh(geometry,material(color));
    mesh.position.set(x,y,z); mesh.scale.set(sx,sy,sz); mesh.rotation.set(rx,0,rz);
    figure.add(mesh); return mesh;
  };
  for (const side of [-1,1]) {
    part(cube,pants,side*.085,.38,0,.14,.76,.15);           // legs
    part(cube,0xf4f1ea,side*.085,.04,.04,.15,.08,.23);      // shoes
  }
  part(cube,shirt,0,1.02,0,.34,.5,.2);                      // torso
  part(ball,skin,0,1.46,0,.16,.17,.15);                     // head
  part(ball,hair,0,1.51,-.02,.175,.14,.17);                 // hair
  part(cube,hair,0,1.34,-.1,.3,.46,.07);                    // long hair
  for (const side of [-1,1]) part(cube,0x1a1620,side*.06,1.46,.135,.03,.045,.02);
  part(cube,shirt,-.23,1.08,.03,.085,.4,.085,0,-.18);       // left arm hangs
  part(cube,shirt,.26,1.3,.03,.085,.42,.085,0,-.52);        // right arm raised with the flag
  part(ball,skin,.37,1.52,.04,.05,.05,.05);
  const pole = part(cube,0xd7c6a2,.37,1.3,.04,.03,1.5,.03);
  pole.position.y = 1.35;
  const cloth = new T.Mesh(new T.PlaneGeometry(.78,1.04),new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,toneMapped:false}));
  new T.TextureLoader().load('./assets/team-flag-demo.png',texture=>{ texture.colorSpace = T.SRGBColorSpace; cloth.material.map = texture; cloth.material.needsUpdate = true; onFlagLoaded(); });
  cloth.position.set(.37+.41,1.62,.04);
  figure.add(cloth);
  return figure;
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
      box(group,cx,.24,p.z+side*chairOffset,.31,.44,.29,0x1a3244);
      box(group,cx,.62,p.z+side*.25,.27,.035,.26,0x6a8191);
      box(group,cx,.71,p.z+side*.12,.28,.16,.035,0x182d42);
    }
  };
  const roundTable = (x,y) => {
    const p=at(x,y);
    const top=new T.Mesh(new T.CylinderGeometry(.73,.73,.16,24),material(0xd2a974)); top.position.set(p.x,.58,p.z); group.add(top);
    box(group,p.x,.22,p.z,.26,.44,.27,0x3c5062);
    for(let i=0;i<6;i++) box(group,p.x+Math.cos(i*Math.PI/3)*roundTableChairRadius,.22,p.z+Math.sin(i*Math.PI/3)*roundTableChairRadius,.32,.44,.32,0x213b49);
  };
  const roomLabel=(name,x,y,w=3.4)=>{const p=at(x,y);label(group,name,p.x,.075,p.z,w,.8,true);};
  const greenery=(points)=>points.forEach(([x,y])=>{const p=at(x,y);item(x,y,.12,.45,.24,.45,0x8eb2b9);plant(group,p.x,p.z,.63);});
  if(floor==='6') {
    for (const table of floorSixTables) {
      if (table.solo) {
        const chair = floorSixSeatPoint(table,0,0);
        item(table.x,table.y,.55,.67,.15,1.44,0xd2a974);
        item(table.x,table.y,.23,.42,.46,1.12,0x405562);
        box(group,chair.x,.24,chair.z,.30,.44,.37,0x1a3244);
        box(group,chair.x+table.chairSide*.11,.51,chair.z,.08,.28,.36,0x24394c);
      } else if (!table.round) {
        desk(table.x,table.y,table.width,table.seats[0].length);
      }
    }
    wall(1,11,17,11);wall(20,11,23,11);wall(25,11,46,11);wall(23,1,23,11);wall(46,2,46,11);
    wall(1,85,41,85,.45,0xb97972);wall(41,85,41,99,.45,0xb97972);wall(41,85,48,85);wall(54,85,85,85);wall(91,85,98,85);wall(92,66,92,73,.8);
    floorSixRoundTables.forEach(table=>roundTable(table.x,table.y));
    roomLabel('SMART ROOM',11,7);roomLabel('SPEED ROOM',34,7);roomLabel('LỄ TÂN',68,92);roomLabel('PANTRY',95,93,1.5);
    item(67,82,.34,1.4,.65,.5,0x8aa5ac);
    greenery([[6,86],[10,86],[14,86],[48,5],[55,86],[82,86]]);
  } else {
    for (const table of floorThreeTables) {
      const top=floorThreePoint(table,.55);
      const w=table.width/floorThreePlanSize.width*officeWidth;
      const d=table.depth/floorThreePlanSize.height*depth['3'];
      if (table.shape==='round') {
        const surface=new T.Mesh(new T.CylinderGeometry(1,1,.14,18),material(0xd2a974));
        surface.position.copy(top);
        surface.scale.set(w/2,1,d/2);
        group.add(surface);
      } else {
        box(group,top.x,top.y,top.z,w,.14,d,0xd2a974);
      }
      box(group,top.x,.23,top.z,w*.65,.46,d*.46,0x405562);
      for (const seat of table.seats) {
        const p=floorThreePoint(seat);
        box(group,p.x,.24,p.z,.43,.44,.37,0x1a3244);
        if (table.work) {
          const side=Math.sign(p.z-top.z);
          box(group,p.x,.64,top.z+side*.24,.34,.028,.20,0x6a8191);
          box(group,p.x,.74,top.z+side*.12,.37,.18,.04,0x182d42);
        }
      }
    }
    wall(65,33,99,33);wall(65,33,65,62);wall(65,62,76,62);wall(79,33,79,70);wall(79,70,98,70);
    wall(1,80,16,80);wall(17,80,17,96);
    item(81,23,.53,.6,.16,3.15,0xc29f6e);item(89,23,.53,.6,.16,3.15,0xc29f6e);
    item(40,94,.34,9.0,.65,.54,0xb89663);
    roomLabel('PHÒNG 1',89,64,2.6);roomLabel('PHÒNG 2',71,58,2.4);roomLabel('PHÒNG 3',9,93,1.9);
    greenery([[10,33],[42,19],[61,12],[6,73]]);
  }
  return group;
}

export function makeCharacterOffice() {
  const scene = new T.Scene();
  scene.background = new T.Color(0x101e31);
  scene.fog = new T.FogExp2(0x172b47,.028);
  const camera = new T.PerspectiveCamera(49,1,.1,48);
  const place = (...parts) => box(scene,...parts);
  place(0,-.18,0,18,.31,25,0x675950);
  place(0,4.06,0,18,.2,25,0x728196);
  place(0,2,-11,18,4,.25,0x29405b);
  place(-9,1.9,0,.3,3.8,25,0x2b3f5b);
  place(9,1.9,0,.3,3.8,25,0x293e58);
  for (let x=-8.7;x<9;x+=.62) place(x,-.012,0,.018,.026,25,0x4a4448);
  for (let x=-7.8;x<=7.8;x+=1.56) {
    place(x,2.23,-10.83,1.49,2.88,.04,0x4e8fb1,.45);
    place(x+.73,2.25,-10.78,.036,2.94,.055,0x1f3048);
  }
  place(0,1.23,-10.75,17.12,.07,.12,0x314c64);
  place(0,3.08,-10.75,17.12,.07,.12,0x314c64);
  for (const z of [-8.4,-4.2,0,4.2]) {
    for (const side of [-1,1]) {
      place(side*8.72,2.33,z,.13,2.92,3.94,0x3f82ac,.37);
      place(side*7.74,1.96,z-.7,.55,3.92,.69,0xb87443,.12);
      place(side*2.8,3.93,z,1.76,.07,.51,0xd5f2ff,1.28);
      place(side*5.05,3.94,z+.6,1.22,.07,.30,0xbae9ff,.75);
    }
  }
  for (const sign of [-1,1]) {
    for (const z of [-7.6,-3.55,.5,4.55]) {
      const x=sign*4.33;
      place(x,1.02,z,3.55,.14,1.26,0xbb996f);
      for (const leg of [-1,1]) place(x+leg*1.48,.49,z,.075,.99,.96,0x354159);
      for (const station of [-1,1]) {
        const desk=x+station*.76;
        place(desk,1.12,z+.12,.51,.026,.18,0x17253b);
        place(desk,1.29,z-.26,.11,.33,.07,0x1a283d);
        place(desk,1.60,z-.27,.92,.53,.14,0x1b2c46);
        place(desk,1.60,z-.19,.81,.43,.025,0x447a9d,.34);
        place(desk-.19,1.68,z-.17,.33,.017,.008,0x8edee9,.62);
        place(desk,.62,z+.92,.49,.12,.49,0x1e3049);
        place(desk,.85,z+1.18,.49,.57,.10,0x293d58);
        place(desk,.28,z+.92,.10,.54,.10,0x283444);
      }
    }
  }
  plant(scene,-1.9,1.95,1.14);
  plant(scene,2.15,-5.65,1.25);
  const key = new T.DirectionalLight(0xd4e9ff,1.85);
  key.position.set(1,4,6);
  const accent = new T.PointLight(0xffc786,23,15,2);
  accent.position.set(-4,3.25,-3.35);
  scene.add(key,accent,new T.HemisphereLight(0x9fc6ef,0x4b3f4e,1.4));

  return {
    render(renderer, aspect, x, y) {
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      camera.position.set(x*.73,2.7+y*.27,8.25);
      camera.lookAt(-x*.22,1.38,-5.2);
      renderer.render(scene,camera);
    },
  };
}

export function makeCoast() {
  const coast = new T.Group();
  const shore = new T.ShaderMaterial({
    toneMapped:false,
    vertexShader:`
      varying vec2 ground;
      void main() {
        ground = (modelMatrix * vec4(position,1.0)).xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
      }
    `,
    fragmentShader:`
      varying vec2 ground;
      void main() {
        float line = -7.2 + sin(ground.x*.15)*1.45 + max(0.0,ground.x-9.0)*.48;
        float d = line-ground.y;
        float offshore = smoothstep(0.0,38.0,d);
        vec3 sand = vec3(.73,.56,.35) + sin(ground.x*.9+ground.y*.44)*.018;
        vec3 water = mix(vec3(.035,.51,.51),vec3(.018,.25,.46),offshore);
        float ripples = smoothstep(.81,.995,sin(ground.y*1.15+sin(ground.x*.35)*.82));
        water += vec3(.15,.23,.21)*ripples*(.34+.36*sin(ground.x*.18+ground.y*.06));
        float foam = 1.0-smoothstep(.09,.55,abs(d-.12-sin(ground.x*.64)*.14));
        float secondWave = (1.0-smoothstep(.03,.15,abs(d-1.31+sin(ground.x*.6)*.28)))*.38;
        vec3 color = mix(sand,water,smoothstep(-.36,.19,d));
        color = mix(color,vec3(.79,.94,.90),max(foam*.85,secondWave));
        gl_FragColor=vec4(color,1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const surface = new T.Mesh(new T.PlaneGeometry(240,240),shore);
  surface.rotation.x=-Math.PI/2;
  surface.position.y=-1.02;
  coast.add(surface);

  const rock = new T.IcosahedronGeometry(1,1);
  for (const [x,z,w,h,depth] of [[-43,-48,13,4,6],[-31,-52,9,5.5,5],[-23,-52,8,3.7,5],[-2,-72,12,4,6.5],[12,-66,9.5,5.5,5.4],[20,-66,8,4.5,6],[32,-62,13,4,8]]) {
    const island = new T.Mesh(rock,material(0x2d7683,.12));
    island.position.set(x,-1,z);
    island.scale.set(w,h,depth);
    coast.add(island);
  }
  const trunk = new T.CylinderGeometry(.075,.16,1,8);
  const frond = new T.SphereGeometry(1,10,5);
  for (const [x,z,h] of [[-12.5,2.2,4.3],[-14,4.5,3.1],[11.5,3.3,4.2],[14,4.9,3.4],[-16,-1.2,3.8]]) {
    const pole = new T.Mesh(trunk,material(0x775447));
    pole.position.set(x,-1+h/2,z);
    pole.rotation.z=.13;
    pole.scale.y=h;
    coast.add(pole);
    const cx=x-Math.sin(.13)*h/2, cy=h-1;
    for (let i=0;i<7;i++) {
      const angle=i*Math.PI*2/7;
      const palm = new T.Mesh(frond,material(i%2 ? 0x258277 : 0x3c9e7c));
      palm.position.set(cx+Math.cos(angle)*.72,cy-.11,z+Math.sin(angle)*.72);
      palm.scale.set(1.09,.14,.24);
      palm.rotation.set(0,-angle,-.18);
      coast.add(palm);
    }
  }
  return coast;
}
