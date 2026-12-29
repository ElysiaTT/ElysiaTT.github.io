'use strict';
// No cloud API credential ever reaches the web page. The pairing ID expires on helper exit.
const Coach=(()=>{
 const local='http://127.0.0.1:18768';
 const here=location.origin===local;
 const pairing='fluentlab-helper';
 let auth='',audioBlob=null,job=null;
 const voice=()=>item?.t===7||item?.t===8;
 const btn=(act,label,cls='btn')=>`<button type="button" class="${cls}" data-coach="${act}">${label}</button>`;
 const spark=()=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10 2C9 9 7 11 1 12c6 1 8 3 9 10 1-7 3-9 9-10-6-1-8-3-9-10Zm9-2c-.6 3-1 4-4 4.5C18 5 18.4 6 19 9c.6-3 1-4 4-4.5C20 4 19.6 3 19 0Z"/></svg>`;
 function init(){
  const match=location.hash.match(/^#coach=([\w-]{43})$/);
  if(match)history.replaceState(null,'',location.pathname+'#home');
  auth=here?'local':match?.[1]||'';
  try{
   if(match)sessionStorage.setItem(pairing,auth);
   else if(!here)auth=sessionStorage.getItem(pairing)||'';
  }catch{}
  if(auth)check(!!match);
 }
 function connected(status){
  const el=$('.ai-entry');
  el.classList.toggle('online',!!status?.ready);
  el.title=status?.ready?'本机助手已连接，已配置百炼 Key':'AI 批改设置';
 }
 async function request(path,data,signal){
  if(!auth)throw Error('请先双击 Start-FluentLab.cmd，在助手打开的页面中练习。');
  const isAudio=data instanceof ArrayBuffer;
  let response;
  try{
   response=await fetch(local+'/api/'+path,{
    method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',
    headers:{'X-FluentLab':auth,'Content-Type':isAudio?'application/octet-stream':'application/json'},
    body:isAudio?data:JSON.stringify(data||{}),signal
   });
  }catch(err){
   if(signal.aborted)throw err;
   connected(null);
   throw Error('暂时连不上本机助手。请确认启动窗口仍开着，并允许此页访问本地网络。');
  }
  const result=await response.json().catch(()=>({error:'助手响应异常，请重新启动。'}));
  if(!response.ok||result.error){
   if(response.status===403&&result.error?.includes('本机助手'))connected(null);
   throw Error(result.error||'请求没有成功，请稍后再试。');
  }
  return result;
 }
 async function check(notify=false){
  const box=$('#connection-info');
  if(box)box.textContent='正在检查本机助手…';
  const control=new AbortController();
  const timeout=setTimeout(()=>control.abort(),12000);
  try{
   const status=await request('status',null,control.signal);
   connected(status);
   const note=status.ready?'本机已连接，已读取百炼 Key。':status.details;
   if(box)box.textContent=note+(status.offline?' 英语离线转写可用。':'');
   if(notify)toast(note);
  }catch(e){
   connected(null);
   const note=control.signal.aborted?'连接超时，请检查本地网络权限。':e.message;
   if(box)box.textContent=note;
   if(notify)toast(note);
  }finally{clearTimeout(timeout)}
 }
 function settings(){
  if(dialog.open)dialog.close();
  dialog.innerHTML=`<div class="heading"><h2>${spark()} AI 批改设置</h2>${action('close',icon('close'),'circle')}</div>
  <div id="connection-info" class="coach-info" role="status">当前标签页未连接本机助手。</div>
  <p class="muted">电脑端使用阿里云百炼北京地域。密钥只由本机助手读取，网页无需填写。</p>
  <ol class="instructions"><li>在 Windows 用户环境变量中设置 <code>DASHSCOPE_API_KEY</code>。</li>
  <li>双击本机项目 <code>toefl</code> 文件夹里的 <code>Start-FluentLab.cmd</code>，保持窗口开启。</li>
  <li>在新打开的页面允许访问本地网络。浏览器限制连接时，可用本地版。两端默认分开保存，可在「学习记录」中设置同步。</li></ol>
  <p class="muted">选择离线转写时，录音只在这台电脑上处理。选择 Paraformer 转写会将本题录音发给百炼。AI 批改会发送题目和作答文字给 Qwen Plus。百炼调用可能计费。</p>
  <div class="coach-links">${ext(local+'/open','打开配对页')}${ext(local+'/toefl/','本地版')}${ext('https://github.com/ElysiaTT/ElysiaTT.github.io/blob/main/toefl/AI.md','接入说明')}</div>
  ${btn('check','检查本机连接 · 不调用模型','btn primary')}`;
  dialog.showModal();
  if(auth)check();
 }
 function panel(q){
  const speak=q.t===7||q.t===8;
  return `<section class="coach"><div class="heading">
  <div class="coach-title">${spark()} ${speak?'口语纠错':'写作批改'}</div>
  ${action('connection','连接设置 '+icon('gear',15),'inline')}</div>
  ${speak?`<div class="flex coach-tools"><select id="engine" aria-label="语音转写方式">
   <option value="offline">离线转写 · 本机</option><option value="transcribe">Paraformer · 百炼</option>
  </select>${btn('asr','转写录音','btn asr')}</div>
  <small id="send-note">离线转写在本机处理。${q.kind==='official'?'本题录音仅保存在本机。':'模考录音备份由同步设置控制。'}也可直接填写口述内容。</small>
  <label class="speech-label" for="spoken">我的回答 <small id="asr-result">可手动修正转写</small></label>
  <textarea id="spoken" rows="3" maxlength="8000" spellcheck="false" placeholder="Type or transcribe your answer here…"></textarea>
  <div id="comparison"></div>`:''}
  <div class="coach-submit">${btn('review',spark()+(speak?'分析口语':'批改作文'),'btn primary ai-button')}
  <small>发送题目与${speak?'回答文字':'作文'}至百炼 Qwen Plus，可能产生费用</small></div>
  <div class="coach-status" role="status"></div><div id="report"></div></section>`;
 }
 // Convert any MediaRecorder container to 16 kHz mono signed PCM before sending.
 async function pcm(blob){
  const AC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!AC)throw Error('浏览器不支持录音转换，可用电脑上的 Edge 或 Chrome。');
  let sample;
  try{
   const decoder=new AC(1,1,16000);
   sample=await decoder.decodeAudioData(await blob.arrayBuffer());
  }catch{throw Error('无法读取这段录音，请重录或手动输入。')}
  if(sample.duration<.1||sample.duration>122)throw Error('请录制 0.1 至 120 秒的英语作答。');
  const mix=new AC(1,Math.ceil(sample.duration*16000),16000);
  const source=mix.createBufferSource();source.buffer=sample;source.connect(mix.destination);
  source.start();
  const values=(await mix.startRendering()).getChannelData(0);
  const data=new DataView(new ArrayBuffer(values.length*2));
  let peak=0;
  for(let i=0;i<values.length;i++){
   const v=Math.min(1,Math.max(-1,values[i]));
   peak=Math.max(peak,Math.abs(v));
   data.setInt16(i*2,Math.round(v*32767),true);
  }
  if(peak<.001)throw Error('录音近乎无声，请检查麦克风后重录。');
  return data.buffer;
 }
 const tokens=text=>text.replace(/’/g,"'").match(/[A-Za-z0-9]+(?:'[A-Za-z]+)*/g)||[];
 function align(ref,spoken){
  const a=tokens(ref),b=tokens(spoken);
  if(!a.length||!b.length||b.length>180)return [];
  const same=(i,j)=>a[i].toLowerCase()===b[j].toLowerCase();
  const m=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i+j));
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
   m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(same(i-1,j-1)?0:1));
  }
  let i=a.length,j=b.length;
  const parts=[];
  while(i||j){
   if(i&&j&&same(i-1,j-1)){parts.push(['same',a[--i]]);j--}
   else if(i&&j&&m[i][j]===m[i-1][j-1]+1)parts.push(['replace',a[--i],b[--j]]);
   else if(i&&m[i][j]===m[i-1][j]+1)parts.push(['missing',a[--i]]);
   else parts.push(['extra',b[--j]]);
  }
  return parts.reverse();
 }
 function compare(){
  const target=$('#comparison');
  if(!target||item?.t!==7)return;
  if(item.kind==='official'&&!$('#spoken').value.trim()){target.replaceChildren();return}
  const parts=align(transcript(item),$('#spoken').value);
  const total=parts.filter(x=>x[0]!=='extra').length;
  const right=parts.filter(x=>x[0]==='same').length;
  target.innerHTML=parts.length?`<div class="match"><strong>逐词对照 · 匹配 ${right} / ${total} 词</strong>
   <p class="english">${parts.map(([k,x,y])=>{
    const word=esc(x);
    if(k==='same')return word;
    if(k==='extra')return `<del>${word}</del>`;
    if(k==='missing')return `<ins>${word}</ins>`;
    return `<span><del>${esc(y)}</del> → <ins>${word}</ins></span>`;
   }).join(' ')}</p><small>删除线表示多出或不同的词，绿色下划线表示原句用词。请回听核实转写。</small></div>`:'';
 }
 function present(data){
  const corrections=data.corrections.map(({before,after,reason})=>`<li><div class="changes"><del>${esc(before)}</del> ${icon('arrow',17)} <ins>${esc(after||'删去')}</ins></div><p>${esc(reason)}</p></li>`).join('');
  $('#report').innerHTML=`<article class="coach-result">
   <h3>反馈要点</h3><p>${esc(data.summary)}</p>
   ${corrections?`<h3>逐处修改</h3><ol>${corrections}</ol>`:''}
   <div class="heading"><h3>${item.t===7?'原句':'修改参考'}</h3>${btn('copy','复制英文','inline')}</div>
   <div id="rewrite" class="english">${esc(data.rewrite)}</div>
   <h3>下次练习</h3><p>${esc(data.next)}</p>
   <small>AI 反馈供练习参考，请核对事实和原意。${voice()?'仅根据文字分析，不评估发音或语调。':''}</small>
  </article>`;
 }

 function note(text='',error=false){
  const el=$('.coach-status');
  if(!el)return;
  el.classList.toggle('red',error);el.textContent=text;
 }
 function busy(on){
  $$('.coach .ai-button,.asr,#engine,.record').forEach(b=>b.disabled=on);
  if($('#spoken'))$('#spoken').readOnly=on;
 }
 function cancel(){
  if(job){job.abort();job=null;busy(false)}
  note();
 }
 function edited(){
  cancel();
  if($('#report'))$('#report').replaceChildren();
  compare();
 }
 function recorded(blob){
  audioBlob=blob;
  if($('#spoken')){
   $('#spoken').value='';
   if(item?.kind==='shadow')Train.saveSpoken('');
   $('#asr-result').textContent='可手动修正转写';
   edited();
  }
 }
 function reset(){cancel();audioBlob=null}
 async function runAI(asr){
  if(job||!item||!self(item))return;
  if(recorder?.state==='recording'||EtsSkills.isRecording())return note('请先停止录音。',true);
  if(asr&&!audioBlob)return note('请先在上方录一段英语，再转写。',true);
  const spoken=voice();
  const answer=spoken?$('#spoken').value.trim():item.kind==='official'?$('#es-essay').value.trim():ans.essay.trim();
  if(!asr&&!countWords(answer))return note(spoken?'请先转写录音，或手动输入你的英文回答。':'请先写下你的英文作答。',true);
  if(!asr&&answer.length>8000)return note('单次最多批改 8000 个字符。',true);
  if(!auth){settings();return}
  const q=item;
  const path=asr?$('#engine').value:'feedback';
  const ctl=new AbortController();
  job=ctl;busy(true);
  let timedOut=false;
  const timeout=setTimeout(()=>{timedOut=true;ctl.abort()},112000);
  note(asr?(path==='offline'?'正在本机识别英文…':'Paraformer 正在转写本题录音…'):'千问正在核对题目与作答…');
  $('.coach-status').insertAdjacentHTML('beforeend',btn('cancel','停止等待','inline'));
  try{
   let payload;
   if(asr)payload=await pcm(audioBlob);
   else {
    const task={7:'repeat',8:'interview',10:'email',11:'discussion'}[q.t];
    const prompt=spoken?(q.t===8&&q.intro?q.intro+'\n':'')+transcript(q):q.txt;
    payload={task,prompt,answer};
   }
   if(job!==ctl)return;
   const data=await request(path,payload,ctl.signal);
   if(job!==ctl||q!==item)return;
   note();
   if(asr){
    $('#spoken').value=data.text;
    $('#asr-result').textContent=(path==='offline'?'本机 Vosk':'Paraformer')+' · 可编辑';
    $('#report').replaceChildren();compare();
    if(q.kind==='shadow')Train.saveSpoken(data.text);
    if(q.kind==='official')EtsSkills.saveText(data.text);
   }else present(data);
   const target=asr?$('#spoken'):$('#report');
   target.scrollIntoView({block:'nearest',behavior:'smooth'});
  }catch(e){
   if(job===ctl){
    note(timedOut?'请求超时，作答已保留。请稍后再试。':e.message,true);
    if(path==='transcribe'&&e.message.includes('免费额度')){
     $('.coach-status').insertAdjacentHTML('beforeend',btn('switch','使用本机离线转写','inline'));
    }
   }
  }finally{
   clearTimeout(timeout);
   if(job===ctl){job=null;busy(false)}
  }
 }
 document.addEventListener('input',e=>{
  if(e.target.id==='spoken')edited();
 });
 document.addEventListener('change',e=>{
  if(e.target.id!=='engine')return;
  note();
  $('#send-note').textContent=e.target.value==='offline'?'离线转写只在本机处理。也可以直接输入口述内容。':'点转写录音将把这段录音发给百炼 Paraformer，可能计费。';
 });
 document.addEventListener('click',async e=>{
  const el=e.target.closest('button[data-coach]');
  if(!el||el.disabled)return;
  switch(el.dataset.coach){
   case 'review':await runAI(false);break;
   case 'asr':await runAI(true);break;
   case 'switch':
    $('#engine').value='offline';
    $('#engine').dispatchEvent(new Event('change',{bubbles:true}));
    await runAI(true);break;
   case 'check':await check();break;
   case 'cancel':cancel();note('已停止等待。已发送的请求仍可能计费。');break;
   case 'copy':try{await navigator.clipboard.writeText($('#rewrite').textContent);toast('已复制')}catch{toast('请选中参考表达，手动复制')}break;
  }
 });
 async function explain(prompt,answer,node){
  if(!auth){settings();return}
  if(job)return;
  const ctl=job=new AbortController(),limit=setTimeout(()=>ctl.abort(),105000);
  node.textContent='正在分析你的句子结构…';
  try{
   const data=await request('feedback',{task:'syntax',prompt,answer},ctl.signal);
   if(ctl===job)node.innerHTML=`<b>结构讲解</b><p>${esc(data.summary)}</p><p class="english">${esc(data.rewrite)}</p><small>${esc(data.next)}</small>`;
  }catch(e){
   if(ctl===job)node.textContent=ctl.signal.aborted?'已超时，请重试。':e.message;
  }finally{clearTimeout(limit);if(job===ctl)job=null}
 }
 return {init,panel,settings,edited,recorded,reset,align,tokens,explain};
})();
