import * as THREE from './vendor/three.module.js';
import { bendPage } from './grantha-page.mjs';
import { animate, pixelRatio, yieldTask, adaptiveDetail } from './grantha-motion.mjs';
import { loadManuscriptMaterials } from './grantha-materials.js';
let manuscriptPaper=null;

const smooth = t => t*t*(3-2*t);
const material = (color, options={}) => new THREE.MeshStandardMaterial({color,roughness:.86,...options});
function box(parent,w,h,d,x,y,z,mat) {
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),mat);
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function texture(width,height,paint) {
  const canvas=globalThis.document?document.createElement('canvas'):new OffscreenCanvas(width,height);canvas.width=width;canvas.height=height;
  paint(canvas.getContext('2d'),width,height);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;return map;
}
function rosette(ctx,x,y,r,petals=12) {
  ctx.save();ctx.translate(x,y);
  for(let i=0;i<petals;i++){ctx.rotate(Math.PI*2/petals);ctx.beginPath();ctx.ellipse(0,-r*.48,r*.18,r*.5,0,0,Math.PI*2);ctx.stroke();}
  ctx.beginPath();ctx.arc(0,0,r*.24,0,Math.PI*2);ctx.stroke();ctx.restore();
}
function coverTexture(name, artwork) {
  if(artwork)return texture(1536,2048,(c,w,h)=>{
    c.scale(2,2);w/=2;h/=2;
    c.drawImage(artwork,0,0,w,h);c.textAlign="center";c.fillStyle="#f5d995";c.shadowColor="#2d160b";c.shadowOffsetY=2;c.shadowBlur=2;
    c.font="italic 36px Georgia";c.fillText("The",w/2,172);c.font="56px Georgia";c.fillText("Engineering",w/2,242);c.fillText("Grantha",w/2,306);
    c.font="29px Georgia";c.fillText(name,w/2,774);c.font="15px sans-serif";c.fillText("CLOUD × AI × PYTHON",w/2,819);
    c.font="italic 15px Georgia";c.fillText("Rooted in heritage. Engineering the future.",w/2,870);
  });
  return texture(768,1024,(c,w,h)=>{
    c.fillStyle='#593a2c';c.fillRect(0,0,w,h);
    let seed=771;const random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    for(let i=0;i<17000;i++){c.fillStyle=random()>.5?'#d9b87d0b':'#160c090d';c.fillRect(random()*w,random()*h,1+random()*4,random()*10);}
    c.strokeStyle='#bf9452';c.lineWidth=3;c.strokeRect(28,28,w-56,h-56);c.strokeRect(46,46,w-92,h-92);c.lineWidth=1;c.strokeRect(60,60,w-120,h-120);
    for(let i=90;i<h-70;i+=36){c.beginPath();c.moveTo(32,i);c.lineTo(45,i+16);c.lineTo(32,i+32);c.stroke();c.beginPath();c.moveTo(w-32,i);c.lineTo(w-45,i+16);c.lineTo(w-32,i+32);c.stroke();}
    c.lineWidth=2;rosette(c,w/2,490,145,12);
    for(const x of [95,w-95])for(const y of [95,h-95])rosette(c,x,y,24,8);
    c.textAlign='center';c.shadowColor='#25160d';c.shadowOffsetY=3;c.shadowBlur=2;c.fillStyle='#e8ca89';
    c.font='26px Georgia';c.fillText('THE ENGINEERING',w/2,230);c.font='68px Georgia';c.fillText('GRANTHA',w/2,315);
    c.font='32px Georgia';c.fillText(name,w/2,760);c.font='17px sans-serif';c.fillText('CLOUD × AI × PYTHON',w/2,815);
    c.font='italic 20px Georgia';c.fillText('Rooted in heritage.',w/2,893);c.fillText('Engineering the future.',w/2,923);
  });
}
function disposeScene(scene) {
  const materials=new Set(),geometries=new Set(),textures=new Set();
  scene.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});
  for(const m of materials){for(const value of Object.values(m))if(value?.isTexture)textures.add(value);m.dispose();}
  geometries.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());
}
async function prepare(renderer,scene,camera) {
  const maps=new Set();scene.traverse(o=>{for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[])for(const value of Object.values(m))if(value?.isTexture)maps.add(value);});
  for(const map of maps){renderer.initTexture(map);await yieldTask();}
  await renderer.compileAsync(scene,camera);await yieldTask();
}
function batchArchitecture(scene) {
  scene.updateMatrixWorld(true);const groups=new Map();
  scene.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;const key=o.geometry.type+JSON.stringify(o.geometry.parameters)+o.material.uuid+(o.matrixWorld.elements[14]<-10);const group=groups.get(key)||[];group.push(o);groups.set(key,group);});
  for(const meshes of groups.values()){
    if(meshes.length<2)continue;
    const batch=new THREE.InstancedMesh(meshes[0].geometry,meshes[0].material,meshes.length);
    batch.castShadow=meshes.some(m=>m.castShadow);batch.receiveShadow=true;
    batch.userData.distant=meshes.every(m=>m.matrixWorld.elements[14]<-10);
    if(batch.userData.distant)batch.castShadow=false;
    meshes.forEach((m,i)=>{batch.setMatrixAt(i,m.matrixWorld);m.removeFromParent();if(m.geometry!==batch.geometry)m.geometry.dispose();});
    batch.computeBoundingSphere();scene.add(batch);
  }
}
export async function createPavilion(canvas,{name,onFailure,viewport}) {
  const images=await loadManuscriptMaterials();manuscriptPaper=images.paper;
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(viewport?.dpr||globalThis.devicePixelRatio||1,2));renderer.shadowMap.enabled=(viewport?.width||globalThis.innerWidth)>700;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
  const scene=new THREE.Scene();scene.fog=new THREE.Fog('#f3e5cd',19,42);
  const sky=texture(512,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#dce6e7');g.addColorStop(.6,'#fff1d5');g.addColorStop(1,'#eedbc0');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fffaf0';for(let i=0;i<7;i++){c.beginPath();c.ellipse(i*91-20,50+(i%3)*13,80,8,0,0,Math.PI*2);c.fill();}});scene.background=sky;
  const camera=new THREE.PerspectiveCamera(32,1,.1,75);
  const home=new THREE.Vector3(2.6,5.4,9.6),reading=new THREE.Vector3(0,8.9,6.7);camera.position.copy(home);
  const look=new THREE.Vector3(0,3.15,.7);
  scene.add(new THREE.HemisphereLight('#fff5df','#b6a087',1.8));
  const sun=new THREE.DirectionalLight('#ffe6bb',3);sun.position.set(-6,11,7);sun.castShadow=true;
  sun.shadow.mapSize.set(512,512);sun.shadow.camera.left=-12;sun.shadow.camera.right=12;sun.shadow.camera.top=12;sun.shadow.camera.bottom=-12;sun.shadow.normalBias=.025;sun.shadow.bias=-.0003;sun.shadow.radius=3;scene.add(sun);
  const stone=material('#d9c7aa'),edge=material('#e4d2b4'),carving=material('#b89a72'),gold=material('#c79a3b',{metalness:.65,roughness:.38}),wood=material('#543024'),paper=material('#e9d6ad');
  const grain=texture(256,256,(c,w,h)=>{c.fillStyle='#dfcbae';c.fillRect(0,0,w,h);let seed=73;for(let i=0;i<11000;i++){seed=(seed*16807)%2147483647;const x=seed%w;seed=(seed*16807)%2147483647;c.fillStyle=i%3?'#fff5dd16':'#5b473a14';c.fillRect(x,seed%h,1+(i%2),1);}});
  stone.map=grain;stone.bumpMap=grain;stone.bumpScale=.025;stone.color.set('#ffffff');
  const sculpted=stone.clone();
  if(images.stone){const relief=new THREE.Texture(images.stone);relief.colorSpace=THREE.SRGBColorSpace;relief.needsUpdate=true;relief.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());sculpted.map=relief;sculpted.bumpMap=relief;sculpted.bumpScale=.035;}
  box(scene,38,.16,38,0,-.12,-4,stone);
  for(let x=-16;x<=16;x+=2.2)box(scene,.014,.006,34,x,-.033,-4,carving);
  for(let z=-18;z<=12;z+=2.2)box(scene,34,.006,.014,0,-.033,z,carving);
  for(let i=0;i<3;i++)box(scene,14-i*.55,.18,11-i*.55,0,i*.18,-2,stone);
  function column(x,z,scale=1){
    const g=new THREE.Group();g.position.set(x,.54,z);g.scale.setScalar(scale);scene.add(g);
    box(g,1.15,.23,1.15,0,.115,0,carving);box(g,1.02,.15,1.02,0,.305,0,edge);
    box(g,.82,.8,.82,0,.78,0,sculpted);box(g,.93,.1,.93,0,1.21,0,carving);
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.29,.36,2.72,12),sculpted);shaft.position.y=2.66;shaft.castShadow=true;shaft.receiveShadow=true;g.add(shaft);
    for(const y of [1.34,1.48,3.87,4.03]){const ring=new THREE.Mesh(new THREE.CylinderGeometry(.4,.42,.08,16),edge);ring.position.y=y;ring.castShadow=true;g.add(ring);}
    box(g,.82,.52,.82,0,4.34,0,sculpted);box(g,1.02,.16,1.02,0,4.67,0,carving);box(g,1.3,.21,1.15,0,4.87,0,edge);
    for(const sign of [-1,1]){const bracket=box(g,.17,.82,.34,sign*.48,4.35,0,sculpted);bracket.rotation.z=sign*-.67;}
  }
  for(const x of [-5.7,5.7]){for(const z of [-6,-2.6,1.5])column(x,z);await yieldTask();}
  for(const x of [-2,2])column(x,-6);
  box(scene,13.6,.4,1.1,0,5.7,-6,sculpted);box(scene,14,.16,1.3,0,6,-6,edge);
  for(const x of [-5.7,5.7]){box(scene,1.05,.4,8.5,x,5.7,-2.3,sculpted);box(scene,1.3,.16,8.8,x,6,-2.3,edge);}
  for(let x=-6;x<=6;x+=.32)box(scene,.12,.16,.1,x,5.42,-5.4,carving);
  // Distant colonnade and stepped gate are architectural scenery, never project diagrams.
  for(let x=-12;x<=12;x+=2.4){column(x,-12,.53);await yieldTask();}
  box(scene,27,.23,.7,0,3.36,-12,stone);box(scene,27.5,.12,.9,0,3.57,-12,edge);
  const gate=new THREE.Group();gate.position.set(-4.8,0,-15);scene.add(gate);
  for(let level=0;level<7;level++){const w=3.8-level*.37;box(gate,w,.38,2.1-level*.15,0,1.15+level*.48,0,stone);box(gate,w+.13,.1,2.2-level*.15,0,1.39+level*.48,0,edge);for(let x=-w/2+.18;x<w/2;x+=.42)box(gate,.16,.26,.08,x,1.13+level*.48,1.08-level*.075,sculpted);}
  for(const sign of [-1,1])box(gate,.75,1.02,2.3,sign*1.4,.5,0,sculpted);
  const rocks=material('#b6ab91');
  for(let i=0;i<16;i++){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1,1),rocks);rock.position.set(6+(i%5)*1.35,(i%3)*.48,-17-Math.floor(i/5)*1.5);rock.scale.set(1.9,.9+(i%4)*.45,1.4);rock.rotation.set(i*.7,i*.43,i*.2);scene.add(rock);}
  // Carved pedestal and cloth support the manuscript without blocking its opening.
  for(let i=0;i<4;i++)box(scene,5.7-i*.34,.18,4.5-i*.23,0,.65+i*.18,.9,stone);
  box(scene,4.1,.65,3.1,0,1.65,.9,sculpted);box(scene,5.3,.22,4.15,0,2.08,.9,edge);
  const clothMap=texture(256,256,(c,w,h)=>{c.fillStyle='#78382b';c.fillRect(0,0,w,h);c.strokeStyle='#d2ad6544';for(let i=0;i<256;i+=4){c.beginPath();c.moveTo(i,0);c.lineTo(i,256);c.stroke();}c.strokeStyle='#b88a47';c.lineWidth=2;c.strokeRect(13,13,w-26,h-26);c.strokeRect(21,21,w-42,h-42);for(const x of [35,w-35])for(const y of [35,h-35])rosette(c,x,y,16,8);});
  const clothGeo=new THREE.PlaneGeometry(5.75,4.6,28,24),clothPositions=clothGeo.attributes.position;
  for(let i=0;i<clothPositions.count;i++){const x=clothPositions.getX(i),y=clothPositions.getY(i);clothPositions.setZ(i,.018*Math.sin(x*10)*Math.cos(y*8)-Math.max(0,Math.abs(x)-2.5)*.8-Math.max(0,Math.abs(y)-1.9)*.6);}clothGeo.computeVertexNormals();
  const cloth=new THREE.Mesh(clothGeo,material('#ffffff',{map:clothMap,side:THREE.DoubleSide}));cloth.rotation.x=-Math.PI/2;cloth.position.set(0,2.215,.9);cloth.receiveShadow=true;scene.add(cloth);
  batchArchitecture(scene);await yieldTask();
  const book=new THREE.Group();book.position.set(0,3.5,.9);book.rotation.set(.55,-.1,0);book.scale.setScalar(1.35);scene.add(book);
  box(book,2.9,.13,3.66,0,.065,0,wood);box(book,2.7,.32,3.47,0,.28,0,paper);
  for(let i=0;i<16;i++)box(book,2.71+(i%3)*.006,.004,3.48+(i%2)*.009,0,.15+i*.018,0,i%4?edge:paper);
  box(book,.12,.47,3.65,-1.43,.23,0,wood);
  for(const z of [-1.25,-.62,0,.62,1.25]){const band=new THREE.Mesh(new THREE.TorusGeometry(.27,.025,8,20,Math.PI),gold);band.position.set(-1.4,.28,z);band.rotation.z=Math.PI/2;book.add(band);}
  const hinge=new THREE.Group();hinge.position.set(-1.46,.47,0);book.add(hinge);
  const cover=box(hinge,2.94,.13,3.69,1.47,.02,0,wood);
  const coverMap=coverTexture(name,images.cover);coverMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
  const coverMat=material('#d6c5ae',{map:coverMap,bumpMap:coverMap,bumpScale:.008,roughness:.63});
  const openPage=texture(768,1024,(c,w,h)=>{if(images.paper)c.drawImage(images.paper,0,0,w,h);else{c.fillStyle='#fff9ec';c.fillRect(0,0,w,h);}c.fillStyle='#4a3427';c.textAlign='center';c.font='23px Georgia';c.fillText('PARICHAYA',w/2,190);c.font='42px Georgia';c.fillText(name,w/2,285);c.strokeStyle='#b5813d';c.lineWidth=2;rosette(c,w/2,475,95);c.font='23px Georgia';c.fillText('Rooted in heritage.',w/2,705);c.fillText('Engineering the future.',w/2,750);});
  cover.material=[wood,wood,coverMat,material('#ffffff',{map:openPage}),wood,wood];
  for(const x of [.11,2.83])for(const z of [-1.69,1.69]){box(hinge,.25,.017,.045,x,.1,z,gold);box(hinge,.045,.017,.25,x,.1,z,gold);const pin=new THREE.Mesh(new THREE.SphereGeometry(.024,8,6),gold);pin.scale.y=.4;pin.position.set(x,.12,z);hinge.add(pin);}
  for(const [x,color] of [[.1,'#8f2f25'],[.5,'#2f4b6e'],[.9,'#536347']]){const ribbon=box(book,.14,.016,.8,x,.2,1.88,material(color));ribbon.rotation.x=.05;box(book,.09,.008,.08,x,.211,2.12,gold);}
  const leaf=new THREE.Mesh(new THREE.PlaneGeometry(2.65,3.43),material('#ffffff',{map:openPage}));leaf.rotation.x=-Math.PI/2;leaf.position.set(0,.448,0);book.add(leaf);
  let disposed=false,current=0,controller=null,ready=false;const quality=adaptiveDetail();
  const render=()=>{if(disposed||globalThis.document?.hidden||viewport?.hidden)return;camera.lookAt(look);renderer.render(scene,camera);};
  const resize=()=>{const {width,height}=viewport||canvas.parentElement.getBoundingClientRect();if(!width||!height)return;renderer.setPixelRatio(pixelRatio(width,height,viewport?.dpr||globalThis.devicePixelRatio||1));renderer.setSize(width,height,false);camera.aspect=width/height;camera.fov=width<600?48:32;camera.updateProjectionMatrix();if(ready)render();};
  const resizeObserver=globalThis.ResizeObserver?new ResizeObserver(resize):null;resizeObserver?.observe(canvas.parentElement);resize();
  camera.lookAt(look);await prepare(renderer,scene,camera);ready=true;render();await yieldTask();
  const lost=e=>{e.preventDefault();controller?.abort();onFailure?.();};canvas.addEventListener('webglcontextlost',lost);
  const visibility=()=>{if(globalThis.document?.hidden||viewport?.hidden)controller?.abort();else render();};globalThis.document?.addEventListener('visibilitychange',visibility);
  return {
    resize,visibility,
    async setOpen(open,instant=false){controller?.abort();controller=new AbortController();const from=current,to=open?1:0;const update=t=>{current=from+(to-from)*t;hinge.rotation.z=current*Math.PI*.94;book.rotation.x=.55*(1-current);book.position.y=3.5-current*1.26;camera.position.lerpVectors(home,reading,current);render();};if(quality.level>0){renderer.shadowMap.autoUpdate=false;scene.traverse(o=>{if(o.isInstancedMesh&&o.userData.distant)o.visible=false;});}if(instant)update(1);else await animate(quality.level===2?180:900,update,controller.signal,ms=>quality.sample(ms));quality.finish();},
    stop(){controller?.abort();},
    dispose(){disposed=true;controller?.abort();resizeObserver?.disconnect();canvas.removeEventListener('webglcontextlost',lost);globalThis.document?.removeEventListener('visibilitychange',visibility);disposeScene(scene);sky.dispose();renderer.dispose();}
  };
}

export async function createPageTurn(canvas,{viewport,onTurning=active=>canvas.classList.toggle('is-turning',active),onOpacity=value=>{canvas.style.opacity=value;},onSize=height=>{canvas.style.height=height+'px';}}={}) {
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(viewport?.dpr||globalThis.devicePixelRatio||1,2));renderer.setClearColor(0x000000,0);renderer.shadowMap.enabled=false;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.1,30);camera.position.set(0,0,8);
  scene.add(new THREE.HemisphereLight('#fff9ec','#78634d',3));const light=new THREE.DirectionalLight('#ffffff',2);light.position.set(-2,4,5);light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.normalBias=.02;scene.add(light);
  const width=2.8,height=4,segments=48,geometry=new THREE.PlaneGeometry(width,height,segments,8);
  const front=material('#fff9ec',{side:THREE.FrontSide}),back=material('#eee0bf',{side:THREE.BackSide});
  const page=new THREE.Mesh(geometry,front),reverse=new THREE.Mesh(geometry,back);scene.add(page,reverse);
  page.castShadow=true;reverse.position.z=-.008;
  const shadowMap=texture(64,8,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#4a342700');g.addColorStop(.5,'#4a3427');g.addColorStop(1,'#4a342700');c.fillStyle=g;c.fillRect(0,0,w,h);});
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(width*.45,height),new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,opacity:0,depthWrite:false}));shadow.position.z=-.03;shadow.receiveShadow=true;scene.add(shadow);
  let controller=null,activeMap=null,reverseMap=null,dragFrame=0;const cache=new Map(),quality=adaptiveDetail(),arc=Array.from({length:49},()=>({x:0,z:0}));
  let dragging=false,available=true;
  const lost=event=>{event.preventDefault();available=false;controller?.abort();dragging=false;onTurning(false);};
  canvas.addEventListener('webglcontextlost',lost);
  function size(){const rect=viewport||canvas.parentElement.getBoundingClientRect(),h=Math.min(650,Math.max(400,(viewport?.innerHeight||globalThis.innerHeight)-150));onSize(h);renderer.setPixelRatio(pixelRatio(rect.width,h,viewport?.dpr||globalThis.devicePixelRatio||1,2400000));renderer.setSize(rect.width,h,false);camera.aspect=rect.width/h;camera.position.z=height/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2)));camera.updateProjectionMatrix();const scale=height*camera.aspect/(2*width);page.scale.x=reverse.scale.x=shadow.scale.x=scale;}
  function decorate(title=''){
    if(cache.has(title)){[activeMap,reverseMap]=cache.get(title);front.map=activeMap;back.map=reverseMap;return;}const first=!front.map;activeMap=texture(768,1152,(c,w,h)=>{c.scale(1.5,1.5);w/=1.5;h/=1.5;if(manuscriptPaper)c.drawImage(manuscriptPaper,0,0,w,h);else{c.fillStyle='#fff9ec';c.fillRect(0,0,w,h);}c.strokeStyle='#c79a3b';c.fillStyle='#78634d';c.textAlign='center';c.font='18px Georgia';c.fillText('THE ENGINEERING GRANTHA',w/2,100);c.font='30px Georgia';const words=title.split(' ');let line='',y=190;for(const word of words){if(c.measureText(line+word).width>400){c.fillText(line,w/2,y);line='';y+=40;}line+=word+' ';}c.fillText(line,w/2,y);rosette(c,w/2,425,100);c.strokeStyle='#cbb48b';for(let i=0;i<7;i++){c.beginPath();c.moveTo(65,600+i*16);c.lineTo(w-65-(i%3)*20,600+i*16);c.stroke();}});
      front.map=activeMap;front.needsUpdate=first;reverseMap=activeMap.clone();reverseMap.wrapS=THREE.RepeatWrapping;reverseMap.repeat.x=-1;reverseMap.offset.x=1;back.map=reverseMap;back.color.set('#fff9ec');back.needsUpdate=first;cache.set(title,[activeMap,reverseMap]);renderer.initTexture(activeMap);renderer.initTexture(reverseMap);if(cache.size>12){const key=cache.keys().next().value;cache.get(key).forEach(t=>t.dispose());cache.delete(key);}
  }
  const paint=(progress,direction)=>{
    if(!available)return;
    bendPage(progress,width,segments,arc);const position=geometry.attributes.position;shadow.material.opacity=.24*Math.sin(progress*Math.PI);shadow.position.x=direction*Math.cos(progress*Math.PI)*.3;
    for(let row=0;row<=8;row++)for(let col=0;col<=segments;col++){const i=row*(segments+1)+col;position.setXYZ(i,arc[col].x*direction,height/2-row*height/8,arc[col].z+.03*Math.sin(row/8*Math.PI)*Math.sin(progress*Math.PI));}
    position.needsUpdate=true;geometry.computeVertexNormals();renderer.render(scene,camera);
  };
  size();decorate('');await prepare(renderer,scene,camera);paint(.5,1);await yieldTask();paint(0,1);
  return {
    get useFade(){return !available||quality.level===2;},
    prepare(title){if(available){decorate(title);paint(.5,1);paint(0,1);}},
    drag(progress,direction,title){if(!available)return;if(!dragging){controller?.abort();size();decorate(title);onOpacity('1');dragging=true;onTurning(true);}cancelAnimationFrame(dragFrame);dragFrame=requestAnimationFrame(()=>paint(progress,direction));},
    async finishDrag(progress,direction,reveal=()=>{}){cancelAnimationFrame(dragFrame);controller?.abort();controller=new AbortController();try{await animate(600*(1-progress),t=>{const p=progress+(1-progress)*t;if(p>.45)reveal();paint(p,direction);},controller.signal);}finally{dragging=false;onTurning(false);}},
    async turn({direction=1,title='',instant=false,reveal=()=>{}}={}){
      controller?.abort();if(instant||!available)return;controller=new AbortController();
      size();onOpacity('1');
      decorate(title);onTurning(true);
      try{await animate(600,t=>{if(t>.45)reveal();onOpacity(String(Math.min(1,(1-t)*6)));paint(t,direction);},controller.signal,ms=>quality.sample(ms));quality.finish();}finally{onTurning(false);}
    },
    stop(){cancelAnimationFrame(dragFrame);controller?.abort();dragging=false;onTurning(false);},
    dispose(){available=false;cancelAnimationFrame(dragFrame);controller?.abort();cache.forEach(maps=>maps.forEach(t=>t.dispose()));canvas.removeEventListener('webglcontextlost',lost);disposeScene(scene);renderer.dispose();}
  };
}
