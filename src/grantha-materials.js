// Decorative interface materials only. Portfolio photographs and evidence never use these images.
let pending;
export function loadManuscriptMaterials() {
  if (pending) return pending;
  const read = name => {
    if(!globalThis.Image){
      return fetch(new URL(name,import.meta.url),{signal:AbortSignal.timeout(5000)})
        .then(response=>{if(!response.ok)throw new Error('Material unavailable');return response.blob();})
        .then(blob=>createImageBitmap(blob,{imageOrientation:name.includes('carving')?'flipY':'none'})).catch(()=>null);
    }
    return new Promise(resolve => {
    const image = new Image();
    const finish = value => { clearTimeout(timer); image.onload = image.onerror = null; resolve(value); };
    const timer = setTimeout(() => finish(null), 5000);
    image.onload = async () => { try { await image.decode(); finish(image); } catch { finish(null); } };
    image.onerror = () => finish(null);
    image.src = new URL(name, import.meta.url).href;
  });};
  pending = Promise.all(['grantha-cover-v2.webp','grantha-paper-v2.webp','grantha-carving-v2.webp'].map(read))
    .then(([cover,paper,stone]) => ({cover,paper,stone}));
  return pending;
}
