'use strict';
// A separate card session shares stars, exclusions and review dates with spelling.
function createNotebook({load,get,record,star,excluded,due,mastered,mistake,label,speak,markWord,setExcluded}){
 const sessionKey='fluentlab-cards-v1',prefKey='fluentlab-card-settings-v1';
 const decks={mine:'我的单词本',miss:'错词本',short:'短词辨析',core:'填空原题词',academic:'学术词',general:'通用高频词'};
 const modes={quiz:'看词选义',flip:'翻卡自测',picture:'图片联想',listen:'听音辨词',spell:'拼写闯关'};
 const valid=w=>typeof w==='string'&&/^[a-z]{2,40}$/.test(w);
 const note=w=>Object.hasOwn(db.wordNotes||{},w)?db.wordNotes[w]:null;
 const entry=w=>get(w)||note(w)||ShortWords.get(w);
 const definition=w=>deck==='short'?ShortWords.get(w):entry(w);
 let scope='all';
 const button=(op,html,cls='btn',attrs='')=>`<button type="button" class="${cls}" data-nb="${op}" ${attrs}>${html}</button>`;
 const sound=w=>button('sound:'+w,icon('volume',20),'circle','aria-label="播放单词发音"');
 const bookmark=w=>button('star:'+w,icon('star',21),'circle v-fav',`title="${star(w)?'移出单词本':'加入单词本'}" aria-label="${star(w)?'移出单词本':'加入单词本'}" aria-pressed="${star(w)}"`);
 const tabs=active=>`<div class="nb-top heading"><div class="nb-tabs"><a href="#vocab/book" ${active===true?'aria-current="page"':''}>单词本</a><a href="#vocab" ${active?'':'aria-current="page"'}>单词补全</a><a href="#vocab/ets" ${active==='ets'?'aria-current="page"':''}>ETS 练习</a></div><a class="inline" href="#sync">同步与备份 ${icon('go',15)}</a></div>`;
 let deck='mine',mode='quiz',goal=10,query='',filter='all',offset=0,round;
 try{
  const cfg=JSON.parse(localStorage.getItem(prefKey));
  if(cfg&&Object.hasOwn(ShortWords.scopes,cfg.scope))scope=cfg.scope;
  if(cfg&&Object.hasOwn(decks,cfg.deck)&&Object.hasOwn(modes,cfg.mode)&&[5,10,20,30,50].includes(cfg.goal))({deck,mode,goal}=cfg);
 }catch{}
 function preferences(){
  try{localStorage.setItem(prefKey,JSON.stringify({deck,mode,goal,scope}))}catch{}
 }
 function persist(){
  try{sessionStorage.setItem(sessionKey,JSON.stringify(round))}catch{}
 }
 function setStar(w,on){
  const rows=db.wordStars??={};
  rows[w]={on,ts:Math.max(Date.now(),(rows[w]?.ts||0)+1)};
  save();
 }
 const allKnown=()=>[...new Set([...WordData.rows.map(r=>r[0]),...ShortWords.words,...Object.keys(db.wordNotes||{}).filter(valid)])];
 function pool(k=deck){
  if(k==='short')return ShortWords.pool(scope);
  if(k==='mine')return Object.keys(db.wordStars||{}).filter(w=>valid(w)&&star(w)&&entry(w)).sort((a,b)=>db.wordStars[b].ts-db.wordStars[a].ts);
  if(k==='miss')return allKnown().filter(w=>record(w)?.stage===0);
  return WordData[k];
 }
 const today=w=>record(w)&&(record(w).day||dateKey(new Date(record(w).ts)))===dateKey();
 const active=()=>pool().filter(w=>!excluded(w));
 // A correct answer leaves the mistakes list immediately. Count daily practice across books there.
 const todayCount=list=>(deck==='miss'?allKnown():list).filter(today).length;
 function upcoming(){
  const list=active(),remaining=Math.max(0,goal-todayCount(list));
  const reviews=list.filter(due).sort((a,b)=>record(a).due-record(b).due);
  const fresh=list.filter(w=>!record(w));
  if(deck!=='short'&&mode==='picture'&&typeof wordScenes!=='undefined'){
   const pictured=new Set(fresh.filter(w=>WordModes.scene(w)));
   fresh.sort((a,b)=>Number(pictured.has(b))-Number(pictured.has(a)));
  }
  const limit=remaining||goal;
  return [...reviews,...fresh].slice(0,limit);
 }
 function resetList(){query='';filter='all';offset=0}
 function page(sub){
  if(sub==='short'&&deck!=='short'){deck='short';scope='all';resetList();preferences()}
  if(!round){
   try{
    const r=JSON.parse(sessionStorage.getItem(sessionKey));
    const known=w=>valid(w)&&entry(w);
    if(r&&Object.hasOwn(decks,r.deck)&&(r.deck==='short'?r.mode==='short':Object.hasOwn(modes,r.mode))
     &&Array.isArray(r.ids)&&r.ids.every(known)&&Array.isArray(r.done)&&r.done.length<=r.ids.length
     &&(r.deck!=='short'||(Array.isArray(r.examples)&&Object.hasOwn(ShortWords.scopes,r.scope)&&r.ids.every((w,i)=>ShortWords.get(w)?.sentences[r.examples[i]])))
     &&r.done.every((x,i)=>x.w===r.ids[i]&&typeof x.ok==='boolean')
     &&(!r.opts||Array.isArray(r.opts)&&r.opts.every(known))
     &&(!r.result||Number.isSafeInteger(r.result.days)&&typeof r.result.ok==='boolean'))round=r;
   }catch{}
  }
  if(round)pruneRound();
  if(sub==='cards'&&round){
   const nextScope=round.deck==='short'?round.scope:'all';
   if(deck!==round.deck||scope!==nextScope)resetList();
   deck=round.deck;scope=nextScope;
   if(deck!=='short')mode=round.mode;
   preferences();card();
  }
  else dashboard();
 }
 function dashboard(){
  const list=active(),n=todayCount(list),plan=upcoming(),paused=round&&round.ids.length>round.done.length;
  const opts=(obj,current)=>Object.entries(obj).map(([k,v])=>`<option value="${k}" ${current===k?'selected':''}>${v}</option>`).join('');
  view.innerHTML=`<div class="nb">
   ${tabs(true)}
   ${deck==='short'?'':ShortWords.launcher()}
   <div class="nb-main">
    <section class="nb-plan">
     <div class="nb-kicker">${icon('read',18)} ${deck==='short'?'单词补全 · 语境填空':'今日背词'}</div>
     <h1>${decks[deck]}</h1>
     <div class="nb-progress"><span>${deck==='miss'?'今日各书':'今日已练'} <b>${n}</b> / ${goal} 词</span><small>${n>=goal?'目标达成':list.length+' 词在学'}</small></div>
     ${meter(n,goal)}
     <div class="flex">${list.length?button('start',`${deck==='short'?'开始填空':plan.length?(n>=goal?'加练':'开始背词')+' · '+plan.length+' 词':'自由复习'} ${icon('arrow',17)}`,'btn primary'):deck==='short'?button('removed','查看已移除','btn primary'):button('add','＋ 添加单词','btn primary')}
     ${list.some(due)?button('review','到期复习 · '+list.filter(due).length):!list.length&&deck!=='short'?button('try','试背原题词'):''}</div>
     <div class="nb-paper" aria-hidden="true"><span>Aa</span></div>
    </section>
    <section class="panel nb-config">
     <div class="heading"><h2>学习计划</h2><small>先复习，再学新词</small></div>
     <label>选择词书<select id="nb-deck">${opts(decks,deck)}</select></label>
     <label>每天目标<select id="nb-goal">${opts({5:'5 词',10:'10 词',20:'20 词',30:'30 词',50:'50 词'},String(goal))}</select></label>
     ${deck==='short'?`<label>填空范围<select id="sw-scope">${opts(ShortWords.scopes,scope)}</select></label>`:`<label>学习方式<select id="nb-mode">${opts(modes,mode)}</select></label>`}
    </section>
   </div>
   ${paused?`<a class="nb-resume" href="#vocab/cards">${icon('clock',18)} 继续上次 · ${decks[round.deck]} · ${round.done.length+1} / ${round.ids.length} ${icon('go',16)}</a>`:''}
   ${deck==='core'?'<p class="wm-tip">这 163 个词取自站内 24 篇模拟补全练习。点词条旁的缺字样式，回到原句补全。<button type="button" class="inline v-entry" data-v="book:core">练一组原句填空</button></p>':''}
   ${deck==='short'?ShortWords.intro(scope,button):mode==='picture'?'<p class="wm-tip">全部 3,827 个内置词均有联想图。点「换个联想」可以搜索图形、改写提示。</p>':mode==='spell'?'<p class="wm-tip">每 5 词一关，最后一关按剩余词数计算。全对即可通关，拼错可以当场重试。</p>':mode==='listen'?'<p class="wm-tip">听发音选英文单词，按 P 重播。使用设备的英语语音，可切换慢速。</p>':''}
   ${WordDays.strip()}
   <div class="heading block"><h2>词条 <small>${pool().length} 词</small></h2>${button('add','＋ 收词','inline v-entry')}</div>
   <div class="nb-tools"><label class="search">${icon('search',18)}<input type="search" id="nb-search" aria-label="筛选当前词书" placeholder="在当前词书中查找英文或中文" value="${esc(query)}"></label>
   <select id="nb-filter" aria-label="筛选学习状态">${opts({all:'全部在学',due:'到期复习',fresh:'未学',learned:'已掌握',removed:'已移除'},filter)}</select></div>
   <div id="nb-list"></div>
   <p class="muted nb-foot">点星标收进我的单词本。取消星标会保留学习记录。「已会，不再练」会在各词书中跳过该词，可从「已移除」恢复。答对后按 1、3、7、14、30 天复习。</p>
  </div>`;
  renderList();
 }
 function renderList(){
  const term=query.toLowerCase().trim(),keep={all:()=>true,due,fresh:w=>!record(w),learned:mastered};
  const matches=pool().filter(w=>(filter==='removed'?excluded(w):!excluded(w)&&keep[filter](w))&&(!term||w.includes(term)||definition(w).cn.includes(term)||(deck==='short'&&ShortWords.key(w)===term)));
  if(offset>=matches.length)offset=0;
  const empty=deck==='mine'&&!pool().length&&!term&&filter==='all';
  const samples=['evidence','adapt','significant','analyze','benefit','impact','method','source'].filter(w=>get(w)&&!excluded(w)).slice(0,4);
  const rows=matches.slice(offset,offset+12).map(w=>{
   const {ipa,cn,cut}=definition(w);
   const pattern=deck==='core'&&!excluded(w)?'<button type="button" class="sw-pattern" data-v="single:'+w+'" title="练习原句填空">'+label(w).slice(0,cut)+'_'.repeat(w.length-cut)+'</button> ':'';
   const status=excluded(w)?'移除于 '+new Date(db.wordExclusions[w].removedAt).toLocaleDateString('zh-CN'):mistake(w)?'错词':due(w)?'待复习':mastered(w)?'已掌握':record(w)?'学习中':'未学';
   return `<div class="nb-row"><div>${excluded(w)?'<b>'+label(w)+'</b>':button('word:'+w,label(w),'v-term')}${ipa?`<small>/${esc(ipa)}/</small>`:''}</div>${sound(w)}
    <div class="v-cn">${deck==='short'?'<code class="sw-pattern">'+ShortWords.key(w)+'</code> ':pattern}${esc(cn)} ${!get(w)&&note(w)&&deck!=='short'?button('edit:'+w,'编辑','inline v-entry'):''}</div>
    <small>${status}</small>${bookmark(w)}${excluded(w)?button('restore:'+w,'恢复学习','v-remove'):button('remove:'+w,'已会，不再练','v-remove')}</div>`;
  }).join('');
  const emptyView=empty?`<div class="nb-empty"><h3>从第一个生词开始</h3><p>点「收词」添加自己的词，或点下方单词直接加入。练习时选中英文单词也能收藏。</p><div class="flex">${samples.map(w=>button('star:'+w,'＋ '+w,'chip')).join('')}</div></div>`:
   `<div class="nb-empty">${term?'没有匹配的词。':filter==='removed'?'还没有移除的词。':deck==='miss'?'暂时没有错词。':'当前筛选下暂无词条。'} ${term&&valid(term)?button('edit:'+term,'添加 '+term,'inline v-entry'):''}</div>`;
  $('#nb-list').innerHTML=`<div class="panel nb-rows">${rows||emptyView}</div>${matches.length>12?`<div class="pagination">${offset?button('prev','上一页'):''}<span>${offset/12+1} / ${Math.ceil(matches.length/12)}</span>${offset+12<matches.length?button('more','下一页'):''}</div>`:''}`;
 }

 function openEditor(w=''){
  dialog.classList.remove('mock-wide');
  dialog.innerHTML=`<form id="nb-editor">
   <div class="heading"><h2>收进我的单词本</h2>${button('close',icon('close'),'circle','aria-label="关闭"')}</div>
   <label>英文单词<input required type="text" id="nb-word" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" value="${esc(w)}" placeholder="输入英文，自动查找站内词库"></label>
   <div id="nb-found"></div>
   <div id="nb-custom" hidden>
    <label>中文释义<input id="nb-cn" maxlength="180" placeholder="请输入词义"></label>
    <label>例句或笔记（可选）<textarea id="nb-example" maxlength="500" rows="3"></textarea></label>
   </div>
   <small id="nb-msg" role="status"></small>
   <button type="submit" class="btn primary">保存到单词本</button>
  </form>`;
  lookup();dialog.showModal();
  $(w&&!$('#nb-custom').hidden?'#nb-cn':'#nb-word').focus();
 }
 const typed=()=>$('#nb-word').value.trim().toLowerCase();
 function lookup(){
  const w=typed(),personal=note(w),row=get(w)||(!personal&&ShortWords.get(w));
  $('#nb-found').innerHTML=row?`<b>${label(w)}</b> ${sound(w)} <p>${esc(row.cn)}</p>`:'';
  $('#nb-custom').hidden=!valid(w)||!!row;
  $('#nb-cn').value=personal?.cn||'';
  $('#nb-example').value=personal?.example||'';
  $('#nb-msg').textContent=!valid(w)?'请输入 2–40 个英文字母。':excluded(w)?'该词已移除，保存后将恢复学习。':star(w)?'已在单词本中，学习进度会保留。':row?'已匹配站内词库。':'可补充自己的释义和例句。';
 }
 document.addEventListener('submit',e=>{
  if(e.target.id!=='nb-editor')return;
  e.preventDefault();
  const w=typed(),cn=$('#nb-cn').value.trim(),example=$('#nb-example').value.trim();
  if(!valid(w))return $('#nb-word').focus();
  if(!get(w)&&(note(w)||!ShortWords.get(w))){
   if(!cn){$('#nb-msg').textContent='请先填写中文释义。';return $('#nb-cn').focus()}
   (db.wordNotes??={})[w]={cn,example,ts:Math.max(Date.now(),(note(w)?.ts||0)+1)};
  }
  if(excluded(w))setExcluded(w,false);
  setStar(w,true);
  dialog.close();
  if($('#nb-list')){if(location.hash==='#vocab/short')history.replaceState(null,'','#vocab/book');deck='mine';resetList();preferences();dashboard()}
  if(saved)toast(label(w)+' 已保存到我的单词本');
 });
 function pruneRound(){
  const pos=round.done.length;
  const prev=round.ids[pos];
  const keep=(w,i)=>i<pos||(!excluded(w)&&(round.deck!=='mine'||star(w)));
  if(round.examples)round.examples=round.examples.filter((_,i)=>keep(round.ids[i],i));
  round.ids=round.ids.filter(keep);
  if(prev!==round.ids[pos])clearAnswer();
  persist();
 }
 function clearAnswer(){
  delete round.result;delete round.opts;delete round.revealed;delete round.pick;delete round.typed;delete round.hint;
 }
 function start(ids,repeat=false){
  if(!ids.length)return toast('暂无可练的词');
  round=deck==='short'?{deck,mode:'short',done:[],...ShortWords.build(ids,repeat?goal:0,scope)}:{deck,mode,ids,done:[]};
  persist();
  if(location.hash==='#vocab/cards')card();
  else location.hash='vocab/cards';
 }
 const current=()=>round.ids[round.done.length];
 function makeOptions(w){
  const clean=s=>s.replace(/^[a-z.\/ ]+\s*/i,'').split(/[，。；、,;/]/)[0].trim();
  const used=new Set(),choices=[];
  function take(k){
   const cn=clean(entry(k).cn);
   if(!cn||[...used].some(x=>cn.includes(x)||x.includes(cn)))return;
   used.add(cn);choices.push(k);
  }
  take(w);
  if(!choices.length)choices.push(w);
  const homophones=['to too two','one won','their there','for four','right write','see sea','by buy','hear here','where wear','new knew','no know','pause paws','which witch','sun son','meet meat','be bee','week weak','high hi','peace piece','whole hole','hour our','board bored','weather whether','blue blew','through threw','break brake','pair pear','red read','its it','some sum','road rode','made maid','would wood','flour flower','sale sail','bare bear','plane plain'].find(group=>group.split(' ').includes(w))?.split(' ')||[];
  const pos=entry(w).cn.match(/^[a-z]+\./)?.[0];
  const rows=shuffled(WordData.rows);
  for(const same of [true,false]){
   for(const [k,cn] of rows){
    if(choices.length===4)return shuffled(choices);
    if(k!==w&&!excluded(k)&&!homophones.includes(k)&&(!same||!pos||cn.startsWith(pos)))take(k);
   }
  }
  return choices.length===4?shuffled(choices):[];
 }
 const returnLink=()=>`<a href="#vocab/book" class="inline">${icon('back',16)} 返回单词本</a>`;
 function context(w){
  const d=entry(w);
  if(!get(w)&&!d.sentences)return d.example?`<p class="nb-example">${esc(d.example)}</p>`:'';
  const [a,b]=d.sentence.split('~');
  const src=typeof d.src==='number'?'Tatoeba #'+d.src:byId[d.src]?.src?'Fluova · 第 '+byId[d.src].src+' 套':'FluentLab';
  return `<p class="nb-example" lang="en">${esc(a)}<strong>${!a?label(w)[0].toUpperCase()+label(w).slice(1):label(w)}</strong>${esc(b)}</p><small>${src}</small>`;
 }
 function card(){
  const w=current();
  if(!w)return summary();
  if(round.deck==='short')return ShortWords.render(round,{button,bookmark,sound,removeButton:button('remove:'+w,'已会，不再练','v-remove'),back:returnLink()});
  const {ipa,cn}=entry(w),r=round.result,show=r||round.revealed;
  const listen=round.mode==='listen',picture=round.mode==='picture',spell=round.mode==='spell';
  if(picture&&typeof wordScenes==='undefined'){
   view.innerHTML='<p class="panel">正在加载联想图…</p>';
   WordModes.loadArt().then(()=>{
    if(location.hash==='#vocab/cards'&&current()===w)card();
   }).catch(()=>{
    if(location.hash==='#vocab/cards')view.innerHTML=`<div class="panel">${returnLink()} <p>配图加载失败，请重试。</p>${button('artRetry','重新加载')}</div>`;
   });
   return;
  }
  if((round.mode==='quiz'||picture||listen)&&!round.opts){round.opts=makeOptions(w);persist()}
  const quiz=!spell&&round.opts?.length===4;
  const opts=quiz?round.opts.map((k,i)=>{
   const state=r?(k===w?' correct':round.pick===i?' incorrect':''):'';
   return button('pick:'+i,`<i>${'ABCD'[i]}</i><span>${listen?label(k):esc(entry(k).cn)}</span>${state?icon(k===w?'check':'close',18):''}`,'nb-choice'+state,r?'disabled':'');
  }).join(''):'';
  const index=round.done.length+1,level=WordModes.level(round);
  const next=index===round.ids.length?'查看结果':spell&&index===level.end?'下一关':'下一个';
  const face=`<div class="nb-face"><h1 lang="en">${label(w)}</h1><div class="flex">${ipa?`<span>/${esc(ipa)}/</span>`:''}${sound(w)}</div></div>`;
  let actions,keys;
  if(r){
   actions=(spell&&!r.ok?button('retype','再拼一次'):'')+button('next',next+' '+icon('arrow',17),'btn primary');
   keys='Enter 继续';
  }else if(spell){
   actions=button('no','不会')+button('spell','提交拼写','btn primary');keys='Enter 提交完整拼写';
  }else if(quiz){
   actions=button('no','不认识');keys='A–D 选择 · 空格标记不认识';
  }else if(show){
   actions=button('no','没记住')+button('yes','记住了','btn primary');keys='1 没记住 · 2 记住了';
  }else{
   actions=button('turn','显示释义','btn primary');keys='按空格或 Enter 翻卡';
  }
  view.innerHTML=`<div class="nb-study wm-${round.mode}">
   <div class="heading">${returnLink()}<b>${decks[round.deck]}</b><small>${index} / ${round.ids.length}</small></div>
   ${meter(round.done.length+Number(!!r),round.ids.length)}
   <section class="panel">
    <div class="heading">${spell?WordModes.progress(round):'<small>'+modes[round.mode]+'</small>'}<div class="flex">${bookmark(w)}${button('remove:'+w,'已会，不再练','v-remove')}</div></div>
    ${picture?WordModes.picture(w,show,button):''}
    ${listen&&!show?WordModes.listen(button):spell&&!r?WordModes.spelling(w,entry(w),round,button):face}
    ${quiz?`<div class="nb-choices">${opts}</div>`:''}
    ${show?`<div class="nb-reveal ${r&&!r.ok?'again':''}" role="status">
     ${r?`<b>${r.ok?'记住了 · '+r.days+' 天后复习':'再记一次 · 已加入错词本'}</b>`:''}
     ${spell&&!r?.ok&&round.typed?`<p>你的拼写　<del>${esc(round.typed)}</del></p>`:''}
     <h3>${esc(cn)}</h3>${context(w)}</div>`:''}
    <div class="nb-bottom">${actions}</div>
    <small class="nb-key">${keys}</small>
    ${picture?'<small class="wm-credit">Twemoji · CC BY 4.0 · '+ext('VOCAB.md','图源说明')+'</small>':''}
   </section></div>`;
  window.scrollTo(0,0);
  if(spell&&!r)$('#wm-answer').focus({preventScroll:true});
  if(listen&&!show)speak(w);
 }
 function checkShort(){
  const field=$('#sw-answer');
  if(!field||round.result)return;
  round.typed=field.value.toLowerCase();
  if(round.typed.length!==current().length-1){field.focus();return toast('每条短线填一个字母，只填缺少的部分')}
  answer(round.typed===current().slice(1));
 }
 function checkSpelling(){
  const field=$('#wm-answer');
  if(!field||round.result)return;
  round.typed=field.value.trim().toLowerCase();
  if(!round.typed){field.focus();return toast('先输入英文单词，或选择「不会」')}
  answer(round.typed===current());
 }
 function answer(ok,pick){
  const w=current();
  if(!w||round.result)return;
  if(excluded(w)){pruneRound();return card()}
  stopSpeaking();round.pick=pick;
  if(round.deck==='short'){
   ShortWords.remember(w,round.examples[round.done.length]);
   // Several sentences for the same spelling should not jump several review stages.
   const repeated=round.done.some(x=>x.w===w);
   round.result=repeated&&ok?{ok,days:0}:markWord(w,ok);
  }else round.result=markWord(w,ok);
  persist();card();
 }
 function next(){
  if(!round.result)return;
  round.done.push({w:current(),ok:round.result.ok});
  clearAnswer();stopSpeaking();persist();card();
 }
 const misses=()=>[...new Set(round.done.filter(x=>!x.ok&&!excluded(x.w)&&mistake(x.w)).map(x=>x.w))];
 function summary(){
  const retry=misses(),completed=round.done.length,short=round.deck==='short';
  view.innerHTML=`<div class="nb-study panel"><div class="heading">${returnLink()}<small>${decks[round.deck]}</small></div>
   <h1>本组完成</h1>${round.mode==='spell'&&completed?WordModes.score(round):''}<p>${short?`已练 ${completed} 句 · 答对 ${round.done.filter(x=>x.ok).length} 句`:`已练 ${completed} 词 · 记住 ${round.done.filter(x=>x.ok).length} 词`} · 待巩固 ${retry.length} 词</p>
   <div class="flex block">${retry.length?button('retry','重练错词 · '+retry.length,'btn primary'):''}${short&&active().length?button('start','再练一组',retry.length?'btn':'btn primary'):upcoming().length?button('start','再背一组',retry.length?'btn':'btn primary'):''}</div>
   ${round.done.map(({w,ok})=>`<div class="nb-result"><b>${label(w)}</b>${sound(w)}<span>${esc((short?ShortWords.get(w):entry(w)).cn)}</span><span class="${ok?'v-entry':'red'}">${icon(ok?'check':'close',17)}</span></div>`).join('')}</div>`;
  window.scrollTo(0,0);
 }

 document.addEventListener('change',e=>{
  const {id,value}=e.target;
  if(id==='nb-deck'){
   deck=value;scope='all';resetList();
   if(location.hash==='#vocab/short'&&deck!=='short')history.replaceState(null,'','#vocab/book');
  }
  else if(id==='sw-scope'){scope=value;resetList()}
  else if(id==='nb-goal')goal=Number(value);
  else if(id==='nb-mode')mode=value;
  else if(id==='nb-filter'){filter=value;offset=0;return renderList()}
  else return;
  preferences();dashboard();
 });
 document.addEventListener('input',e=>{
  if(e.target.id==='sw-answer'&&!e.isComposing){
   round.typed=e.target.value=e.target.value.replace(/[^a-z]/gi,'').toLowerCase();persist();
  }
  if(e.target.id==='wm-answer'&&!e.isComposing){
   round.typed=e.target.value=e.target.value.replace(/[^a-z]/gi,'');
   $('#wm-count').textContent=round.typed.length+' / '+current().length+' 个字母';
   persist();
  }
  if(e.target.id==='nb-word')lookup();
  if(e.target.id==='nb-search'){query=e.target.value;offset=0;renderList()}
 });
 document.addEventListener('click',async e=>{
  const btn=e.target.closest('[data-nb]');
  if(!btn||btn.disabled)return;
  const [op,k]=btn.dataset.nb.split(':');
  if(deck!=='short'&&mode==='picture'&&['start','try'].includes(op)){
   try{await WordModes.loadArt()}catch{return toast('配图加载失败，请检查网络后重试')}
   if(!btn.isConnected)return;
  }
  switch(op){
   case 'scope':scope=k;resetList();preferences();dashboard();break;
   case 'removed':resetList();filter='removed';dashboard();$('.nb-tools').scrollIntoView();break;
   case 'shortCheck':checkShort();break;
   case 'shortHint':round.hint=true;persist();card();break;
   case 'add':case 'edit':openEditor(k);break;
   case 'close':dialog.close();break;
   case 'collect':
    if(Mock.testing())return;
    try{await load()}catch{return toast('词库加载失败，请重试')}
    if(!btn.isConnected||Mock.testing()||dialog.open)return;
    if(btn.classList.contains('nb-collect'))btn.remove();
    openEditor(k);break;
   case 'star':
    setStar(k,!star(k));
    if(saved)toast(label(k)+(star(k)?' 已加入单词本':' 已移出单词本，保留学习记录'));
    if($('#nb-list')){if(round)pruneRound();dashboard()}
    else if(round.deck==='mine'&&!star(k)&&!round.result){pruneRound();card()}
    else card();
    break;
   case 'remove':case 'restore':
    setExcluded(k,op==='remove');stopSpeaking();
    if(round)pruneRound();
    if($('#nb-list'))dashboard();else card();
    toast(op==='remove'?'已移除，可在「已移除」中恢复':'已恢复学习');break;
   case 'more':case 'prev':offset+=op==='more'?12:-12;renderList();$('.nb-tools').scrollIntoView();break;
   case 'word':start([k]);break;
   case 'sound':speak(k);break;
   case 'try':deck='core';resetList();preferences();start(upcoming().length?upcoming():shuffled(active()).slice(0,goal));break;
   case 'start':{
    if(deck==='short'&&scope.includes('_')){start(active(),true);break}
    const plan=upcoming();start(plan.length?plan:shuffled(active()).slice(0,goal));break;
   }
   case 'review':start(active().filter(due).sort((a,b)=>record(a).due-record(b).due).slice(0,goal));break;
   case 'artRetry':card();break;
   case 'illustrate':WordModes.chooseArt(current(),card);break;
   case 'replay':case 'slow':speak(current(),op==='slow');break;
   case 'spell':checkSpelling();break;
   case 'hint':round.hint=true;persist();card();break;
   case 'retype':clearAnswer();persist();card();break;
   case 'turn':round.revealed=true;persist();card();break;
   case 'pick':answer(round.opts[Number(k)]===current(),Number(k));break;
   case 'yes':case 'no':answer(op==='yes');break;
   case 'next':next();break;
   case 'retry':if(round.deck==='short'){deck='short';scope=round.scope}start(misses());break;
  }
 });
 document.addEventListener('keydown',e=>{
  if(!$('.nb-study')||!round||!current()||dialog.open||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented)return;
  if(round.deck==='short'&&!round.result){
   if(e.key==='Enter'&&(e.target.id==='sw-answer'||e.target===document.body)){
    e.preventDefault();if(!e.repeat)checkShort();
   }
   return;
  }
  if(e.target.id==='wm-answer'&&e.key==='Enter'){
   e.preventDefault();if(!e.repeat)checkSpelling();return;
  }
  if(e.target.closest('input,textarea,select')||e.target.closest('a,button')&&['Enter',' '].includes(e.key))return;
  const k=e.key.toLowerCase();
  if(round.mode==='listen'&&k==='p'){e.preventDefault();if(!e.repeat)speak(current());return}
  if(round.mode==='spell'&&!round.result)return;
  const op=round.result?k==='enter'&&'next':round.opts?.length?
   /^[a-d]$/.test(k)?'pick:'+'abcd'.indexOf(k):k===' '&&'no':
   round.revealed?({'1':'no','2':'yes'})[k]:['enter',' '].includes(k)&&'turn';
  if(!op)return;
  e.preventDefault();if(!e.repeat)$('[data-nb="'+op+'"]')?.click();
 });
 // Selection only on practice material or a finished paper. Never offer hints in a timed exam.
 let floating;
 function hide(){floating?.remove();floating=null}
 document.addEventListener('selectionchange',()=>{
  if(floating?.matches(':active'))return;
  hide();
  if(dialog.open||Mock.testing()||!$('.qbody'))return;
  const s=getSelection();if(!s)return;
  const w=s.toString().trim().toLowerCase();
  if(!s.rangeCount||!valid(w)||!s.anchorNode?.parentElement?.closest('.qbody .english')||s.anchorNode!==s.focusNode)return;
  const rect=s.getRangeAt(0).getBoundingClientRect();
  if(!rect.width)return;
  document.body.insertAdjacentHTML('beforeend',button('collect:'+w,'＋ 收词','nb-collect'));
  floating=$('.nb-collect');
  floating.style.left=Math.min(innerWidth-96,Math.max(6,rect.left+rect.width/2-40))+'px';
  floating.style.top=(rect.top>62?rect.top-50:rect.bottom+7)+'px';
  floating.addEventListener('mousedown',e=>e.preventDefault());
 });
 window.addEventListener('hashchange',hide);
 window.addEventListener('scroll',hide,true);
 return {tabs,page};
}