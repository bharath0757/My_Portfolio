/** Arc-length integration keeps the spine fixed while the flexible leaf curls. */
export function bendPage(progress, width=2.8, segments=48, points=Array.from({length:segments+1},()=>({x:0,z:0}))) {
  const p=Math.max(0,Math.min(1,progress));points[0].x=0;points[0].z=0;
  let x=0,z=0;
  for(let i=1;i<=segments;i++) {
    const u=(i-.5)/segments;
    const angle=p*Math.PI+Math.sin(p*Math.PI)*.65*Math.sin(u*Math.PI);
    x+=Math.cos(angle)*width/segments;
    z+=Math.sin(angle)*width/segments;
    points[i].x=x;points[i].z=z;
  }
  return points;
}
export function chapterFromHash(hash, ids) {
  let id;try{id=decodeURIComponent(hash.replace(/^#/,''));}catch{return -1;}
  return ids.indexOf(id==='collection'?'work':id==='cloud-lab'?'architecture':id);
}
