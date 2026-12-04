import * as THREE from './vendor/three.module.js';

// Local coordinates describe a complete bay, with the book outside its nearest edge.
export function buildPavilion(stoneImage) {
  const world = new THREE.Group();
  const ornament = new THREE.Group();
  const palette = new Map();
  const batches = new Map();
  const cube = new THREE.BoxGeometry();
  const shaft = new THREE.CylinderGeometry(.46, .5, 1, 8);
  const lotus = new THREE.CylinderGeometry(.5, .29, 1, 12);
  const rock = new THREE.IcosahedronGeometry(1, 1);
  const transform = new THREE.Object3D();
  world.add(ornament);

  function place(geometry, color, x, y, z, w, h, d, rotation = 0, detailed = false) {
    if (!palette.has(color)) palette.set(color, new THREE.MeshStandardMaterial({color, roughness: .95, flatShading: true}));
    const key = [geometry.uuid, color, detailed].join('/');
    if (!batches.has(key)) batches.set(key, {geometry, material: palette.get(color), detailed, matrices: []});
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.set(0, geometry === rock ? x * .03 : 0, rotation);
    transform.updateMatrix();
    batches.get(key).matrices.push(transform.matrix.clone());
  }
  const sandstone = '#caa17a', ivory = '#e2bc91', shade = '#906c54', frieze = '#b59471';
  function pillar(x, z) {
    for (const [y, width, height, color] of [
      [-450,164,30,shade],[-427,152,16,ivory],[-382,125,74,sandstone],[-330,137,28,ivory],
      [-305,108,22,shade],[230,106,22,shade],[252,126,22,ivory],[322,152,18,sandstone],
      [350,178,36,ivory],[390,222,46,sandstone]
    ]) place(cube,color,x,y,z,width,height,width);
    place(shaft,frieze,x,-35,z,104,525,104);
    place(lotus,ivory,x,285,z,150,52,150);
    for (const sign of [-1,1]) {
      place(cube,sandstone,x+sign*83,356,z,40,117,84,-sign*.62);
      for (const y of [-276,197]) place(cube,ivory,x+sign*24,y,z+48,8,22,5,sign*.48,true);
    }
  }
  for (const z of [-550,-1350,-2280]) {
    for (const x of [-1030,-675,675,1030]) pillar(x,z);
    for (const [y,h,w,color] of [[441,58,2740,sandstone],[480,20,2800,ivory],[506,34,2840,shade]])
      place(cube,color,0,y,z,w,h,180);
    for (let x=-1270;x<=1270;x+=47) place(cube,ivory,x,408,z+61,18,15,24,0,true);
  }
  for (const x of [-1040,-680,680,1040]) place(cube,shade,x,474,-1430,128,83,1900);
  // Lozenge openings cast visual layers across the two side bays.
  for (const x of [-852,852]) {
    for(let i=-3;i<=3;i++) for(const angle of [-.67,.67])
      place(cube,frieze,x+i*30,0,-1470,9,194,12,angle,true);
    for(const y of [-79,79]) place(cube,sandstone,x,y,-1470,328,16,27);
  }
  let seed=7429;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let row=0;row<12;row++) for(let col=-9;col<=9;col++)
    place(cube,['#ddbc96','#d5b08b','#dfc3a4'][Math.floor(random()*3)],
      (col+(row%2)*.5)*270,-481,-425-row*240,269,26,239);
  for(let i=0;i<150;i++){
    const x=(random()-.5)*6500, z=-2880-random()*620;
    const ridge=100+155*(1+Math.cos(x*.003))+38*Math.sin(x*.017);
    const h=65+random()*ridge;
    place(rock,['#ab8d78','#be9b80','#9b8070'][i%3],x,-360+h*.49,z,95+random()*160,h,95+random()*120,random()*.5);
  }
  // Mineral bands, pits and rubbed edges keep the sandstone readable in grazing light.
  const tile=globalThis.document?document.createElement('canvas'):new OffscreenCanvas(256,256);
  tile.width=tile.height=256;
  const pigment=tile.getContext('2d');
  const grain=pigment.createImageData(256,256);
  for(let y=0;y<256;y++) for(let x=0;x<256;x++){
    const band=Math.sin((y+4*Math.sin(x*Math.PI/64))*Math.PI/12.8);
    const value=229+band*5+random()*19;
    const i=(y*256+x)*4;
    grain.data.set([value,value-3,value-8,255],i);
  }
  pigment.putImageData(grain,0,0);
  const mineralMap=new THREE.CanvasTexture(tile);
  mineralMap.colorSpace=THREE.SRGBColorSpace;
  for(const mat of palette.values())mat.map=mineralMap;
  // A carved surface on the shafts catches the side light without extra polygons.
  if(stoneImage){
    const map=new THREE.Texture(stoneImage);
    map.colorSpace=THREE.SRGBColorSpace;map.needsUpdate=true;
    palette.get(frieze).map=map;
  }
  for(const {geometry,material,detailed,matrices} of batches.values()){
    const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
    mesh.computeBoundingSphere();
    (detailed?ornament:world).add(mesh);
  }
  // Permanent soft shadows ground each column without a per-frame shadow pass.
  const shadowCanvas=globalThis.document?document.createElement('canvas'):new OffscreenCanvas(64,64);
  shadowCanvas.width=shadowCanvas.height=64;
  const c=shadowCanvas.getContext('2d');
  const grad=c.createRadialGradient(32,32,2,32,32,32);
  grad.addColorStop(0,'rgba(67,44,34,.46)');grad.addColorStop(1,'rgba(67,44,34,0)');
  c.fillStyle=grad;c.fillRect(0,0,64,64);
  const shadow=new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({
    map:new THREE.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false
  }),12);
  let index=0;
  for(const z of [-550,-1350,-2280]) for(const x of [-1030,-675,675,1030]){
    transform.position.set(x+45,-466,z-35);transform.scale.set(360,185,1);
    transform.rotation.set(-Math.PI/2,0,-.34);transform.updateMatrix();
    shadow.setMatrixAt(index++,transform.matrix);
  }
  world.add(shadow);
  return {world, ornament};
}

