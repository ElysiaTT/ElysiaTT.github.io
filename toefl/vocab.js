'use strict';
const Vocab=(()=>{
 const meta={
  core:['原题词','从 24 篇单词补全题中提取','CTW','01'],
  academic:['学术词','NAWL 1.2 · 研究与学科用语','Aa','02'],
  general:['通用高频词','NGSL 1.2 · 日常与校园英语','Be','03']
 };
 const labels={all:'在学词库',removed:'已移除',due:'到期复习',miss:'错词本',star:'我的收藏',fresh:'未学',learned:'已掌握'};
 const storage='fluentlab-vocab-round-v1';
 let loading,dict,words,round,deck='all',filter='all',query='',offset=0,size=10;
 let picks=null;
 const record=w=>Object.hasOwn(db.vocab||{},w)?db.vocab[w]:undefined;
 const star=w=>db.wordStars?.[w]?.on===true;
 const excluded=w=>db.wordExclusions?.[w]?.on===true;
 const due=w=>!excluded(w)&&record(w)?.due<=Date.now();
 function exclude(w,on){
  const rows=db.wordExclusions??={};
  const ts=Math.max(Date.now(),(rows[w]?.ts||0)+1);
  rows[w]={ts,on,removedAt:on?ts:rows[w].removedAt};
 }
 function prune(){
  if(!round)return;
  const pos=round.done.length,old=current();
  round.ids=round.ids.filter((w,i)=>i<pos||!excluded(w));
  if(old!==current()){round.input='';round.hint=false;delete round.result}
  persist();
 }
 function removeWords(ids,on){
  picks=null;
  for(const w of ids)exclude(w,on);
  prune();save();stopSpeaking();
  toast(on?(ids.length>1?ids.length+' 个词':label(ids[0]))+' 已移除，可在「已移除」中恢复':'已恢复 '+(ids.length===1?label(ids[0]):ids.length+' 个词'));
  if($('#v-list'))dashboard();else card();
 }
 const removeButton=w=>button((excluded(w)?'restore:':'remove:')+w,excluded(w)?'恢复学习':'已会，不再练','v-remove');
 const mistake=w=>!excluded(w)&&record(w)?.stage===0;
 const mastered=w=>!excluded(w)&&record(w)?.stage>=3;
 const title=k=>meta[k]?.[0]||labels[k];
 const label=w=>w==='ph'?'pH':w;
 const button=(op,txt,cls='btn')=>`<button type="button" data-v="${op}" class="${cls}">${txt}</button>`;
 const missing=(q,results)=>[...new Set(q.words.map((w,i)=>!results[i]&&w.toLowerCase()).filter(Boolean))];
 function misses(q,results){
  const ts=Date.now();
  for(const w of missing(q,results).filter(w=>!excluded(w)))(db.vocab??={})[w]={ts,day:WordDays.mark(w,ts),due:0,stage:0};
 }
 function feedback(q,results){
  const missed=missing(q,results).filter(w=>!excluded(w));
  const pool=missed.length?missed:q.words.map(w=>w.toLowerCase()).filter(w=>!excluded(w));
  if(!pool.length)return '<p>本篇单词已全部移出背词计划。</p>';
  return `<p>${button('passage:'+ pool.join(','),icon('read',17)+(missed.length?'专项重练错词 · '+missed.length:'背本篇单词'),'inline v-entry')}</p>`;
 }
 async function load(){
  if(dict)return;
  loading??=new Promise((ok,no)=>{
   const s=document.createElement('script');s.src='words.js?v=1';
   s.onload=ok;s.onerror=()=>{s.remove();loading=null;no()};document.head.append(s);
  });
  await loading;
  dict=new Map(WordData.rows.map(([w,cn,ipa,sentence,src,cut])=>[w,{w,cn,ipa,sentence,src,cut:cut||Math.max(1,Math.floor(w.length/2))}]));
  words=[...dict.keys()];
 }
 function persist(){
  try{sessionStorage.setItem(storage,JSON.stringify(round))}catch{}
 }
 async function page(sub){
  if(sub==='ets')return OfficialPractice.render(notebook.tabs);
  if(!dict){
   view.innerHTML='<p class="panel">正在载入词库…</p>';
   try{await load()}catch{
    if(location.hash.startsWith('#vocab'))view.innerHTML=button('reload','词库加载失败，点击重试');
    return;
   }
   if(!location.hash.startsWith('#vocab'))return;
   sub=location.hash.split('/')[1];
   if(sub==='ets')return OfficialPractice.render(notebook.tabs);
  }
  if(!round){
   try{
    const r=JSON.parse(sessionStorage.getItem(storage));
    if(r&&typeof r.name==='string'&&typeof r.input==='string'&&Array.isArray(r.ids)&&r.ids.length&&r.ids.every(w=>dict.has(w))&&Array.isArray(r.done)&&r.done.length<=r.ids.length&&r.done.every((v,i)=>v?.w===r.ids[i]&&typeof v.ok==='boolean')&&(!r.result||Number.isSafeInteger(r.result.days)))round=r;
   }catch{}
  }
  prune();
  if(['book','short','cards'].includes(sub))notebook.page(sub);
  else if(sub==='train'&&round)card();
  else dashboard();
  if(!saved)view.insertAdjacentHTML('afterbegin','<p class="red">浏览器存储不可用，暂时无法保存背词进度。</p>');
  window.scrollTo(0,0);
 }
 function dashboard(){
  const total=words.filter(w=>record(w)).length,today=words.filter(w=>record(w)&&dateKey(new Date(record(w).ts))===dateKey()).length;
  picks=null;
  const review=words.filter(due).length,active=words.filter(w=>!excluded(w)).length;
  const resume=round&&round.done.length<round.ids.length;
  view.innerHTML=`<div class="vocab">
   ${notebook.tabs(false)}
   ${ShortWords.launcher()}
   <section class="v-hero">
    <div class="v-kicker">${icon('read',18)} 阅读专项　/　Complete the Words</div>
    <h1>单词补全训练</h1>
    <p>读懂语境，补齐词尾。每条短线对应一个字母。</p>
    <div class="flex">${resume?button('resume','继续上次 · '+(round.done.length+1)+' / '+round.ids.length+icon('arrow'),'btn primary'):active?button('daily','开始练习 · '+Math.min(active,size)+' 词 '+icon('arrow'),'btn primary'):button('filter:removed','查看已移除的单词','btn primary')}
    ${review?button('due','到期复习 · '+review):action('type:0','整篇练习 '+icon('go',15))}</div>
    <div class="v-metrics">${[['今日练习',today],['累计已练',total],['已掌握',words.filter(mastered).length],['待复习',review]].map(([s,n])=>`<div><strong>${n}</strong><small>${s}</small></div>`).join('')}</div>
   </section>
   <div class="heading block"><h2>专项词书</h2><label class="v-size">每组 <select id="v-size">${[10,20,30].map(n=>`<option value="${n}" ${n===size?'selected':''}>${n} 词</option>`).join('')}</select></label></div>
   <div class="v-books">${Object.entries(meta).map(([k,[name,desc,abbr,no]])=>{
    const pool=WordData[k].filter(w=>!excluded(w)),n=pool.filter(w=>record(w)).length;
    return `<section class="panel v-book ${k}"><div class="flex"><div class="v-cover" aria-hidden="true"><small>${no}</small>${abbr}</div>
     <div><h3>${name}</h3><small>${desc}</small></div></div>
     ${meter(n,pool.length)}<div class="heading"><small>已练 ${n} / ${pool.length} 词</small>${pool.length?button('book:'+k,'开始练 '+icon('go',16),'inline v-entry'):'全部已移除'}</div></section>`
   }).join('')}</div>
   <div class="heading block"><h2>我的词库 <small>去重后 ${words.length} 词</small></h2><a href="#sync" class="inline">同步与备份 ${icon('go',15)}</a></div>
   <div class="v-tools"><label class="search">${icon('search')}<input id="v-search" placeholder="搜索英文或中文释义" aria-label="搜索词库" type="search" value="${esc(query)}"></label>
    <select aria-label="选择词书" id="v-deck">${['all',...Object.keys(meta)].map(k=>`<option value="${k}" ${deck===k?'selected':''}>${k==='all'?'全部词书':title(k)}</option>`).join('')}</select></div>
   <div class="v-tabs">${Object.entries(labels).map(([k,s])=>button('filter:'+k,s+(k==='miss'?' · '+words.filter(mistake).length:k==='star'?' · '+words.filter(w=>star(w)&&!excluded(w)).length:k==='removed'?' · '+words.filter(excluded).length:''),'chip'+(filter===k?' active':''))).join('')}</div>
   <div id="v-list"></div>
   <details class="panel v-help"><summary>复习规则与词库来源</summary>
   <p>新一组先练到期词，再练新词。答错或点「不会」会进入错词本。连续答对后依次间隔 1、3、7、14、30 天复习，连续答对 3 次计为已掌握。背词记录和练习题数分开统计。普通单词补全练习交卷时会自动收录错词。</p><p>选择「已会，不再练」后，所有专项词书都会跳过该词。已移除列表保留移除时间，可随时恢复原进度。整篇练习与模考保留原文。</p>
   <p>原题词来自本站模拟练习。通用词和学术词选自 Browne、Culligan 和 Phillips 的 ${ext('https://www.newgeneralservicelist.com/new-general-service-list','NGSL')} 与 ${ext('https://www.newgeneralservicelist.com/new-academic-word-list','NAWL')}。去掉了单字母词 a 和 I。各词书可能重叠，学习进度共享。</p>
   <p>英汉释义参考 ECDICT。语境来自本站原创、Fluova 与 Tatoeba CC0。词表及改编材料依 CC BY-SA 4.0 共享。${ext('VOCAB.md','来源与许可')}</p></details>
   </div>`;
  listWords();
 }
 function selected(){
  const term=query.trim().toLowerCase();
  const keep={all:()=>true,miss:mistake,star,due,fresh:w=>!record(w),learned:mastered}[filter];
  const rows=(deck==='all'?words:WordData[deck]).filter(w=>(filter==='removed'?excluded(w):!excluded(w)&&keep(w))&&(!term||w.includes(term)||dict.get(w).cn.includes(term)));
  return filter==='removed'?rows.sort((a,b)=>db.wordExclusions[b].removedAt-db.wordExclusions[a].removedAt):rows;
 }
 function favorite(w){
  return `<button class="circle v-fav" data-v="star:${w}" aria-label="收藏单词" aria-pressed="${star(w)}">${icon('star',21)}</button>`;
 }
 const audio=w=>`<button class="circle" data-v="sound:${w}" aria-label="播放发音">${icon('volume',18)}</button>`;
 function listWords(){
  const pool=selected(),pages=Math.ceil(pool.length/12);
  const bulk=picks?`<div class="flex v-bulk">${button('allPage','全选本页','inline')}${button('apply',(filter==='removed'?'恢复':'移除')+'已选 · '+picks.size,'v-remove')}${button('cancel','取消','inline')}</div>`:'';
  if(offset>=pool.length)offset=0;
  $('#v-list').innerHTML=`<div class="heading v-count"><small>匹配 ${pool.length} 词</small>${bulk||(pool.length?button('batch',filter==='removed'?'批量恢复':'批量移除','inline'):'')}${!picks&&pool.length&&filter!=='removed'?button('selection','练这一组 · '+Math.min(size,pool.length)+' 词 '+icon('arrow',16),'inline v-entry'):''}</div>
  <div class="panel v-rows">${filter==='removed'?'<p class="muted">这些词已从所有专项词书移除。恢复后会沿用以前的学习记录。</p>':''}${pool.slice(offset,offset+12).map(w=>{
   const {cn,ipa}=dict.get(w);
   return `<div class="v-row"><div>${excluded(w)?'<b>'+label(w)+'</b>':button('single:'+w,label(w),'v-term')}${ipa?`<small>/${esc(ipa)}/</small>`:''}</div>${audio(w)}<div class="v-cn">${esc(cn)}</div><small>${excluded(w)?'移除于 '+new Date(db.wordExclusions[w].removedAt).toLocaleString('zh-CN',{hour12:false}):mistake(w)?'错词':due(w)?'待复习':mastered(w)?'已掌握':record(w)?'学习中':'未学'}</small>${favorite(w)}${picks?`<label class="v-select"><input type="checkbox" data-pick="${w}" ${picks.has(w)?'checked':''}> 选择</label>`:removeButton(w)}</div>`
  }).join('')||'<p class="muted">暂时没有匹配的单词。换个筛选条件试试。</p>'}</div>
  ${pages>1?`<div class="pagination">${offset?button('prev','上一页'):''}<span>${offset/12+1} / ${pages}</span>${offset+12<pool.length?button('more','下一页'):''}</div>`:''}`;
 }
 function start(pool,name,exact=false){
  let ids=[...new Set(pool.filter(w=>dict.has(w)&&!excluded(w)))];
  if(!ids.length)return toast('当前没有可练的单词');
  if(!exact){
   const rank=w=>due(w)?0:!record(w)?1:2;
   ids=ids.sort((a,b)=>rank(a)-rank(b)||(record(a)?.due||0)-(record(b)?.due||0)).slice(0,size);
  }
  round={ids,name,done:[],input:'',hint:false};
  persist();
  if(location.hash==='#vocab/train'){card();window.scrollTo(0,0)}
  else location.hash='vocab/train';
 }
 const current=()=>round.ids[round.done.length];
 function card(){
  const w=current();
  if(!w)return summary();
  if(excluded(w)){prune();return card()}
  const {cn,ipa,sentence,src,cut}=dict.get(w),n=w.length-cut;
  const [left,right]=sentence.split('~'),prefix=label(w).slice(0,cut);
  const reveal=round.result;
  const clue=`<span class="v-blank">${esc(prefix)}<span class="slots" style="--count:${n}"><input id="v-answer" aria-label="补全后 ${n} 个字母" maxlength="${n}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" value="${esc(round.input)}"><span class="gap-lines" aria-hidden="true">${'<i></i>'.repeat(n)}</span></span></span>`;
  const source=typeof src==='number'?'Tatoeba · #'+src:src==='phrase'?'FluentLab · 短语':byId[src]?.src?'Fluova · 第 '+byId[src].src+' 套':'FluentLab 原创';
  view.innerHTML=`<div class="v-train">
   <div class="heading"> <a href="#vocab" class="inline">${icon('back',17)} 返回词库</a><b>${esc(round.name)}</b><small>${round.done.length+1} / ${round.ids.length}</small></div>
   ${meter(round.done.length+Number(!!reveal),round.ids.length)}
   <section class="panel"><div class="heading"><h2>${reveal?(reveal.ok?'拼写正确':'再记一次'):'补全单词'}</h2><div class="flex">${audio(w)}${favorite(w)}${removeButton(w)}</div></div>
   <div class="v-context" lang="en">${esc(left)}${reveal?`<strong>${!left?label(w)[0].toUpperCase()+label(w).slice(1):label(w)}</strong>`:clue}${esc(right)}</div>
   <small class="v-src">${source}</small>
   ${reveal?`<div class="v-reveal ${reveal.ok?'':'v-error'}" role="status"><h2>${prefix}<span>${label(w).slice(cut)}</span> ${ipa?`<small>/${esc(ipa)}/</small>`:''}</h2>
   <p>${esc(cn)}</p>${reveal.ok?'':`<p>${round.input?'你的拼写　<del>'+esc(prefix+round.input)+'</del>':'已加入错词本'}　应填 <b>${label(w).slice(cut)}</b></p>`}
   <small>${reveal.ok?'下次复习 · '+reveal.days+' 天后':'本组结束后可重练错词'}</small></div>`:
    `<div class="v-hint">${round.hint?esc(cn):button('hint','查看中文提示','inline v-entry')}</div>`}
   <div class="heading v-bottom">${reveal?`<small>回车继续</small>${button('next',(round.done.length+1===round.ids.length?'查看结果':'下一个')+icon('arrow',17),'btn primary')}`:`${button('skip','不会')}<small>补齐 ${n} 个字母 · 回车提交</small>${button('check','提交 '+icon('check',17),'btn primary')}`}</div>
   </section></div>`;
  if(!reveal)$('#v-answer').focus({preventScroll:true});
  else $('[data-v="next"]').focus({preventScroll:true});
 }
 function submitWord(skip){
  const w=current(),{cut}=dict.get(w);
  if(round.result)return;
  if(excluded(w)){prune();return card()}
  const answer=$('#v-answer').value.trim().toLowerCase();
  if(!skip&&answer.length!==w.length-cut){$('#v-answer').focus();return toast('请补齐剩余字母，或选「不会」')}
  const ok=!skip&&answer===w.slice(cut);
  round.input=skip?'':answer;round.result=markWord(w,ok);
  persist();card();
 }
 function markWord(w,ok){
  const stage=ok?Math.min((record(w)?.stage||0)+1,5):0;
  const days=[0,1,3,7,14,30][stage],ts=Date.now();
  (db.vocab??={})[w]={ts,day:WordDays.mark(w,ts),stage,due:ok?ts+days*86400000:0};
  save();return {ok,days};
 }
 function summary(){
  const retry=round.done.filter(x=>!x.ok&&!excluded(x.w));
  view.innerHTML=`<section class="v-train"><div class="panel">
   <h1>本组完成</h1><p>已作答 ${round.done.length} 词 · 正确 ${round.done.filter(x=>x.ok).length} 词 · 待复习 ${retry.length} 词</p>
   <div class="flex block">${retry.length?button('retry','重练错词','btn primary'):words.some(w=>!excluded(w))?button('again','再练一组','btn primary'):''}<a class="btn" href="#vocab">返回词库</a>${action('type:0','整篇练习')}</div>
   <div class="block">${round.done.map(({w,ok})=>`<div class="v-row"><b>${label(w)}</b>${audio(w)}<div class="v-cn">${esc(dict.get(w).cn)}</div><span class="${ok?'v-entry':'red'}">${icon(ok?'check':'close')}</span>${favorite(w)}${removeButton(w)}</div>`).join('')}</div>
   </div></section>`;
 }
 function next(){
  if(!round.result)return;
  round.done.push({w:current(),ok:round.result.ok});
  round.input='';round.hint=false;delete round.result;
  stopSpeaking();persist();card();window.scrollTo(0,0);
 }
 function speak(w,slow=false){
  const status=$('#wm-status');
  const warn=msg=>{if(status)status.textContent=msg;else toast(msg)};
  if(!synth||!window.SpeechSynthesisUtterance)return warn('当前设备不支持英语朗读，请更换学习方式');
  if(status)status.textContent='';
  stopSpeaking();
  utterance=new SpeechSynthesisUtterance(label(w));utterance.lang='en-US';utterance.rate=slow ? .65 : db.rate;
  utterance.onerror=()=>warn('未能播放，请点击重播或检查设备的英语语音设置');
  synth.speak(utterance);
 }
 const notebook=createNotebook({load,get:w=>dict?.get(w),record,star,excluded,due,mastered,mistake,label,speak,markWord,
  setExcluded(w,on){exclude(w,on);prune();save()}
 });
 document.addEventListener('click',async e=>{
  const btn=e.target.closest('[data-v]');
  if(!btn)return;
  const [op,k]=btn.dataset.v.split(':');
  if(op==='passage'){
   try{await load()}catch{return toast('词库加载失败，请重试')}
   if(btn.isConnected)start(k.split(','),'本篇单词',true);
   return;
  }
  switch(op){
   case 'reload':page();break;
   case 'resume':location.hash='vocab/train';break;
   case 'daily':start(words,'每日练习');break;
   case 'due':start(words.filter(due),title('due'));break;
   case 'book':start(WordData[k],title(k));break;
   case 'filter':
    filter=k;offset=0;
    if(k==='removed'){deck='all';query=''}
    dashboard();
    if(op==='filter'&&btn.closest('.v-hero'))$('.v-tools').scrollIntoView();
    break;
   case 'batch':picks=new Set();listWords();break;
   case 'cancel':picks=null;listWords();break;
   case 'allPage':
    for(const w of selected().slice(offset,offset+12))picks.add(w);
    listWords();break;
   case 'apply':
    if(!picks?.size)return toast('请先勾选单词');
    removeWords([...picks],filter!=='removed');break;
   case 'remove':removeWords([k],true);break;
   case 'restore':removeWords([k],false);break;
   case 'selection':start(selected(),filter==='all'?title(deck):title(filter));break;
   case 'single':start([k],'单词自测');break;
   case 'sound':speak(k);break;
   case 'star':
    (db.wordStars??={})[k]={ts:Date.now(),on:!star(k)};save();
    btn.setAttribute('aria-pressed',String(star(k)));
    if($('#v-list')&&!picks)dashboard();break;
   case 'more':case 'prev':offset+=op==='more'?12:-12;listWords();$('.v-tools').scrollIntoView();break;
   case 'hint':round.hint=true;persist();card();break;
   case 'check':case 'skip':submitWord(op==='skip');break;
   case 'next':next();break;
   case 'retry':start(round.done.filter(x=>!x.ok&&!excluded(x.w)).map(x=>x.w),'重练错词',true);break;
   case 'again':{
    const key=Object.keys(meta).find(k=>title(k)===round.name);
    start(key?WordData[key]:words,key?title(key):'每日练习');break;
   }
  }
 });
 document.addEventListener('change',e=>{
  if(e.target.dataset.pick&&picks){
   const w=e.target.dataset.pick;
   if(e.target.checked)picks.add(w);else picks.delete(w);
   $('[data-v="apply"]').textContent=(filter==='removed'?'恢复':'移除')+'已选 · '+picks.size;
  }
  if(e.target.id==='v-size'){size=Number(e.target.value);dashboard()}
  if(e.target.id==='v-deck'){deck=e.target.value;picks=null;offset=0;listWords()}
 });
 document.addEventListener('input',e=>{
  if(e.target.id==='v-search'){query=e.target.value;picks=null;offset=0;listWords()}
  if(e.target.id==='v-answer'&&!e.isComposing){
   round.input=e.target.value=e.target.value.replace(/[^A-Za-z]/g,'');persist();
  }
 });
 document.addEventListener('keydown',e=>{
  if(!$('.v-train')||!round||!current()||dialog.open||e.isComposing||e.keyCode===229||e.ctrlKey||e.metaKey||e.altKey||e.key!=='Enter')return;
  if(e.target!==document.body&&!e.target.matches('#v-answer,[data-v="next"],[data-v="check"]'))return;
  e.preventDefault();
  if(!e.repeat)round.result?next():submitWord(false);
 });
 return {page,feedback,misses};
})();