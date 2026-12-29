'use strict';
const Sync=(()=>{
 const repo='ElysiaTT/FluentLab-Data',api='https://api.github.com/repos/'+repo;
 const latest='fluentlab-mock-v1',file='fluentlab/v1/state.bin';
 const clone=structuredClone,entries=Object.entries,values=Object.values,keys=Object.keys;
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const fail=message=>{throw Error(message)};
 const check=ok=>{if(!ok)fail('备份格式或题目不兼容，已停止合并。')};
 const enc=new TextEncoder(),dec=new TextDecoder();
 const random=n=>crypto.getRandomValues(new Uint8Array(n));
 const subtle=globalThis.crypto?.subtle;
 const digest=async data=>[...new Uint8Array(await subtle.digest('SHA-256',data))].map(n=>n.toString(16).padStart(2,'0')).join('');
 function b64(data){
  const raw=new Uint8Array(data);let text='';
  for(let i=0;i<raw.length;i+=16384)text+=String.fromCharCode(...raw.subarray(i,i+16384));
  return btoa(text);
 }
 const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 function parse(text){
  return JSON.parse(text,(k,v)=>{
   if(['__proto__','prototype','constructor'].includes(k))fail('备份含无效字段。');
   return v;
  });
 }
 let vault,prior,id,revision=0,auth,busy=false,auto,backupTimer,ready,localJob=Promise.resolve();
 let message='',backupMessage='正在检查本机数据…',lastTime=0;
 function open(){
  return vault??=new Promise((resolve,reject)=>{
   const r=indexedDB.open('fluentlab-backups',1);
   r.onupgradeneeded=()=>['snapshots','media','settings'].forEach(table=>r.result.createObjectStore(table));
   r.onerror=()=>reject(r.error);r.onsuccess=()=>resolve(r.result);
  });
 }
 async function tx(database,table,write,operation){
  const connection=await database;
  return new Promise((resolve,reject)=>{
   const t=connection.transaction(table,write?'readwrite':'readonly');
   const request=operation(t.objectStore(table));
   t.oncomplete=()=>resolve(request?.result);
   t.onabort=()=>reject(t.error);
  });
 }
 const get=(table,name)=>tx(open(),table,false,s=>s.get(name));
 const put=(table,name,data)=>tx(open(),table,true,s=>s.put(data,name));
 const setting=name=>get('settings',name);
 const config=(name,data)=>put('settings',name,data);
 const current=()=>parse(localStorage.getItem(latest)||'null');
 const fields=['count','objective','right'];
 // Daily increments are device-specific. The same imported baseline is counted once.
 function seed(data){
  if(data._sync)return;
  const m=data._sync={counts:{},times:{},stars:{}};
  const stamp=Math.max(1,...values(data.marks).map(m=>m.ts||0));
  for(const [date,day] of entries(data.days)){
   m.counts[date]={['legacy-'+stamp+'-'+day.count]:fields.map(k=>day[k]||0)};
  }
  for(const q of data.favorites)m.stars[q]=[1,true];
  for(const [k,r] of entries(data.runs))m.times['runs/'+k]=r.started||1;
  for(const k of keys(data.drafts))m.times['drafts/'+k]=stamp;
  for(const k of ['target','rate','last'])if(data[k]!=null&&data[k]!==({target:8,rate:1})[k])m.times[k]=stamp;
 }
 function track(){
  if(!prior)return;
  const now=Date.now(),m=db._sync;
  for(const [date,day] of entries(db.days)){
   const old=prior.days[date]||{};
   if(day.count===(old.count||0))continue;
   const cells=m.counts[date]??={};
   const cell=cells[id]??=[0,0,0];
   fields.forEach((f,i)=>cell[i]+=Math.max(0,day[f]-(old[f]||0)));
  }
  for(const q of new Set([...db.favorites,...prior.favorites])){
   const on=db.favorites.includes(q);
   if(on!==prior.favorites.includes(q))m.stars[q]=[now,on];
  }
  for(const name of ['runs','drafts'])for(const [k,v] of entries(db[name])){
   if(!equal(v,prior[name][k]))m.times[name+'/'+k]=now;
  }
  for(const k of ['target','rate','last'])if(db[k]!==prior[k])m.times[k]=now;
  prior=clone(db);
 }
 function mergeStudy(left,right){
  const out=clone(left),m=out._sync,n=right._sync;
  for(const [date,counters] of entries(n.counts)){
   const cells=m.counts[date]??={};
   for(const [source,v] of entries(counters)){
    if(!cells[source]||v[0]>cells[source][0])cells[source]=v;
   }
  }
  for(const [date,cells] of entries(m.counts)){
   out.days[date]=Object.fromEntries(fields.map((f,i)=>[f,values(cells).reduce((a,c)=>a+c[i],0)]));
  }
  for(const [q,mark] of entries(right.marks))if(!out.marks[q]||out.marks[q].ts<mark.ts)out.marks[q]=mark;
  const calendar=WordDays.collect(left,right);
  if(keys(calendar).length)out.wordDays=calendar;
  // Resolve independent records per word or drill, including explicit unstars.
  for(const field of ['vocab','wordStars','wordExclusions','wordNotes','wordPictures','drills']){
   if(!right[field])continue;
   const rows=out[field]??={};
   for(const [w,v] of entries(right[field])){
    const prev=rows[w];
    if(!prev||v.ts>prev.ts||(v.ts===prev.ts&&JSON.stringify(v)>JSON.stringify(prev)))rows[w]=v;
   }
  }
  out.recent=keys(out.marks).sort((a,b)=>out.marks[b].ts-out.marks[a].ts||a.localeCompare(b)).slice(0,60);
  for(const [q,v] of entries(n.stars))if(!m.stars[q]||v[0]>m.stars[q][0])m.stars[q]=v;
  out.favorites=keys(m.stars).filter(k=>m.stars[k][1]).sort((a,b)=>m.stars[b][0]-m.stars[a][0]||a.localeCompare(b));
  for(const [k,t] of entries(n.times)){
   const [group,field]=k.split('/');
   const a=field?out[group]:out,b=field?right[group]:right,prop=field||group;
   const old=m.times[k]||0;
   if(t>old||(t===old&&JSON.stringify(b[prop])>JSON.stringify(a[prop]))){
    a[prop]=b[prop];m.times[k]=t;
   }
  }
  return out;
 }
 const blank=()=>({format:'FluentLab-1',papers:{},audio:{}});
 const modified=p=>p.updated||p.finished||p.start;
 function merge(left,right){
  const data={...blank(),study:mergeStudy(left.study,right.study),papers:{...left.papers},audio:{...left.audio}};
  for(const [k,p] of entries(right.papers)){
   const v=data.papers[k];
   if(v&&(!equal(v.ids,p.ids)||!equal(v.answers,p.answers)&&modified(p)===modified(v)))fail('两份试卷的标识冲突，原记录已保留。');
   if(!v||modified(p)>modified(v))data.papers[k]=p;
  }
  for(const [k,v] of entries(right.audio))if(!data.audio[k]||v.at>data.audio[k].at)data.audio[k]=v;
  return data;
 }
 const number=v=>Number.isSafeInteger(v)&&v>=0;
 function validate(data){
  check(data?.format==='FluentLab-1'&&data.papers&&data.audio&&data.study);
  const d=data.study;
  check(d.marks&&d.runs&&d.days&&d.drafts&&Array.isArray(d.favorites)&&Array.isArray(d.recent));
  check(number(d.target)&&typeof d.rate==='number');
  const known=q=>typeof q==='string'&&Object.hasOwn(byId,q);
  const validRun=p=>Array.isArray(p.ids)&&p.ids.length&&p.ids.every(known)&&number(p.i)&&p.i<=p.ids.length;
  for(const [k,r] of entries(d.runs)){
   check(/^[a-zA-Z0-9_-]+$/.test(k)&&validRun(r)&&typeof r.back==='string'&&/^#[a-zA-Z0-9_/-]*$/.test(r.back));
   check(Array.isArray(r.results)&&r.results.every(a=>known(a.id)));
  }
  check([...keys(d.marks),...keys(d.drafts),...d.favorites,...d.recent].every(known));
  for(const v of values(d.marks))check(number(v.ts));
  for(const v of values(d.drafts))check(typeof v==='string');
  for(const [date,v] of entries(d.days))check(/^\d{4}-\d\d-\d\d$/.test(date)&&fields.every(k=>number(v[k])));
  if(d.wordDays!==undefined){
   check(d.wordDays&&typeof d.wordDays==='object'&&!Array.isArray(d.wordDays));
   for(const [day,list] of entries(d.wordDays))check(WordDays.validDate(day)&&Array.isArray(list)&&list.every(w=>typeof w==='string'&&/^[a-z]{2,40}$/.test(w)));
  }
  for(const field of ['vocab','wordStars','wordExclusions','wordNotes','wordPictures','drills']){
   if(!Object.hasOwn(d,field))continue;
   check(d[field]&&typeof d[field]==='object'&&!Array.isArray(d[field]));
   for(const [w,v] of entries(d[field])){
    if(field==='drills'){
     check(/^(listen|shadow|syntax|syn)-[a-zA-Z0-9_-]{1,140}$/.test(w)&&v&&number(v.ts)&&typeof v.ok==='boolean');
     continue;
    }
    check(/^[a-z]{2,40}$/.test(w)&&v&&number(v.ts));
    if(field==='wordPictures')check(typeof v.icons==='string'&&[...v.icons].length<=3&&typeof v.caption==='string'&&v.caption.length<=100);
    else if(field==='wordNotes')check(typeof v.cn==='string'&&v.cn.trim()&&v.cn.length<=180&&typeof v.example==='string'&&v.example.length<=500);
    else if(field==='wordExclusions')check(typeof v.on==='boolean'&&number(v.removedAt));
    else if(field==='wordStars')check(typeof v.on==='boolean');
    else check(number(v.stage)&&v.stage<=5&&number(v.due));
   }
  }
  seed(d);
  for(const [k,t] of entries(d._sync.times)){
   check(number(t)&&(/^(target|rate|last)$/.test(k)||/^(runs|drafts)\/[^/]+$/.test(k)&&Object.hasOwn(d[k.split('/')[0]],k.split('/')[1])));
  }
  for(const [q,v] of entries(d._sync.stars))check(known(q)&&number(v[0])&&typeof v[1]==='boolean');
  for(const [date,cells] of entries(d._sync.counts)){
   check(Object.hasOwn(d.days,date));
   for(const [source,c] of entries(cells))check(/^[\w-]+$/.test(source)&&Array.isArray(c)&&c.length===3&&c.every(number));
  }
  for(const [k,p] of entries(data.papers)){
   check(validRun(p)&&number(p.start)&&String(p.start)===k&&number(p.finished)&&p.finished&&number(p.end)&&Array.isArray(p.flags)&&p.answers);
   for(const [i,a] of entries(p.answers)){
    check(/^\d+$/.test(i)&&p.ids[i]&&Array.isArray(a.gaps)&&Array.isArray(a.order)&&Array.isArray(a.tiles)&&typeof a.essay==='string');
   }
  }
  for(const [k,v] of entries(data.audio))check(/^\d+:\d+$/.test(k)&&/^[a-f0-9]{64}$/.test(v.hash)&&/^audio\/[\w.+-]+(;.*)?$/i.test(v.type));
  return data;
 }
 async function readState(){
  if(!saved||!prior)fail('本机存储不可用，无法安全合并。');
  const data=blank(),session=current();
  data.study=clone(db);
  const all=await tx(Mock.historyDB(),'papers',false,s=>s.getAll());
  if(session?.finished)all.push(session);
  for(const p of all)if(!data.papers[p.start]||modified(p)>=modified(data.papers[p.start]))data.papers[p.start]=p;
  const previous=(await setting('audio'))||{};
  for(const p of values(data.papers))for(const [i,a] of entries(p.answers)){
   if(!a.recording)continue;
   const name=p.start+':'+i;
   if(previous[name]&&previous[name].at===modified(p)){data.audio[name]=previous[name];continue}
   const blob=await tx(Mock.recordings(),'recordings',false,s=>s.get([p.start,Number(i)]));
   if(!blob)continue;
   const hash=await digest(await blob.arrayBuffer());
   if(!await get('media',hash))await put('media',hash,blob);
   data.audio[name]={hash,type:blob.type||'audio/webm',at:modified(p)};
  }
  if(!equal(previous,data.audio))await config('audio',data.audio);
  return {data,session:session&&!session.finished?session:null};
 }
 async function snapshot(kind,local){
  const k=kind==='initial'?'initial':kind+'-'+dateKey();
  if(kind!=='auto'&&await get('snapshots',k))return;
  await put('snapshots',k,{...local,at:Date.now(),kind,k});
  if(kind!=='initial'){
   const dates=await tx(open(),'snapshots',false,s=>s.getAllKeys());
   const stale=dates.filter(d=>d.startsWith(kind+'-')).sort().slice(0,-7);
   if(stale.length)await tx(open(),'snapshots',true,s=>stale.forEach(d=>s.delete(d)));
  }
 }
 const inTask=()=>!!item||Mock.pending()||location.hash.startsWith('#practice');
 async function install(data,local,rev){
  const old=local.data;
  const papers=entries(data.papers).filter(([k,p])=>!equal(p,old.papers[k])).map(([,p])=>p);
  const recordings=[];
  for(const [k,v] of entries(data.audio)){
   if(old.audio[k]?.hash===v.hash)continue;
   const blob=await get('media',v.hash);
   check(blob);recordings.push([k.split(':').map(Number),blob]);
  }
  const safe=()=>{if(inTask()||rev!==revision)fail('正在答题或记录变化，已暂缓合并。')};
  safe();
  if(recordings.length)await tx(Mock.recordings(),'recordings',true,s=>recordings.forEach(([key,blob])=>s.put(blob,key)));
  safe();
  if(papers.length)await tx(Mock.historyDB(),'papers',true,s=>papers.forEach(p=>s.put(p)));
  safe();
  const newest=values(data.papers).sort((a,b)=>b.finished-a.finished)[0];
  if(newest)localStorage.setItem(latest,JSON.stringify(newest));
  localStorage.setItem(key,JSON.stringify(data.study));
  db=clone(data.study);prior=clone(db);
  Mock.reload();
  if(!$('.es-study')&&!location.hash.startsWith('#sync')&&!dialog.open&&(!$('input:focus,textarea:focus,select:focus')||location.hash==='#vocab/train')&&(!location.hash.startsWith('#mock')||location.hash==='#mock/history'))render();
 }
 async function derive(pass,salt){
  const raw=await subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
  return subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 }
 async function seal(secret,plain,name){
  const iv=random(12);
  const cipher=await subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(name)},secret,plain);
  return new Uint8Array(await new Blob([iv,cipher]).arrayBuffer());
 }
 async function unseal(secret,data,name){
  try{return await subtle.decrypt({name:'AES-GCM',iv:data.slice(0,12),additionalData:enc.encode(name)},secret,data.slice(12))}
  catch{fail('同步密码不匹配或备份损坏。没有覆盖云端或本机记录。')}
 }
 async function remember(account){
  if(!account.remember){await config('connection',null);return}
  const deviceKey=await subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const sealed=await seal(deviceKey,enc.encode(JSON.stringify({...account,fresh:false})),'device');
  await config('connection',{deviceKey,sealed});
 }
 async function request(account,path,body,optional=false){
  if(account!==auth)fail('同步连接已取消。');
  const res=await fetch(api+path,{headers:{Authorization:'Bearer '+account.token,Accept:'application/vnd.github+json',...(body?{'Content-Type':'application/json'}:{})},method:body?'PUT':'GET',body:body?JSON.stringify(body):undefined,cache:'no-store',referrerPolicy:'no-referrer',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(45000)});
  if(res.status===404&&optional)return null;
  if([409,422].includes(res.status))throw Object.assign(Error('云端刚有更新，请稍后重试。'),{conflict:true});
  if(!res.ok)fail('GitHub 请求失败（'+res.status+'）。请检查令牌有效期、仓库范围、Contents 读写权限或请求限额。');
  return res.json();
 }
 async function verify(account){
  const info=await request(account,'');
  if(info.id!==1514002455||info.full_name!==repo||info.private!==true||info.default_branch!=='main')fail('目标仓库身份或私有状态异常，已暂停同步。');
 }
 async function readRemote(account,path){
  const meta=await request(account,'/contents/'+path+'?ref=main',null,true);
  if(!meta)return null;
  check(meta.type==='file'&&/^[0-9a-f]{40}$/.test(meta.sha));
  // Read the stored bytes directly. The contents preview can transcode small binary files.
  const data=await request(account,'/git/blobs/'+meta.sha);
  check(data.sha===meta.sha);
  check(data.encoding==='base64'&&data.content);
  return {sha:meta.sha,body:bytes(data.content)};
 }
 async function writeRemote(account,path,body,sha){
  await verify(account);
  await request(account,'/contents/'+path,{branch:'main',message:'FluentLab encrypted backup',content:b64(body),...(sha?{sha}:{})});
 }
 async function exchange(account,local){
  await verify(account);
  const remote=await readRemote(account,file);
  if(!remote&&await setting('knownRemote'))fail('找不到原云端备份，已暂停。请核对仓库和令牌权限。');
  const salt=remote?remote.body.slice(0,16):random(16);
  const secret=await derive(account.password,salt);
  const cloud=remote?validate(parse(dec.decode(await unseal(secret,remote.body.slice(16),file)))):null;
  const merged=cloud?merge(cloud,local.data):local.data;
  const uploaded=new Set(values(cloud?.audio||{}).map(a=>a.hash));
  for(const {hash,type} of values(merged.audio)){
   const path='fluentlab/v1/audio/'+b64(salt).replace(/\W/g,'')+'/'+hash+'.bin';
   const blob=await get('media',hash);
   if(uploaded.has(hash)&&blob)continue;
   const found=await readRemote(account,path);
   if(found){
    const raw=await unseal(secret,found.body,path);
    check(await digest(raw)===hash);
    await put('media',hash,new Blob([raw],{type}));
   }else{
    if(!blob)fail('有录音缺失，已停止合并。请从原设备重新同步。');
    await writeRemote(account,path,await seal(secret,await blob.arrayBuffer(),path));
   }
   uploaded.add(hash);
  }
  if(!cloud||!equal(merged,cloud)){
   const cipher=await seal(secret,enc.encode(JSON.stringify(merged)),file);
   await writeRemote(account,file,await new Blob([salt,cipher]).arrayBuffer(),remote?.sha);
  }
  await config('knownRemote',true);
  return merged;
 }
 async function sync(){
  if(!auth||busy)return;
  const account=auth;
  busy=true;message='正在检查私有仓库并合并…';paint();
  try{
   await ready;
   const rev=revision,local=await readState();
   validate(local.data);
   await snapshot('before',local);
   let combined;
   for(let attempt=0;attempt<3;attempt++){
    try{combined=await exchange(account,local);break}
    catch(e){if(!e.conflict||attempt===2)throw e}
   }
   if(account!==auth)return;
   if(account.fresh)await remember(account);
   if(rev!==revision||inTask()){
    message='本机已备份，答题结束后再接收其他设备的记录。';
    return;
   }
   if(!equal(local.data,combined))await install(combined,local,rev);
   lastTime=Date.now();await config('lastTime',lastTime);
   message='已同步 · '+keys(combined.papers).length+' 场模考 · '+keys(combined.audio).length+' 段录音';
   await localBackup();
  }catch(e){
   message=e instanceof TypeError?'无法连接 GitHub 或数据格式异常，请检查网络和备份。':e.message;
   if(account.fresh)auth=null;
   else if(!location.hash.startsWith('#sync')&&!inTask())toast('同步未完成，本机记录仍在。请检查「同步与备份」。');
  }finally{delete account.fresh;busy=false;paint()}
 }
 function localBackup(){
  localJob=localJob.then(async()=>{
   const local=await readState();
   await snapshot('initial',local);
   await snapshot('auto',local);
   backupMessage='本机自动备份已开启';
  }).catch(()=>{backupMessage='本机备份失败，请检查浏览器存储空间。'}).then(paint);
  return localJob;
 }
 function changed(){
  revision++;
  clearTimeout(backupTimer);backupTimer=setTimeout(localBackup,2500);
  queueSync(30000);
 }
 function queueSync(delay){
  clearTimeout(auto);
  if(auth)auto=setTimeout(sync,delay);
 }
 async function initialize(){
  try{
   const k='fluentlab-sync-device';
   id=localStorage.getItem(k)||crypto.randomUUID();
   localStorage.setItem(k,id);
   seed(db);prior=clone(db);
   await localBackup();
   const connection=await setting('connection');
   lastTime=await setting('lastTime')||0;
   if(connection&&!auth){
    auth=parse(dec.decode(await unseal(connection.deviceKey,connection.sealed,'device')));
    queueSync(900);
   }
   paint();
  }catch{backupMessage='无法读取本机备份设置，请检查浏览器存储权限。';paint()}
 }
 function init(){
  ready=initialize();
  addEventListener('online',()=>queueSync(800));
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden)localBackup();
   else if(Date.now()-lastTime>60000)queueSync(1800);
  });
  addEventListener('hashchange',()=>{if(!inTask()&&auth)queueSync(9000)});
  addEventListener('storage',e=>{
   if(e.key!==key&&e.key!==latest)return;
   revision++;
   if(e.key===key&&e.newValue&&!inTask()){
    const data=parse(e.newValue);seed(data);db=data;prior=clone(data);
   }
  });
  setInterval(()=>{if(!document.hidden&&auth&&Date.now()-lastTime>=300000)sync()},300000);
 }
 const stamp=ts=>new Date(ts).toLocaleString('zh-CN',{hour12:false});
 const link=()=>`<a class="btn sync-link" href="#sync">${icon('repeat',16)} 同步与备份</a>`;
 function paint(){
  const panel=$('#sync-panel');
  if(!panel)return;
  $('#sync-setup').hidden=!!auth;
  $('#sync-attached').hidden=!auth;
  $('#sync-result').textContent=message|| (auth?'已连接，页面打开时自动同步。':'尚未连接 GitHub，记录仍在本机。');
  $('#sync-time').textContent=lastTime?'上次同步　'+stamp(lastTime):'';
  $('#sync-local').textContent=backupMessage;
  $$('button,input,select',panel).forEach(el=>el.disabled=busy);
  refreshSnapshots().catch(()=>{});
 }
 async function refreshSnapshots(){
  const list=$('#sync-list');
  if(!list)return;
  const selected=list.value;
  const rows=await tx(open(),'snapshots',false,s=>s.getAll());
  const names={auto:'每日备份',initial:'首次备份',before:'合并前'};
  list.replaceChildren(...rows.sort((a,b)=>b.at-a.at).map(r=>new Option(names[r.kind]+' · '+stamp(r.at)+' · '+keys(r.data.papers).length+' 场',r.k)));
  if(rows.some(r=>r.k===selected))list.value=selected;
 }
 async function download(local){
  const data=local.data,media={};
  for(const {hash} of values(data.audio)){
   const blob=await get('media',hash);
   if(!blob)fail('录音副本缺失，请从原设备导出。');
   media[hash]=b64(await blob.arrayBuffer());
  }
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify({...data,media})],{type:'application/json'}));
  a.download='FluentLab-'+dateKey()+'-'+Date.now()+'.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }
 async function recover(data){
  if(inTask())fail('请先结束当前练习或模考，再合并备份。');
  if(!data.format&&data.days&&data.marks)data={...blank(),study:data};
  validate(data);
  const rev=revision,local=await readState();
  const combined=merge(local.data,data);
  for(const {hash,type} of values(data.audio)){
   if(await get('media',hash))continue;
   if(!data.media?.[hash])fail('缺少录音文件，已停止合并。');
   const raw=bytes(data.media[hash]);
   check(await digest(raw)===hash);
   await put('media',hash,new Blob([raw],{type}));
  }
  await snapshot('before',local);
  await install(combined,local,rev);
  changed();await localBackup();
  message='备份已合并。保留了本机已有的模考及较新的答题进度。';
 }
 async function control(cmd){
  if(busy)return;
  await ready;
  if(cmd==='now')return sync();
  if(cmd==='connect'){
   const token=$('#sync-token').value.trim(),password=$('#sync-pass').value;
   if(!/^github_pat_[\w]+$/.test(token))fail('请使用仅限 FluentLab-Data 的 GitHub 细粒度令牌。');
   if(password.length<12||password.trim().length<12||password===token)fail('请设置独立的同步密码，至少 12 个字符。');
   if(password!==$('#sync-confirm').value)fail('两次输入的同步密码不同。');
   auth={token,password,remember:$('#sync-remember').checked,fresh:true};
   for(const input of $$('#sync-setup input[type=password]'))input.value='';
   return sync();
  }
  busy=true;paint();
  try{
   if(cmd==='forget'){
    await config('connection',null);auth=null;clearTimeout(auto);
    message='已断开本机连接，本地与仓库记录均已保留。';
   }
   if(cmd==='export')await download(await readState());
   if(cmd==='snapshot')await download(await get('snapshots',$('#sync-list').value));
   if(cmd==='restore')await recover((await get('snapshots',$('#sync-list').value)).data);
   if(cmd==='import'){
    const f=$('#sync-input').files[0];
    if(!f)fail('请先选择 FluentLab 导出的 JSON 文件。');
    await recover(parse(await f.text()));
   }
  }finally{busy=false;paint()}
 }
 function page(){
  document.title='同步与备份 · FluentLab';
  window.scrollTo(0,0);
  view.innerHTML=`<div id="sync-panel">
   <div class="heading"><h1>同步与备份</h1><a class="inline" href="#stats">${icon('back',16)} 学习记录</a></div>
   <p class="lead muted">合并日常练习、专项训练、背词进度、已移除词、错题、收藏、草稿和已交卷的模考。进行中的模考请在原设备完成。</p>
   <div class="sync-columns"><section class="panel">
    <h2>跨设备同步</h2><a class="inline repo-link" href="https://github.com/${repo}" target="_blank" rel="noreferrer">${repo} ${icon('link',14)}</a>
    <div class="sync-notice" role="status"><b id="sync-result"></b><small id="sync-time"></small></div>
    <div id="sync-setup">
     <p>先在有旧记录的设备上连接。之后在其他设备使用相同的同步密码，可以各用一枚令牌。</p>
     <details><summary>如何创建 GitHub 令牌？</summary><p>用 ElysiaTT 登录，打开 <a href="https://github.com/settings/personal-access-tokens/new?name=FluentLab&amp;target_name=ElysiaTT&amp;contents=write" target="_blank" rel="noreferrer">新建细粒度令牌 ↗</a>。选择 Only select repositories，仅勾选 FluentLab-Data。确认 Contents 为 Read and write，其余保持默认。令牌到期后可以更换。</p></details>
     <label>GitHub 细粒度令牌<input type="password" id="sync-token" placeholder="github_pat_…" autocomplete="off" spellcheck="false"></label>
     <label>同步密码<input id="sync-pass" type="password" placeholder="首次自设，至少 12 个字符" autocomplete="new-password"></label>
     <label>确认同步密码<input type="password" id="sync-confirm" autocomplete="new-password" placeholder="请保管好密码，遗失后无法解密"></label>
     <label class="sync-check"><input type="checkbox" id="sync-remember">在这台个人设备上记住连接</label>
     <small>勾选后本浏览器会保存可用于自动连接的凭据。共享设备请勿勾选。</small>
     <button class="btn primary" data-sync="connect">连接并同步</button>
    </div>
    <div id="sync-attached" hidden><button class="btn primary" data-sync="now">立即同步</button><button class="btn" data-sync="forget">断开并忘记连接</button></div>
    <p>上传前会在设备上加密记录和模考录音。页面打开时，改动约 30 秒后自动同步，断网后会重试。未记住连接时，刷新或关闭后需重新连接。换设备前请确认上次同步时间。</p>
   </section>
   <section class="panel"><h2>本机备份</h2><div class="sync-notice" id="sync-local"></div>
    <p>保留首次备份、最近 7 个使用日的备份和最近 7 个同步日首次合并前的备份。清除网站数据会清除这些副本。</p>
    <label>备份时间<select id="sync-list" aria-label="本机备份时间"></select></label>
    <div class="flex"><button class="btn" data-sync="restore">合并此备份</button><button class="btn" data-sync="snapshot">下载此备份</button></div>
    <p>合并会补回缺失的记录。同一份草稿和练习进度以较新的为准。模考与重练按场次去重。</p>
    <hr><h2>文件备份</h2>
    <p>导出包含练习、已交卷模考和录音的明文 JSON，不含连接凭据。请妥善保存。</p>
    <button class="btn" data-sync="export">下载当前记录</button>
    <label>导入备份<input type="file" id="sync-input" accept=".json,application/json"></label>
    <button class="btn" data-sync="import">合并选中的文件</button>
    <small>也支持旧版导出的日常练习 JSON。</small>
   </section></div>
  </div>`;
  $('#sync-panel').onclick=e=>{
   const btn=e.target.closest('[data-sync]');
   if(btn)control(btn.dataset.sync).catch(err=>{message=err.message;toast(message);paint()});
  };
  paint();
 }
 return {init,page,link,track,changed};
})();
