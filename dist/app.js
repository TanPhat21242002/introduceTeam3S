import { mergeStatic } from './merge.js';
import { createMusic } from './music.js';
import { T, floorPoint, floorSixSeatPoint, floorThreePoint, makeTower, makeOffice, makeCharacterOffice, makeCoast, makeSeatedFigure, animateSeatedFigure, makeBeachFigure, beachSpot, beachFigureScale } from './model.js';
import { floorSixTables, officeWidth, floorSixDepth } from './floor-six.js';
import { floorThreePlanSize, floorThreeTables } from './floor-three.js';
import { team } from './team.js';

const $ = (selector) => document.querySelector(selector);
const icons = {
  pin: 'M20 10c0 6-8 11-8 11s-8-5-8-11a8 8 0 1 1 16 0ZM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', close: 'm6 6 12 12M18 6 6 18',
  reset: 'M4 11a8 8 0 1 1 2 6M4 5v6h6',
  mouse: 'M7 3h10a3 3 0 0 1 3 3v10a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V6a3 3 0 0 1 3-3Zm5 1v5',
  plan: 'M3 3h18v18H3V3Zm8 0v7H3m13 11v-6h5',
  back: 'm11 5-7 7 7 7M4 12h16',
  prev: 'm15 5-7 7 7 7', next: 'm9 5 7 7-7 7',
  music: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12-2a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  flag: 'M5 21V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0',
  pan: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
};
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24'); svg.setAttribute('aria-hidden','true');
  const path = document.createElementNS(svg.namespaceURI,'path'); path.setAttribute('d',icons[name]); svg.append(path);
  return svg;
}
document.querySelectorAll('[data-icon]').forEach(node=>node.prepend(icon(node.dataset.icon)));

const viewport = $('#viewport');
const stage = $('.stage');
const markers = $('#markers');
const fallback = $('#fallback');
const fallbackImage = $('#fallback-image');
const fallbackMarkers = $('#fallback-markers');
const floorSixPlan = $('#floor-six-plan');
// Where a member sits, as text.
const placeOf = member => member.place ?? `Tầng ${member.floor}`;
let keyboardUser = false;
const membersBySeat = new Map(team.map(member=>[`${member.floor}:${member.seat}`,member]));
// Which way a seated person looks: toward the desk they work at.
const facingSix = (table,side,point) => {
  if (table.round) {
    const c = floorPoint('6',table.x,table.y), dx = c.x-point.x, dz = c.z-point.z, length = Math.hypot(dx,dz) || 1;
    return {x:dx/length,z:dz/length};
  }
  if (table.solo) return {x:-table.chairSide,z:0};
  return {x:0,z:side===0 ? 1 : -1};
};
const facingThree = (table,seat) => {
  const c = floorThreePoint(table), p = floorThreePoint(seat), dx = c.x-p.x, dz = c.z-p.z;
  if (table.shape==='round') { const length = Math.hypot(dx,dz) || 1; return {x:dx/length,z:dz/length}; }
  return table.width<table.depth ? {x:Math.sign(dx) || 1,z:0} : {x:0,z:Math.sign(dz) || 1};
};
const numberedSeats = {
  '6':floorSixTables.flatMap(table=>table.seats.flatMap((row,side)=>
    row.map((number,column)=>{
      const point = floorSixSeatPoint(table,side,column);
      return {floor:'6',number,point,facing:facingSix(table,side,point)};
    })
  )),
  '3':floorThreeTables.flatMap(table=>table.seats.map(seat=>({
    ...seat,floor:'3',point:floorThreePoint(seat),facing:facingThree(table,seat),
  }))),
};
const profile = $('#profile');
const character = $('#character');
const characterLook = $('#character-look');
// Keep the demo character's original content so it can be restored after showing a real member.
// Members with a real photo, in the order of team.js; the character view steps through them.
const gallery = team.filter(member=>member.cutout);
let currentMember;
let memberSwitch;
const characterDefaults = {art:characterLook.innerHTML,notes:$('.character-notes').innerHTML,foot:$('.character-foot small').textContent};
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const floorButtons = [...document.querySelectorAll('[data-view]')];
const scenes = {};
let view = 'tower';
let plan = false;
let motion;
let renderer;
let tower;
let grid;
let pins = [];
let width = 1, height = 1;
let lastTrigger;
let selectedSeat;
let characterCamera;
let characterFlight;
let characterFrame;
let characterDrag;
let characterOffice;
const look = {x:0,y:0,targetX:0,targetY:0};
const seatedFigures = [];
// First-person walk state (own position, so the orbit camera is untouched) and the pan toggle.
const fp = {x:0,z:0,angle:0,pitch:-.08};
let fpMode = false, panMode = false, walkResume = false;
const eyeHeight = 1.7;
const heldKeys = new Set();

const camera = new T.PerspectiveCamera(36,1,.1,250);
const scene = new T.Scene();
const ray = new T.Raycaster();
const center = new T.Vector3();
const pointer = new T.Vector2();
const position = new T.Vector3();
const orbit = { angle: .47, pitch: .29, range: 38, x: 0, y: 8, z: 0 };

function defaults(next = view) {
  if (next === 'tower') return { angle:.47, pitch:.29, range:Math.max(39,28/camera.aspect), x:0, y:7.9, z:0 };
  // Game-style opening: low enough to see the seated people, not a flat top-down plan.
  const range = next==='6' ? Math.max(30,25/camera.aspect) : Math.max(36,30/camera.aspect);
  return {angle:.5,pitch:.62,range,x:0,y:0,z:next==='6' ? 2 : 0};
}

function resize() {
  width = viewport.clientWidth || 1; height = viewport.clientHeight || 1;
  camera.aspect = width/height;
  camera.updateProjectionMatrix();
  if (renderer) renderer.setSize(width,height,false);
  if (!characterCamera) Object.assign(orbit,defaults());
  if (motion) motion.incoming = defaults(motion.next);
  placeFallbackMarkers();
}

function render() {
  if (!renderer) return;
  if (stage.classList.contains('office-backdrop')) {
    characterOffice.render(renderer,camera.aspect,look.x,look.y);
    return;
  }
  if (fpMode) {
    const flat = Math.cos(fp.pitch);
    camera.position.set(fp.x,eyeHeight,fp.z);
    camera.lookAt(fp.x-Math.sin(fp.angle)*flat,eyeHeight+Math.sin(fp.pitch),fp.z-Math.cos(fp.angle)*flat);
  } else {
    const horizontal = orbit.range*Math.cos(orbit.pitch);
    center.set(orbit.x,orbit.y,orbit.z);
    camera.position.set(orbit.x+horizontal*Math.sin(orbit.angle),orbit.y+orbit.range*Math.sin(orbit.pitch),orbit.z+horizontal*Math.cos(orbit.angle));
    camera.lookAt(center);
  }
  renderer.render(scene,camera);
  // Player tags shrink when the camera is far away and grow as you zoom in.
  markers.style.setProperty('--tag',fpMode ? '1.15' : T.MathUtils.clamp(defaults().range/orbit.range,.8,1.7).toFixed(3));
  const projected = pins.map(({button,point,offset=0})=>{
    position.copy(point).project(camera);
    const x=(position.x+1)*width/2+offset;
    let y=(1-position.y)*height/2, visible = position.z<=1 && x>=15 && x<=width-15 && y>=15 && y<=height-15;
    let scale = '';
    if (fpMode && button.classList.contains('avatar')) {
      // Walking: tags shrink with distance, far ones drop out, and a tag whose head is above the screen stays pinned at the top edge.
      const distance = camera.position.distanceTo(point);
      scale = T.MathUtils.clamp(9/distance,.6,1.5).toFixed(2);
      visible = position.z<=1 && x>=15 && x<=width-15 && distance<34 && y<=height-15;
      if (visible && y<34) y = 34;
    }
    return {button,x,y,visible,scale};
  });
  for (const {button,x,y,visible,scale} of projected) {
    if (scale) button.style.setProperty('--tag',scale); else button.style.removeProperty('--tag');
    button.style.visibility = visible ? '' : 'hidden';
    button.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    if (visible && view!=='tower') {
      // Keep each target clear of the centers of its neighbors as the camera moves.
      let radius = 8;
      for (const other of projected) {
        if (other.button!==button && other.visible) {
          radius = Math.min(radius,Math.max(Math.abs(other.x-x),Math.abs(other.y-y))*.85);
        }
      }
      button.style.setProperty('--seat-target',`${Math.max(1,radius*2)}px`);
    }
  }
}

function makePin(parent, title, accessible, appearance, action) {
  const button = document.createElement('button');
  button.type = 'button'; button.className = `model-marker ${appearance}`; button.textContent = title;
  button.setAttribute('aria-label',accessible); button.title = accessible;
  button.addEventListener('click',()=>action(button));
  parent.append(button);
  return button;
}

// Only seats with a member get a marker; empty seats are left out entirely.
// Members who did not pick a song share the default theme.
const defaultSong = { title:'Tây Du Ký 1986 · Nhạc mở đầu', file:'music/od6wANuvJMo.mp3' };
const songOf = member => member.song ?? defaultSong;
const occupied = (floor,seat) => Boolean(membersBySeat.get(`${floor}:${seat.number}`)?.cutout);

function populatePins() {
  pins = [];
  markers.replaceChildren(); fallbackMarkers.replaceChildren(); fallbackMarkers.className = '';
  if (view === 'tower') {
    if (!renderer) return;
    const beachMember = team.find(member=>member.place==='Bãi biển');
    if (beachMember) {
      const button = makePin(markers,beachMember.name,`${beachMember.name}, ${beachMember.place}`,'floor-seat model-marker',()=>{
        if (motion || characterCamera) return;
        lastTrigger = button;
        introduceCharacter(beachMember,button,beachSpot.clone().setY(1.6));
      });
      button.textContent = '';
      decorateAvatar(button,beachMember);
      pins.push({button,point:beachSpot.clone().setY(-1+beachFigureScale*1.95)});
    }
    for(const [floor,y] of [['6',14.62],['3',7.87]]) {
      const button = makePin(markers,`Tầng ${floor}`,`Vào văn phòng tầng ${floor}`,'',()=>go(floor));
      pins.push({button,point:new T.Vector3(5.4,y,3.5),offset:34});
    }
    return;
  }
  if (renderer && !plan) {
    for (const seat of numberedSeats[view]) {
      if (!occupied(view,seat)) continue;
      const button = makeSeatButton(seat);
      button.classList.add('model-marker');
      markers.append(button);
      const member = membersBySeat.get(`${view}:${seat.number}`);
      // A seated member gets an avatar bubble floating above their head, like a player tag.
      if (member?.cutout) {
        decorateAvatar(button,member);
        pins.push({button,point:seat.point.clone().setY(1.6)});
      } else pins.push({button,point:seat.point});
    }
  } else if (view==='3') {
    fallbackMarkers.className = 'fallback-positions';
    for (const seat of numberedSeats['3']) {
      if (!occupied('3',seat)) continue;
      const button = makeSeatButton(seat);
      button.dataset.x = seat.x;
      button.dataset.y = seat.y;
      fallbackMarkers.append(button);
    }
  }
  placeFallbackMarkers();
}

function placeFallbackMarkers() {
  if (fallback.hidden || view !== '3' || !fallbackImage.naturalWidth) return;
  const frame = fallback.getBoundingClientRect(), image = fallbackImage.getBoundingClientRect();
  const scale = Math.min(image.width/fallbackImage.naturalWidth,image.height/fallbackImage.naturalHeight);
  const w=fallbackImage.naturalWidth*scale, h=fallbackImage.naturalHeight*scale;
  for (const button of fallbackMarkers.children) {
    button.style.left = `${image.left-frame.left+(image.width-w)/2+w*Number(button.dataset.x)/floorThreePlanSize.width}px`;
    button.style.top = `${image.top-frame.top+(image.height-h)/2+h*Number(button.dataset.y)/floorThreePlanSize.height}px`;
    button.style.setProperty('--seat-target',`${Math.min(18,22*scale)}px`);
  }
}

function showView(next) {
  selectedSeat?.classList.remove('seat-active');
  selectedSeat = undefined;
  $('#seat-status').textContent = '';
  view = next;
  for (const [key,value] of Object.entries(scenes)) value.visible = key === next;
  floorButtons.forEach(button=>{
    const active=button.dataset.view===next;
    button.classList.toggle('active',active);
    button.setAttribute('aria-pressed',String(active));
  });
  const exterior = next==='tower';
  stage.classList.toggle('coastal-view',exterior && Boolean(renderer));
  if (grid) grid.visible = !exterior;
  fallback.hidden = Boolean(renderer && !plan);
  viewport.style.visibility = fallback.hidden ? '' : 'hidden';
  fallbackImage.hidden = next==='6';
  floorSixPlan.hidden = next!=='6' || fallback.hidden;
  fallback.classList.toggle('numbered-plan',!floorSixPlan.hidden);
  if (!fallbackImage.hidden) {
    const imageSource = exterior ? './assets/xl-building.jpg' : './assets/tang-3.png';
    if (fallbackImage.getAttribute('src') !== imageSource) fallbackImage.src = imageSource;
    fallbackImage.alt = exterior ? 'Mặt tiền XL Building' : 'Sơ đồ văn phòng tầng 3';
  }
  $('#view-label').textContent = plan || !renderer ? (exterior ? 'ẢNH THỰC TẾ' : 'SƠ ĐỒ TẦNG') : 'GÓC NHÌN 3D';
  $('#view-name').textContent = exterior ? 'XL Building' : `Văn phòng · Tầng ${next}`;
  $('#tip').lastChild.textContent = exterior ? (renderer ? 'Kéo để xoay · Bấm vào tòa nhà để vào' : 'Chọn tầng để vào văn phòng') : (fallback.hidden ? 'Kéo để xoay · Chọn ghế để xem hồ sơ' : 'Chọn ghế để xem hồ sơ');
  if (!exterior) $('#tip').lastChild.textContent = 'Kéo để xoay · Nút mắt: đi bộ góc nhìn thứ nhất (W A S D)';
  if (fpMode) setWalk(false);
  $('#plan').hidden = exterior || !renderer;
  $('#walk').hidden = exterior || !renderer || plan;
  $('#pan').hidden = !renderer || plan;
  $('#plan').setAttribute('aria-pressed',String(plan));
  for (const selector of ['#zoom-in','#zoom-out','#reset']) $(selector).hidden = !fallback.hidden;
  populatePins();
  render();
}

function togglePlan() {
  if (view==='tower' || !renderer || motion || characterCamera) return;
  if (fpMode) setWalk(false);
  plan = !plan;
  showView(view);
}

function go(next) {
  if (motion) return;
  if (walkResume) { walkResume = false; fpMode = true; }
  if (fpMode) setWalk(false);
  if (characterCamera) {
    closeCharacter(next===view,false);
    if (next===view) return;
  }
  if (next===view) return;
  if (!renderer || plan || reduceMotion.matches) {
    plan=false; Object.assign(orbit,defaults(next)); showView(next); return;
  }
  const fromTower=view==='tower', toTower=next==='tower';
  // Rise toward the selected facade, then match the movement to the floor reveal.
  const targetHeight = next==='3' ? 7.87 : 14.62;
  motion = {
    next, start: performance.now(), duration: fromTower || toTower ? 1270 : 720, original:{...orbit},
    exit: fromTower ? {...orbit,angle:orbit.angle-.30,pitch:.19,range:10,y:targetHeight} : {...orbit,angle:orbit.angle+.43,pitch:.9,range:orbit.range*.82,y:0},
    incoming: defaults(next), switched:false,
  };
  markers.style.visibility = 'hidden';
  markers.inert = true;
  stage.setAttribute('aria-busy','true');
  requestAnimationFrame(animate);
}

const lerpOrbit = (from,to,t)=>Object.keys(from).forEach(key=>{ orbit[key] = T.MathUtils.lerp(from[key],to[key],t); });
function animate(now) {
  const fraction=Math.min(1,(now-motion.start)/motion.duration);
  const seam=.54;
  const flash=$('.flash');
  flash.style.opacity=String(Math.max(0,1-Math.abs(fraction-seam)/.15)*.82);
  viewport.style.filter=`blur(${Math.max(0,1-Math.abs(fraction-seam)/.20)*8}px)`;
  if (fraction<seam) lerpOrbit(motion.original,motion.exit,(fraction/seam)**1.6);
  else {
    const to=motion.incoming;
    const arrival={...to,range:to.range*.76,angle:to.angle-.43,pitch:to.pitch*.83};
    lerpOrbit(arrival,to,1-(1-(fraction-seam)/(1-seam))**3);
    if (!motion.switched) { motion.switched=true; showView(motion.next); }
  }
  render();
  if (fraction<1) requestAnimationFrame(animate);
  else { motion=null; flash.style.opacity=''; viewport.style.filter=''; markers.style.visibility=''; markers.inert=false; stage.removeAttribute('aria-busy'); }
}

function openMember(member, trigger) {
  lastTrigger = trigger;
  $('#member-photo').src = `./assets/${member.photo}`;
  $('#member-photo').alt = `Ảnh minh họa hồ sơ ${member.name}`;
  $('#member-name').textContent = member.name;
  $('#member-age').textContent = `${member.age} tuổi`;
  $('#member-seat').textContent = placeOf(member).toUpperCase();
  $('#member-slogan').textContent = `“${member.slogan}”`;
  $('#member-hobbies').replaceChildren(...member.hobbies.map(hobby=>{const chip=document.createElement('span');chip.textContent=hobby;return chip;}));
  profile.showModal();
}

function decorateAvatar(button, member) {
  button.classList.add('avatar');
  button.dataset.name = member.name;
  button.style.setProperty('--bob-delay',`${-Math.random()*2.6}s`);
  const body = document.createElement('span');
  body.className = 'avatar-body';
  const face = document.createElement('img');
  face.src = `./assets/${member.cutout.replace('people/','people/thumb/')}`;
  face.alt = '';
  face.draggable = false;
  body.append(face,document.createElement('i'));
  button.append(body);
}

function makeSeatButton({floor,number,point}) {
  const member = membersBySeat.get(`${floor}:${number}`);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'floor-seat';
  button.dataset.seat = number;
  button.setAttribute('aria-label',member?.name ? `${member.name}, tầng ${floor}` : `Ghế ${number}`);
  if (member?.name) button.dataset.name = member.name;
  button.classList.toggle('has-profile',Boolean(member));
  button.addEventListener('click',()=>{
    if (motion || characterCamera) return;
    selectedSeat?.classList.remove('seat-active');
    selectedSeat = button;
    button.classList.add('seat-active');
    $('#seat-status').textContent = member ? '' : `Ghế ${number} chưa có hồ sơ.`;
    if (member?.demo || member?.cutout) introduceCharacter(member,button,point);
    else if (member) openMember(member,button);
  });
  return button;
}

function buildFloorSixPlan() {
  for (const table of floorSixTables) {
    const shape = document.createElement('span');
    const tableWidth = table.round ? 1.46 : table.solo ? .67 : table.width;
    const tableDepth = table.round ? 1.46 : table.solo ? 1.44 : 1.02;
    shape.className = table.round ? 'plan-surface round' : 'plan-surface';
    shape.style.left = `${table.x}%`;
    shape.style.top = `${table.y}%`;
    shape.style.width = `${tableWidth/officeWidth*100}%`;
    shape.style.height = `${tableDepth/floorSixDepth*100}%`;
    $('#floor-six-tables').append(shape);
  }
  for (const seat of numberedSeats['6']) {
    if (!occupied('6',seat)) continue;
    const button = makeSeatButton(seat);
    button.style.left = `${50+seat.point.x/officeWidth*100}%`;
    button.style.top = `${50+seat.point.z/floorSixDepth*100}%`;
    $('#floor-six-seats').append(button);
  }
}
function buildMemberStrip() {
  const strip = $('#member-strip');
  for (const [index,member] of gallery.entries()) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'member-tab';
    tab.setAttribute('role','tab');
    tab.setAttribute('aria-label',`${member.name} · ${placeOf(member)}`);
    tab.title = `${member.name} · ${placeOf(member)}`;
    const face = document.createElement('img');
    face.src = `./assets/${member.cutout.replace('people/','people/thumb/')}`;
    face.alt = '';
    face.loading = 'lazy';
    face.decoding = 'async';
    tab.append(face);
    tab.addEventListener('click',()=>switchMember(index));
    strip.append(tab);
  }
}

function markCurrentMember(instant = false) {
  const index = gallery.indexOf(currentMember);
  $('#character').classList.toggle('has-gallery',index>=0);
  $('#member-count').textContent = index>=0 ? `${index+1} / ${gallery.length}` : '';
  [...$('#member-strip').children].forEach((tab,i)=>{
    const active = i===index;
    tab.setAttribute('aria-selected',String(active));
    tab.tabIndex = active ? 0 : -1;
    // Scroll only the strip itself: scrollIntoView would also shift the clipped parent frames.
    if (active) {
      const strip = tab.parentElement;
      strip.scrollTo({top:tab.offsetTop-3,behavior:instant || reduceMotion.matches ? 'auto' : 'smooth'});
    }
  });
}

const imageCache = new Map();
function preloadImage(member) {
  if (!member?.cutout) return Promise.resolve();
  if (!imageCache.has(member.cutout)) {
    const image = new Image();
    image.src = `./assets/${member.cutout}`;
    imageCache.set(member.cutout,image.decode().catch(()=>{}).then(()=>image));
  }
  return imageCache.get(member.cutout);
}
const figureGlow = 'drop-shadow(0 0 1px #ffb87590) drop-shadow(0 0 30px #070511be)';

// The next figure slides in over the current one while that one slides away: no gap, so nothing flickers.
async function switchMember(index, direction) {
  if (!characterCamera || memberSwitch || !gallery.length) return;
  const from = gallery.indexOf(currentMember);
  const next = (index+gallery.length)%gallery.length;
  if (next===from) return;
  direction ??= from<0 || next>from ? 1 : -1;
  const member = gallery[next];
  const state = {aborted:false,animations:[],cancel(){ this.aborted = true; this.animations.forEach(a=>a.cancel()); }};
  memberSwitch = state;
  currentMember = member;
  markCurrentMember();
  playTheme(member);
  await preloadImage(member);
  neighbours(next);
  if (state.aborted) return;
  const old = characterLook.querySelector('img:last-of-type');
  const incoming = old.cloneNode();
  incoming.src = `./assets/${member.cutout}`;
  incoming.alt = `${member.name} cầm lá cờ của team`;
  await incoming.decode().catch(()=>{});
  if (state.aborted) return;
  const retext = () => { applyMemberText(member); layoutWires(); };
  if (reduceMotion.matches) {
    old.replaceWith(incoming);
    retext();
    memberSwitch = undefined;
    return;
  }
  for (const image of [old,incoming]) image.style.animation = 'breathe 5s ease-in-out infinite';
  characterLook.append(incoming);
  const ease = 'cubic-bezier(.4,0,.2,1)', shift = 120*direction;
  const play = (target,keyframes,options)=>{ const a = target.animate(keyframes,{fill:'both',...options}); state.animations.push(a); return a; };
  play(old,[{opacity:1,translate:'0 0',filter:figureGlow},{opacity:0,translate:`${-shift}px 0`,filter:`${figureGlow} blur(8px)`}],{duration:340,easing:ease});
  play(incoming,[{opacity:0,translate:`${shift}px 0`,filter:`${figureGlow} blur(8px)`},{opacity:1,translate:'0 0',filter:figureGlow}],{duration:380,easing:'cubic-bezier(.16,.84,.24,1)'});
  const notes = $('.character-notes');
  const out = play(notes,[{opacity:1},{opacity:0}],{duration:130,easing:'ease-in'});
  out.onfinish = ()=>{
    if (state.aborted) return;
    retext();
    play(notes,[{opacity:0},{opacity:1}],{duration:230,easing:'ease-out'});
  };
  setTimeout(()=>{
    if (state.aborted) return;
    state.animations.forEach(a=>a.cancel());
    old.remove();
    memberSwitch = undefined;
  },420);
}
function neighbours(index) {
  for (const step of [1,-1]) preloadImage(gallery[(index+step+gallery.length)%gallery.length]);
}

// Seeded so a member always gets the same wires, but each member gets different ones.
function seededRandom(seed) {
  let state = [...String(seed)].reduce((hash,char)=>(hash*31+char.charCodeAt(0))>>>0,7);
  return ()=>{ state = (state+0x6D2B79F5)>>>0; let t = state; t = Math.imul(t^(t>>>15),t|1); t ^= t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; };
}

// Reach each wire from its note to a different spot on the figure's body.
function layoutWires() {
  if (character.hidden || !currentMember) return;
  const image = characterLook.querySelector('img:last-of-type');
  if (!image?.naturalWidth) return;
  const rand = seededRandom(`${currentMember.floor}-${currentMember.seat}`);
  const frame = character.getBoundingClientRect();
  const art = characterLook.getBoundingClientRect();
  const scale = Math.min(art.width/image.naturalWidth,art.height/image.naturalHeight);
  const drawn = image.naturalWidth*scale;
  const figureLeft = art.left-frame.left+(art.width-drawn)/2;
  const figureRight = figureLeft+drawn;
  document.querySelectorAll('.character-note').forEach(note=>{
    const onRight = note.classList.contains('note-slogan') || note.classList.contains('note-bio');
    note.style.left = note.style.right = '';
    if (getComputedStyle(note,'::before').display==='none') return;
    // Park each plate just beside the figure, with a different gap every time.
    const gap = 14+rand()*34, margin = 12;
    if (onRight) {
      note.style.right = 'auto';
      note.style.left = `${Math.max(margin,Math.min(figureRight+gap-drawn*.06,frame.width-note.offsetWidth-margin))}px`;
    } else {
      note.style.left = `${Math.max(margin,figureLeft-gap+drawn*.06-note.offsetWidth)}px`;
    }
    const anchor = note.offsetLeft+(onRight ? 0 : note.offsetWidth);
    const reach = drawn*(.06+rand()*.26);
    const target = onRight ? figureRight-reach : figureLeft+reach;
    const run = Math.max(28,Math.abs(target-anchor));
    const drop = 10+rand()*52;
    note.style.setProperty('--wire',`${run}px`);
    note.style.setProperty('--drop',`${drop}px`);
    note.style.setProperty('--len',`${Math.hypot(run,drop)}px`);
    note.style.setProperty('--ang',`${Math.atan2(drop,run)}rad`);
    note.style.setProperty('--wire-delay',`${380+rand()*420}ms`);
  });
}

function applyMemberText(member) {
  const chip = $('#character-song');
  chip.hidden = false;
  $('#character-song-title').textContent = songOf(member).title;
  $('#character-seat').textContent = `SANG – SẮC – SÁNG · ${placeOf(member).toUpperCase()}`;
  const note = (name,text)=>{ $(`.note-${name} p`).textContent = text; };
  note('name',member.name);
  note('slogan',member.slogan ? `“${member.slogan}”` : '“Sẵn sàng lên đường!”');
  const age = document.createElement('span');
  age.textContent = member.age ? `${member.age} tuổi` : 'Tuổi · Chờ cập nhật';
  $('.note-bio p').replaceChildren(member.place ? `Thành viên · ${member.place}` : `Thành viên tầng ${member.floor}`,document.createElement('br'),age);
  $('.character-foot small').textContent = 'SANG – SẮC – SÁNG · Company Trip';
}

function fillCharacter(member) {
  currentMember = member;
  $('#character-seat').textContent = `SANG – SẮC – SÁNG · ${placeOf(member).toUpperCase()}`;
  // Re-insert the art so its entrance animation plays when the character view opens.
  characterLook.innerHTML = characterDefaults.art;
  $('.character-notes').innerHTML = characterDefaults.notes;
  $('.character-foot small').textContent = characterDefaults.foot;
  if (!member.cutout) { markCurrentMember(); return; }
  const image = characterLook.querySelector('img');
  image.src = `./assets/${member.cutout}`;
  image.alt = `${member.name} cầm lá cờ của team`;
  applyMemberText(member);
  playTheme(member);
  image.addEventListener('load',layoutWires,{once:true});
  neighbours(gallery.indexOf(member));
  layoutWires();
  markCurrentMember();
}

function introduceCharacter(member, trigger, seat) {
  if (characterCamera || motion) return;
  if (fpMode) {
    // Dive in from the walking view: express the eye camera as an orbit so the flight starts exactly where you stand.
    const reach = 6, flat = Math.cos(fp.pitch);
    Object.assign(orbit,{angle:fp.angle,pitch:-fp.pitch,range:reach,x:fp.x-Math.sin(fp.angle)*flat*reach,y:eyeHeight+Math.sin(fp.pitch)*reach,z:fp.z-Math.cos(fp.angle)*flat*reach});
    fpMode = false;
    walkResume = true;
    heldKeys.clear();
  }
  lastTrigger = trigger;
  characterCamera = {...orbit};
  stage.classList.add('character-active');
  markers.inert = true;
  fallbackMarkers.inert = true;
  floorSixPlan.inert = true;
  const reveal = () => {
    characterFlight = undefined;
    camera.fov = 36; camera.updateProjectionMatrix();
    stage.removeAttribute('aria-busy');
    character.hidden = false;
    markCurrentMember(true);
    layoutWires();
    startCharacterMotion();
    $('#character-name').focus({preventScroll:true});
  };
  fillCharacter(member);
  if (reduceMotion.matches) {
    reveal();
    return;
  }
  stage.setAttribute('aria-busy','true');
  const start = performance.now();
  const closeUp = {...orbit,x:seat.x,y:seat.y,z:seat.z,angle:orbit.angle-.24,pitch:.22,range:2.75};
  if (plan || !renderer) {
    const image = floorSixPlan.getBoundingClientRect();
    const pin = trigger.getBoundingClientRect();
    floorSixPlan.style.transformOrigin = `${pin.left+pin.width/2-image.left}px ${pin.top+pin.height/2-image.top}px`;
  }
  function fly(now) {
    const progress = Math.min(1,(now-start)/740);
    const acceleration = progress ** 2;
    if (renderer && !plan) {
      lerpOrbit(characterCamera,closeUp,acceleration);
      if (walkResume) { camera.fov = T.MathUtils.lerp(68,36,acceleration); camera.updateProjectionMatrix(); }
      render();
    } else {
      floorSixPlan.style.transform = `scale(${1+acceleration*1.7})`;
    }
    $('.flash').style.opacity = String(Math.max(0,(progress-.73)/.27)*.55);
    if (progress < 1) characterFlight = requestAnimationFrame(fly);
    else {
      $('.flash').animate([{opacity:.55},{opacity:0}],{duration:280});
      $('.flash').style.opacity = '';
      reveal();
    }
  }
  characterFlight = requestAnimationFrame(fly);
}

let closing = false;
// Pull the camera back out of the close-up while the profile fades, then restore the floor view.
function closeCharacter(restoreFocus = true, animate = true) {
  if (!characterCamera || closing) return;
  if (!animate || reduceMotion.matches || !renderer || plan || character.hidden) { finishClose(restoreFocus); return; }
  closing = true;
  stopTheme();
  memberSwitch?.cancel();
  memberSwitch = undefined;
  character.inert = true;
  character.animate([{opacity:1,filter:'blur(0)'},{opacity:0,filter:'blur(6px)'}],{duration:260,easing:'ease-in',fill:'forwards'});
  const from = {...orbit}, to = characterCamera, start = performance.now();
  const flash = $('.flash');
  (function back(now) {
    const t = Math.min(1,(now-start)/640), e = 1-(1-t)**3;
    lerpOrbit(from,to,e);
    if (walkResume) { camera.fov = T.MathUtils.lerp(36,68,e); camera.updateProjectionMatrix(); }
    flash.style.opacity = String(Math.sin(Math.PI*t)*.25);
    render();
    if (t<1) { requestAnimationFrame(back); return; }
    closing = false;
    character.inert = false;
    character.getAnimations().forEach(a=>a.cancel());
    flash.style.opacity = '';
    finishClose(restoreFocus);
  })(start);
}

function finishClose(restoreFocus) {
  if (!characterCamera) return;
  cancelAnimationFrame(characterFlight);
  characterFlight = undefined;
  character.hidden = true;
  memberSwitch?.cancel();
  memberSwitch = undefined;
  stopTheme();
  selectedSeat?.classList.remove('seat-active');
  selectedSeat = undefined;
  stopCharacterMotion();
  stage.classList.remove('character-active');
  stage.removeAttribute('aria-busy');
  markers.inert = false;
  fallbackMarkers.inert = false;
  floorSixPlan.inert = false;
  floorSixPlan.style.transform = '';
  floorSixPlan.style.transformOrigin = '';
  $('.flash').style.opacity = '';
  Object.assign(orbit,characterCamera);
  characterCamera = undefined;
  if (walkResume) {
    // Back to standing in the office where you left off.
    walkResume = false;
    fpMode = true;
    camera.fov = 68;
  } else camera.fov = 36;
  camera.updateProjectionMatrix();
  render();
  if (restoreFocus && keyboardUser) lastTrigger?.focus({preventScroll:true});
  else document.activeElement?.blur?.();
}

function updateCharacterLook() {
  characterFrame = undefined;
  look.x += (look.targetX-look.x)*.11;
  look.y += (look.targetY-look.y)*.11;
  character.style.setProperty('--look-x',`${look.x}`);
  character.style.setProperty('--look-y',`${look.y}`);
  render();
  if (!reduceMotion.matches && Math.hypot(look.targetX-look.x,look.targetY-look.y) > .003) {
    characterFrame = requestAnimationFrame(updateCharacterLook);
  }
}

function startCharacterMotion() {
  stage.classList.add('character-ready');
  if (!renderer) return;
  characterOffice ??= makeCharacterOffice();
  viewport.style.visibility = '';
  stage.classList.add('office-backdrop');
  render();
}

function stopCharacterMotion() {
  cancelAnimationFrame(characterFrame);
  characterFrame = undefined;
  characterDrag = undefined;
  Object.assign(look,{x:0,y:0,targetX:0,targetY:0});
  character.style.removeProperty('--look-x');
  character.style.removeProperty('--look-y');
  stage.classList.remove('character-ready','office-backdrop');
  viewport.style.visibility = fallback.hidden ? '' : 'hidden';
}

function setLook(x,y) {
  if (reduceMotion.matches) return;
  look.targetX = T.MathUtils.clamp(x,-1,1);
  look.targetY = T.MathUtils.clamp(y,-1,1);
  if (characterFrame === undefined) characterFrame = requestAnimationFrame(updateCharacterLook);
}

character.addEventListener('pointermove',event=>{
  if (event.pointerType==='mouse') {
    const bounds=character.getBoundingClientRect();
    setLook((event.clientX-bounds.left)/bounds.width*2-1,(event.clientY-bounds.top)/bounds.height*2-1);
  } else if (characterDrag?.id===event.pointerId) {
    setLook((event.clientX-characterDrag.x)/100,(event.clientY-characterDrag.y)/125);
  }
});
characterLook.addEventListener('pointerdown',event=>{
  if (event.pointerType==='mouse') return;
  characterDrag={id:event.pointerId,x:event.clientX,y:event.clientY};
  characterLook.setPointerCapture(event.pointerId);
});
for (const event of ['pointerup','pointercancel','lostpointercapture']) {
  characterLook.addEventListener(event,()=>{ characterDrag=undefined;setLook(0,0); });
}
character.addEventListener('pointerleave',()=>setLook(0,0));
characterLook.addEventListener('keydown',event=>{
  const directions={ArrowLeft:[-.3,0],ArrowRight:[.3,0],ArrowUp:[0,-.3],ArrowDown:[0,.3]};
  const direction=directions[event.key];
  if (!direction) return;
  event.preventDefault();
  setLook(look.targetX+direction[0],look.targetY+direction[1]);
});

function setPan(on) {
  panMode = on && !fpMode;
  $('#pan').setAttribute('aria-pressed',String(panMode));
  viewport.classList.toggle('pan-mode',panMode);
}

// First-person walk: stand in the office at eye height, drag to look, W A S D to move.
function setWalk(on) {
  if (on && (!renderer || view==='tower' || motion || plan || characterCamera)) return;
  if (on===fpMode) return;
  fpMode = on;
  heldKeys.clear();
  if (on) {
    setPan(false);
    Object.assign(fp,{x:0,z:view==='6' ? floorSixDepth/2-3 : 6,angle:0,pitch:-.08});
  }
  camera.fov = on ? 68 : 36;
  camera.updateProjectionMatrix();
  $('#walk').setAttribute('aria-pressed',String(on));
  stage.classList.toggle('walking',on);
  $('#tip').lastChild.textContent = on ? 'Kéo để nhìn quanh · W A S D đi · Shift chạy · Q E xoay' : 'Kéo để xoay · Nút mắt: đi bộ góc nhìn thứ nhất (W A S D)';
  render();
}

// Keep the camera target inside the building so you cannot walk off into the grid.
function clampTarget() {
  const limitX = view==='tower' ? 30 : officeWidth/2+3, limitZ = view==='tower' ? 30 : floorSixDepth/2+3;
  orbit.x = T.MathUtils.clamp(orbit.x,-limitX,limitX);
  orbit.z = T.MathUtils.clamp(orbit.z,-limitZ,limitZ);
}

const moveKeys = {KeyW:'forward',ArrowUp:'forward',KeyS:'back',ArrowDown:'back',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyQ:'turnLeft',KeyE:'turnRight'};
const canWalk = () => renderer && !motion && !plan && !characterCamera && !profile.open && !$('#team-flag').open;
let lastTick = 0, lastTyping = 0, lastWave = 0, coast;
// One idle loop: WASD movement (like a game) and the seated people typing.
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(.05,(now-(lastTick||now))/1000);
  lastTick = now;
  // Sea waves: only the overview shows the shore, so repaint it at ~30fps there.
  if (view==='tower' && coast && !document.hidden && !reduceMotion.matches && !motion && now-lastWave>33) {
    lastWave = now;
    coast.userData.setTime(now/1000);
    renderer.render(scene,camera);
  }
  if (document.hidden || !canWalk()) return;
  let changed = false;
  if (fpMode && heldKeys.size) {
    const speed = 4.5*(heldKeys.has('Shift') ? 2 : 1)*dt;
    const sin = Math.sin(fp.angle), cos = Math.cos(fp.angle);
    const forward = (heldKeys.has('forward')?1:0)-(heldKeys.has('back')?1:0);
    const side = (heldKeys.has('right')?1:0)-(heldKeys.has('left')?1:0);
    const turn = (heldKeys.has('turnRight')?1:0)-(heldKeys.has('turnLeft')?1:0);
    if (forward || side) {
      fp.x = T.MathUtils.clamp(fp.x+(-sin*forward+cos*side)*speed,-officeWidth/2+.6,officeWidth/2-.6);
      fp.z = T.MathUtils.clamp(fp.z+(-cos*forward-sin*side)*speed,-floorSixDepth/2+.6,floorSixDepth/2-.6);
      changed = true;
    }
    if (turn) { fp.angle -= turn*1.7*dt; changed = true; }
  }
  if (view!=='tower' && !reduceMotion.matches && now-lastTyping>50) {
    lastTyping = now;
    for (const {floor,person} of seatedFigures) if (floor===view) animateSeatedFigure(person,now);
    // Only the 3D canvas needs repainting for typing; skip the marker projection work.
    if (!changed) renderer.render(scene,camera);
  }
  if (changed) render();
}
addEventListener('keydown',event=>{
  if (event.ctrlKey || event.metaKey || event.altKey || !fpMode || !canWalk()) return;
  if (event.target.closest?.('button,input,textarea,select,[role=tab]') && event.code.startsWith('Arrow')) return;
  const action = moveKeys[event.code];
  if (!action) return;
  event.preventDefault();
  heldKeys.add(action);
  if (event.shiftKey) heldKeys.add('Shift');
});
addEventListener('keyup',event=>{ const action = moveKeys[event.code]; if (action) heldKeys.delete(action); if (!event.shiftKey) heldKeys.delete('Shift'); });
addEventListener('blur',()=>heldKeys.clear());

function zoom(factor) {
  if (motion || plan || !renderer || characterCamera || fpMode) return;
  const base=defaults().range;
  orbit.range=T.MathUtils.clamp(orbit.range*factor,view==='tower' ? base*.58 : 6,base*(view==='tower' ? 1.65 : 2.3));
  render();
}

floorButtons.forEach(button=>button.addEventListener('click',()=>go(button.dataset.view)));
$('#zoom-in').addEventListener('click',()=>zoom(.86)); $('#zoom-out').addEventListener('click',()=>zoom(1.16));
$('#reset').addEventListener('click',()=>{ if (!motion) { if (fpMode) setWalk(false); Object.assign(orbit,defaults());render(); } });
$('#pan').addEventListener('click',()=>setPan(!panMode));
$('#walk').addEventListener('click',()=>setWalk(!fpMode));
$('#plan').addEventListener('click',togglePlan);
$('#close-profile').addEventListener('click',()=>profile.close());
$('#open-team-flag').addEventListener('click',()=>$('#team-flag').showModal());
$('#close-team-flag').addEventListener('click',()=>$('#team-flag').close());
$('#character-back').addEventListener('click',()=>closeCharacter());
$('#member-prev').addEventListener('click',()=>switchMember(gallery.indexOf(currentMember)-1,-1));
$('#member-next').addEventListener('click',()=>switchMember(gallery.indexOf(currentMember)+1,1));
document.addEventListener('keydown',event=>{
  if (event.key === 'Escape' && characterCamera && !$('#team-flag').open) closeCharacter();
  // Arrow keys step between members, except on the art itself where they turn the character.
  if (characterCamera && !character.hidden && !$('#team-flag').open && event.target!==characterLook && (event.key==='ArrowLeft' || event.key==='ArrowRight')) {
    event.preventDefault();
    const step = event.key==='ArrowRight' ? 1 : -1;
    switchMember(gallery.indexOf(currentMember)+step,step);
  }
});
profile.addEventListener('close',()=>{ if (keyboardUser) lastTrigger?.focus(); });
addEventListener('keydown',()=>{ keyboardUser = true; },true);
addEventListener('pointerdown',()=>{ keyboardUser = false; },true);
profile.addEventListener('click',event=>{ if(event.target===profile){ const r=profile.getBoundingClientRect(); if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) profile.close(); } });
fallbackImage.addEventListener('load',placeFallbackMarkers);

function initScene() {
  try { renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'}); }
  catch { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.23;
  viewport.append(renderer.domElement);
  const key = new T.DirectionalLight(0xe7f8ff, 3.0); key.position.set(-8,16,9);
  const rim = new T.DirectionalLight(0x61aec8, 1.55); rim.position.set(8,5,-8);
  scene.add(key,rim,new T.HemisphereLight(0xaacfed,0x263548,1.85));
  const building = makeTower();
  tower=building.tower;
  coast = makeCoast();
  building.group.add(coast);
  Object.assign(scenes,{tower:building.group,'6':makeOffice('6'),'3':makeOffice('3')});
  const beachVisitor = makeBeachFigure(()=>render());
  beachVisitor.position.copy(beachSpot);
  beachVisitor.scale.setScalar(beachFigureScale);
  beachVisitor.rotation.y = .25;
  building.group.add(beachVisitor);
  // Seat the members: a little figure on every chair that has a profile.
  for (const floor of ['6','3']) for (const seat of numberedSeats[floor]) {
    if (!membersBySeat.get(`${floor}:${seat.number}`)?.cutout) continue;
    const person = makeSeatedFigure(`${floor}-${seat.number}`,membersBySeat.get(`${floor}:${seat.number}`).gender);
    person.position.set(seat.point.x,0,seat.point.z);
    person.rotation.y = Math.atan2(seat.facing.x,seat.facing.z);
    scenes[floor].add(person);
    seatedFigures.push({floor,person});
  }
  // Few draw calls = smooth frames: bake the static desks, chairs and bodies; only the typing arms and hands stay live.
  for (const floor of ['6','3']) {
    const live = new Set(seatedFigures.filter(item=>item.floor===floor).flatMap(({person})=>[...person.userData.rig.arms,...person.userData.rig.hands]));
    mergeStatic(scenes[floor],live);
  }
  scene.add(...Object.values(scenes));
  grid=new T.GridHelper(130,65,0x45728e,0x335068);
  grid.position.y=-1.05;
  grid.material.opacity=.30;grid.material.transparent=true;
  scene.add(grid);
  const canvas=renderer.domElement;
  let drag;
  canvas.addEventListener('pointerdown',event=>{
    if (!event.isPrimary || event.button>2 || motion || characterCamera) return;
    const pan = !fpMode && (panMode || event.button!==0 || event.shiftKey);
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,angle:fpMode ? fp.angle : orbit.angle,pitch:fpMode ? fp.pitch : orbit.pitch,ox:orbit.x,oz:orbit.z,pan,moved:false};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if (!drag || drag.id!==event.pointerId || motion) return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if (Math.hypot(dx,dy)>5) drag.moved=true;
    if (!drag.moved) return;
    if (fpMode) {
      // Look around by dragging, like street view.
      fp.angle = drag.angle+dx*.004;
      fp.pitch = T.MathUtils.clamp(drag.pitch+dy*.003,-.9,.9);
      render();
      return;
    }
    if (drag.pan) {
      // Grab the ground and drag it: the camera target slides the opposite way.
      const k = orbit.range*.0017, sin = Math.sin(orbit.angle), cos = Math.cos(orbit.angle);
      orbit.x = drag.ox-(dx*cos+dy*sin)*k;
      orbit.z = drag.oz+(dx*sin-dy*cos)*k;
      clampTarget();
      render();
      return;
    }
    orbit.angle=drag.angle-dx*.008;orbit.pitch=T.MathUtils.clamp(drag.pitch+dy*.006,.08,1.51);render();
  });
  canvas.addEventListener('pointerup',event=>{
    if (!drag || drag.id!==event.pointerId) return;
    if (!drag.moved && !drag.pan && !motion && view==='tower') {
      const r=canvas.getBoundingClientRect();
      pointer.set((event.clientX-r.left)/r.width*2-1,1-(event.clientY-r.top)/r.height*2);
      ray.setFromCamera(pointer,camera);
      const [hit] = ray.intersectObject(tower,true);
      if (hit) go(Math.abs(hit.point.y-7.87)<1.07?'3':'6');
    }
    drag=null;
  });
  canvas.addEventListener('pointercancel',()=>{drag=null;});
  canvas.addEventListener('contextmenu',event=>event.preventDefault());
  requestAnimationFrame(tick);
  canvas.addEventListener('wheel',event=>{ if(event.ctrlKey) return; event.preventDefault();zoom(Math.exp(T.MathUtils.clamp(event.deltaY,-100,100)*.002)); },{passive:false});
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();
    renderer=null;
    plan=false;
    stage.classList.remove('office-backdrop');
    showView(view);
  });
}

buildFloorSixPlan();
buildMemberStrip();
new ResizeObserver(layoutWires).observe(character);
initScene();
resize();
const startView = new URLSearchParams(location.search).get('demo') === 'character' ? '6' : 'tower';
Object.assign(orbit,defaults(startView));
showView(startView);
new ResizeObserver(()=>{ resize(); render(); }).observe(viewport);

// Background jazz: starts on the first click or key press (browsers block autoplay), and the header button toggles it.
const music = createMusic();
const themeAudio = new Audio();
themeAudio.preload = 'none';
// A song whose file has not been added yet: hide its control and let the ambient jazz carry on.
themeAudio.addEventListener('error',()=>{ $('#character-song').hidden = true; music.duck(false); });
$('#character-song').addEventListener('click',()=>{
  themeMuted = !themeMuted;
  themeAudio.muted = themeMuted;
  $('#character-song').setAttribute('aria-pressed',String(themeMuted));
  // Muted theme: let the ambient jazz come back instead of leaving silence.
  music.duck(!themeMuted && !themeAudio.paused);
});
let themeFade, themeMember, themeMuted = false;
function fadeTheme(to, seconds, done) {
  clearInterval(themeFade);
  const from = themeAudio.volume, start = performance.now();
  themeFade = setInterval(()=>{
    const t = Math.min(1,(performance.now()-start)/(seconds*1000));
    themeAudio.volume = from+(to-from)*t;
    if (t>=1) { clearInterval(themeFade); done?.(); }
  },50);
}
// A member's own song plays while their profile is open, replacing the ambient jazz (only when sound is on).
function playTheme(member) {
  if (!member || !music.playing) { stopTheme(); return; }
  if (themeMember===member && !themeAudio.paused) return;
  themeMember = member;
  const begin = () => {
    themeAudio.src = `./assets/${songOf(member).file}`;
    themeAudio.volume = 0;
    themeAudio.muted = themeMuted;
    themeAudio.play().then(()=>{ music.duck(!themeMuted); fadeTheme(.85,1.4); }).catch(()=>{});
  };
  if (themeAudio.paused || !themeAudio.src) begin();
  else fadeTheme(0,.35,begin);
}
function stopTheme() {
  themeMember = undefined;
  music.duck(false);
  if (themeAudio.paused) return;
  fadeTheme(0,.6,()=>themeAudio.pause());
}
const musicButton = $('#music-toggle');
function setMusic(on, remember = true) {
  if (on) music.start(); else { music.stop(); stopTheme(); }
  musicButton.setAttribute('aria-pressed',String(on));
  $('#music-label').textContent = on ? 'Nhạc: bật' : 'Nhạc: tắt';
  if (remember) localStorage.setItem('tgl-music',on ? 'on' : 'off');
}
musicButton.addEventListener('click',()=>setMusic(!music.playing));
if (localStorage.getItem('tgl-music')!=='off') {
  const begin = event => {
    if (event.target.closest?.('#music-toggle') || (event.type==='keydown' && ['Shift','Control','Alt','Meta'].includes(event.key))) return;
    removeEventListener('pointerdown',begin,true); removeEventListener('keydown',begin,true);
    setMusic(true,false);
  };
  addEventListener('pointerdown',begin,true);
  addEventListener('keydown',begin,true);
}
