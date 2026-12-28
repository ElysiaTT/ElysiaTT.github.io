'use strict';
const Train=(()=>{
 const info={
  listen:['听力精听','Dictation','按句循环，边听边写，核对漏词和拼写。',1,['听句选答','校园对话','校园公告','学术讲座']],
  syntax:['长难句拆解','Sentence analysis','找出主句谓语，分层看主干、修饰语和译文。',0,['基础结构','从句与修饰','综合长句']],
  syn:['同义替换','Paraphrase','在完整语境中辨别近义表达和干扰项。',3,['研究方法','校园生活','学术论证','生态环境','因果与逻辑','历史与技术','校园口语','表达辨析']],
  shadow:['口语跟读','Shadowing','跟读并录音，回听对比，逐词检查转写。',2,['短句 · 1–7 词','中句 · 8–12 词','长句 · 13 词以上']]
 };
 // Original IDs must stay stable. Ranges below follow the append order in drill-bank.js.
 const extra={
  syntax:[['限定性定语从句',12],['非限定性定语从句',12],['过去分词结构',12],['现在分词结构',12],['主语从句',12],['同位语与表语',12],['让步与对照',12],['时间与条件',12],['原因与目的',12],['比较与插入语',12]],
  syn:[['长句辨义 · 定语',24],['长句辨义 · 分词',24],['长句辨义 · 名词性从句',24],['长句辨义 · 状语',24],['长句辨义 · 综合',24],['实验与数据',16],['论证与立场',16],['地质与水循环',16],['天文与观测',16],['生境与适应',16],['历史与艺术',16],['校园事务',20],['逻辑与程度',20]]
 };
 const starts={syntax:24,syn:64};
 const groups={};
 for(const [k,sections] of Object.entries(extra)){
  groups[k]=Array.from({length:starts[k]},(_,i)=>Math.floor(i/8));
  for(const [name,n] of sections){
   const g=info[k][4].push(name)-1;
   groups[k].push(...Array(n).fill(g));
  }
 }
 let bank,index,mode,session,q,repeatTimer,playing=false;
 const cache={};
 const title=k=>info[k][0];
 const act=(op,txt,cls='btn')=>`<button type="button" data-drill="${esc(op)}" class="${cls}">${txt}</button>`;
 const row=id=>db.drills?.[id];
 const storage=k=>'fluentlab-drill-v1-'+k;
 const group=d=>info[d.kind][4][d.g];
 const modeKeys=Object.keys(info);
 const unit=k=>k==='syn'?'题':'句';
 const tokens=Coach.tokens;
 const normalized=text=>tokens(text).join(' ').toLowerCase();
 function create(){
  if(bank)return;
  bank={listen:[],shadow:[],syntax:[],syn:[]};
  const seen={listen:new Set(),shadow:new Set()};
  function add(kind,id,g,data){bank[kind].push({id:kind+'-'+id,kind,g,...data})}
  for(const source of all){
   if(source.t<3||source.t>7)continue;
   const shadow=source.t===7,kind=shadow?'shadow':'listen';
   let n=0;
   for(const [script,speaker] of source.audio){
    const parts=shadow?[script]:script.split(/(?<=[.!?])(?<!\b(?:Dr|Mr|Ms|Mrs|Prof|St|e\.g|i\.e)\.)\s+(?=[A-Z"“])/);
    for(const line of parts){
     n++;
     const text=line.trim(),key=normalized(text),len=tokens(text).length;
     if(!key||seen[kind].has(key)||len<2||len>90)continue;
     seen[kind].add(key);
     add(kind,source.id+'-'+n,shadow?(len<8?0:len<=12?1:2):source.t-3,
      {text,len,speaker,src:source.src,t:source.t,audio:[[text,speaker]]});
    }
   }
  }
  DrillBank.syntax.forEach(([parts,translation,note],i)=>{
   const text=parts.map(x=>x[1]).join(' ');
   add('syntax',i,groups.syntax[i],{text,parts,translation,note,extra:i>=starts.syntax,correct:parts.findIndex(p=>p[0]==='谓语')});
  });
  DrillBank.synonyms.forEach(([sentence,answer,b,c,d,cn,note],i)=>{
   const [a,target,z]=sentence.split(/[{}]/);
   add('syn',i,groups.syn[i],{a,target,z,extra:i>=starts.syn,options:[answer,b,c,d],cn,note});
  });
  const sentences=new Map(bank.syntax.map(d=>[d.text,d]));
  for(const d of bank.syn){
   const partner=sentences.get(d.a+d.target+d.z);
   if(partner){partner.other=d.id;d.other=partner.id}
  }
  index=new Map(Object.values(bank).flat().map(d=>[d.id,d]));
 }
 function pool(k,g='all'){
  if(g==='added')return bank[k].filter(d=>d.extra);
  return bank[k].filter(d=>g==='all'||(g==='miss'?row(d.id)?.ok===false:d.g===Number(g)));
 }
 function read(k){
  if(cache[k])return cache[k];
  try{
   const s=JSON.parse(sessionStorage.getItem(storage(k)));
   if(s&&Array.isArray(s.ids)&&s.ids.length&&s.ids.every(id=>index.get(id)?.kind===k)&&Array.isArray(s.turns)&&s.turns.length===s.ids.length&&Number.isInteger(s.i)&&s.i>=0&&s.i<=s.ids.length&&s.turns.every(t=>t&&typeof t.text==='string'&&Array.isArray(t.order)&&t.order.every(Number.isInteger))&&(s.g==='all'||s.g==='miss'||s.g==='added'||(/^\d+$/.test(s.g)&&Number(s.g)<info[k][4].length)))return cache[k]=s;
  }catch{}
  return null;
 }
 function persist(){
  cache[mode]=session;
  try{sessionStorage.setItem(storage(mode),JSON.stringify(session))}catch{}
 }
 const turn=()=>session.turns[session.i];
 function fresh(){return {text:'',pick:null,order:shuffled([0,1,2,3])}}
 function newSet(k,g='all',ids=null){
  const list=pool(k,g);
  if(!ids){
   const sorted=(g==='added'?shuffled(list):list).sort((a,b)=>(row(a.id)?.ts||0)-(row(b.id)?.ts||0));
   ids=sorted.slice(0,k==='syn'?8:5).map(d=>d.id);
  }
  if(!ids.length)return toast('这一组暂时没有待练内容');
  mode=k;
  session={ids,g,i:0,turns:ids.map(fresh)};
  persist();
  const hash='#train/'+k;
  if(location.hash===hash)draw();else location.hash=hash;
 }
 function stats(){
  const rows=Object.entries(db.drills||{});
  if(!rows.length)return '';
  return `<section class="panel block"><div class="heading"><h2>专项训练记录</h2><a class="inline" href="#train">去训练 ${icon('go',15)}</a></div><div class="tr-stats">${modeKeys.map(k=>{
   const items=rows.filter(([id])=>id.startsWith(k+'-'));
   return `<a href="#train/${k}">${title(k)}<b>${items.length} ${unit(k)}</b><small>待重练 ${items.filter(([,r])=>!r.ok).length}</small></a>`
  }).join('')}</div><small>每题只计一次，按最近一次结果更新。专项训练单独统计。</small></section>`;
 }
 function dashboard(){
  const records=[...index.keys()].map(row).filter(Boolean);
  const today=records.filter(v=>dateKey(new Date(v.ts))===dateKey()).length;
  const misses=records.filter(v=>!v.ok).length;
  view.innerHTML=`<div class="tr-home">
   <div class="heading tr-head"><div><h1>专项训练中心</h1><p class="muted">每组 5 句或 8 题，优先练习新内容。</p></div>
   <a href="#stats" class="tr-totals">${icon('bars',19)} 今日已练 <b>${today}</b><i></i>待重练 <b>${misses}</b>${icon('go',15)}</a></div>
   <div class="tr-grid">${modeKeys.map(k=>{
    const [name,en,desc,c,labels]=info[k],total=bank[k].length;
    const n=bank[k].filter(d=>row(d.id)).length,bad=pool(k,'miss').length;
    const saved=read(k),resume=saved&&saved.i<saved.ids.length;
    return `<section class="panel tr-book s${c}">
     <div class="tr-banner"><div><small>${en}</small><h2>${name}</h2></div><img src="${c}.svg" alt=""></div>
     <p>${desc}</p>
     ${extra[k]?act('added:'+k,icon('play',13)+' 只练新增 · '+pool(k,'added').length+' '+unit(k),'inline tr-added'):''}
     <div class="heading"><small>已练 ${n} / ${total} ${unit(k)}</small>${bad?act('miss:'+k,'重练 '+bad+' '+unit(k)+icon('repeat',14),'inline'):'<small>暂无待重练</small>'}</div>${meter(n,total)}
     <div class="tr-start"><select aria-label="${name}材料" data-track="${k}"><option value="all">全部材料</option>${labels.map((l,i)=>`<option value="${i}">${l} · ${pool(k,String(i)).length}</option>`).join('')}</select>
     ${act('new:'+k,(resume?'另开一组':'开始训练')+icon('arrow',17),'btn primary')}</div>
     ${resume?`<a class="tr-continue" href="#train/${k}">${icon('clock',16)} 继续上次 · 第 ${saved.i+1} / ${saved.ids.length} ${unit(k)} ${icon('go',16)}</a>`:''}
    </section>`;
   }).join('')}</div>
   <div class="tr-links"><a href="#vocab">${icon('read')} 单词补全 · 背单词</a><a href="#bank">${icon('grid')} 练习题库</a><a href="#mock">${icon('clock')} 套题模考</a></div>
   <p class="muted tr-note">精听和跟读使用设备英语朗读。提交结果会随学习记录备份，未完成的专项组保留在当前标签页。跟读录音仅供当次回听，切换题目后释放。</p></div>`;
 }
 function page(k){
  create();mode=null;q=null;session=null;
  document.title='专项训练中心 · FluentLab';
  if(!Object.hasOwn(info,k)){dashboard();window.scrollTo(0,0);return}
  mode=k;session=read(k);
  if(!session||session.i===session.ids.length)return newSet(k);
  draw();
 }
 function stop(){
  clearTimeout(repeatTimer);playing=false;
  const audio=$('.tr-box audio');if(audio)audio.pause();
 }
 function endAudio(){
  stop();stopSpeaking();
 }
 function play(pair=false){
  if(!q?.audio||recorder?.state==='recording')return toast('请先停止录音');
  if(pair&&!recUrl)return toast('请先完成一段录音');
  if(!pair&&(playing||utterance))return endAudio();
  endAudio();
  const active=q;
  function once(){
   playing=true;
   listen(()=>{
    playing=false;
    if(active!==q||!$('.tr-box'))return;
    if(pair){
     const a=$('.tr-box audio');a.currentTime=0;
     a.play().catch(()=>toast('请点播放器回听录音'));
    }else if($('#tr-loop')?.checked){
     playing=true;
     $('.listen').innerHTML=icon('stop',17)+' 停止循环';
     repeatTimer=setTimeout(once,1200);
    }
   });
   if(!utterance)playing=false;
  }
  once();
 }
 function player(){
  return `<div class="tr-player"><div class="flex">${act('play',icon('volume',20)+' 播放音频','btn primary listen')}${rateSelect('tr-speed')}
   <label><input id="tr-loop" type="checkbox" ${turn().loop?'checked':''}> 单句循环</label></div>
   <small>${sourceName(q.src)} · 设备朗读 · ${q.len} 词</small></div>`;
 }
 function body(){
  const t=turn();
  if(mode==='listen')return `<h2>听一句，写一句</h2>${player()}
    <label for="tr-text">英文听写</label>
    <textarea id="tr-text" maxlength="1000" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="Type what you hear…" ${t.done?'readonly':''}>${esc(t.text)}</textarea>
    <small>忽略大小写和标点。回车提交，Shift + 回车换行。</small>
    <details id="transcript" ${t.shown||t.done?'open':''}><summary>查看原句</summary><div class="english">${esc(q.text)}</div></details>`;
  if(mode==='shadow')return `<div class="heading"><h2>先听示范，再跟读</h2>${act('mask',t.mask?'显示原句':'隐藏原句','inline')}</div>
   <div class="tr-quote" id="tr-shadow">${t.mask?'听完后，按原句的停顿和节奏复述。':esc(q.text)}</div>${player()}
   <div class="flex tr-record">${action('record',icon('mic')+' 开始录音','btn record')}<span id="recordTime"></span>${act('pair',icon('repeat',16)+' 示范 → 我的录音')}<audio controls hidden></audio></div>
   <div class="tr-coach-tip"><b>发音自查</b>　听两遍，先对比重读和停顿，再检查词尾是否清楚。转写用来找漏词和换词，无法判断音素是否准确。</div>
   <small>跟读录音不存入备份，离开本句前请完成回听。完成后在下方自评。</small>${Coach.panel(q)}`;
  if(mode==='syntax')return `<h2>找出主句的谓语</h2><p class="muted">点击一个意群，注意区分主句和从句中的动词。</p>
   <div class="tr-quote tr-segs">${q.parts.map(([,part],i)=>act('pick:'+i,esc(part),'tr-seg')).join(' ')}</div>
   <small>选择后按回车提交，查看句子主干与逐层翻译。</small>`;
  return `<h2>哪一项最接近标记部分的含义？</h2>
   <small>按 A、B、C、D 选择，回车提交，再按回车继续。</small>
   <div class="tr-quote" lang="en">${esc(q.a)}<mark>${esc(q.target)}</mark>${esc(q.z)}</div>
   <div class="choices">${t.order.map((x,i)=>act('pick:'+i,`<i>${'ABCD'[i]}</i> ${esc(q.options[x])}`,'choice')).join('')}</div>`;
 }
 function draw(){
  stopMedia();item=null;reviewing=false;
  const {i,ids}=session;
  document.title=title(mode)+' · FluentLab';
  window.scrollTo(0,0);
  if(i===ids.length){q=null;return finish()}
  q=index.get(ids[i]);item=q;
  const [,en,,c]=info[mode];
  view.innerHTML=`<div class="tr-box s${c}">
   <div class="heading tr-top"><a class="inline" href="#train">${icon('back',16)} 训练中心</a><b>${title(mode)}</b><small>${i+1} / ${ids.length}</small></div>
   <div class="tr-strip">${ids.map((id,j)=>act('jump:'+j,pad(j+1),'tr-step '+(session.turns[j].done?(session.turns[j].ok?'passed':'missed'):'')+(j===i?' here':''))).join('')}</div>
   <section class="panel"><div class="tr-label">${en}　/　${group(q)}</div>${body()}
    <div id="tr-feedback" aria-live="polite"></div><div id="tr-actions"></div></section>
   </div>`;
  const t=turn();
  if(mode==='shadow'){
   $('#spoken').value=t.text;
   if(t.text)Coach.edited();
   $('#send-note').textContent='离线转写只在本机处理，也可手动填写口述内容。';
  }
  if(t.done)feedback();
  else if(mode==='listen'&&matchMedia('(pointer:fine)').matches)$('#tr-text').focus({preventScroll:true});
  update();
 }
 function update(){
  const t=turn(),last=session.i===session.ids.length-1;
  $$('[data-drill^="pick:"]').forEach((btn,i)=>{
   const right=mode==='syntax'?i===q.correct:t.order[i]===0;
   btn.classList.toggle('chosen',!t.done&&t.pick===i);
   btn.classList.toggle('good',!!t.done&&right);
   btn.classList.toggle('bad',!!t.done&&!right&&t.pick===i);
   btn.setAttribute('aria-pressed',String(t.pick===i));
   btn.disabled=!!t.done;
  });
  const prev=session.i?act('prev',icon('back',15)+' 上一'+unit(mode),'inline'):'<span></span>';
  let buttons;
  if(t.done)buttons=act('redo','重做','btn')+act('next',(last?'查看结果':'下一'+unit(mode))+icon('arrow',16),'btn primary');
  else if(mode==='shadow')buttons=act('weak','待重练')+act('good',icon('check')+' 跟读完成','btn primary');
  else buttons=act('unknown','不会')+act('check','提交 '+icon('check',16),'btn primary');
  $('#tr-actions').innerHTML=`${prev}<div class="flex">${buttons}</div>`;
 }
 function score(text){
  const parts=Coach.align(q.text,text),total=tokens(q.text).length;
  const same=parts.filter(([k])=>k==='same').length;
  return {parts,total,same,ok:same===total&&parts.length===total};
 }
 function feedback(){
  const t=turn();
  let detail='';
  if(mode==='listen'){
   const input=$('#tr-text');input.readOnly=true;input.blur();
   const {parts,total,same}=score(t.text);
   const diff=parts.map(([kind,a,b])=>kind==='same'?esc(a):kind==='extra'?`<del>${esc(a)}</del>`:kind==='missing'?`<ins>${esc(a)}</ins>`:`<del>${esc(b)}</del> → <ins>${esc(a)}</ins>`).join(' ');
   detail=`<p>匹配 ${same} / ${total} 词　漏词 ${parts.length?parts.filter(p=>p[0]==='missing').length:total}　替换 ${parts.filter(p=>p[0]==='replace').length}　多写 ${parts.filter(p=>p[0]==='extra').length}</p>
    <div class="english">${diff||esc(q.text)}</div>
    <small>删除线是多写或不同的词，下划线是原句用词。</small><p class="english tr-original">${esc(q.text)}</p>`;
  }else if(mode==='syntax'){
   const core=q.parts.filter(([role])=>['主语','主语从句','谓语','宾语','表语','表语从句','宾语从句','形式宾语','宾语补足语','真正宾语','主语补足语','介词补足语','介词宾语','介词短语','并列成分'].includes(role));
   detail=`<h3>句子主干</h3><p class="english">${core.map(([k,s])=>k==='谓语'?`<mark>${esc(s)}</mark>`:esc(s.replace(/,$/,''))).join(' ')}</p>
    <p>${esc(q.note)}</p><div class="tr-layers">${q.parts.map(([k,s,cn])=>`<div><b>${k}</b><div><span lang="en">${esc(s)}</span><small>${esc(cn)}</small></div></div>`).join('')}</div>
    <p><b>整句译文</b>　${esc(q.translation)}</p>
    <div class="flex">${act('explain','AI 进一步讲解') }<small>将原句与所选意群发给百炼，可能计费</small></div><div id="tr-ai" role="status"></div>`;
  }else if(mode==='syn'){
   const [hint,translation]=q.note.split(' 译文　');
   detail=`<p class="english"><b>${esc(q.target)}</b> → ${esc(q.options[0])}</p><p>${esc(q.cn)}。${esc(hint)}</p>${translation?`<small>整句译文　${esc(translation)}</small>`:''}`;
  }else{
   detail=`<p>${t.ok?'已记录本次跟读。':'已加入本专项的重练列表。'}${t.text?' 可继续对照转写和示范。':''}</p>`;
  }
  $('#tr-feedback').innerHTML=`<div class="tr-result ${t.ok?'':'tr-miss'}"><h3>${t.ok?(mode==='shadow'?'跟读完成':'回答正确'):'待重练'}</h3>${detail}</div>`;
 }
 function submit(cmd){
  const t=turn();
  if(t.done)return;
  let ok=false;
  if(mode==='shadow'){
   if(recorder?.state==='recording')return toast('请先停止录音');
   t.text=$('#spoken').value.trim();
   if(cmd==='good'&&!recUrl&&!t.text)return toast('请录音或填写口述内容后再完成跟读');
   ok=cmd==='good';
  }else if(cmd!=='unknown'){
   if(mode==='listen'){
    if(!tokens(t.text).length)return toast('请先输入听到的内容，或选择「不会」');
    if(tokens(t.text).length>180)return toast('单句最多核对 180 词');
    ok=score(t.text).ok;
   }else{
    if(t.pick===null)return toast('请先选择答案');
    ok=mode==='syntax'?t.pick===q.correct:t.order[t.pick]===0;
   }
  }
  endAudio();
  t.done=true;t.ok=ok;
  (db.drills??={})[q.id]={ts:Date.now(),ok};
  persist();save();
  $('.tr-step.here').classList.add(ok?'passed':'missed');
  feedback();update();
  $('#tr-feedback').scrollIntoView({block:'nearest'});
 }
 function pairedSet(){
  if(!['syn','syntax'].includes(mode))return null;
  const kind=mode==='syn'?'syntax':'syn',old=read(kind);
  if(old&&old.i<old.ids.length)return null;
  const ids=session.ids.map(id=>index.get(id).other).filter(Boolean);
  return ids.length?{kind,ids}:null;
 }
 function finish(){
  const {ids,turns}=session,n=turns.filter(t=>t.ok).length;
  const retry=turns.filter(t=>t.done&&!t.ok).length,left=turns.filter(t=>!t.done).length;
  const pair=pairedSet();
  view.innerHTML=`<section class="tr-box panel tr-end"><a class="inline" href="#train">${icon('back',17)} 训练中心</a>
   <h1>${title(mode)} · 本组结果</h1>
   <p>${mode==='shadow'?'跟读完成':'答对'} ${n}　待重练 ${retry}　未答 ${left}</p>
   <div class="flex">${retry?act('retry','重练本组错题','btn primary'):''}${left?act('pending','继续未答','btn primary'):''}${act('more','再练一组')}${pair?act('pairSet','同句换练 · '+title(pair.kind)+' '+pair.ids.length+unit(pair.kind)):''}</div>
   <div class="tr-log">${ids.map((id,i)=>{
    const d=index.get(id);
    return act('jump:'+i,`<span>${pad(i+1)}</span><span lang="en">${esc(d.text||d.target)}</span><small>${!turns[i].done?'未答':turns[i].ok?'已完成':'待重练'}</small>`,'tr-line');
   }).join('')}</div></section>`;
 }
 function jump(i){
  if(i<0||i>session.ids.length)return;
  if(recorder?.state==='recording')return toast('请先停止录音');
  if(mode==='shadow'&&$('#spoken'))turn().text=$('#spoken').value;
  session.i=i;persist();draw();
 }
 function pick(i){
  if(turn().done)return;
  turn().pick=i;persist();update();
 }
 document.addEventListener('click',e=>{
  if(e.target.closest('.tr-box .record'))endAudio();
  const button=e.target.closest('button[data-drill]');
  if(!button||button.disabled)return;
  const [cmd,k]=button.dataset.drill.split(':');
  switch(cmd){
   case 'new':return newSet(k,$('[data-track="'+k+'"]').value);
   case 'added':return newSet(k,'added');
   case 'pairSet':{
    const p=pairedSet();
    if(p)newSet(p.kind,'added',p.ids);
    return;
   }
   case 'miss':return newSet(k,'miss');
   case 'more':return newSet(mode,session.g==='miss'?'all':session.g);
   case 'retry':case 'pending':return newSet(mode,'miss',session.ids.filter((_,i)=>cmd==='retry'?session.turns[i].done&&!session.turns[i].ok:!session.turns[i].done));
   case 'redo':session.turns[session.i]=fresh();persist();return draw();
   case 'pick':return pick(Number(k));
   case 'jump':return jump(Number(k));
   case 'prev':return jump(session.i-1);
   case 'next':return jump(session.i+1);
   case 'check':case 'unknown':case 'weak':case 'good':return submit(cmd);
   case 'play':return play();
   case 'pair':return play(true);
   case 'mask':{
    const t=turn();t.mask=!t.mask;persist();
    $('#tr-shadow').textContent=t.mask?'听完后，按原句的停顿和节奏复述。':q.text;
    button.textContent=t.mask?'显示原句':'隐藏原句';break;
   }
   case 'explain':return Coach.explain(q.text,q.parts[turn().pick]?.[1]||'未选出谓语',$('#tr-ai'));
  }
 });
 document.addEventListener('input',e=>{
  if(!e.target.closest('.tr-box'))return;
  if(['spoken','tr-text'].includes(e.target.id)){turn().text=e.target.value;persist()}
 });
 document.addEventListener('change',e=>{
  if(e.target.id==='tr-speed'){endAudio();db.rate=Number(e.target.value);save()}
  if(e.target.id==='tr-loop'){
   turn().loop=e.target.checked;persist();
   if(!turn().loop)endAudio();
  }
 });
 document.addEventListener('play',e=>{if(e.target.matches('.tr-box audio')){clearTimeout(repeatTimer);playing=false;stopSpeaking()}},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&$('.tr-box'))endAudio()});
 document.addEventListener('keydown',e=>{
  if(!q||!$('.tr-box')||dialog.open||e.isComposing||e.keyCode===229||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented)return;
  const t=turn(),key=e.key.toUpperCase();
  if(!e.target.matches('textarea,input,select')){
   if(q.audio&&key==='P'){e.preventDefault();if(!e.repeat)play();return}
   if(!t.done&&mode==='syn'&&/^[A-D]$/.test(key)){e.preventDefault();if(!e.repeat)pick('ABCD'.indexOf(key));return}
  }
  if(key!=='ENTER'||mode==='shadow'||e.shiftKey||e.target!==document.body&&!e.target.matches('#tr-text,[data-drill^="pick:"],[data-drill="next"],[data-drill="check"]'))return;
  e.preventDefault();
  if(!e.repeat)t.done?jump(session.i+1):submit('check');
 });
 function saveSpoken(text){
  if(q?.kind==='shadow'){turn().text=text;persist()}
 }
 return {page,stop,stats,saveSpoken};
})();