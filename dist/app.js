import { T, floorPoint, floorSixSeatPoint, makeTower, makeOffice, makeCharacterOffice, makeCoast } from './model.js';
import { floorSixTables, tableLabel } from './floor-six.js';
import { team } from './team.js';

const $ = (selector) => document.querySelector(selector);
const icons = {
  pin: 'M20 10c0 6-8 11-8 11s-8-5-8-11a8 8 0 1 1 16 0ZM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', close: 'm6 6 12 12M18 6 6 18',
  reset: 'M4 11a8 8 0 1 1 2 6M4 5v6h6',
  mouse: 'M7 3h10a3 3 0 0 1 3 3v10a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V6a3 3 0 0 1 3-3Zm5 1v5',
  plan: 'M3 3h18v18H3V3Zm8 0v7H3m13 11v-6h5',
  back: 'm11 5-7 7 7 7M4 12h16',
  flag: 'M5 21V3m0 1c5-4 9 4 15 0v10c-6 4-10-4-15 0',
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
const tablePicker = $('#table-picker');
const floorSixMembers = new Map(team.filter(member=>member.floor==='6').map(member=>[member.seat,member]));
const profile = $('#profile');
const character = $('#character');
const characterLook = $('#character-look');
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
let characterCamera;
let characterFlight;
let characterFrame;
let characterDrag;
let characterOffice;
const look = {x:0,y:0,targetX:0,targetY:0};

const camera = new T.PerspectiveCamera(36,1,.1,250);
const scene = new T.Scene();
const ray = new T.Raycaster();
const center = new T.Vector3();
const pointer = new T.Vector2();
const position = new T.Vector3();
const orbit = { angle: .47, pitch: .29, range: 38, x: 0, y: 8, z: 0 };

function defaults(next = view) {
  if (next === 'tower') return { angle:.47, pitch:.29, range:Math.max(39,28/camera.aspect), x:0, y:7.9, z:0 };
  return {angle:.12,pitch:1.11,range:Math.max(next==='6'?56:45,39/camera.aspect),x:0,y:0,z:0};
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
  const horizontal = orbit.range*Math.cos(orbit.pitch);
  center.set(orbit.x,orbit.y,orbit.z);
  camera.position.set(orbit.x+horizontal*Math.sin(orbit.angle),orbit.y+orbit.range*Math.sin(orbit.pitch),orbit.z+horizontal*Math.cos(orbit.angle));
  camera.lookAt(center);
  renderer.render(scene,camera);
  pins.forEach(({button,point,offset=0})=>{
    position.copy(point).project(camera);
    const x=(position.x+1)*width/2+offset, y=(1-position.y)*height/2;
    button.style.visibility = position.z > 1 || x < 15 || x > width-15 || y < 15 || y > height-15 ? 'hidden' : '';
    button.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
  });
}

function makePin(parent, title, accessible, appearance, action) {
  const button = document.createElement('button');
  button.type = 'button'; button.className = `model-marker ${appearance}`; button.textContent = title;
  button.setAttribute('aria-label',accessible); button.title = accessible;
  button.addEventListener('click',()=>action(button));
  parent.append(button);
  return button;
}

function populatePins() {
  pins = [];
  markers.replaceChildren(); fallbackMarkers.replaceChildren(); fallbackMarkers.className = '';
  if (view === 'tower') {
    if (!renderer) return;
    for(const [floor,y] of [['6',14.62],['3',7.87]]) {
      const button = makePin(markers,`Tầng ${floor}`,`Vào văn phòng tầng ${floor}`,'',()=>go(floor));
      pins.push({button,point:new T.Vector3(5.4,y,3.5),offset:34});
    }
    return;
  }
  if (view==='6') {
    if (!renderer || plan) return;
    for (const table of floorSixTables) {
      const label = tableLabel(table);
      const button = makePin(markers,label,`Chọn ghế bàn ${label}`,'table-pin',trigger=>openTable(table,trigger));
      button.dataset.table = table.id;
      pins.push({button,point:floorPoint('6',table.x,table.y,.72)});
    }
    return;
  }
  for (const member of team.filter(person=>person.floor===view)) {
    const accessible = `${member.seat} · Xem hồ sơ ${member.name}`;
    const open = trigger => openMember(member,trigger);
    if (renderer && !plan) {
      const button = makePin(markers,member.seat,accessible,'seat',open);
      pins.push({button,point:floorPoint(view,member.x,member.y,1.08)});
    } else {
      fallbackMarkers.className = 'fallback-positions';
      const button = makePin(fallbackMarkers,member.seat,accessible,'seat',open);
      button.dataset.x=member.x; button.dataset.y=member.y;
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
    button.style.left = `${image.left-frame.left+(image.width-w)/2+w*Number(button.dataset.x)/100}px`;
    button.style.top = `${image.top-frame.top+(image.height-h)/2+h*Number(button.dataset.y)/100}px`;
  }
}

function showView(next) {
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
  if (next==='6') $('#tip').lastChild.textContent = 'Chọn một bàn, rồi chọn số ghế';
  $('.stage-source').hidden = !exterior;
  $('#plan').hidden = exterior || !renderer;
  $('#plan').setAttribute('aria-pressed',String(plan));
  for (const selector of ['#zoom-in','#zoom-out','#reset']) $(selector).hidden = !fallback.hidden;
  populatePins();
  render();
}

function togglePlan() {
  if (view==='tower' || !renderer || motion || characterCamera) return;
  plan = !plan;
  showView(view);
}

function go(next) {
  if (motion) return;
  if (characterCamera) {
    closeCharacter(next===view);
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
  $('#member-seat').textContent = `TẦNG ${member.floor} · GHẾ ${member.seat}`;
  $('#member-slogan').textContent = `“${member.slogan}”`;
  $('#member-hobbies').replaceChildren(...member.hobbies.map(hobby=>{const chip=document.createElement('span');chip.textContent=hobby;return chip;}));
  profile.showModal();
}

function buildFloorSixPlan() {
  for (const table of floorSixTables) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'plan-table';
    if (!table.solo) {
      button.style.gridRow = table.row+1;
      button.style.width = `${table.widthFraction*100}%`;
    }
    button.style.gridColumn = table.column+1;
    button.setAttribute('aria-label',`Chọn ghế bàn ${tableLabel(table)}`);
    if (table.provisional) {
      const label = document.createElement('span');
      label.textContent = tableLabel(table);
      button.append(label);
    } else {
      table.seats.forEach(side=>{
        const row = document.createElement('span');
        row.textContent = `${side[0]}–${side.at(-1)}`;
        button.append(row);
      });
    }
    button.addEventListener('click',()=>openTable(table,button));
    $(table.solo ? '#floor-six-end-desks' : '#floor-six-tables').append(button);
  }
}

function openTable(table, trigger) {
  if (motion || characterCamera || tablePicker.open) return;
  $('#table-picker-title').textContent = `Bàn ${tableLabel(table)}`;
  $('#table-picker-hint').textContent = table.solo ? 'Bàn đơn có một ghế.' : 'Chọn số ghế. Các ghế cùng cột ngồi đối diện nhau.';
  const status = $('#table-seat-status');
  status.textContent = table.provisional ? 'Mã ghế tạm cho bàn bổ sung.' : 'Ghế màu xanh có hồ sơ mẫu.';
  const layout = $('#table-seats');
  layout.replaceChildren();
  layout.style.setProperty('--seat-columns',table.seats[0].length);
  table.seats.forEach((numbers,side)=>{
    const label = document.createElement('p');
    label.className = 'seat-side';
    label.textContent = side===0 ? 'Hàng trên sơ đồ' : 'Hàng dưới sơ đồ';
    const row = document.createElement('div');
    row.className = 'seat-row';
    numbers.forEach((number,column)=>{
      const member = floorSixMembers.get(number);
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = number;
      button.setAttribute('aria-label',`Ghế ${number}${member ? `: ${member.name ?? 'Giới thiệu mẫu'}` : ''}`);
      button.classList.toggle('has-profile',Boolean(member));
      button.addEventListener('click',()=>{
        if (!member) {
          layout.querySelector('.seat-selected')?.classList.remove('seat-selected');
          button.classList.add('seat-selected');
          status.textContent = `Ghế ${number} chưa có hồ sơ.`;
          return;
        }
        tablePicker.close();
        if (member.demo) introduceCharacter(member,trigger,floorSixSeatPoint(table,side,column));
        else openMember(member,trigger);
      });
      row.append(button);
    });
    if (!table.solo) layout.append(label);
    layout.append(row);
  });
  tablePicker.showModal();
}

function introduceCharacter(member, trigger, seat) {
  if (characterCamera || motion) return;
  lastTrigger = trigger;
  characterCamera = {...orbit};
  stage.classList.add('character-active');
  markers.inert = true;
  fallbackMarkers.inert = true;
  floorSixPlan.inert = true;
  const reveal = () => {
    characterFlight = undefined;
    stage.removeAttribute('aria-busy');
    character.hidden = false;
    startCharacterMotion();
    $('#character-name').focus({preventScroll:true});
  };
  $('#character-seat').textContent = `SANG – SẮC – SÁNG · GHẾ ${member.seat}`;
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

function closeCharacter(restoreFocus = true) {
  if (!characterCamera) return;
  cancelAnimationFrame(characterFlight);
  characterFlight = undefined;
  character.hidden = true;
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
  render();
  if (restoreFocus) lastTrigger?.focus({preventScroll:true});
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

function zoom(factor) {
  if (motion || plan || !renderer || characterCamera) return;
  const base=defaults().range;
  orbit.range=T.MathUtils.clamp(orbit.range*factor,base*.58,base*1.65);
  render();
}

floorButtons.forEach(button=>button.addEventListener('click',()=>go(button.dataset.view)));
$('#zoom-in').addEventListener('click',()=>zoom(.86)); $('#zoom-out').addEventListener('click',()=>zoom(1.16));
$('#reset').addEventListener('click',()=>{ if (!motion) { Object.assign(orbit,defaults());render(); } });
$('#plan').addEventListener('click',togglePlan);
$('#close-profile').addEventListener('click',()=>profile.close());
$('#close-table-picker').addEventListener('click',()=>tablePicker.close());
$('#open-team-flag').addEventListener('click',()=>$('#team-flag').showModal());
$('#close-team-flag').addEventListener('click',()=>$('#team-flag').close());
$('#character-back').addEventListener('click',()=>closeCharacter());
document.addEventListener('keydown',event=>{
  if (event.key === 'Escape' && characterCamera && !$('#team-flag').open) closeCharacter();
});
profile.addEventListener('close',()=>lastTrigger?.focus());
profile.addEventListener('click',event=>{ if(event.target===profile){ const r=profile.getBoundingClientRect(); if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) profile.close(); } });
fallbackImage.addEventListener('load',placeFallbackMarkers);

function initScene() {
  try { renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'}); }
  catch { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.23;
  viewport.append(renderer.domElement);
  const key = new T.DirectionalLight(0xe7f8ff, 3.0); key.position.set(-8,16,9);
  const rim = new T.DirectionalLight(0x61aec8, 1.55); rim.position.set(8,5,-8);
  scene.add(key,rim,new T.HemisphereLight(0xaacfed,0x263548,1.85));
  const building = makeTower();
  tower=building.tower;
  building.group.add(makeCoast());
  Object.assign(scenes,{tower:building.group,'6':makeOffice('6'),'3':makeOffice('3')});
  const tableSurfaces = scenes['6'].children.filter(mesh=>mesh.userData.table);
  scene.add(...Object.values(scenes));
  grid=new T.GridHelper(130,65,0x45728e,0x335068);
  grid.position.y=-1.05;
  grid.material.opacity=.30;grid.material.transparent=true;
  scene.add(grid);
  const canvas=renderer.domElement;
  let drag;
  canvas.addEventListener('pointerdown',event=>{
    if (!event.isPrimary || event.button!==0 || motion || characterCamera) return;
    drag={id:event.pointerId,x:event.clientX,y:event.clientY,angle:orbit.angle,pitch:orbit.pitch,moved:false};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove',event=>{
    if (!drag || drag.id!==event.pointerId || motion) return;
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if (Math.hypot(dx,dy)>5) drag.moved=true;
    if (!drag.moved) return;
    orbit.angle=drag.angle-dx*.008;orbit.pitch=T.MathUtils.clamp(drag.pitch+dy*.006,.08,1.51);render();
  });
  canvas.addEventListener('pointerup',event=>{
    if (!drag || drag.id!==event.pointerId) return;
    if (!drag.moved && !motion && (view==='tower' || view==='6')) {
      const r=canvas.getBoundingClientRect();
      pointer.set((event.clientX-r.left)/r.width*2-1,1-(event.clientY-r.top)/r.height*2);
      ray.setFromCamera(pointer,camera);
      if (view==='tower') {
        const [hit] = ray.intersectObject(tower,true);
        if (hit) go(Math.abs(hit.point.y-7.87)<1.07?'3':'6');
      } else {
        const [hit] = ray.intersectObjects(tableSurfaces,false);
        if (hit) {
          const table = hit.object.userData.table;
          openTable(table,markers.querySelector(`[data-table="${table.id}"]`));
        }
      }
    }
    drag=null;
  });
  canvas.addEventListener('pointercancel',()=>{drag=null;});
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
initScene();
resize();
const startView = new URLSearchParams(location.search).get('demo') === 'character' ? '6' : 'tower';
Object.assign(orbit,defaults(startView));
showView(startView);
new ResizeObserver(()=>{ resize(); render(); }).observe(viewport);
