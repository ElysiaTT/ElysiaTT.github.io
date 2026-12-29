// Only known, original archives are opened. Files never leave the browser.
const fingerprints=[
 'fb0b5029bd1224aa9ea6fabbd424665a13e8b0255c9f032c38c7e0b0820798b8',
 'c3a3f4eb244e9a09a78a840b7126619e32e0ecbe87c3914682a7abbc6e06eef7',
 '425a50d7e31475363f0ca4af2f0943638043f833f9eb4916a752d512ba22e3fc',
 'ef25c05d1909741a5e47a3d6cab2a32ba02f1de1f5bcf24b0b9581927bc72dff',
 '0607c822a9fecb0d0eb4348e04eabcd611cb459420bc76e2acd551b10f409c5a',
 '255f67c5e94f1f1812ddacb70329ce3e6d311f3d9ffc214f8f8050206a2e3aa0',
 'dfca791b14f99cc77a82e8224fdf9895cbef4562820834d629b13d359da3c960'
];
function identify(name){
 const dir=/Directions/i.test(name);
 const number=Number(name.match(/(\d+)(?:-\d+)?\.[a-z0-9]+$/i)?.[1]);
 const m=name.match(/^Listening([12])_/i);
 if(m&&number)return 'L'+m[1]+'-'+number+(dir?'D':'');
 if(/^Speaking_/i.test(name))return (/Interview/i.test(name)?'I':'R')+(dir?'D':number);
 throw Error('Unmatched track');
}
export async function openAudio(file){
 if(file.size<1e6||file.size>25e6)throw Error('Unsupported size');
 const data=await file.arrayBuffer();
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
 const volume=fingerprints.indexOf(digest);
 if(volume<0)throw Error('Unsupported edition');
 const v=new DataView(data),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true);
 let end=data.byteLength-22;
 while(end>0&&u32(end)!==0x06054b50)end--;
 if(!end)throw Error('Missing ZIP directory');
 let p=u32(end+16);
 const tracks=new Map(),decode=new TextDecoder();
 for(let i=0;i<u16(end+10);i++){
  if(u32(p)!==0x02014b50)throw Error('Invalid directory');
  const size=u32(p+24),len=u32(p+20),local=u32(p+42);
  const name=decode.decode(new Uint8Array(data,p+46,u16(p+28))).split('/').pop();
  if(size){
   const id=identify(name),type={mp3:'audio/mpeg',ogg:'audio/ogg',mp4:'video/mp4'}[name.split('.').pop().toLowerCase()];
   if(!type||tracks.has(id)||u16(p+10)!==8||u32(local)!==0x04034b50)throw Error('Invalid media');
   const start=local+30+u16(local+26)+u16(local+28);
   const stream=file.slice(start,start+len).stream().pipeThrough(new DecompressionStream('deflate-raw'));
   const bytes=await new Response(stream).arrayBuffer();
   if(size!==bytes.byteLength)throw Error('Incomplete track');
   tracks.set(id,{name,blob:new Blob([bytes],{type})});
  }
  p+=46+u16(p+28)+u16(p+30)+u16(p+32);
 }
 for(const [prefix,nums] of [['L1-',[1,2,3,4,5,6,7,8,9,11,13,15]],['L2-',[1,2,3,4,5,6,7,8,9,11,13]],['R',[1,2,3,4,5,6,7,'D']],['I',[1,2,3,4,'D']]]){
  for(const n of nums)if(!tracks.has(prefix+n))throw Error('Missing source');
 }
 return {volume,tracks};
}