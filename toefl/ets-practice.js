'use strict';
// Bibliographic index only. No ETS passages or keys ship with the app.
// Gaps are letter counts. The last column lists 1-based positions of 2–3 letter words.
const OfficialPractice=(()=>{
 const rows=[
  ['史前舞蹈',4,13,'3232341234',[7]],
  ['大脑与认知',9,14,'1242322452',[1,6]],
  ['地图与地理',4,13,'2533234236',[5]],
  ['大象的群体生活',9,14,'6324333321',[3,10]],
  ['早期文明',4,12,'2755432353',[]],
  ['自我意识',8,13,'2234432122',[7,8,9]],
  ['电影技术的演进',4,13,'4324472352',[3]],
  ['寻找地外水源',9,14,'2113224235',[2,3,5,8]],
  ['动植物保护',4,13,'2443232235',[5,8]],
  ['经济学与资源分配',9,14,'4156241233',[2,5,7]],
  ['现代生物化学',4,13,'1442646254',[1,4,8]],
  ['认知科学',9,14,'6532445132',[4,8,10]],
  ['影视与文化',4,13,'2634522172',[1,7,8]],
  ['地质学',9,14,'6653445222',[9]]
 ];
 const entries=rows.map(([title,q,a,digits,indices],id)=>{
  const volume=Math.floor(id/2),student=volume<2,num=student?volume+1:volume-1;
  const name=(student?'学生':'教师')+'卷 '+num;
  const link='https://www.ets.org/pdfs/toefl/toefl-ibt-'+(student?'full-length':'teachers-resources')+'-practice-test-'+num+'.pdf';
  return {id,title,volume,name,module:id%2+1,q,a,link,gaps:[...digits].map(Number),short:indices.map(n=>n-1)};
 });
 const loaded=new Map(),audio=new Map();
 const scopes={all:'全部',short:'两三字母词',one:'缺 1 格',two:'缺 2 格',wrong:'错题'};
 const storage='fluentlab-official-ctw-v1';
 let results={},saving=true,scope='all',round,loading=false,message='';
 try{
  const raw=JSON.parse(localStorage.getItem(storage));
  if(raw&&typeof raw==='object'&&!Array.isArray(raw))results=raw;
 }catch{saving=false}
 const key=(e,i)=>e.id+'-'+i;
 function saveGrades(){
  const {entry,ids,grades}=round;
  try{
   const raw=JSON.parse(localStorage.getItem(storage));
   if(raw&&typeof raw==='object'&&!Array.isArray(raw))results=raw;
   for(const i of ids)if(typeof grades[i]==='boolean')results[key(entry,i)]=grades[i];
   localStorage.setItem(storage,JSON.stringify(results));saving=true;
  }catch{saving=false}
 }
 const selected=(e,s=scope)=>e.gaps.map((_,i)=>i).filter(i=>s==='all'||(s==='short'?e.short.includes(i):
  s==='wrong'?results[key(e,i)]===false:e.gaps[i]===(s==='one'?1:2)));
 const count=s=>entries.reduce((n,e)=>n+selected(e,s).length,0);
 const dest=(s,id)=>'#vocab/ets/'+s+(id==null?'':'/'+(id+1));
 const pdf=(e,answer=false)=>ext(e.link+'#page='+(answer?e.a:e.q),(answer?'答案':'原题')+' p.'+(answer?e.a:e.q));
 const choose=()=>`<button data-ep="import" class="btn primary" ${loading?'disabled':''}>${icon('folder',17)} ${loading?'读取中…':'选择 PDF 或原音 ZIP'}</button>
   <input hidden id="ep-files" type="file" multiple accept="application/pdf,application/zip,.pdf,.zip">`;
 function card(e){
  const ids=selected(e);
  if(!ids.length)return '';
  const done=ids.filter(i=>typeof results[key(e,i)]==='boolean').length;
  const ok=ids.filter(i=>results[key(e,i)]===true).length;
  const ready=loaded.has(e.id);
  return `<article class="panel ep-card">
   <div class="heading"><small>${e.name}　/　模块 ${e.module}</small><small class="ep-state">${ready?'已载入 · ':''}${ids.length} 空</small></div>
   <h3>${e.title}</h3>
   <div class="ep-numbers" aria-label="对应原卷题号">${ids.map(i=>`<span class="${results[key(e,i)]===true?'ok':results[key(e,i)]===false?'miss':''}" title="第 ${i+1} 题，缺 ${e.gaps[i]} 个字母">${i+1}</span>`).join('')}</div>
   <div class="ep-actions">${pdf(e)}${pdf(e,true)}<a class="btn ${ready?'primary':''}" href="${dest(scope,e.id)}">${ready?'开始填空':'答题卡'} ${icon('arrow',15)}</a></div>
   ${done?`<small>已练 ${done} 空 · 最近答对 ${ok} 空</small>`:''}
  </article>`;
 }
 function shortList(){
  const counts=new Map();
  for(const e of entries){
   const data=loaded.get(e.id);
   if(!data)continue;
   for(const i of e.short){
    const w=(data.prefix[i]+data.answers[i]).toLowerCase();
    if(!counts.has(w))counts.set(w,[]);
    counts.get(w).push({e,i});
   }
  }
  if(!counts.size)return '';
  const byCount=[...counts].sort(([a,x],[b,y])=>y.length-x.length||a.localeCompare(b));
  return `<details class="panel ep-words">
   <summary>已载入的短词 · ${counts.size} 词　<small>展开会看到答案</small></summary>
   <p class="muted">按本次所选文件里的出现次数排序。点题号回到对应篇目，点「收词」加入个人单词本。</p>
   ${byCount.map(([word,places])=>`<div class="ep-row"><b>${esc(word)}</b><small>${places.length} 次</small>
    <button class="inline" data-nb="collect:${esc(word)}">＋ 收词</button>
    <div class="flex">${places.map(({e,i})=>`<a class="inline" href="${dest('short',e.id)}" title="${e.title}">${e.name} · M${e.module} · 第 ${i+1} 题</a>`).join('')}</div>
   </div>`).join('')}
  </details>`;
 }
 function directory(tabs){
  round=null;
  const attempted=entries.reduce((n,e)=>n+e.gaps.filter((_,i)=>typeof results[key(e,i)]==='boolean').length,0);
  const ready=entries.filter(e=>loaded.has(e.id)&&selected(e).length);
  const next=ready.find(e=>selected(e).some(i=>results[key(e,i)]!==true))||ready[0];
  view.innerHTML=`<div class="ep">
   ${tabs('ets')}${EtsSkills.nav('reading')}
   <section class="ep-head">
    <div class="ep-info"><b>TOEFL iBT　/　2026.01.21 起</b>
     <h1>ETS 官方阅读练习</h1>
     <p>7 份新版练习卷 · 140 个补词空 · 140 道选择题</p>
     <small>来源为官方练习，未证实曾用于实考。 ${ext(official,'核对来源')}</small>
    </div>
    <div class="ep-import">
     <b>${loaded.size?'本页已载入 '+loaded.size/2+' / 7 份':audio.size?'请选择原卷 PDF':'想在线做题、自动判分？'}${audio.size?' · 原音 '+audio.size+' / 7':''}</b>
     <p>${loaded.size?'选好下方范围后即可开始。':'点「原题」保存 ETS 原版 PDF，再选择文件，可多选。'}文件仅在本页读取，不上传，刷新后需重选。</p>
     <div class="flex">${choose()}${loaded.size||audio.size?`<button class="inline" data-ep="clear" ${loading?'disabled':''}>关闭文件</button>`:''}</div>
     <small role="status" id="ep-note">${esc(message)}</small>
    </div>
   </section>
   ${switcher()}
   ${mcMode()?choiceDirectory():`${shortList()}
   <div class="ep-filter">${Object.entries(scopes).map(([s,t])=>`<a class="chip${scope===s?' active':''}" ${scope===s?'aria-current="page"':''} href="${dest(s)}">${t} <b>${count(s)}</b></a>`).join('')}</div>
   <div class="heading ep-summary"><div><h2>${scopes[scope]} · ${count(scope)} 空</h2>
    <small>${saving?'本机已练 '+attempted+' / 140 空':'本机保存不可用'} · 数字为原卷题号。也可对照 PDF 用答题卡自评。</small></div>
    ${next?`<a class="btn primary" href="${dest(scope,next.id)}">开始练习 · ${ready.reduce((n,e)=>n+selected(e).length,0)} 空 ${icon('arrow',16)}</a>`:''}
   </div>
   <div class="pair ep-list">${[...ready,...entries.filter(e=>!loaded.has(e.id))].map(card).join('')||'<p class="panel">暂无错题。答错的空会出现在这里，重做答对后移出。</p>'}</div>
   <p class="ep-note">PDF 页码从封面起算。每空仅在本机记录最近正误，不计入模拟考试成绩。原卷及答案版权归 ETS。另见 ${ext('https://www.ets.org/pdfs/toefl/toefl-ibt-lesson-plan-reading.pdf#page=12','阅读讲义练习 p.12')}。</p>`}
   ${updatedSources()}
  </div>`;
 }
 const readings=[
  ['电子账单与农贸市场','镜像识别实验'],
  ['艺术活动与健身房','选择心理'],
  ['公寓维修与审计安排','体育与社会融合'],
  ['在线课程与楼宇维护','人体微生物群'],
  ['员工会议与咨询邮件','城市化对鸟类的影响'],
  ['烹饪课与年度会议','摄影史'],
  ['语言交流与服务器维护','输水道'],
  ['餐桌预订与团队消息','睡眠模式'],
  ['公寓维护与阅览室','高空急流'],
  ['就诊通知与志愿者招募','电视的黄金时代'],
  ['餐厅预订与图书馆表格','古埃及医学'],
  ['摄影课与管理工作坊','欧洲戏剧起源'],
  ['快递与读书活动','维京人的航海工具'],
  ['工作坊与独立书店','文艺复兴艺术']
 ];
 const typesMC={reading:'全部选择题',daily:'日常阅读',academic:'学术阅读',missed:'选择题错题'};
 const mcMode=()=>Object.hasOwn(typesMC,scope);
 const switcher=()=>`<div class="ep-kinds"><a href="${dest('all')}" ${!mcMode()?'aria-current="page"':''}>单词补全 <b>140</b></a><a href="${dest('reading')}" ${mcMode()?'aria-current="page"':''}>阅读选择 <b>140</b></a></div>`;
 function mcIds(e,s=scope){
  return Array.from({length:10},(_,n)=>n+10).filter(i=>
   s==='reading'||(s==='daily'&&i<15)||(s==='academic'&&i>=15)||(s==='missed'&&results[key(e,i)]===false));
 }
 const mcCount=(s,list=entries)=>list.reduce((n,e)=>n+mcIds(e,s).length,0);
 function choiceDirectory(){
  const ready=entries.filter(e=>loaded.has(e.id)&&mcIds(e).length);
  const next=ready.find(e=>mcIds(e).some(i=>results[key(e,i)]!==true))||ready[0];
  const done=entries.reduce((n,e)=>n+mcIds(e,'reading').filter(i=>typeof results[key(e,i)]==='boolean').length,0);
  const cards=[...ready,...entries.filter(e=>!loaded.has(e.id))].map(e=>{
   const ids=mcIds(e);
   if(!ids.length)return '';
   const title=scope==='daily'?readings[e.id][0]:scope==='academic'?readings[e.id][1]:readings[e.id].join(' · ');
   const q=e.q+(ids[0]>=15?2:0);
   return `<article class="panel ep-card">
    <div class="heading"><small>${e.name}　/　模块 ${e.module}</small><small class="ep-state">${loaded.has(e.id)?'已载入 · ':''}${ids.length} 题</small></div>
    <h3>${title}</h3>
    <div class="ep-numbers" aria-label="原卷题号">${ids.map(i=>`<span class="${results[key(e,i)]===true?'ok':results[key(e,i)]===false?'miss':''}">${i+1}</span>`).join('')}</div>
    <div class="ep-actions">${pdf({...e,q})}${pdf(e,true)}<a class="btn${loaded.has(e.id)?' primary':''}" href="${dest(scope,e.id)}">${loaded.has(e.id)?'开始答题':'打开练习'}${icon('arrow',15)}</a></div>
   </article>`;
  }).join('');
  return `<div class="ep-filter mc-filters">${Object.entries(typesMC).map(([s,t])=>`<a class="chip${scope===s?' active':''}" ${scope===s?'aria-current="page"':''} href="${dest(s)}">${t} <b>${mcCount(s)}</b></a>`).join('')}</div>
   <div class="heading ep-summary"><div><h2>${typesMC[scope]} · ${mcCount(scope)} 题</h2>
    <small>${saving?'本机已练 '+done+' / 140 题':'本机无法保存'} · 每个模块第 11–15 题为日常阅读，第 16–20 题为学术阅读。</small></div>
    ${next?`<a class="btn primary" href="${dest(scope,next.id)}">开始练习 · ${mcCount(scope,ready)} 题 ${icon('arrow',16)}</a>`:''}</div>
   <div class="pair ep-list">${cards||'<p class="panel">暂无选择题错题。答错的题会出现在这里，重做答对后移出。</p>'}</div>
   <p class="ep-note">每题仅在本机记录最近正误，不计入模考成绩。原卷及答案版权归 ETS。</p>`;
 }
 function choiceView(){
  const {entry:e,ids,typed,grades,at}=round;
  const i=ids[at], data=loaded.get(e.id), question=data?.choices[i-10];
  const back=`<a class="inline" href="${dest(scope)}">${icon('back',16)} 返回目录</a>`;
  const tag=`${e.name} · 模块 ${e.module}`;
  const top=`<div class="heading">${back}<small>${tag} · ${typesMC[scope]}</small></div>`;
  if(!question){
   view.innerHTML=`<div class="ep ep-exercise">${top}<section class="panel">
    <div class="heading"><h2>载入${e.name}</h2>${pdf({...e,q:e.q+(i>=15?2:0)})}</div>
    <p>请先从 ETS 原题页保存这份 PDF。选入后即可在本页阅读、选答案和自动判分。</p>
    <p class="ep-note">文件只在本页读取，不上传。也可打开原题自行作答，完成后对照 ${pdf(e,true)}。</p>
    ${choose()}<small id="ep-note" role="status">${esc(message)}</small></section></div>`;
   return;
  }
  const answered=typeof grades[i]==='boolean',last=at===ids.length-1;
  const ok=Object.values(grades).filter(Boolean).length;
  const title=readings[e.id][i>=15?1:0];
  const passage=question.passage.map((s,j)=>j?`<p>${esc(s)}</p>`:`<h3>${esc(s)}</h3>`).join('');
  const answer=question.opts.map((s,n)=>{
   const letter='ABCD'[n], chosen=typed[i]===letter;
   const cls=answered?(letter===question.correct?'right':chosen?'wrong':''):chosen?'chosen':'';
   return `<button class="emc-opt ${cls}" data-mc="${letter}" aria-pressed="${chosen}" ${answered?'disabled':''}><b>${letter}</b><span>${esc(s)}</span></button>`;
  }).join('');
  view.innerHTML=`<div class="ep ep-exercise emc">
   ${top}
   <div class="heading emc-meta"><h2>${title}</h2><span>第 ${at+1} / ${ids.length} 题</span></div>
   ${meter(at+Number(answered),ids.length)}
   <div class="emc-split">
    <section class="panel emc-text">
     <div class="heading"><b>${i>=15?'学术阅读':'日常阅读'}</b>${ext(e.link+'#page='+question.source,'原文 p.'+question.source)}</div>
     <article lang="en">${passage}</article>
    </section>
    <section class="panel emc-work">
     <div class="heading"><b>原卷第 ${i+1} 题</b>${pdf({...e,q:question.page})}</div>
     <h3 lang="en">${esc(question.question)}</h3><div class="emc-options" lang="en">${answer}</div>
     ${answered?`<div class="emc-feedback ${grades[i]?'ok':'miss'}" role="status"><strong>${grades[i]?'回答正确':'你选了 '+typed[i]+'，正确答案为 '+question.correct}</strong>${pdf(e,true)}</div>`:''}
     <div class="ep-end"><b>答对 ${ok} / 已答 ${Object.keys(grades).length}</b>
      <button class="btn primary" data-mc="enter">${answered?(last?'本组结果':'下一题'):'提交'} ${icon('arrow',15)}</button></div>
     <small class="ep-note">A–D 选择 · Enter 提交，再按一次继续${saving?'':' · 未保存'}</small>
    </section>
   </div>
  </div>`;
 }
 function mcSummary(){
  const {entry:e,ids,grades}=round;
  round.finished=true;
  const missed=ids.filter(i=>!grades[i]);
  const again=entries.find(v=>v.id>e.id&&loaded.has(v.id)&&mcIds(v).length);
  view.innerHTML=`<div class="ep ep-exercise">
   <div class="heading"><a href="${dest(scope)}" class="inline">${icon('back',16)} 返回目录</a><small>${e.name} · 模块 ${e.module}</small></div>
   <section class="panel"><h2>本组答对 ${ids.length-missed.length} / ${ids.length} 题</h2>
    <div class="ep-numbers">${ids.map(i=>`<span class="${grades[i]?'ok':'miss'}">${i+1}</span>`).join('')}</div>
    <div class="flex">${missed.length?'<button class="btn" data-mc="retry">只练错题</button>':''}
     <a href="${dest(scope,again?.id)}" class="btn primary" data-mc-next>${again?'下一组':'返回目录'}</a>${pdf(e,true)}</div>
   </section></div>`;
 }
 function mcAction(code){
  if(!round||!mcMode()||!loaded.has(round.entry.id))return;
  const {ids,entry,grades,typed,at}=round;
  if(round.finished){
   if(code==='retry'){
    round={entry,ids:ids.filter(i=>!grades[i]),scope,typed:{},grades:{},at:0};
    choiceView();
   }else if(code==='enter')$('[data-mc-next]')?.click();
   return;
  }
  const i=ids[at];
  if(code==='enter'){
   if(typeof grades[i]==='boolean'){
    const tasks=loaded.get(entry.id).choices;
    if(at+1===ids.length)mcSummary();
    else{
     const same=tasks[i-10].source===tasks[ids[at+1]-10].source;
     round.at++;choiceView();
     if(same&&matchMedia('(max-width:850px)').matches){
      $('.emc-work').scrollIntoView({block:'start'});
      return;
     }
    }
    window.scrollTo(0,0);
   }else{
    if(!typed[i])return toast('请先选择答案');
    grades[i]=typed[i]===loaded.get(entry.id).choices[i-10].correct;
    saveGrades();choiceView();
   }
  }else if(typeof grades[i]!=='boolean'&&/^[ABCD]$/.test(code)){
   typed[i]=code;
   for(const button of $$('.emc-opt')){
    const active=button.dataset.mc===code;
    button.classList.toggle('chosen',active);button.setAttribute('aria-pressed',String(active));
   }
  }
 }
 function field(entry,i){
  const n=entry.gaps[i], val=round.typed[i]||'';
  return `<span class="slots" style="--count:${n}"><input class="ep-input" aria-label="第 ${i+1} 题，填写 ${n} 个字母" data-blank="${i}" maxlength="${n}" value="${esc(val)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="${i===round.ids.at(-1)?'done':'next'}"><span class="gap-lines" aria-hidden="true">${'<i></i>'.repeat(n)}</span></span>`;
 }
 function passage(data){
  const {entry,ids,checked,grades}=round;
  return `<div class="ep-passage" lang="en">${data.parts.map((s,i)=>{
   if(i===10)return esc(s);
   const word=esc(data.prefix[i]+data.answers[i]);
   if(!ids.includes(i))return esc(s)+word;
   const inside=checked?`<strong class="${grades[i]?'ok':'miss'}">${word}</strong>`:esc(data.prefix[i])+field(entry,i);
   return esc(s)+`<span class="word"><sup>${i+1}</sup>${inside}</span>`;
  }).join('')}</div>`;
 }
 function review(data){
  const {entry,ids,typed,grades}=round;
  return `<div class="ep-review">${ids.map(i=>{
   const status=grades[i];
   return `<div class="ep-row">
    <span>${i+1}.</span><span class="ep-answer">${esc(typed[i]||'未填')}</span>
    ${data?`<strong class="${status?'ok':'miss'}">${status?'✓':'✕'}　${esc(data.prefix[i])}<u>${esc(data.answers[i])}</u></strong>${entry.short.includes(i)?`<button class="inline" data-nb="collect:${esc((data.prefix[i]+data.answers[i]).toLowerCase())}">＋ 收词</button>`:''}`:
     `<div class="flex">${[true,false].map(v=>`<button class="chip ${v?'ok':'miss'}" aria-label="第 ${i+1} 题${v?'正确':'错误'}" aria-pressed="${status===v}" data-ep="${v?'right':'wrong'}:${i}">${v?'对':'错'}</button>`).join('')}</div>`}
   </div>`;
  }).join('')}</div>`;
 }
 function draw(){
  const {entry:e,ids,checked}=round,data=loaded.get(e.id);
  view.innerHTML=`<div class="ep ep-exercise">
   <div class="heading"><a href="${dest(scope)}" class="inline">${icon('back',16)} 返回目录</a><small>${e.name} · 模块 ${e.module} · ${scopes[scope]}</small></div>
   <section class="panel">
    <div class="heading"><h1>${e.title}</h1><div class="flex">${pdf(e)}${checked||!data?pdf(e,true):''}</div></div>
    <p class="muted">${data?(checked?'已还原正确拼写。下方列出你的答案和缺少的部分。':'只填缺少的字母。'+(ids.length<10?'本次未选的空已补全。':'')):
     checked?'打开答案页，按原卷题号逐项标记对错。':'打开原题页，对照原卷填缺少的字母。选入本机原卷即可在段落中作答。'}</p>
    ${data?passage(data):checked?'':`<div class="ep-sheet">${ids.map(i=>`<label><b>${i+1}.</b>${field(e,i)}</label>`).join('')}</div>
      <div class="flex">${choose()}<small id="ep-note" role="status">${esc(message)}</small></div>`}
    ${checked?review(data):''}
    <div class="ep-end">
     <b id="ep-score" role="status"></b>
     ${checked?'<button class="btn" data-ep="redo">重练本组</button><button class="btn primary" data-ep="next">继续</button>':
       `<button class="btn primary" data-ep="submit">${data?'提交判分':'核对答案'} ${icon('arrow',16)}</button>`}
    </div>
    <small class="ep-note">${checked?'按 Enter 继续':'填满自动跳格 · 空白时退格回上一格 · Enter 提交'} · 仅记本机正误</small>
   </section><p class="ep-note">ETS 官方练习卷 · PDF 第 ${e.q} 页 · © ETS ${data?'· 内容来自你选择的本地文件':''}</p>
  </div>`;
  score();
 }
 function score(){
  const {entry,ids,checked,typed,grades}=round;
  const done=ids.filter(i=>typed[i]?.length===entry.gaps[i]).length;
  const marked=ids.filter(i=>typeof grades[i]==='boolean').length;
  const ok=ids.filter(i=>grades[i]).length;
  $('#ep-score').textContent=!checked?`已填 ${done} / ${ids.length} 空`:marked<ids.length?`已核对 ${marked} / ${ids.length} 空`:`答对 ${ok} / ${ids.length} 空${saving?'':' · 未保存'}`;
  if(checked){
   const n=nextEntry();
   $('[data-ep="next"]').textContent=n?'下一篇':'返回目录';
  }
 }
 function nextEntry(){
  const e=round.entry;
  return entries.find(t=>t.id>e.id&&(!loaded.has(e.id)||loaded.has(t.id))&&selected(t).length);
 }
 function goNext(){
  if(round.ids.some(i=>typeof round.grades[i]!=='boolean'))return toast('请先对照答案页标记每一空');
  location.hash=dest(scope,nextEntry()?.id);
 }
 function check(){
  if(round.checked)return;
  const {entry,ids,typed,grades}=round;
  const data=loaded.get(entry.id);
  round.checked=true;
  if(data){
   for(const i of ids)grades[i]=typed[i]===data.answers[i];
   saveGrades();
  }
  draw();window.scrollTo(0,0);
 }
 function page(tabs){
  const [,,mode,id]=location.hash.split('/');
  if(EtsSkills.has(mode)){
   round=null;
   return EtsSkills.page({mode,tabs,entries,loaded,audio,choose,loading,message});
  }
  scope=Object.hasOwn(scopes,mode)||Object.hasOwn(typesMC,mode)?mode:'all';
  const entry=entries[Number(id)-1];
  if(mcMode()){
   if(round?.entry===entry&&round?.scope===scope)return round.finished?mcSummary():choiceView();
   if(!entry||!mcIds(entry).length)return directory(tabs);
   round={entry,scope,ids:mcIds(entry),typed:{},grades:{},at:0};
   return choiceView();
  }
  if(entry&&round?.entry===entry&&round.scope===scope){draw();return}
  if(!entry||!selected(entry).length){directory(tabs);return}
  round={entry,scope,ids:selected(entry),typed:{},grades:{},checked:false};
  draw();$('.ep-input')?.focus({preventScroll:true});
 }
 let currentTabs;
 function render(tabs){
  currentTabs=tabs;page(tabs);
  window.scrollTo(0,0);
 }
 async function load(files){
  if(loading||!files.length)return;
  const target=round?.entry;
  loading=true;
  const info=t=>{message=t;if($('#ep-note'))$('#ep-note').textContent=t};
  try{
   for(const btn of $$('[data-ep="import"],[data-ep="clear"]'))btn.disabled=true;
   let bad=0;
   const picked=[...files];
   if(picked.length>14){info('一次最多选 7 份原卷与 7 个原音 ZIP。');return}
   for(const [i,file] of picked.entries()){
    info(`正在读取 ${i+1} / ${picked.length}…`);
    try{
     if(/\.zip$/i.test(file.name)||file.type==='application/zip'){
      const {openAudio}=await import('./ets-media.js?v=1');
      const {volume,tracks}=await openAudio(file);
      audio.set(volume,tracks);
      continue;
     }
     const {readVolume}=await import('./ets-reader.js?v=3');
     const pairs=await readVolume(file,entries);
     for(const [id,data] of pairs)loaded.set(id,data);
    }catch(err){
     bad++;
     if(!/Unsupported (edition|size)/.test(err.message))throw err;
    }
   }
   info(bad?`${bad} 份未识别，请选择 ETS 原版 PDF 或未解压的原音 ZIP。`:
    target&&!loaded.has(target.id)?'载入了其他卷，请选择本篇对应的文件或返回目录。':'');
  }catch{
   info('读取失败。请使用新版浏览器打开网站，重试或对照原卷使用答题卡。');
  }finally{
   loading=false;
   if($('.es-root')&&!$('.es-study'))page(currentTabs);
   else if($('.ep-exercise')&&round&&!round.checked){
    if(mcMode())choiceView();else draw();
    if(message&&loaded.has(round.entry.id))toast(message);
    else if(loaded.has(round.entry.id))$('.ep-input')?.focus({preventScroll:true});
   }else if($('.ep-list'))directory(currentTabs);
  }
 }
 document.addEventListener('change',e=>{
  if(e.target.id==='ep-files')load(e.target.files);
 });
 document.addEventListener('click',e=>{
  const mc=e.target.closest('[data-mc]');
  if(mc&&!mc.disabled){mcAction(mc.dataset.mc);return}
  const target=e.target.closest('[data-ep]');
  if(!target||target.disabled)return;
  const [action,arg]=target.dataset.ep.split(':');
  if(action==='import'&&!loading){message='';$('#ep-files').click();return}
  if(action==='clear'&&!loading){loaded.clear();audio.clear();message='';page(currentTabs);return}
  if(!round)return;
  if(action==='submit')check();
  if(action==='next')goNext();
  if(action==='redo'){
   round.typed={};round.grades={};round.checked=false;
   draw();window.scrollTo(0,0);$('.ep-input')?.focus({preventScroll:true});
  }
  if(action==='right'||action==='wrong'){
   round.grades[Number(arg)]=action==='right';
   for(const btn of target.parentElement.children)btn.setAttribute('aria-pressed',String(btn===target));
   saveGrades();score();
  }
 });
 function input(el){
  const i=Number(el.dataset.blank);
  const full=round.typed[i]?.length===el.maxLength;
  round.typed[i]=el.value=el.value.replace(/[^a-z]/gi,'').toLowerCase().slice(0,el.maxLength);
  score();
  if(full||el.value.length!==el.maxLength||el!==document.activeElement)return;
  const fields=$$('.ep-input');
  fields.slice(fields.indexOf(el)+1).find(f=>f.value.length<f.maxLength)?.focus();
 }
 function back(e){
  const el=e.target;
  if(!el.matches('.ep-input')||el.value||e.isComposing||document.activeElement!==el)return;
  const fields=$$('.ep-input'),prev=fields[fields.indexOf(el)-1];
  if(prev){e.preventDefault();prev.focus();prev.setSelectionRange(prev.value.length,prev.value.length)}
 }
 document.addEventListener('input',e=>{if(e.target.matches('.ep-input')&&!e.isComposing)input(e.target)});
 document.addEventListener('compositionend',e=>{if(e.target.matches('.ep-input'))input(e.target)});
 document.addEventListener('beforeinput',e=>{if(e.inputType==='deleteContentBackward')back(e)});
 document.addEventListener('keydown',e=>{
  if(!round||!$('.ep-exercise')||dialog.open||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented)return;
  if(mcMode()){
   if(!loaded.has(round.entry.id)||e.target.closest('input,select,textarea')||e.key==='Enter'&&e.target.closest('a,button:not(.emc-opt)'))return;
   const code=e.key==='Enter'?'enter':e.key.toUpperCase();
   if(code==='enter'||/^[A-D]$/.test(code)){e.preventDefault();if(!e.repeat)mcAction(code)}
   return;
  }
  if(e.key==='Backspace')return back(e);
  if(e.key!=='Enter'||(e.target!==document.body&&!e.target.matches('.ep-input')))return;
  e.preventDefault();if(e.repeat)return;
  if(round.checked)return goNext();
  const empty=$$('.ep-input').find(f=>f.value.length<f.maxLength);
  if(empty){empty.focus();return}
  check();
 });
 return {render};
})();