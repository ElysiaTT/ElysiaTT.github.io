// Read only the seven verified public PDF editions chosen on this device.
// A changed edition must be checked again before its answers can be scored.
const digests=[
 '0cb74dae007dfd9d447258300fb413e85351f60723313ce3ed0a9cc0744922eb',
 '6b2e8054d19657293aacaae61c427c3e7932b42f9f15d147cd1dd2ee5d836b09',
 '8c98489fcdbdefdc1708c45e27446e34e196a6967a633c1dab5b5cf64ebead52',
 'ef58c73713c884d9de18b8bf49b493d9a461c99f400232910d554e9405f410ef',
 '97f393837c51fdcca9ccbdf825fb6582b886f13abc8493a63b37f4f44268be3d',
 '0228266ea175aa6bbcfba1f19dbcddf61117ed6dcaa6fd69a7c3205901c50dde',
 'c0ebdc34d27a475119eafd136ad5cad688b1ea0bd847c7a60437fd68fb172c52'
];

async function text(doc,num){
 const page=await doc.getPage(num);
 const {items}=await page.getTextContent();
 return items.map(t=>t.str?.trim()).filter(Boolean);
}
// Page coordinates for the verified editions. Three passage starts, then Q11–20.
// The thousands place denotes a page offset relative to the module's first question.
const positions=[
 [221,74,74,[405,493,1473,1561,1649,2338,2426,2514,2602,3074]],
 [206,74,74,[529,617,1459,1547,1635,2382,2470,2558,2646,3089]],
 [221,177,162,[574,1074,1564,1652,2074,2473,2560,2663,3089,3177]],
 [215,162,162,[578,1074,1565,1653,2074,2441,2529,2617,3074,3162]],
 [235,74,74,[323,411,1411,1499,1587,2323,2411,2499,2587,2675]],
 [221,74,74,[382,470,1426,1514,1602,2323,2411,2499,2587,3074]],
 [235,74,74,[323,411,1367,1455,1543,2353,2441,2529,2617,3074]],
 [250,74,74,[411,499,1411,1499,1587,2353,2441,2529,2617,3074]],
 [308,113,113,[548,638,1383,1473,1563,2428,2518,2623,3113,3218]],
 [278,113,113,[473,563,1353,1443,1533,2455,2545,2635,3113,3203]],
 [308,113,113,[518,608,1338,1428,1518,2413,2503,2608,3113,3203]],
 [278,113,113,[473,563,1323,1413,1503,2428,2518,2608,3113,3203]],
 [308,113,113,[518,608,1398,1488,1578,2398,2488,2578,2668,3113]],
 [278,113,113,[473,563,1338,1428,1518,2413,2503,2593,2683,3113]]
];
function reflow(items){
 const lines=[];
 for(const it of items.sort((a,b)=>a.y-b.y||a.x-b.x)){
  const line=lines.at(-1);
  if(line&&it.y-line.y<=5)line.cells.push(it);
  else lines.push({y:it.y,cells:[it]});
 }
 const paragraphs=[];
 for(const [i,line] of lines.entries()){
  const text=line.cells.sort((a,b)=>a.x-b.x).map(t=>t.text).join(' ')
   .replace(/(\d) (th|rd|st|nd)\b/g,'$1$2').replace(/\uf0a8/g,'□').replace(/\s+([.,;?!])/g,'$1');
  if(!i||line.y-lines[i-1].y>20||/^(Subject:|To:|From:|Date:|Library Card Number:|Computer Station|Requested Date:|Time Slot:|□)/i.test(text)){
   paragraphs.push(text);
  }else{
   paragraphs[paragraphs.length-1]+=(paragraphs.at(-1).endsWith('-')?'':' ')+text;
  }
 }
 return paragraphs;
}
async function readChoices(doc,entry,key){
 const [first,second,academic,qs]=positions[entry.id];
 const starts=[first,1000+second,2000+academic];
 const markers=[...starts,...qs].sort((a,b)=>a-b);
 const pages=[];
 for(let i=0;i<=Math.floor(qs[9]/1000);i++){
  const page=await doc.getPage(entry.q+i);
  const {items}=await page.getTextContent();
  pages.push(items.filter(t=>t.str?.trim()).map(t=>({
   text:t.str.trim().replace(/\s+/g,' '),x:t.transform[4],y:Math.round(page.view[3]-t.transform[5])
  })));
 }
 function block(pos){
  const offset=Math.floor(pos/1000),low=pos%1000;
  const high=Math.min(780,(markers.find(t=>t>pos)??Infinity)-offset*1000);
  return reflow(pages[offset].filter(t=>t.y>=low&&t.y<high));
 }
 const texts=starts.map(block);
 const keys=key.filter(s=>/^[A-D]$/.test(s));
 if(texts.some(t=>!t.length)||keys.length!==10)throw Error('Reading key mismatch');
 return qs.map((pos,i)=>{
  const [question,...opts]=block(pos).join(' ').split(/\([A-D]\)/).map(s=>s.trim());
  if(opts.length!==4||opts.some(s=>!s)||!question.startsWith((i+11)+'.'))throw Error('Unexpected choice layout');
  const section=i<2?0:i<5?1:2;
  return {question:question.replace(/^\d+\.\s*/,''),opts,correct:keys[i],passage:texts[section],page:entry.q+Math.floor(pos/1000),source:entry.q+section};
 });
}
async function parse(doc,entry){
 const lines=await text(doc,entry.q);
 // One edition uses dashes instead of underscores and even wraps a gap across lines.
 const passage=lines.map(t=>/^-+$/.test(t)?'_'.repeat(t.length):t).join(' ')
  .replace(/\s+/g,' ').split(/1[-–]10\)/)[1]?.split(/ Read an? /)[0]?.trim().replace(/\s+([.,])/g,'$1');
 const key=await text(doc,entry.a);
 const answers=key.filter(x=>/^[a-z]{1,9}$/.test(x));
 const parts=[],prefix=[];
 if(!passage||!passage.endsWith('.')||answers.length!==10)throw Error('Unexpected layout');
 let end=0;
 for(const m of passage.matchAll(/([a-zA-Z]+)\s*(_(?:\s*_)*)(?!_)/g)){
  const i=prefix.length, len=m[2].replace(/\s/g,'').length;
  if(len!==entry.gaps[i]||answers[i]?.length!==len||entry.short.includes(i)!==(m[1].length+len<=3))throw Error('Gap mismatch');
  parts.push(passage.slice(end,m.index));
  prefix.push(m[1]);
  end=m.index+m[0].length;
 }
 if(prefix.length!==10)throw Error('Unexpected number of gaps');
 parts.push(passage.slice(end));
 return {parts,prefix,answers,choices:await readChoices(doc,entry,key)};
}
export async function readVolume(file,entries){
 if(file.size>16*1024*1024||file.size<1024)throw Error('Unsupported size');
 const data=await file.arrayBuffer();
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
 const volume=digests.indexOf(hash);
 if(volume<0)throw Error('Unsupported edition');
 const pdf=await import('./pdfjs/pdf.min.js');
 pdf.GlobalWorkerOptions.workerSrc=new URL('./pdfjs/pdf.worker.min.js',import.meta.url).href;
 const task=pdf.getDocument({data,stopAtErrors:true,isEvalSupported:false,disableFontFace:true,useSystemFonts:false,isOffscreenCanvasSupported:false,useWasm:false});
 try{
  const doc=await task.promise, out=[];
  for(const entry of entries.filter(e=>e.volume===volume))out.push([entry.id,await parse(doc,entry)]);
  const {parseSections}=await import('./ets-forms.js?v=1');
  const full=await parseSections(doc,volume);
  out[0][1].sections=full;
  return out;
 }finally{
  await task.destroy();
 }
}