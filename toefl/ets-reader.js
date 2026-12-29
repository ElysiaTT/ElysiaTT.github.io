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
 return {parts,prefix,answers};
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
  return out;
 }finally{
  await task.destroy();
 }
}