/** One measured layout feeds both accessible HTML and the curved leaf texture. */
export function wrapText(text, width, measure) {
  const lines=[];
  for(const paragraph of String(text).split('\n')){
    let line='';
    for(const word of paragraph.trim().split(/\s+/).filter(Boolean)){
      if(line&&measure(line+' '+word)>width){lines.push(line);line='';}
      if(measure(word)>width){
        for(const char of word){if(line&&measure(line+char)>width){lines.push(line);line='';}line+=char;}
      }else line+=(line?' ':'')+word;
    }
    if(line)lines.push(line);
  }
  return lines;
}

export function paginate(blocks,{width,height,measure,title}){
  const margin=width<360?25:34,top=56,bottom=height-48,usable=width-margin*2;
  const pages=[];let page,y;
  const fresh=()=>{page={title,width,height,items:[],anchor:'',number:pages.length+1};pages.push(page);y=top;};fresh();
  blocks.forEach((block,index)=>{
    const anchor=block.anchor||String(index);
    if(block.type==='break'){if(page.items.length)fresh();return;}
    if(block.type==='image'||block.type==='diagram'){
      const ratio=block.ratio||16/9;
      const h=Math.min(usable/ratio,(bottom-top)*.65),boxWidth=Math.min(usable,h*ratio);
      if(page.items.length)fresh();
      page.anchor ||= anchor;page.items.push({...block,anchor,x:margin+(usable-boxWidth)/2,y,width:boxWidth,height:h});y+=h+14;
      const label=block.alt||'View original';const lines=wrapText(label,usable,t=>measure(t,14));
      for(const text of lines){if(y+22>bottom)fresh();page.anchor ||= anchor;page.items.push({type:'link',text,href:block.href||block.src,dialog:block.dialog,font:14,lineHeight:22,anchor,x:margin,y,width:usable});y+=22;}fresh();return;
    }
    const heading=block.type==='heading',font=heading?(height<260?20:24):16,lineHeight=heading?(height<260?26:30):25;
    const lines=wrapText(block.text,usable,t=>measure(t,font));
    if(heading&&y+lineHeight*Math.min(lines.length,2)+50>bottom&&page.items.length)fresh();
    lines.forEach((text,line)=>{
      if(y+lineHeight>bottom&&page.items.length)fresh();
      page.anchor ||= anchor;page.items.push({...block,text,font,lineHeight,anchor,line,x:margin,y,width:usable});y+=lineHeight;
    });y+=heading?(height<260?8:12):14;
  });
  return pages.filter(p=>p.items.length);
}

export function pageDimensions(width,height){
  const single=width<900;
  const pageHeight=Math.max(160,Math.min(740,height-48));
  const pageWidth=single?Math.max(240,Math.min(width-44,460)):Math.min(530,(width-100)/2,pageHeight*.83);
  return {width:Math.floor(pageWidth),height:Math.floor(pageHeight),single};
}

export function settleGesture(progress,velocity){return progress>=.4||velocity>.45;}

/** Both the DOM background and the raster leaf use these native page coordinates. */
export function paperSvg(width,height){
  const corners=[22,width-22].flatMap(x=>[22,height-22].map(y=>`<g transform="translate(${x} ${y})" fill="none" stroke="#b17f32">${[0,90,180,270].map(angle=>`<ellipse cx="0" cy="4" rx="3" ry="7" transform="rotate(${angle})"/>`).join('')}</g>`)).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><linearGradient id="shade"><stop stop-color="#b78b34" stop-opacity=".125"/><stop offset=".08" stop-color="#fff9ec" stop-opacity="0"/><stop offset=".92" stop-color="#fff9ec" stop-opacity="0"/><stop offset="1" stop-color="#b78b34" stop-opacity=".125"/></linearGradient></defs><path fill="#fff9ec" d="M0 0h${width}v${height}H0z"/><path fill="url(#shade)" d="M0 0h${width}v${height}H0z"/><g fill="none"><rect x="12" y="12" width="${width-24}" height="${height-24}" stroke="#c79a3b"/><rect x="17" y="17" width="${width-34}" height="${height-34}" stroke="#a14b2d" stroke-opacity=".333"/></g>${corners}</svg>`;
}

/** Rasterize in the scene worker; HTML uses these exact measured item positions. */
export function paintLeaf(canvas,page,{width,height,scale=1},images=[]){
  canvas.width=Math.round(width*scale);canvas.height=Math.round(height*scale);
  const g=canvas.getContext('2d',{willReadFrequently:true});g.setTransform(scale,0,0,scale,0,0);
  g.fillStyle='#fff9ec';g.fillRect(0,0,width,height);
  const shade=g.createLinearGradient(0,0,width,0);shade.addColorStop(0,'#b78b3420');shade.addColorStop(.08,'#fff9ec00');shade.addColorStop(.92,'#fff9ec00');shade.addColorStop(1,'#b78b3420');g.fillStyle=shade;g.fillRect(0,0,width,height);
  g.strokeStyle='#c79a3b';g.strokeRect(12,12,width-24,height-24);g.strokeStyle='#a14b2d55';g.strokeRect(17,17,width-34,height-34);
  for(const x of [22,width-22])for(const y of [22,height-22]){g.save();g.translate(x,y);g.strokeStyle='#b17f32';for(let i=0;i<4;i++){g.rotate(Math.PI/2);g.beginPath();g.ellipse(0,4,3,7,0,0,Math.PI*2);g.stroke();}g.restore();}
  if(!page)return canvas;
  g.fillStyle='#78634d';g.font='12px Georgia';g.fillText(page.title.slice(0,55),34,38,width-68);g.fillText(page.number?String(page.number).padStart(2,'0'):'',width-45,height-27);
  for(const [index,item]of page.items.entries()){
    if(item.type==='image'||item.type==='diagram'){const bitmap=images.find(image=>image.index===index)?.bitmap;if(bitmap){const fit=Math.min(item.width/bitmap.width,item.height/bitmap.height),w=bitmap.width*fit,h=bitmap.height*fit;g.drawImage(bitmap,item.x+(item.width-w)/2,item.y+(item.height-h)/2,w,h);}continue;}
    g.fillStyle=item.type==='link'?'#8f2f25':'#4a3427';g.font=`${item.font}px Georgia, serif`;g.textBaseline='top';g.fillText(item.text,item.x,item.y+2);
    if(item.type==='link'){g.strokeStyle='#8f2f2580';g.beginPath();g.moveTo(item.x,item.y+item.lineHeight-3);g.lineTo(item.x+g.measureText(item.text).width,item.y+item.lineHeight-3);g.stroke();}
  }
  return canvas;
}
