'use strict';
// The public index contains only metadata. Imported prompts and tracks stay in this tab.
const EtsSkills=(()=>{
 const subjects={
  reading:['阅读',40,'read'],
  listening:['听力',34,'headset','听句选答、日常对话、校园公告、学术讲座',[['模块 1',0],['模块 2',18]]],
  speaking:['口语',11,'mic','听后复述、模拟面试 · 官方原音与录音回听',[['听后复述',0],['模拟面试',7]]],
  writing:['写作',12,'edit','构建句子、撰写邮件、学术讨论',[['构建句子',0],['撰写邮件',10],['学术讨论',11]]]
 };
 const has=mode=>Object.hasOwn(subjects,mode)&&mode!=='reading';
 const path=(mode,v,i=0)=>'#vocab/ets'+(mode==='reading'?'':'/'+mode)+(v==null?'':'/'+(v+1)+'/'+(i+1));
 const nav=mode=>`<div class="es-nav" role="navigation" aria-label="ETS 练习科目">${Object.entries(subjects).map(([key,[label,n,symbol]])=>
  `<a href="${path(key)}" ${key===mode?'aria-current="page"':''}>${icon(symbol,18)} ${label} <small>${n*7}</small></a>`).join('')}</div>`;
 const prefix='fluentlab-ets-skills-v1';
 const key=(mode,v,i)=>prefix+'-'+mode+'-'+v+'-'+i;
 let current,recording,recordDB;
 const memory=new Map();
 function read(k){
  if(memory.has(k))return memory.get(k);
  try{
   const data=JSON.parse(localStorage.getItem(k));
   if(data&&typeof data==='object'&&!Array.isArray(data))return data;
  }catch{}
  return {};
 }
 function store(r,patch){
  Object.assign(r.data,patch);
  try{
   localStorage.setItem(r.k,JSON.stringify(r.data));
   memory.delete(r.k);
  }catch{
   memory.set(r.k,r.data);
   if(current===r&&$('#es-save'))$('#es-save').textContent='本机保存失败，请在离开前复制你的答案。';
  }
 }
 function saveText(text){
  const r=current;
  if(!r||!r.open)return;
  if(text!==r.data.text)store(r,{text,grade:null});
  if($('#es-words'))$('#es-words').textContent=countWords(text)+' 词';
  updateGrade();
 }
 const graded=data=>typeof data.grade==='boolean';
 const pdfLink=(e,p,label)=>ext(e.link+'#page='+p,label+' p.'+p);
 const urls=(e,audio)=>ext(e.link,'原卷 PDF')+(audio?ext(etsAudio(e.volume),'原音 ZIP'):'');
 function page({mode,tabs,entries,loaded,audio,choose,loading,message}){
  const [label,n,,description,groups]=subjects[mode],sound=mode!=='writing';
  const [v,i]=location.hash.split('/').slice(3).map(s=>Number(s)-1);
  const all=entries.filter(e=>e.module===1);
  const status=vol=>{
   const sections=loaded.get(vol*2)?.sections,tracks=audio.get(vol);
   const missing=[!sections?'PDF':'',sound&&!tracks?'原音 ZIP':''].filter(Boolean).join(' 和 ');
   return {sections,tracks,missing};
  };
  const req=all[v]&&i>=0&&i<n&&Number.isInteger(i)?all[v]:null;
  if(req&&!loading&&!status(v).missing){
   const {sections,tracks}=status(v),list=sections[mode],k=key(mode,v,i);
   return study({mode,v,i,k,n,label,e:req,tracks,list,q:list[i],norm:sections.normalizeSentence,data:read(k),urls:[]});
  }
  let attempted=0;
  const cards=all.map(e=>{
   const vol=e.volume,stats=Array.from({length:n},(_,j)=>read(key(mode,vol,j)));
   const done=stats.filter(graded).length,retry=stats.filter(x=>x.grade===false).length;
   const first=stats.findIndex(x=>!graded(x));
   const next=first>=0?first:Math.max(0,stats.findIndex(x=>x.grade===false));
   const {missing}=status(vol);
   attempted+=done;
   return `<section class="panel ep-card es-vol">
    <div class="heading"><h3>${e.name}</h3><span class="${!missing?'ep-state':'muted'}">${missing?'待选 '+missing:'已就绪'}</span></div>
    <div class="es-meter">${meter(done,n)} <small>${done} / ${n}${retry?' · 待练 '+retry:''}</small></div>
    <div class="flex es-groups">${groups.map(([name,j])=>missing?`<small>${name}</small>`:`<a class="inline" href="${path(mode,vol,j)}">${name}</a>`).join('')}</div>
    <div class="ep-actions">${urls(e,sound)}${missing?`<button class="btn" data-ep="import" ${loading?'disabled':''}>选择文件</button>`:
     `<a class="btn primary" href="${path(mode,vol,next)}">${done===n?'回顾':done?'继续练习':'开始练习'} ${icon('arrow',15)}</a>`}</div>
   </section>`;
  });
  view.innerHTML=`<div class="ep es-root">
   ${tabs('ets')}${nav(mode)}
   <section class="ep-head">
    <div class="ep-info"><b>TOEFL iBT　/　2026.01.21 起</b>
     <h1>ETS 官方${label}练习</h1><p>7 份新版练习卷 · ${7*n} 题</p>
     <small>${description}</small><small>官方练习卷，未证实曾用于实考。 ${ext(official,'核对来源')}</small>
    </div>
    <div class="ep-import">
     <b>PDF ${loaded.size/2} / 7${sound?'　原音 '+audio.size+' / 7':''}</b>
     <p>${req?'继续「'+req.name+'」请选入'+(status(v).missing||'文件')+'。':sound?'同一卷的 PDF 和原音 ZIP 可一起选，不用解压。':'只需选入原卷 PDF。'}可多选，文件仅在本页读取，刷新后需重选。</p>
     <div class="flex">${choose()}${audio.size||loaded.size?`<button class="inline" data-ep="clear" ${loading?'disabled':''}>关闭文件</button>`:''}</div>
     <small role="status" id="ep-note">${esc(message)}</small>
    </div>
   </section>
   <div class="heading ep-summary block"><div><h2>选择试卷</h2>
   <small>本机已练 ${attempted} / ${n*7} 题 · 进度${mode==='speaking'?'、录音和文字':mode==='writing'?'和草稿':''}仅存本机，不计入模考。</small></div></div>
   <div class="pair">${cards.join('')}</div>
   <p class="ep-note">原卷${sound?'与原音':''}版权归 ETS。${sound?'如缺少文件，可从每卷下方下载原版 PDF 与 ZIP。':'构句按答案页核对，邮件和讨论支持自评及可选的 AI 批改。'}</p>
  </div>`;
 }
 function labelOf(q){
  return (q.mod?'M'+q.mod+' · ':'')+q.type+(q.paragraphs?'':' '+q.num);
 }
 function media(r,track,title){
  if(!track)return '';
  const src=URL.createObjectURL(track.blob),tag=track.blob.type==='video/mp4'?'video':'audio';
  r.urls.push(src);
  return `<div class="es-media">
   <div class="heading"><b>${title}</b><a class="inline" href="${src}" download="${esc(track.name)}">另存原文件</a></div>
   <${tag} controls playsinline preload="metadata" src="${src}" aria-label="${title}"></${tag}>
   <small class="es-error" hidden>浏览器无法播放此格式，请另存原文件后用本地播放器打开。</small></div>`;
 }
 function source(r){
  const {q,list,tracks}=r;
  const dir=tracks.get(q.mod?q.track+'D':q.track[0]+'D');
  const group=list.filter(x=>x.track===q.track);
  const title=group.length>1?'第 '+q.first+'–'+group.at(-1).num+' 题共用原音':'本题原音';
  return `<section class="panel es-source">
   <div class="heading"><h2>${q.type}</h2><small>ETS 原音</small></div>
   ${q.context?`<p lang="en">${esc(q.context)}</p>`:''}
   ${dir?`<details><summary>播放官方说明</summary>${media(r,dir,'题型说明')}</details>`:''}
   ${media(r,tracks.get(q.track),title)}
   ${q.mod?'<small>提交后可对照听力原文。</small>':r.videoQuestion?`<p class="es-caution">此题官方视频与 PDF 提问不同。请按视频作答，AI 批改使用视频问题摘要。</p><details><summary>查看视频问题摘要</summary><p>回想上一次去本国另一座城市的经历，说明出行原因和喜欢的地方。</p></details><details><summary>对照 PDF 中的不同提问</summary><p lang="en">${esc(q.transcript)}</p></details>`:transcriptBox(q)}
  </section>`;
 }
 const transcriptBox=q=>`<details class="es-transcript"><summary>${q.mod?'查看听力原文':'查看口语原文'}</summary><p lang="en">${esc(q.transcript)}</p></details>`;
 function study(r){
  current=r;
  const {mode,v,i,e,q,data,list,n,label}=r;
  r.open=!!(q.paragraphs||mode==='speaking');
  r.checked=!r.open&&(graded(data)||data.review)&&!data.redo;
  r.choice=typeof data.choice==='string'&&/^[A-D]$/.test(data.choice)?data.choice:null;
  if(q.pieces){
   r.issue=({'2-10':'最后一个词块与答案页的用词不同。','4-1':'原卷空位比参考答案所需词块多一格。','6-1':'固定开头、可选词块与答案页不完全一致。'})[v+'-'+q.num];
   r.order=Array.from({length:q.template.length-1},(_,j)=>Number.isInteger(data.order?.[j])?data.order[j]:null);
  }
  if(r.open&&typeof data.text!=='string')data.text='';
  if(r.open)item={kind:'official',t:q.paragraphs?q.num-1:q.repeat?7:8,txt:q.paragraphs?.join('\n'),intro:q.context,audio:[[q.transcript]]};
  r.videoQuestion=mode==='speaking'&&v===0&&q.track==='I1';
  if(r.videoQuestion){
   // The official video and PDF ask different questions. Use a video-based summary for coaching.
   item.audio=[['Describe the most recent trip to another city in your country, including your reasons for going and what you enjoyed.']];
  }
  const left=q.pieces?'':q.paragraphs?`<section class="panel emc-text"><article lang="en">${q.paragraphs.map((s,j)=>j?`<p>${esc(s)}</p>`:`<h3>${esc(s)}</h3>`).join('')}</article></section>`:source(r);
  view.innerHTML=`<div class="ep es-root es-study">
   <div class="heading es-head"><a class="inline" href="${path(mode)}">← ${label}目录</a>
    <b>${e.name} · ${i+1} / ${n}</b>
    <select id="es-jump" aria-label="跳转题目">${list.map((x,j)=>{
     const d=read(key(mode,v,j));
     return `<option value="${j}" ${j===i?'selected':''}>${graded(d)?d.grade?'✓ ':'↺ ':''}${labelOf(x)}</option>`;
    }).join('')}</select>
   </div>
   ${meter(i+1,n)}
   <div class="emc-split ${q.pieces?'es-full':''}">${left}
    <section class="panel emc-work">
     <div class="heading"><h2>${labelOf(q)}</h2>${pdfLink(e,q.page,'原题')}</div>
     <div id="es-body">${r.open?openAnswer(r):objective(r)}</div>
     <div class="ep-end">
      ${i?`<a class="btn" href="${path(mode,v,i-1)}">上一题</a>`:''}
      <span class="grow"></span><a class="btn" data-es-next href="${i<n-1?path(mode,v,i+1):path(mode)}">${i<n-1?'下一题':'返回目录'} ${icon('arrow',16)}</a>
     </div>
     <small class="ep-note" id="es-save" role="status">${memory.has(r.k)?'本机保存失败。':'进度'+(r.open?'和作答':'')+'自动保存在本机。'}</small>
    </section>
   </div>
  </div>`;
  if(r.open){
   const field=$(q.paragraphs?'#es-essay':'#spoken');
   field.value=typeof data.text==='string'?data.text:'';
   if(!q.paragraphs){
    if(field.value)Coach.edited();
    restoreRecording(r);
   }
  }
  updateGrade();
  for(const el of $$('.es-source audio,.es-source video')){
   el.addEventListener('error',()=>el.nextElementSibling.hidden=false);
   el.addEventListener('play',()=>{
    if(recording){el.pause();toast('请先结束录音');return}
    pauseOthers(el);
   });
  }
 }
 function tiles(r){
  const {q,order,checked,issue}=r;
  const frame=q.template.map((s,i)=>{
   if(i===order.length)return esc(s);
   const filled=order[i]!=null;
   return esc(s)+` <button class="es-slot${filled?' es-used':''}" data-es="remove:${i}" ${checked||!filled?'disabled':''} aria-label="空位 ${i+1}${filled?' '+esc(q.pieces[order[i]]):''}">${filled?esc(q.pieces[order[i]]):i+1}</button> `;
  }).join('');
  return `<h3 lang="en">${esc(q.question)}</h3>
   <small>按顺序选择词块，点击已填词块可移除。部分题有多余词块。</small>
   ${issue?`<p class="es-caution">原卷提示 · ${issue}可直接查看参考答案并自评，不自动判错。</p>`:''}
   <div class="es-frame" lang="en">${frame}</div>
   ${checked?'':`<div class="es-tiles" lang="en">${q.pieces.map((s,j)=>`<button class="btn" data-es="add:${j}" ${order.includes(j)?'disabled':''}>${esc(s)}</button>`).join('')}</div>`}`;
 }
 const rate=()=>`<div class="es-grade flex"><span>自评</span>
  <button class="btn" data-es="pass">已掌握</button><button class="btn" data-es="retry">再练一次</button></div>`;
 function updateGrade(){
  const r=current;
  if(!r)return;
  for(const btn of $$('.es-grade button'))btn.setAttribute('aria-pressed',String(r.data.grade===(btn.dataset.es==='pass')));
  const sel=$('#es-jump');
  if(sel)sel.options[r.i].textContent=(graded(r.data)?r.data.grade?'✓ ':'↺ ':'')+labelOf(r.q);
 }
 function objective(r){
  const {q,checked,choice,e,issue,data}=r;
  const feedback=issue?'对照答案自评':data.grade?q.mod?'回答正确':'与参考答案一致':q.mod?'你选了 '+choice+'，正确答案为 '+q.correct:'与参考答案不同';
  const opts=q.opts?.map((s,j)=>{
   const letter='ABCD'[j],chosen=choice===letter;
   const cls=checked?letter===q.correct?'right':chosen?'wrong':'':chosen?'chosen':'';
   return `<button class="emc-opt ${cls}" data-es="pick:${letter}" aria-pressed="${chosen}" ${checked?'disabled':''}><b>${letter}</b><span>${esc(s)}</span></button>`;
  }).join('');
  return (q.mod?`<h3 lang="en">${esc(q.question)}</h3><div class="emc-options" lang="en">${opts}</div>`:tiles(r))+
   (checked?`<div role="status" class="emc-feedback ${issue?'':data.grade?'ok':'miss'}"><strong>${feedback}</strong>${pdfLink(e,q.keyPage,'答案')}</div>
    ${q.mod?transcriptBox(q):`<p lang="en">${esc(q.answer)}</p>`}
    ${issue?rate():''}<button class="inline" data-es="redo">重新作答</button>`:
    `<div class="ep-end">${q.mod?'<small>A–D 选答 · 回车提交，再按一次继续</small>':'<button class="inline" data-es="reset">清空词块</button>'}
      <button class="btn primary" data-es="check">${issue?'查看参考答案':'提交答案'}</button></div>`);
 }
 function edit(r,action,arg){
  if(r.checked&&action!=='redo')return;
  const {q,order}=r;
  if(action==='pick')r.choice=arg;
  if(action==='add'){
   const empty=order.indexOf(null);
   if(empty<0)return toast('位置已填满，点选词块即可移除');
   order[empty]=Number(arg);
  }
  if(action==='remove')order[Number(arg)]=null;
  if(action==='reset'||action==='redo'){
   r.choice=null;
   order?.fill(null);
   r.checked=false;
  }
  if(action==='check'){
   if(q.mod&&!r.choice)return toast('请先选择答案');
   if(order&&!r.issue&&order.includes(null))return toast('还有未填的空位');
   r.checked=true;
   const answer=q.template?.map((s,j)=>s+' '+(q.pieces[order[j]]||'')).join(' ');
   const grade=r.issue?null:q.mod?r.choice===q.correct:r.norm(answer)===r.norm(q.answer);
   store(r,{choice:r.choice,order,grade,redo:false,review:!!r.issue});
  }else store(r,{choice:r.choice,order,redo:true,review:false});
  $('#es-body').innerHTML=objective(r);
  updateGrade();
 }
 function openAnswer(r){
  const answer=r.q.paragraphs?`<label class="heading" for="es-essay">我的作文 <small id="es-words">${countWords(r.data.text||'')} 词</small></label>
    <textarea id="es-essay" lang="en" rows="12" spellcheck="false" placeholder="Write your response here…"></textarea>`:
    `<div class="es-voice">
      <button class="btn primary record" data-es="mic" disabled>${icon('mic',16)} 开始录音</button>
      <small id="es-time" role="status">允许使用麦克风即可录音</small>
      <div id="es-playback"></div>
    </div>`;
  return answer+rate()+Coach.panel(item);
 }
 // A separate local store keeps just the latest recording per official prompt.
 function recordings(){
  if(!recordDB)recordDB=new Promise((resolve,reject)=>{
   const req=indexedDB.open(prefix,1);
   req.onupgradeneeded=()=>req.result.createObjectStore('voice');
   req.onsuccess=()=>resolve(req.result);
   req.onerror=req.onblocked=()=>reject(Error('Local storage unavailable'));
  });
  return recordDB;
 }
 async function voiceData(k,blob){
  const database=await recordings();
  return new Promise((resolve,reject)=>{
   const tx=database.transaction('voice',blob?'readwrite':'readonly');
   const bucket=tx.objectStore('voice');
   const req=blob?bucket.put(blob,k):bucket.get(k);
   tx.oncomplete=()=>resolve(req.result);
   tx.onabort=tx.onerror=()=>reject(Error('Local storage unavailable'));
  });
 }
 function playback(r,blob){
  if(r!==current)return;
  if(r.lastURL)URL.revokeObjectURL(r.lastURL);
  const url=r.lastURL=URL.createObjectURL(blob);
  const ext=blob.type.includes('mp4')?'m4a':blob.type.includes('ogg')?'ogg':'webm';
  $('#es-playback').innerHTML=`<audio controls aria-label="我的录音" src="${url}"></audio>
   <a class="inline" download="FluentLab-${r.v+1}-${r.q.track}.${ext}" href="${url}">保存录音</a> <small>重录会替换本题录音和转写</small>`;
  $('#es-playback audio').onplay=e=>pauseOthers(e.target);
  Coach.recorded(blob);
  $('#spoken').value=r.data.text||'';
  if(r.data.text)Coach.edited();
 }
 async function restoreRecording(r){
  try{
   const blob=await voiceData(r.k);
   if(blob instanceof Blob)playback(r,blob);
  }catch{
   if(current===r)$('#es-time').textContent='无法读取本机录音。录完请及时下载。';
  }finally{
   if(current===r)$('[data-es="mic"]').disabled=false;
  }
 }
 function pauseOthers(active){
  for(const el of $$('.es-study audio,.es-study video'))if(el!==active)el.pause();
 }
 function stopRecording(job){
  clearInterval(job.timer);
  if(job.mic?.state==='recording')job.mic.stop();
  job.stream?.getTracks().forEach(t=>t.stop());
  if(recording===job)recording=null;
 }
 async function toggleMic(r){
  const btn=$('[data-es="mic"]'),note=$('#es-time');
  if(recording){
   btn.disabled=true;
   stopRecording(recording);
   return;
  }
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
   note.textContent='此浏览器不支持录音，可在下方直接输入回答。';return;
  }
  const job=recording={};
  btn.disabled=true;pauseOthers();Coach.edited();
  note.textContent='正在请求麦克风权限…';
  try{
   job.stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(current!==r||recording!==job){stopRecording(job);return}
   const mic=job.mic=new MediaRecorder(job.stream),chunks=[];
   mic.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   mic.onstop=async()=>{
    stopRecording(job);
    const blob=new Blob(chunks,{type:mic.mimeType||chunks[0]?.type||'audio/webm'});
    if(blob.size){
     store(r,{text:'',grade:null});
     if(current===r){playback(r,blob);updateGrade()}
     let saved=true;
     try{await voiceData(r.k,blob)}catch{saved=false}
     note.textContent=saved?'已保存在本机':'本机保存失败，请下载录音。';
    }else note.textContent='未收到声音，请重试。';
    btn.disabled=false;btn.innerHTML=icon('mic',16)+' 开始录音';
   };
   mic.start();
   btn.disabled=false;btn.textContent='结束录音';
   let sec=0;
   const tick=()=>note.textContent='正在录音 · '+sec+' / 120 秒';
   tick();job.timer=setInterval(()=>{sec++;tick();if(sec>=120)stopRecording(job)},1000);
  }catch{
   stopRecording(job);
   btn.disabled=false;
   note.textContent='无法使用麦克风。请检查权限，或在下方输入回答。';
  }
 }
 function leave(){
  if(!current)return;
  const r=current;
  current=null;
  if(recording)stopRecording(recording);
  pauseOthers();
  for(const el of $$('.es-study audio,.es-study video')){
   el.removeAttribute('src');
   el.load();
  }
  if(r.lastURL)URL.revokeObjectURL(r.lastURL);
  for(const url of r.urls)URL.revokeObjectURL(url);
 }
 document.addEventListener('change',e=>{
  if(current&&e.target.id==='es-jump')location.hash=path(current.mode,current.v,Number(e.target.value));
 });
 document.addEventListener('input',e=>{
  if(!current||!e.target.matches('#es-essay,#spoken'))return;
  if(e.target.id==='es-essay')Coach.edited();
  saveText(e.target.value);
 });
 document.addEventListener('click',e=>{
  const el=e.target.closest('[data-es]'),r=current;
  if(!el||el.disabled||!r)return;
  const [action,arg]=el.dataset.es.split(':');
  if(action==='mic')return toggleMic(r);
  if(action==='pass'||action==='retry'){
   if(recording)return toast('请先结束录音');
   if(r.open&&!r.data.text?.trim()&&!r.lastURL)return toast('请先录音或填写作答');
   store(r,{grade:action==='pass'});
   updateGrade();return;
  }
  edit(r,action,arg);
 });
 document.addEventListener('keydown',e=>{
  const r=current;
  if(!r||r.open||e.defaultPrevented||dialog.open||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  if(e.target.closest('input,textarea,select,summary'))return;
  if(e.key==='Enter'){
   if(e.target.closest('a,button:not(.emc-opt),audio,video'))return;
   e.preventDefault();
   if(r.checked)$('[data-es-next]').click();
   else edit(r,'check');
  }else if(r.q.mod&&!r.checked&&/^[a-d]$/i.test(e.key)){
   e.preventDefault();edit(r,'pick',e.key.toUpperCase());
   $('.es-study .chosen')?.focus({preventScroll:true});
  }
 });
 return {page,has,nav,leave,saveText,isRecording:()=>!!recording};
})();
