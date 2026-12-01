import * as THREE from './vendor/three.module.js';
import { paintLeaf } from './grantha-layout.mjs';
import { bendPage } from './grantha-page.mjs';
import { animate, pixelRatio, yieldTask, adaptiveDetail } from './grantha-motion.mjs';
import { loadManuscriptMaterials } from './grantha-materials.js';

const material = (color, options={}) => new THREE.MeshStandardMaterial({color,roughness:.86,...options});
function box(parent,w,h,d,x,y,z,mat) {
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),mat);
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function texture(width,height,paint) {
  const canvas=globalThis.document?document.createElement('canvas'):new OffscreenCanvas(width,height);canvas.width=width;canvas.height=height;
  paint(canvas.getContext('2d',{willReadFrequently:true}),width,height);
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

/** A single physical book: the cover, resting leaves and turning leaf share a scene. */
export async function createBook(canvas,{viewport,name,onFailure,onPose}) {
  const images=await loadManuscriptMaterials();
  const renderer=new THREE.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'low-power'});
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor('#f5eedc');
  renderer.shadowMap.enabled=false;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,5000);camera.position.z=1600;
  scene.add(new THREE.HemisphereLight('#fff9ec','#b49c78',2));
  const sun=new THREE.DirectionalLight('#fff3dc',2.2);sun.position.set(-600,1000,1400);sun.castShadow=true;sun.shadow.mapSize.set(512,512);sun.shadow.camera.left=-1200;sun.shadow.camera.right=1200;sun.shadow.camera.top=1200;sun.shadow.camera.bottom=-1200;sun.shadow.camera.far=4000;sun.shadow.normalBias=1;scene.add(sun);
  scene.fog=new THREE.Fog('#f5eedc',1850,3500);
  const scenery=new THREE.Group();scene.add(scenery);
  const stone=material('#dfceb1'),trim=material('#eadfc9'),carved=material('#ceb38b');
  if(images.stone){const map=new THREE.Texture(images.stone);map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true;carved.map=map;carved.color.set('#f0e2cb');}
  // Every architectural object is behind the complete swept book volume.
  for(const x of [-1000,-730,730,1000]){
    box(scenery,110,45,100,x,-360,-650,stone);box(scenery,80,90,85,x,-300,-650,carved);
    const shaft=new THREE.Mesh(new THREE.CylinderGeometry(28,35,640,12),carved);shaft.position.set(x,65,-650);scenery.add(shaft);
    for(const y of [-250,380]){box(scenery,100,30,100,x,y,-650,trim);box(scenery,130,30,130,x,y+30,-650,stone);}
  }
  box(scenery,2200,70,160,0,460,-720,stone);box(scenery,2300,22,190,0,506,-720,trim);
  for(let x=-1050;x<1100;x+=70)box(scenery,25,25,45,x,415,-650,carved);
  const backdrop=new THREE.Mesh(new THREE.PlaneGeometry(5000,4000),new THREE.MeshBasicMaterial({color:'#f5eedc'}));backdrop.position.z=-1300;scene.add(backdrop);
  batchArchitecture(scenery);
  const root=new THREE.Group();scene.add(root);
  const wood=material('#593226'),brass=material('#c79a3b',{metalness:.65,roughness:.38}),edges=material('#dfcba2');
  const lower=box(root,1,1,1,0,0,-14,wood),stack=box(root,1,1,1,0,0,0,edges);
  const leftLower=box(root,1,1,1,0,0,-14,wood);
  const paperMaterial=()=>new THREE.MeshBasicMaterial({color:'#ffffff',side:THREE.DoubleSide,toneMapped:false,fog:false});
  const right=new THREE.Mesh(new THREE.PlaneGeometry(1,1),paperMaterial()),left=new THREE.Mesh(new THREE.PlaneGeometry(1,1),paperMaterial());root.add(right,left);
  const hinge=new THREE.Group();root.add(hinge);
  const cover=box(hinge,1,1,1,0,0,22,wood);
  const coverFront=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:coverTexture(name,images.cover),toneMapped:false}));hinge.add(coverFront);
  const coverInside=new THREE.Mesh(new THREE.PlaneGeometry(1,1),paperMaterial());hinge.add(coverInside);coverInside.material.side=THREE.BackSide;
  const ornaments=[];for(const x of [0,1])for(const y of [-1,1]){const a=box(hinge,28,3,2,0,0,0,brass),b=box(hinge,3,28,2,0,0,0,brass);ornaments.push({a,b,x,y});}
  const ribbons=[];for(const [offset,color] of [[.18,'#8f2f25'],[.38,'#2f4b6e'],[.58,'#536347']]){const r=box(root,18,40,3,0,0,-4,material(color));ribbons.push({r,offset});}
  const pageGeometry=new THREE.PlaneGeometry(1,1,48,8),curl=new THREE.Mesh(pageGeometry,paperMaterial()),curlBack=new THREE.Mesh(pageGeometry,paperMaterial());root.add(curl,curlBack);curl.material.side=THREE.FrontSide;curlBack.material.side=THREE.BackSide;curl.visible=curlBack.visible=false;curl.castShadow=true;
  const creaseMap=texture(64,8,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#4a342700');g.addColorStop(.5,'#4a34274a');g.addColorStop(1,'#4a342700');c.fillStyle=g;c.fillRect(0,0,w,h);});
  const crease=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:creaseMap,transparent:true,depthWrite:false,fog:false}));crease.position.z=16;root.add(crease);crease.visible=false;
  const arc=Array.from({length:49},()=>({x:0,z:0}));
  const shadowMap=texture(128,128,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,4,w/2,h/2,w/2);g.addColorStop(0,'#4a34273b');g.addColorStop(1,'#4a342700');c.fillStyle=g;c.fillRect(0,0,w,h);});
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}));shadow.position.z=-80;scene.add(shadow);
  let open=0,W=400,H=600,controller=null,disposed=false,turning=false,turnProgress=0,direction=1;
  let paper=null,surfaces=[],pendingSurfaces=[],drawFrame=0;const maps=new Map(),quality=adaptiveDetail();
  const mirror=map=>{const m=map.clone();m.wrapS=THREE.RepeatWrapping;m.repeat.x=-1;m.offset.x=1;m.needsUpdate=true;return m;};
  function free(entry){entry.front.dispose();entry.back.dispose();entry.bitmap?.close?.();}
  function prune(){for(const [key,entry]of maps)if(maps.size>10&&!surfaces.includes(entry)&&!pendingSurfaces.includes(entry)){free(entry);maps.delete(key);}}
  function render(){if(!disposed&&!viewport.hidden)renderer.render(scene,camera);}
  function schedule(){if(drawFrame)return;drawFrame=requestAnimationFrame(()=>{drawFrame=0;render();});}
  function notify(){onPose?.({open,turning,progress:turnProgress,quality:quality.level,time:performance.now()});}
  function applyOpen(value){
    open=value;root.position.x=viewport.single?-W/2:-(1-open)*W/2;
    root.rotation.set(-.13*(1-open),-.25*(1-open),-.045*(1-open));
    hinge.rotation.y=-Math.PI*open;left.visible=open>.999;leftLower.visible=open>.999;
    coverInside.material.map=viewport.single?paper:surfaces[0]?.back||paper;right.material.map=open>.999&&!turning?paper:surfaces[viewport.single?0:1]?.front||paper;
    left.material.map=paper;
    shadow.position.x=root.position.x+W/2*(1-open);shadow.scale.set(W*(1.7+open),H*1.25,1);shadow.position.y=-28;
    render();notify();
  }
  function resize(v=viewport){Object.assign(viewport,v);W=viewport.pageWidth;H=viewport.pageHeight;
    renderer.setPixelRatio(pixelRatio(viewport.width,viewport.height,viewport.dpr));renderer.setSize(viewport.width,viewport.height,false);
    camera.left=-viewport.width/2;camera.right=viewport.width/2;camera.top=viewport.height/2;camera.bottom=-viewport.height/2;camera.updateProjectionMatrix();
    lower.scale.set(W+18,H+18,15);lower.position.x=W/2;stack.scale.set(W,H,26);stack.position.x=W/2;
    leftLower.scale.set(W+18,H+18,15);leftLower.position.x=-W/2;
    right.scale.set(W,H,1);right.position.set(W/2,0,15);left.scale.set(W,H,1);left.position.set(-W/2,0,15);
    cover.scale.set(W+18,H+18,12);cover.position.set(W/2,0,25);coverFront.scale.set(W+18,H+18,1);coverFront.position.set(W/2,0,31.1);coverInside.scale.set(W,H,1);coverInside.position.set(W/2,0,18.8);
    ornaments.forEach(({a,b,x,y})=>{a.position.set(x?W-10:10,y*(H/2-10),33);b.position.copy(a.position);});
    ribbons.forEach(({r,offset})=>r.position.set(W*offset,-H/2-8,-3));
    scenery.scale.setScalar(Math.max(.65,Math.min(1,viewport.width/1600)));applyOpen(open);
  }
  function paintTurn(progress){
    turnProgress=progress;bendPage(progress,W,48,arc);
    const position=pageGeometry.attributes.position;
    for(let row=0;row<=8;row++)for(let col=0;col<=48;col++)position.setXYZ(row*49+col,direction*arc[col].x,H/2-row*H/8,17+arc[col].z*.55);
    position.needsUpdate=true;pageGeometry.computeVertexNormals();crease.visible=turning;crease.scale.set(Math.max(2,W*.18*Math.sin(progress*Math.PI)),H,1);crease.position.x=(viewport.single&&direction<0?W:0)+direction*arc[48].x;crease.material.opacity=Math.sin(progress*Math.PI)*.7;
    render();notify();
  }
  const lost=e=>{e.preventDefault();controller?.abort();onFailure?.();};canvas.addEventListener('webglcontextlost',lost);
  resize();await prepare(renderer,scene,camera);render();
  return {
    resize,
    missing(keys){return keys.filter(key=>!maps.has(key));},
    async paper(size){paper?.dispose();const canvas=globalThis.document?document.createElement('canvas'):new OffscreenCanvas(1,1);paintLeaf(canvas,null,size);paper=new THREE.CanvasTexture(canvas);paper.colorSpace=THREE.SRGBColorSpace;renderer.initTexture(paper);for(const leaf of [left,right,coverInside,curl,curlBack]){leaf.material.map=paper;leaf.material.needsUpdate=true;}curl.visible=curlBack.visible=true;await renderer.compileAsync(scene,camera);curl.visible=curlBack.visible=false;render();},
    async cachePage({key,page,size,images}){if(maps.has(key)){images.forEach(image=>image.bitmap.close());return;}const canvas=globalThis.document?document.createElement('canvas'):new OffscreenCanvas(1,1);try{paintLeaf(canvas,page,size,images);}finally{images.forEach(image=>image.bitmap.close());}const front=new THREE.CanvasTexture(canvas);front.colorSpace=THREE.SRGBColorSpace;front.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());const back=mirror(front);maps.set(key,{front,back});renderer.initTexture(front);renderer.initTexture(back);prune();},
    async show(keys){surfaces=keys.map(k=>maps.get(k));const keep=new Set(keys);for(const [key,entry]of maps)if(maps.size>10&&!keep.has(key)&&!surfaces.includes(entry)&&!pendingSurfaces.includes(entry)){free(entry);maps.delete(key);}applyOpen(open);},
    hit({x,y}){scene.updateMatrixWorld(true);const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(x/viewport.width*2-1,1-y/viewport.height*2),camera);const hits=ray.intersectObjects(open<.98?[cover,coverFront]:viewport.single?[right]:[left,right],false);if(!hits.length)return null;const hit=hits[0];if(open<.98)return {kind:'cover',direction:1};const local=root.worldToLocal(hit.point.clone());if(viewport.single)return local.x<W*.17?{kind:'page',direction:-1}:local.x>W*.83?{kind:'page',direction:1}:null;return Math.abs(local.x)>W*.83?{kind:'page',direction:local.x>0?1:-1}:null;},
    dragCover(value){controller?.abort();applyOpen(Math.max(0,Math.min(1,value)));},
    async open(value,{instant=false}={}){controller?.abort();controller=new AbortController();const from=open;if(instant){applyOpen(value);return true;}await animate(Math.max(180,900*Math.abs(value-from)),t=>applyOpen(from+(value-from)*t),controller.signal,ms=>quality.sample(ms));quality.finish();},
    beginTurn({keys,dir}){controller?.abort();pendingSurfaces=keys.map(k=>maps.get(k));direction=dir;curl.position.x=curlBack.position.x=viewport.single&&dir<0?W:0;turning=true;curl.visible=curlBack.visible=true;left.material.map=(dir===1?surfaces[0]:pendingSurfaces[0])?.front||paper;right.material.map=(dir===1||viewport.single?pendingSurfaces[viewport.single?0:1]:surfaces[viewport.single?0:1])?.front||paper;curl.material.map=(dir===1?surfaces[viewport.single?0:1]:pendingSurfaces[viewport.single?0:1])?.front||paper;curlBack.material.map=(dir===1?pendingSurfaces[0]:surfaces[0])?.back||paper;paintTurn(0);},
    dragTurn(value){paintTurn(Math.max(0,Math.min(1,value)));},
    async settleTurn({complete,instant=false}){controller?.abort();controller=new AbortController();const from=turnProgress,to=complete?1:0;const done=instant||quality.level===2?(paintTurn(to),true):await animate(Math.max(160,600*Math.abs(to-from)),t=>paintTurn(from+(to-from)*t),controller.signal,ms=>quality.sample(ms));if(done&&complete)surfaces=pendingSurfaces;turning=false;crease.visible=false;curl.visible=curlBack.visible=false;pendingSurfaces=[];const level=quality.finish();if(level){renderer.shadowMap.enabled=false;scenery.visible=level<2;}applyOpen(open);return done;},
    stop(){controller?.abort();cancelAnimationFrame(drawFrame);drawFrame=0;turning=false;crease.visible=false;curl.visible=curlBack.visible=false;pendingSurfaces=[];applyOpen(open);},
    dispose(){disposed=true;controller?.abort();cancelAnimationFrame(drawFrame);canvas.removeEventListener('webglcontextlost',lost);for(const entry of maps.values())free(entry);maps.clear();disposeScene(scene);renderer.dispose();}
  };
}
