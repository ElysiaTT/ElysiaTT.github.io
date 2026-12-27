'use strict';
// Keep the timed paper separate from ordinary practice, including drafts and statistics.
const Mock=(()=>{
 const storage='fluentlab-mock-v1';
 const sections=[0,1,3,2],minutes=[30,30,10,25];
 let paper,mode='',timer,deadlineTimer,dbPromise,volatile=false;
 const active=()=>!!mode,testing=()=>mode==='run';
 const remaining=()=>Math.max(0,Math.ceil((paper.end-Date.now())/1000));
 const pending=()=>paper&&!paper.finished&&remaining()>0;
 const rows=()=>paper.ids.map(id=>byId[id]);
 const marked=i=>paper.flags.includes(i);
 const label=()=>`第 ${paper.set} 套 · ${paper.name}`;
 const flagIcon='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M5 22V3c5-4 9 4 15 0v11c-6 4-10-4-15 0"/></svg>';
 const time=s=>s>=3600?pad(Math.floor(s/3600))+':'+fmt(s%3600):fmt(s);
 function restore(){
  try{
   const data=JSON.parse(localStorage.getItem(storage));
   paper=data?.ids?.length&&data.ids.every(id=>byId[id])?data:null;
  }catch{paper=null}
 }
 function savePaper(){
  try{localStorage.setItem(storage,JSON.stringify(paper));volatile=false}
  catch{if(!volatile)toast('本机存储不可用，刷新将丢失模考进度');volatile=true}
 }
 function status(q,i){
  const a=paper.answers[i];
  if(!a)return '未答';
  if(q.opts)return a.option===null?'未答':'已答';
  if(q.words){
   const words=gapWords(q);
   if(a.gaps.every((v,k)=>v.length===words[k].length-words[k].indexOf('_')))return '已答';
   return a.gaps.some(Boolean)?'未完成':'未答';
  }
  if(q.parts)return a.order.length===q.parts.length?'已答':a.order.length?'未完成':'未答';
  return (a.recording||a.speech?.trim()||a.essay.trim())?'已答':'未答';
 }
 function result(q,i){
  const a=paper.answers[i];
  if(status(q,i)==='未答')return '未答';
  if(self(q))return '待自评';
  const g=grade(q,a);
  return (Array.isArray(g)?g.every(Boolean):g)?'正确':'错误';
 }
 const completed=()=>rows().filter((q,i)=>status(q,i)==='已答').length;
 function sheet(review=false){
  const questions=rows();
  return sections.map(s=>{
   const cells=questions.map((q,i)=>{
    if(sub(q)!==s)return '';
    const state=review?result(q,i):status(q,i);
    const desc=`第 ${i+1} 题 · ${types[q.t][1]} · ${state}${marked(i)?' · 存疑':''}`;
    return `<button class="cell" data-state="${state}" title="${desc}" aria-label="${desc}" data-do="mockJump:${i}" ${active()&&run.i===i?'aria-current="step"':''}>${pad(i+1)}${marked(i)?flagIcon:''}</button>`;
   }).join('');
   return cells?`<section class="mock-section"><b>${subjects[s][0]}</b><div class="mock-grid">${cells}</div></section>`:'';
  }).join('');
 }
 function summary(){
  const n=completed(),total=paper.ids.length;
  return `已答 ${n} / ${total}　未完成或未答 ${total-n}　存疑 ${paper.flags.length}`;
 }
 function legend(review){
  return `<div class="mock-legend">${(review?['正确','错误','待自评','未答']:['已答','未完成','未答']).map(s=>`<span><i data-state="${s}"></i>${s}</span>`).join('')}<span>${flagIcon} 存疑</span></div>`;
 }
 function popup(title,body,wide=false){
  dialog.classList.toggle('mock-wide',wide);
  dialog.innerHTML=`<div class="heading"><h2>${title}</h2><button class="circle" data-do="close" aria-label="关闭">${icon('close')}</button></div>${body}`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
 }
 function showSheet(){
  const review=mode==='review';
  const nextIndex=predicate=>rows().map((q,i)=>i).sort((a,b)=>(a<=run.i)-(b<=run.i)).find(predicate);
  const unfinished=nextIndex(i=>status(byId[paper.ids[i]],i)!=='已答');
  const flag=nextIndex(marked);
  const shortcuts=`<div class="mock-links">${!review&&unfinished!=null?action('mockJump:'+unfinished,'定位未完成','inline'):''}${flag!=null?action('mockJump:'+flag,'定位存疑','inline'):''}</div>`;
  popup('答题卡',`<p class="muted">${summary()}</p>${legend(review)}${shortcuts}<div class="mock-scroll">${sheet(review)}</div>
   <div class="mock-dialog-foot">${review?'<a class="btn primary" href="#mock">返回报告</a>':`<b class="countdown"></b>${action('mockConfirm','统一交卷','btn primary')}`}</div>`,true);
  tick();
  $('[aria-current="step"]',dialog)?.scrollIntoView({block:'nearest'});
 }
 function chooseSet(){
  const subject=Number($('#mock-subject').value),set=Number($('#mock-set').value),branch=$('#mock-level').value;
  const qs=practice.filter(q=>q.src===set&&(subject===-1||sub(q)===subject)&&(q.level==='medium'||q.level===branch));
  return {ids:qs.map(q=>q.id),set,name:subject===-1?'全科模考':subjects[subject][0]+'模考',branch,subject};
 }
 function preview(reset){
  const data=chooseSet();
  if(reset)$('#mock-minutes').value=data.subject<0?minutes.reduce((a,b)=>a+b,0):minutes[data.subject];
  $('#mock-level').disabled=[2,3].includes(data.subject);
  $('#mock-outline').innerHTML=sections.map(s=>{
   const n=data.ids.filter(id=>sub(byId[id])===s).length;
   return n?`<div>${typeLogo(byId[data.ids.find(id=>sub(byId[id])===s)].t)}<div><b>${subjects[s][0]}</b><small>${n} 题</small></div></div>`:'';
  }).join('');
  $('#mock-total').textContent=`共 ${data.ids.length} 题`;
 }
 function lobby(){
  return `<div class="mock-page"><h1>正式模考</h1><p class="muted lead">自由切换题目，限时统一交卷。单词补全每篇计 1 题。</p>
  <section class="panel mock-builder">
   <div class="heading"><h2>组卷设置</h2><b id="mock-total"></b></div>
   <div class="mock-fields">
   <label>试卷<select id="mock-set">${[1,2,3,4,5].map(n=>`<option value="${n}">第 ${n} 套</option>`).join('')}</select></label>
   <label>范围<select id="mock-subject"><option value="-1">全科模考</option>${sections.map(s=>`<option value="${s}">${subjects[s][0]}单科</option>`).join('')}</select></label>
   <label>阅读与听力分支<select id="mock-level"><option value="easy">基础</option><option value="hard">进阶</option></select></label>
   <label>总时长（分钟）<input type="number" min="1" max="240" step="1" id="mock-minutes" required></label></div>
   <div id="mock-outline"></div>
   <p>倒计时从开始时算起，离开页面也会继续。到时自动交卷，关闭网页后会在下次打开时结算。</p>
   <p>作答、录音和最近一次报告保存在当前浏览器。开始新卷会替换上次报告和录音。交卷后可按题复盘，口语与作文可选 AI 批改。</p>
   <div class="mock-start"><small>Fluova 固定模拟卷 · 非自适应 · 自定义总时长</small>${action('mockStart','开始模考 '+icon('arrow'),'btn primary')}</div>
  </section></div>`;
 }
 function report(){
  const qs=rows(),counts=qs.map(result);
  const objective=qs.filter(q=>!self(q)).length,right=counts.filter(s=>s==='正确').length;
  const score=objective?`${right} / ${objective}`:'仅主观题';
  const metric=objective?'客观题答对 · '+Math.round(100*right/objective)+'%':'口语单独复盘';
  return `<section class="panel mock-report"><div class="heading"><h2>${label()} · 模考报告</h2><small>${paper.timeout?'时间到，已自动交卷':'已交卷'}</small></div>
   <div class="mock-metrics">${[[score,metric],[completed()+' / '+qs.length,'完成题数'],[paper.flags.length,'存疑'],[time(Math.floor((paper.finished-paper.start)/1000)),'总用时']].map(([value,text])=>`<div><b>${value}</b><small>${text}</small></div>`).join('')}</div>
   <p class="muted">点击题号查看作答与解析。客观题未答计错，补全单词整篇全对计 1 题。口语与作文单独复盘，不折算官方分数。</p>
   ${legend(true)}${sheet(true)}
   <div class="flex">${action('mockJump:0','从头复盘','btn primary')}${paper.flags.length?action('mockJump:'+paper.flags[0],'查看存疑题'):''}</div></section>`;
 }
 function render(subpath){
  window.scrollTo(0,0);
  if(!volatile)restore();
  schedule();
  if(paper&&!paper.finished&&!remaining())finish(true,false);
  if(subpath==='run'&&pending())return open('run',paper.i);
  if(subpath==='review'&&paper?.finished)return open('review',Number(location.hash.split('/')[2])||0);
  if(subpath)history.replaceState(null,'','#mock');
  if(pending()){
   view.innerHTML=`<section class="panel mock-report"><h1>${label()}进行中</h1><p>${summary()}</p><div class="flex"><b class="countdown"></b><a class="btn primary" href="#mock/run">继续模考</a>${action('mockConfirm','交卷')}</div></section>`;
   tick();timer=setInterval(tick,500);return;
  }
  view.innerHTML=(paper?.finished?report():'')+lobby();
  preview(true);
  $('.mock-fields').onchange=e=>preview(e.target.id==='mock-subject');
 }
 function begin(){
  const field=$('#mock-minutes');
  if(!field.reportValidity())return;
  const start=Date.now();
  paper={...chooseSet(),start,end:start+Number(field.value)*60000,i:0,answers:{},flags:[]};
  savePaper();schedule();
  audioDB().then(db=>db.transaction('recordings','readwrite').objectStore('recordings').clear()).catch(()=>{});
  location.hash='mock/run';
 }
 function open(which,i){
  mode=which;
  run={name:label(),ids:paper.ids,back:'#mock',checked:which==='review'};
  jump(i);
 }
 function jump(i){
  if(!Number.isInteger(i)||i<0||i>=paper.ids.length)i=0;
  dialog.close();
  run.i=i;
  if(testing()&&paper.i!==i){paper.i=i;savePaper()}
  else if(!testing())history.replaceState(null,'','#mock/review/'+i);
  run.answer=paper.answers[i];
  drawQuestion();
 }
 function store(){
  if(!testing()||!remaining())return;
  paper.answers[run.i]=ans;
  savePaper();
 }
 function next(){
  if(testing()&&item.opts&&ans.option===null)return toast('请选择答案，或点击下一题暂时跳过');
  if(testing()&&item.words){
   const empty=$$('.gap').find(el=>el.value.length<el.maxLength);
   if(empty){empty.focus();return}
  }
  click('mockNext');
 }
 function decorate(){
  const review=!testing(),i=run.i,last=i===run.ids.length-1;
  $('.practice').classList.add('mock-paper');
  $('.exam-tools').innerHTML=review?'<a class="btn" href="#mock">返回报告</a>':`<b class="exam-clock countdown" aria-label="剩余时间"></b>${action('mockConfirm','交卷','btn primary')}`;
  $('.exam-brand a').title=review?'返回报告':'暂离，计时继续';
  $('.exam-brand a').setAttribute('aria-label',$('.exam-brand a').title);
  if(review){
   showFeedback();
   if($('#spoken'))$('#spoken').value=ans.speech||'';
   if($('.record')){
    $('.record').remove();
    $('.speak .muted').textContent=ans.recording?'可回听本题录音。':'本题没有录音。';
    if(ans.speech)$('#spoken').value=ans.speech;
   }
   if(item.t>=10)$('#essay').placeholder='未作答';
  }else{
   if(!paper.answers[i])store();
   if(item.words&&matchMedia('(pointer:fine)').matches){
    const first=$$('.gap').find(el=>el.value.length<el.maxLength);
    first?.focus({preventScroll:true});
   }
   tick();clearInterval(timer);timer=setInterval(tick,500);
  }
  if(ans.recording)restoreAudio(i);
  $('.key-tips').innerHTML=action('mockCard',icon('grid',17)+' 答题卡','btn')+
    `<button class="btn mock-flag" data-do="mockFlag" aria-pressed="${marked(i)}">${flagIcon}<span>${marked(i)?'已存疑':'存疑'}</span></button>`+
    (review?`<b>${result(item,i)}</b>`:item.opts||item.words?`<span class="mock-hint">${item.opts?'A–D 选择 · ':''}Enter ${last?'检查试卷':'下一题'}</span>`:'');
  $('.actions').innerHTML=`<button class="btn" data-do="mockPrev" ${i===0?'disabled':''}>上一题</button>`+
    action('mockNext',last?(review?'看报告':'检查'):'下一题','btn primary');
 }
 function tick(){
  if(!paper||paper.finished)return;
  const left=remaining();
  if(!left)return finish(true);
  $$('.countdown').forEach(el=>{el.textContent=time(left);el.classList.toggle('ending',left<=60)});
 }
 function schedule(){
  clearTimeout(deadlineTimer);
  if(paper&&!paper.finished)deadlineTimer=setTimeout(tick,Math.max(0,paper.end-Date.now())+20);
 }
 function finish(timeout,redirect=true){
  if(!paper||paper.finished)return;
  paper.timeout=timeout||!remaining();
  paper.finished=paper.timeout?paper.end:Date.now();
  savePaper();clearTimeout(deadlineTimer);
  if(redirect&&location.hash.startsWith('#mock')){
   history.replaceState(null,'','#mock');
   refresh();
  }
 }
 function confirm(){
  popup('确认统一交卷？',`<p>${summary()}</p><p class="muted">剩余 <b class="countdown">${time(remaining())}</b>。交卷后不能修改答案。未答的客观题计错，仍可逐题查看解析。</p><div class="mock-dialog-foot">${action('close','继续检查')}${action('mockFinish','确认交卷','btn primary')}</div>`);
 }
 function click(cmd,i){
  if(cmd==='mockStart'){
   if(!$('#mock-minutes').reportValidity())return;
   if(paper?.finished)return popup('开始新试卷？',`<p>新试卷将替换当前报告和本次录音。</p><div class="mock-dialog-foot">${action('close','取消')}${action('mockBegin','开始新卷','btn primary')}</div>`);
   return begin();
  }
  if(cmd==='mockBegin')return begin();
  if(!paper)return;
  if(!paper.finished&&!remaining())return finish(true);
  if(cmd==='mockFlag'){
   paper.flags=marked(run.i)?paper.flags.filter(n=>n!==run.i):[...paper.flags,run.i].sort((a,b)=>a-b);
   $('.mock-flag').setAttribute('aria-pressed',marked(run.i));
   $('.mock-flag span').textContent=marked(run.i)?'已存疑':'存疑';
   savePaper();return;
  }
  if(cmd==='mockCard')return showSheet();
  if(recorder?.state==='recording')return toast('请先停止录音');
  if(cmd==='mockConfirm')return confirm();
  if(cmd==='mockFinish')return finish(false);
  if(cmd==='mockJump')return active()?jump(i):location.hash='mock/review/'+i;
  if(cmd==='mockPrev')return jump(run.i-1);
  if(cmd==='mockNext'){
   if(run.i+1<run.ids.length)return jump(run.i+1);
   if(testing())showSheet();else location.hash='mock';
  }
 }
 function leave(){
  clearInterval(timer);mode='';
  dialog.classList.remove('mock-wide');
 }
 // Audio stays on device and is never sent automatically.
 function audioDB(){
  return dbPromise??=new Promise((resolve,reject)=>{
   const req=indexedDB.open('fluentlab-mock-audio',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('recordings');
   req.onsuccess=()=>resolve(req.result);
   req.onerror=()=>reject(req.error);
  });
 }
 function capture(rec,chunks){
  if(!testing())return;
  const session=paper,i=run.i;
  rec.addEventListener('stop',async()=>{
   if(!chunks.length||session.start!==paper?.start)return;
   try{
    const db=await audioDB(),tx=db.transaction('recordings','readwrite');
    tx.objectStore('recordings').put(new Blob(chunks,{type:rec.mimeType}),[session.start,i]);
    tx.oncomplete=()=>{
     if(paper?.start!==session.start)return;
     paper.answers[i].recording=true;savePaper();
     if(location.hash==='#mock'&&paper.finished)refresh();
    };
    tx.onabort=()=>toast('录音未保存，请检查本机存储空间');
   }catch{toast('无法保存录音，请填写口述内容')}
  });
 }
 async function restoreAudio(i){
  const audio=$('audio');
  try{
   const db=await audioDB();
   const req=db.transaction('recordings').objectStore('recordings').get([paper.start,i]);
   req.onsuccess=()=>{
    if(!req.result||audio!==$('audio')||recUrl||recorder)return;
    recUrl=URL.createObjectURL(req.result);audio.src=recUrl;audio.hidden=false;
    if(mode==='review'){Coach.recorded(req.result);$('#spoken').value=ans.speech||''}
   };
  }catch{toast('无法读取本题录音')}
 }
 function init(){
  restore();schedule();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
  window.addEventListener('storage',e=>{
   if(e.key!==storage||volatile)return;
   restore();schedule();
   if(location.hash.startsWith('#mock'))refresh();
  });
  for(const event of ['click','keydown','beforeinput','input'])document.addEventListener(event,e=>{
   if(!testing()||remaining())return;
   e.preventDefault();e.stopImmediatePropagation();finish(true);
  },true);
 }
 // The application renderer resets media, dialogs and route-specific controls.
 const refresh=()=>window.render();
 return {init,active,testing,pending,render,leave,click,store,decorate,next,capture};
})();
