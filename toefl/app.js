'use strict';
const $ = (selector,scope=document)=>scope.querySelector(selector);
const $$ = (selector,scope=document)=>Array.from(scope.querySelectorAll(selector));
const view = $('#view'), dialog = $('dialog');
const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n=>String(n).padStart(2,'0');
const dateKey = (d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const fmt = sec=>`${pad(Math.floor(sec/60))}:${pad(sec%60)}`;
const meter = (val,total)=>`<div class="track"><div style="width:${Math.min(100,val*100/(total||1))}%"></div></div>`;
const icons={
 home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
 grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
 book:'M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm-2 16a2 2 0 0 1 2-2h13M9 3v8l3-2 3 2V3',
 bars:'M4 20V10m7 10V4m7 16v-7M2 21h20',
 link:'M9 4H4v16h16v-5M14 3h7v7m0-7-10 10',
 folder:'M2 6v12q0 2 2 2h16q2 0 2-2V8q0-2-2-2h-8L9 4H4q-2 0-2 2ZM2 10h20',
 arrow:'M4 12h16m-6-6 6 6-6 6',go:'m9 5 7 7-7 7',back:'m15 5-7 7 7 7',
 gear:'M10 2h4l.8 2.6 2 .9 2.5-1.1 2.1 3.5-2 2.1v4l2 2.1-2.1 3.5-2.5-1.1-2 .9L14 22h-4l-.8-2.6-2-.9-2.5 1.1-2.1-3.5 2-2.1v-4l-2-2.1 2.1-3.5 2.5 1.1 2-.9zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 clock:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 7v5l3 2',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 check:'m4 12 5 5L20 6',close:'M5 5l14 14m0-14L5 19',play:'M6 4l13 8-13 8Z', stop:'M5 5h14v14H5z',
 mic:'M8 6a4 4 0 1 1 8 0v6a4 4 0 1 1-8 0ZM5 11v1a7 7 0 1 0 14 0v-1M12 19v3m-4 0h8',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
 fire:'M13 2c4 4 0 7 3 9l2-4c6 9 1 15-6 15S1 15 7 9l1 4c4-4 0-7 5-11Z',
 volume:'M3 9h4l5-5v16l-5-5H3zM15 8q4 4 0 8m3-11q7 7 0 14',
 repeat:'M20 10a8 8 0 1 0 0 5M20 4v6h-6',
 star:'m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
 text:'M4 7V4h16v3M12 4v16M8 20h8', edit:'m4 15 12-12 5 5-12 12-6 1zM13 6l5 5',
 read:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14',
 headset:'M3 15v-3a9 9 0 1 1 18 0v3M3 14q0-2 2-2h3v9H5q-2 0-2-2zM21 14q0-2-2-2h-3v9h3q2 0 2-2z'
};
const icon=(k,size=19)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${k==='play'||k==='stop'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const action=(cmd,label,cls='btn')=>`<button class="${cls}" data-do="${esc(cmd)}">${label}</button>`;
const ext=(link,title,cls='inline')=>`<a class="${cls}" target="_blank" rel="noopener noreferrer" href="${esc(link)}">${esc(title)} ${icon('link',14)}</a>`;
const navs={home:['home','今日学习'],train:['repeat','专项训练'],bank:['grid','练习题库'],vocab:['read','背单词'],mock:['clock','模考'],wrong:['book','错题本'],stats:['bars','学习记录'],links:['folder','备考资源']};
const subIcons=['read','headset','mic','edit'];
const sourceName=n=>mockPapers[n-100]?`FluentLab · 第 ${n-100} 套`:n===0?'FluentLab 原创':n===6?'Tatoeba 复述':`Fluova · 第 ${n} 套`;
const own = bank.flatMap((rows,t)=>rows.map(([text,b,c,d],i)=>{
 const entry={id:'own-'+t+'-'+i,t,src:0};
 if(t===0)return {...entry,txt:text,words:b.split(' '),why:c};
 if(t===9)return {...entry,q:text,frame:b.split('|').map(()=>null),parts:b.split('|'),why:c};
 const content=t>=3&&t<=8?{audio:text.split('\n').map((line,k)=>[line,k%2?'male:us':'female:us'])}:{txt:text};
 if(t>=1&&t<=6){
  const correct=(i+3*t)%4,opts=c.slice();
  opts.unshift(...opts.splice(-correct||opts.length));
  return {...entry,...content,q:b,opts,correct,why:d};
 }
 return {...entry,...content,sample:t===7?'':b,why:t===7?b:c};
}));
const all=[...own,...practice];
// Keep unseen exam material out of daily practice while supporting reports, retries and sync.
const byId=Object.fromEntries(all.concat(...Object.values(mockPapers)).map(q=>[q.id,q]));
const byType=types.map((_,i)=>all.filter(q=>q.t===i));
const sub=q=>types[q.t][0];
const self=q=>[7,8,10,11].includes(q.t);
const key='fluentlab-v1';
let db={target:8,rate:1,marks:{},days:{},favorites:[],drafts:{},recent:[],runs:{}};
let saved=true;
try { Object.assign(db,JSON.parse(localStorage.getItem(key)||'{}')); } catch {saved=false}
function save(){
 Sync.track();
 try{localStorage.setItem(key,JSON.stringify(db));}catch{saved=false; toast('浏览器空间不足，当前进度仅在本页保留');}
 Sync.changed();
}
let toastTimer;
function toast(text){
 const el=$('#toast'); el.textContent=text;el.classList.add('visible');
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),3000);
}
const done=items=>items.filter(q=>db.marks[q.id]).length;
const wrong=()=>all.filter(q=>db.marks[q.id]?.retry).sort((a,b)=>db.marks[b.id].ts-db.marks[a.id].ts);
const recorded=()=>Object.keys(db.marks).filter(id=>byId[id]);
const ratio=(num,den)=>den?Math.round(num*100/den)+'%':'—';
const typeLogo=t=>`<span class="stamp s${types[t][0]}">${icon(subIcons[types[t][0]],21)}</span>`;
const todayDone=()=>db.days[dateKey()]?.count||0;
function week(){
 const date=new Date();
 date.setDate(date.getDate()-(date.getDay()+6)%7);
 return [...'一二三四五六日'].map(ch=>{
  const id=dateKey(date),num=db.days[id]?.count||0;
  date.setDate(date.getDate()+1);
  return `<div class="${id===dateKey()?'now':''}"><span>${ch}</span><i class="${num?'studied':''}" title="${id} · ${num} 题">${num?icon('check',15):''}</i></div>`
 }).join('');
}
function streak(){
 const d=new Date();let n=0;
 if(!todayDone()) d.setDate(d.getDate()-1);
 while(db.days[dateKey(d)]?.count){n++;d.setDate(d.getDate()-1)}
 return n;
}
const topicRow=(t,meta,cmd='type:'+t)=>action(cmd,`${typeLogo(t)}<span class="grow"><b>${types[t][1]}</b><small>${types[t][2]}</small></span><span class="muted">${meta}</span>${icon('go',16)}`,'row');
function subjectCards(){
 return subjects.map(([name,en],i)=>{
  const qs=all.filter(q=>sub(q)===i);
  return `<a href="#bank/${i}" class="subject s${i}"><img src="${i}.svg" alt=""><strong>${name}</strong><span>${en}</span><small>${done(qs)} / ${qs.length} 题</small>${icon('arrow',19)}</a>`
 }).join('');
}
function home(){
 const d=new Date(), n=todayDone(), ok=n>=db.target;
 const label=ok?'再练一组':n?'继续练习':'开始练习';
 const lastKey=Object.keys(db.runs).filter(k=>db.runs[k].i<db.runs[k].ids.length)
  .sort((a,b)=>db.runs[b].started-db.runs[a].started)[0];
 const last=db.runs[lastKey];
 const picks=[0,3,7,9].map((t,i)=>types.map((v,j)=>v[0]===i?j:null).filter(j=>j!=null)).map((group,i)=>group[(d.getDate()+i)%group.length]);
 const h=`<section class="hero">
 <div class="date">${icon('sun',20)} ${d.getMonth()+1} 月 ${d.getDate()} 日<span>·</span>星期${'日一二三四五六'[d.getDay()]}</div>
 <h1>${ok?'今日目标已达成！':'今日训练计划'}</h1>
 <p>已完成 <b>${n}</b> / ${db.target} 题 <i></i> ${ok?'保持节奏，明天继续':'听说读写综合练习'}</p>
 ${meter(n,db.target)}
 <div class="flex">${action('daily',label+icon('arrow',20),'btn primary start')}<a class="btn mock-entry" href="#mock">${icon('clock',18)} ${Mock.pending()?'继续模考':'正式模考'}</a></div>
 </section>`;
 const resume=last&&byId[last.ids[last.i]]?`<div class="resume">${icon('clock')}<b>上次练到</b> ${esc(last.name)} · 第 ${last.i+1} 题 ${action('resume:'+lastKey,'继续 '+icon('arrow',16),'inline')}</div>`:'';
 return h+resume+`<section class="block"><div class="heading"><h2>分科练习</h2><div class="flex"><a class="inline v-entry" href="#train">${icon('repeat',17)} 专项训练中心</a><a href="#bank" class="inline">全部题型 ${icon('go',15)}</a></div></div><div class="subjects">${subjectCards()}</div></section>
 <div class="columns block"><section class="panel">
 <div class="heading"><h2>推荐练习</h2>${action('change',icon('repeat',16)+' 换一组','inline')}</div>
 <div id="picks">${picks.slice(0,3).map(t=>topicRow(t,'5 题')).join('')}</div>
 </section><section class="panel weekly"><div class="heading"><h2>本周学习</h2><a href="#stats" class="inline">详情 ${icon('go',15)}</a></div>
 <div class="week">${week()}</div>
 <div class="metrics"><div><b>${streak()}</b> 天<small>连续学习</small></div><div><b>${recorded().length}</b> 题<small>累计已练</small></div><div><b>${wrong().length}</b> 题<small>待复习</small></div></div>
 <a class="summary" href="#wrong">${icon('book',17)} 复习错题 ${icon('arrow',17)}</a></section></div>`;
}

let list=[], filterSrc='all', searchText='', page=0,filterStatus='all';
function bankPage(id){
 const idx=/^[0-3]$/.test(id)?Number(id):-1;
 const tab=(i,title)=>`<a class="chip ${i===idx?'active':''}" href="#bank${i<0?'':'/'+i}">${title}</a>`;
 return `<h1>练习题库</h1><p class="muted lead">${all.length} 个练习 · 12 种题型 · 单词补全每篇计 1 题</p>${idx<=0?'<div class="flex"><a class="inline v-entry" href="#vocab">单词补全专项 · 背单词 ↗</a><a class="inline v-entry" href="#vocab/ets">ETS 新版四科练习 ↗</a></div>':''}
 <div class="filters block">${tab(-1,'全部科目')}${subjects.map(([name],i)=>tab(i,name)).join('')}
 <select id="source" aria-label="题目来源">${[['all','全部题源'],['sets','全部 Fluova 模拟题'],...[0,1,2,3,4,5,6].map(n=>[n,sourceName(n)])].map(([n,name])=>`<option value="${n}" ${String(n)===filterSrc?'selected':''}>${name}</option>`).join('')}</select></div>
 <div class="filters"><label class="search">${icon('search')}<input type="search" id="query" placeholder="搜索英文关键词或题型" value="${esc(searchText)}" aria-label="搜索题库"></label>
 <select id="status" aria-label="完成状态">${[['all','所有进度'],['new','未练习'],['seen','已练习'],['fav','已收藏']].map(([n,name])=>`<option value="${n}" ${n===filterStatus?'selected':''}>${name}</option>`).join('')}</select></div>
 <div id="results" data-sub="${idx}"></div>`
}
const abstract=q=>[q.q,q.txt,q.audio?.map(a=>a[0]).join(' '),q.intro].filter(Boolean).join(' ');
function results(){
 const idx=Number($('#results').dataset.sub);
 const s=searchText.trim().toLowerCase();
 list=all.filter(q=>(idx===-1||sub(q)===idx)
 &&(filterSrc==='all'||(filterSrc==='sets'?q.src>0&&q.src<6:q.src===Number(filterSrc)))
 &&(filterStatus==='all'||(filterStatus==='fav'?db.favorites.includes(q.id):Boolean(db.marks[q.id])===(filterStatus==='seen')))
 &&(!s||(abstract(q)+' '+types[q.t].slice(1).join(' ')).toLowerCase().includes(s)));
 const linear=db.runs.linear;
 const resume=linear&&linear.i<linear.ids.length&&linear.ids.length===list.length&&list.every((q,i)=>q.id===linear.ids[i]);
 const byOrder=list.length>1?action(resume?'resume:linear':'ordered',resume?'继续顺练':'按顺序练'):'';
 const head=`<div class="heading block bankHeading"><h2>匹配 ${list.length} 题</h2><div class="flex">${byOrder}${list.length?action('batch','随机练 '+Math.min(5,list.length)+' 题 '+icon('arrow',16),'btn primary'):''}</div></div>`;
 let grid=types.map(([i,name,en],t)=>{
  const pool=list.filter(q=>q.t===t);
  return !pool.length?'':action('pick:'+t,`${typeLogo(t)}<span class="grow"><b>${name}</b><small>${en}</small>${meter(done(pool),pool.length)}</span><small>${done(pool)} / ${pool.length}</small>${icon('go',16)}`,'panel topic');
 }).join('');
 $('#results').innerHTML=head+(!list.length?empty('没有匹配的练习','试着切换题源、科目或清除搜索词。',action('clearFilters','重置筛选')):`<div class="pair">${grid}</div><div class="block heading"><h2>按题选练</h2><span class="muted">点击任意题目开始</span></div>${itemList()}`);
}
function itemList(){
 const max=Math.ceil(list.length/10);page=Math.min(max-1,Math.max(0,page));
 return `<div class="panel">${list.slice(page*10,page*10+10).map(q=>{
  const m=db.marks[q.id],label=m?.retry?'待复习':m?'已完成':'';
  return action('one:'+q.id,`${typeLogo(q.t)}<span class="grow clamp"><b>${types[q.t][1]} <em>${sourceName(q.src)}</em></b><small>${esc(abstract(q))}</small></span><em class="${m?.retry?'red':''}">${label}</em>${icon('go',16)}`,'row')
 }).join('')}${max>1?`<div class="pagination"><button class="btn" data-do="prev" ${page===0?'disabled':''}>上一页</button>${page+1} / ${max}<button class="btn" data-do="more" ${page+1===max?'disabled':''}>下一页</button></div>`:''}</div>`;
}
const empty=(title,desc,cta)=>`<div class="panel empty"><span class="stamp s0">${icon('book',26)}</span><h2>${title}</h2><p class="muted">${desc}</p>${cta}</div>`;
function reviewPage(tab){
 const fav=tab==='fav';
 list=fav?db.favorites.map(id=>byId[id]).filter(Boolean):wrong();
 return `<h1>错题本</h1><div class="filters block"><a href="#wrong" class="chip ${fav?'':'active'}">待复习 · ${wrong().length}</a><a href="#wrong/fav" class="chip ${fav?'active':''}">我的收藏 · ${db.favorites.length}</a>${list.length?action('review','开始复习 '+icon('arrow',16),'btn primary'):''}</div>
 ${list.length?itemList():empty(fav?'暂无收藏':'暂时没有错题',fav?'练习时点击星标，就能在这里找到它。':'答错的客观题和标为待复习的口语、写作题会收在这里。','<a class="btn primary" href="#bank">去练习</a>')}`
}
function stats(){
 const days=Object.values(db.days);
 const total=k=>days.reduce((s,d)=>s+(d[k]||0),0);
 list=db.recent.map(id=>byId[id]).filter(Boolean);
 return `<div class="heading stats-top"><h1>学习记录</h1><div class="flex">${Sync.link()}<a class="btn" href="#mock/history">${icon('bars',16)} 模考历史</a></div></div><p class="lead muted">日常练习与模考单独统计。日常正确率只统计客观题提交，包含重练。</p>
 <div class="panel metrics block">${[[days.length,'学习天数'],[total('count'),'累计作答'],[recorded().length,'已练题目'],[ratio(total('right'),total('objective')),'客观题正确率']].map(([n,s])=>`<div><b>${n}</b><small>${s}</small></div>`).join('')}</div>
 <div class="block subjects">${subjectCards()}</div>
 ${Train.stats()}
 <div class="heading block"><h2>最近练习</h2>${action('backup','导出日常练习','inline')}</div>
 ${list.length?itemList():empty('还没有作答记录','从今天的训练计划开始。',action('daily','开始练习','btn primary'))}`;
}
function settings(){
 dialog.innerHTML=`<div class="heading"><h2>练习设置</h2>${action('close',icon('close'),'circle')}</div>
 <label>每日目标<select id="target">${[4,8,12,16,20].map(n=>`<option value="${n}" ${n===db.target?'selected':''}>${n} 题</option>`).join('')}</select></label>
 <label>英语朗读速度${rateSelect('settings-rate')}</label>
 <p class="muted">练习和模考默认保存在本机。启用同步后，学习记录和模考录音会加密备份到指定的私有仓库。</p>
 <div class="settings-sync">${Sync.link()}</div>
 ${action('connection','AI 批改设置 '+icon('arrow',16),'inline ai-settings')}
 ${action('saveSettings','保存设置','btn primary')}`;
 dialog.showModal();
}
const shuffled=items=>{
 const array=items.slice();
 for(let i=array.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[array[j],array[i]]=[array[i],array[j]]}
 return array;
};
function choose(items,n){
 const sorted=shuffled(items).sort((a,b)=>(db.marks[a.id]?.ts||0)-(db.marks[b.id]?.ts||0));
 return sorted.slice(0,n);
}
function daily(){
 const date=dateKey();
 const current=db.runs.daily;
 let left=db.target-todayDone();
 if(current?.date===date&&current.i<current.ids.length&&current.target===db.target&&current.ids.length-current.i===left)return launch('daily',current);
 const count=left>0?left:4;
 const batch=[];
 const rotation=[1,3,7,9,2,5,8,10,0,4,7,11,1,6,8,9];
 const offset=new Date().getDate()%4;
 for(let i=0;i<count;i++){
  let t=rotation[(i+offset*4)%rotation.length];
  const pool=byType[t].filter(q=>q.src!==6&&!batch.includes(q));
  batch.push(choose(pool,1)[0]);
 }
 start('daily',left>0?'今日训练计划':'加练一组',batch);
}
let run,runKey,item,ans,reviewing,recUrl,opened,elapsedTimer;
function start(key,name,qs){
 if(!qs.length)return toast('暂无练习');
 launch(key,{date:dateKey(),name,target:db.target,ids:qs.map(q=>q.id),i:0,back:location.hash||'#home',results:[]});
}
function launch(key,r){
 run=r;run.started=Date.now();runKey=key;db.runs[key]=run;db.last=key;save();
 if(location.hash==='#practice')render();else location.hash='practice';
}
const rateSelect=id=>`<select id="${id}" aria-label="英语朗读速度">${[.7,.85,1,1.15,1.3].map(r=>`<option value="${r}" ${r===db.rate?'selected':''}>${r}×</option>`).join('')}</select>`;

const transcript=q=>q.audio.map(([line])=>line).join('\n');
const splitBlanks=txt=>txt.split(/([a-zA-Z]+_+)/g);
const gapWords=q=>splitBlanks(q.txt).filter((_,i)=>i%2);
const countWords=txt=>(txt.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)||[]).length;
const answerText=(q,ordered=q.parts)=>{
 let i=0;
 return q.frame.map(word=>word??ordered[i++]).join(' ').replace(/\s+([.,?!])/g,'$1')+(q.src===0?'.':'')
};
function audioBlock(q){
 return `<div class="player">
 ${action('listen',icon('volume',21)+' 播放音频','btn primary listen')}
 <div class="wave" aria-hidden="true">${Array.from({length:48},(_,i)=>`<i style="height:${7+Math.abs(Math.sin(43*i)*Math.sin(i*.36))*30}px"></i>`).join('')}</div>
 ${rateSelect('speed')}</div>
 ${Mock.testing()?'':`<details id="transcript"><summary>查看原文</summary><div class="english">${esc(transcript(q))}</div></details>`}`
}
function fillBox(q){
 return `<div class="english passage fill">${splitBlanks(q.txt).map((w,i)=>{
  if(i%2===0)return esc(w);
  const prefix=w.split('_')[0];
  const len=w.length-w.indexOf('_'),n=(i-1)/2;
  const lines='<i></i>'.repeat(len);
  return `<span class="word">${esc(prefix)}<span class="slots" style="--count:${len}"><input class="gap" data-index="${n}" aria-label="第 ${n+1} 空，填写剩余 ${len} 个字母" maxlength="${len}" autocapitalize="off" autocomplete="off" spellcheck="false" value="${esc(ans.gaps[n])}"><span class="gap-lines" aria-hidden="true">${lines}</span></span></span>`;
 }).join('')}</div>`
}
function sentence(q){
 const tile=(label,cmd)=>action(cmd,esc(label),'tile');
 let pos=0;
 const line=q.frame.map(part=>{
  if(part!==null)return `<span>${esc(part)}</span>`;
  const i=pos++,idx=ans.order[i];
  return idx==null?'<span class="blank"></span>':tile(ans.tiles[idx],'drop:'+i);
 });
 return `<div class="english sentence">${line.join(' ')}${q.src===0?'.':''}</div><div class="tiles">${ans.tiles.map((word,i)=>ans.order.includes(i)?`<span class="tile hidden">${esc(word)}</span>`:tile(word,'tile:'+i)).join('')}</div>`
}
function gapCount(q){
 const words=gapWords(q);
 return ans.gaps.filter((v,i)=>v.length===words[i].length-words[i].indexOf('_')).length;
}
function paneTitle(label,meta=''){
 return `<div class="pane-title"><b>${label}</b><small>${meta}</small></div>`;
}
function questionBody(q){
 let material='',body='';
 if(q.audio){
  material=paneTitle('听力材料')+`<div class="audio-source"><img src="1.svg" alt="">${q.intro?`<p class="english intro">${esc(q.intro)}</p>`:''}${audioBlock(q)}</div>`;
 }else if(q.txt&&!q.words){
  const paragraphs=q.txt.split(/\n\n+/).map(p=>`<p>${esc(p)}</p>`).join('');
  material=paneTitle(q.opts?'阅读材料':'写作任务',countWords(q.txt)+' 词')+`<div class="english passage">${paragraphs}</div><div class="credit">${credit(q)}</div>`;
 }
 if(q.words){
  body=paneTitle('答题中',`已填 <span id="gap-count">${gapCount(q)}</span> / ${q.words.length} 空`)
   +'<p class="muted">根据上下文补全单词，每条短线填一个字母。</p>'+fillBox(q);
 }
 if(q.opts)body=paneTitle('单项选择',`<span id="pick-state">${ans.option===null?'未作答':'已选 '+'ABCD'[ans.option]}</span>`);
 if(q.q)body+=`<h3 class="english">${esc(q.q)}</h3>`;
 if(q.opts)body+=`<div class="choices">${q.opts.map((o,i)=>`<button class="choice english${ans.option===i?' chosen':''}" data-do="opt:${i}" aria-keyshortcuts="${'ABCD'[i]}" aria-pressed="${ans.option===i}"><i>${'ABCD'[i]}</i><span>${esc(o)}</span></button>`).join('')}</div>`;
 if(q.t===9)body+=`<p class="muted">点击词块完成回答，点击已选词块可以撤回。${q.extra?.length?'有多余词块。':''}</p><div id="arrange">${sentence(q)}</div>`;
 if(q.t>=10)body+=paneTitle(q.t===10?'撰写邮件':'参与讨论 · 建议至少 100 词',`建议 ${q.t===10?7:10} 分钟`)+`<textarea id="essay" spellcheck="false" aria-label="英文作答" placeholder="Write your response here…">${esc(ans.essay)}</textarea><small class="counter"><span id="wc">${countWords(ans.essay)} 词</span> · 自动保存草稿</small>`;
 if(q.t===7||q.t===8){
  const tip=Mock.testing()?'切题前请停止录音。录音保存在本机，启用同步后交卷时会加密备份。':'可直接开口练习，也可录音后回听。离开本题时录音会清除。';
  body+=paneTitle('录音作答',q.t===8?'建议 45 秒':'')+`<div class="speak"><h3>${q.t===7?'请尽量准确地复述原句':'请用英语回答问题'}</h3><p class="muted">${tip}</p>
 <div class="flex">${action('record',icon('mic')+' 开始录音','btn record')}<span id="recordTime"></span><audio controls hidden></audio></div></div>`;
  if(Mock.testing())body+=`<textarea id="mock-speech" aria-label="口述内容" placeholder="可选填口述内容…">${esc(ans.speech)}</textarea>`;
 }
 return `<div class="qbody${material?' split':''}">
 ${material?`<section class="paper material" tabindex="0" aria-label="题目材料">${material}</section>`:''}
 <section class="paper response" aria-label="作答区">${body}${self(q)&&!Mock.testing()?Coach.panel(q):''}<div id="feedback" role="status"></div></section></div>`;
}
function shortcuts(q){
 if(!q.opts&&!q.words)return '';
 const keys=q.opts?`${q.audio?'<span><kbd>P</kbd> 播放 / 停止</span>':''}<span><kbd>A</kbd> – <kbd>D</kbd> 选择或改选</span>`:'<span><kbd>⌫</kbd> 空白时退回上一空</span>';
 return `${keys}<span><kbd>Enter</kbd> 提交 · 再按继续</span>`;
}
function credit(q){
 if(mockPapers[q.src-100])return sourceName(q.src)+' · 原创模拟卷';
 if(!q.src)return 'FluentLab 原创练习';
 if(q.src===6)return ext('https://tatoeba.org/en/sentences/show/'+q.tid,'Tatoeba #'+q.tid)+' · '+ext(cc0,'CC0 1.0');
 return '改编自 © 2026 '+ext(fluova,'Fluova contributors')+' · '+ext(share,'CC BY-SA 4.0');
}
function setupPassageJump(){
 const jump=$('.passage-jump'),area=$('.qbody'),response=$('.response');
 const offset=()=>response.getBoundingClientRect().top-area.getBoundingClientRect().top;
 const atAnswer=()=>area.scrollTop>0&&(offset()<=24||area.scrollTop+area.clientHeight>=area.scrollHeight-1);
 const update=()=>{
  const label=atAnswer()?'看材料 ↑':'看答题区 ↓';
  if(jump.textContent!==label)jump.textContent=label;
 };
 jump.onclick=()=>{area.scrollTop=atAnswer()?0:area.scrollTop+offset()};
 area.addEventListener('scroll',update,{passive:true});
 update();
}
function drawQuestion(){
 stopMedia();
 if(run.i>=run.ids.length)return finish();
 item=byId[run.ids[run.i]];
 reviewing=false;
 const q=item;
 ans=run.answer||{option:null,order:[],tiles:shuffled([...(q.parts||[]),...(q.extra||[])]),gaps:(q.words||[]).map(()=>''),essay:Mock.active()?'':db.drafts[q.id]||''};
 opened=Date.now();
 const starred=db.favorites.includes(q.id);
 document.body.classList.add('in-exam');
 view.innerHTML=`<div class="practice">
 <div class="exam-top"><div class="exam-bar">
 <div class="exam-brand"><a href="${esc(run.back)}" class="circle" title="退出练习" aria-label="退出练习">${icon('back',20)}</a>
 <span class="logo"><img src="logo.svg" alt="" width="32" height="32">FluentLab</span></div>
 <div class="exam-progress"><b>${esc(run.name)}</b>${meter(run.i+1,run.ids.length)}<span><strong>${pad(run.i+1)}</strong> / ${pad(run.ids.length)}</span></div>
 <div class="exam-tools">
 <button class="circle star ${starred?'filled':''}" data-do="star" aria-pressed="${starred}" aria-label="收藏题目" title="收藏题目">${icon('star',21)}</button>
 <button class="circle" data-do="settings" aria-label="练习设置" title="练习设置">${icon('gear',20)}</button>
 <span class="exam-clock" title="本题用时">${icon('clock',17)}<span id="elapsed">00:00</span></span></div></div></div>
 <div class="exam-space${q.words||q.parts?' narrow':''}">
 <div class="qhead">${typeLogo(q.t)}<h1>${types[q.t][1]}</h1><span>${types[q.t][2]}</span>
 <div class="credit">${credit(q)}</div>
 ${q.txt&&!q.words?'<button class="passage-jump">看答题区 ↓</button>':''}</div>
 ${questionBody(q)}
 </div>
 <div class="exam-bottom"><div class="exam-bar"><div class="key-tips">${shortcuts(q)}</div>
 <div class="actions">${action('skip','稍后再练','inline')}${action('submit',self(q)?'查看参考与自评':'提交答案','btn primary')}</div></div></div>
 </div>`;
 window.scrollTo(0,0);
 if($('.passage-jump'))setupPassageJump();
 if(Mock.active())return Mock.decorate();
 elapsedTimer=setInterval(()=>{if($('#elapsed'))$('#elapsed').textContent=fmt(Math.floor((Date.now()-opened)/1000))},1000);
 if(run.checked)showFeedback();
 else if(q.words&&matchMedia('(pointer:fine)').matches)$('.fill .gap:enabled')?.focus({preventScroll:true});
}
function storeAnswer(){
 if(Mock.active())return Mock.store();
 run.answer=ans;
 if(item.t>=10)db.drafts[item.id]=ans.essay;
 save();
}
function grade(q,a){
 if(q.opts)return q.correct===a.option;
 if(q.words)return gapWords(q).map((w,i)=>{
  const typed=a.gaps[i].trim().toLowerCase(),word=q.words[i].toLowerCase();
  return typed===word||w.split('_')[0].toLowerCase()+typed===word;
 });
 if(q.parts){
  const line=answerText(q,a.order.map(i=>a.tiles[i]));
  return [answerText(q),...(q.accept||[])].includes(line);
 }
 return null;
}
const tips={
 7:'听一遍原句，再对照录音检查冠词、介词、单复数和动词词尾。保持原句的语序与含义。',
 8:'先直接回答问题，再给一个具体的理由或例子。回听时检查停顿是否自然。',
 10:'检查三个任务点是否完整，语气是否适合收件人，是否有称呼、明确的请求或建议以及落款。',
 11:'检查是否表明立场、回应讨论，并用具体例子补充新观点。'
};
const interviewTips={factual:'开头直接给出事实，再补充一个细节。',experience:'交代背景、行动和结果，留意过去时。',opinion:'先说立场，再用经历说明理由。',prediction:'先给出预测，用现实趋势解释原因。'};
function showFeedback(){
 clearInterval(elapsedTimer);
 reviewing=true;
 if(!run.checked)run.elapsed=Math.floor((Date.now()-opened)/1000);
 if($('#elapsed'))$('#elapsed').textContent=fmt(run.elapsed||0);
 $('.key-tips').innerHTML=item.opts||item.words?'<span><kbd>Enter</kbd> '+(run.i+1<run.ids.length?'下一题':'查看结果')+'</span>':'';
 const q=item,g=grade(q,ans);
 let ok=g,correctText='';
 if(q.words){
  ok=g.every(Boolean);
  $('.pane-title b').textContent='答案解析';
  $$('.gap').forEach((box,i)=>box.classList.add(g[i]?'good':'bad'));
  const words=gapWords(q);
  correctText=`填对 ${g.filter(Boolean).length} / ${q.words.length} 空<div class="wordlist">${q.words.map((w,i)=>{
   const typed=ans.gaps[i]?words[i].split('_')[0]+ans.gaps[i]:'未填';
   return `<span><small>${pad(i+1)}</small> ${g[i]?icon('check',15):`<del class="red">${esc(typed)}</del> →`} <b>${esc(w)}</b></span>`;
  }).join('')}</div>`;
 }
 if(q.opts){
  $('#pick-state').textContent='你的答案 '+'ABCD'[ans.option];
  $$('.choice').forEach((el,i)=>{
   if(i===q.correct) el.classList.add('good');
   else if(i===ans.option)el.classList.add('bad');
  });
  if(ans.option===null)$('#pick-state').textContent='未作答';
  correctText=`正确答案 · ${'ABCD'[q.correct]}<div class="english">${esc(q.opts[q.correct])}</div>`;
 }
 if(q.parts)correctText='参考语序<div class="english">'+esc(answerText(q))+'</div>';
 if(q.audio)$('#transcript').open=true;
 if(q.sample)correctText=`${q.t>=10&&q.src===0&&Number(q.id.split('-')[2])>=4?'示例句 · 可沿这个思路展开':'参考表达'}<div class="english">${esc(q.sample)}</div>`;
 if(q.t===7)correctText=`<div class="english">${esc(transcript(q))}</div>`;
 $$('.gap,.choice,.tile,#essay').forEach(el=>el.disabled=true);
 const advice=q.why||interviewTips[q.tip]||'';
 if(q.words&&!Mock.active())correctText+=Vocab.feedback(q,g);
 $('#feedback').innerHTML=`<div class="feedback ${ok===false?'miss':''}"><h3>${ok===null?'对照自评':ok?'回答正确':'需要再练习'}</h3>
 ${correctText} ${advice?`<p>${esc(advice)}</p>`:''}
 ${self(q)?`<p>${tips[q.t]}</p>`:''}</div>`;
 $('.actions').innerHTML=self(q)?action('retry','待复习')+action('master','已掌握 '+icon('arrow',17),'btn primary'):action('next',(run.i+1<run.ids.length?'下一题':'查看结果')+icon('arrow',17),'btn primary');
 if(!run.checked){
  run.checked=true;run.answer=ans;
  if(!self(q))commit(ok);else save();
 }
 if(!Mock.active())$('#feedback').scrollIntoView({behavior:'smooth',block:'nearest'});
}
function submit(){
 if(recorder?.state==='recording')return toast('请先停止录音');
 if(item.opts&&ans.option===null)return toast('请先选择一个答案');
 if(item.parts&&ans.order.length<item.parts.length)return toast('请把句子补充完整');
 if(item.words&&!ans.gaps.some(x=>x.trim()))return toast('请至少填写一空');
 if(item.t>=10&&!countWords(ans.essay))return toast('请先写下你的回答');
 showFeedback();
}
function commit(ok){
 const day=db.days[dateKey()]??={count:0,objective:0,right:0};
 day.count++;
 if(!self(item)){day.objective++;if(ok)day.right++}
 db.marks[item.id]={retry:!ok,ts:Date.now()};
 if(item.words&&!ok)Vocab.misses(item,grade(item,ans));
 db.recent=[item.id,...db.recent.filter(id=>id!==item.id)].slice(0,60);
 run.results.push({id:item.id,ok});
 save();
}
function advance(){
 delete run.answer;delete run.checked;delete run.elapsed;run.i++;
 save();drawQuestion();
}
function finish(){
 document.body.classList.remove('in-exam');
 const retry=run.results.filter(r=>!r.ok);
 item=null;
 view.innerHTML=`<section class="panel empty finish"><span class="stamp s0">${icon('check',30)}</span>
 <h1>本组练习结束</h1><p class="muted">完成 ${run.results.length} 题 · 待复习 ${retry.length} 题 · 跳过 ${run.ids.length-run.results.length} 题</p>
 <div class="flex"><a class="btn" href="${esc(run.back)}">返回</a>${retry.length?action('again','重练错题','btn primary'):'<a href="#bank" class="btn primary">继续选题</a>'}</div></section>`;
 window.scrollTo(0,0);
}

const synth=window.speechSynthesis;
let utterance,recorder,recordTimer,speechTimer,requestNo=0;
const stopTracks=stream=>stream?.getTracks().forEach(track=>track.stop());
function stopSpeaking(){
 if(utterance){
  utterance.onend=utterance.onerror=utterance.onstart=null;
  synth.cancel();utterance=null;
 }
 clearTimeout(speechTimer);
 $('.listen')?.classList.remove('playing');
 if($('.listen'))$('.listen').innerHTML=icon('volume',21)+' 播放音频';
}
function stopMedia(){
 EtsSkills.leave();
 Train.stop();
 Coach.reset();
 stopSpeaking();clearInterval(elapsedTimer);clearInterval(recordTimer);requestNo++;
 if(recorder){
  recorder.onstop=null;
  if(recorder.state==='recording')recorder.stop();
  stopTracks(recorder.stream);recorder=null;
 }
 if(recUrl){URL.revokeObjectURL(recUrl);recUrl=null}
}
function listen(after){
 if(utterance)return stopSpeaking();
 if(recorder?.state==='recording')return toast('请先停止录音');
 $('audio')?.pause();
 const fallback=()=>{Train.stop();stopSpeaking();if(!$('#transcript'))return toast('朗读不可用，请检查设备的英文语音设置');$('#transcript').open=true;toast('英语朗读不可用，已为你展开原文。可检查设备语音设置。')};
 if(!synth||!window.SpeechSynthesisUtterance)return fallback();
 const voices=synth.getVoices().filter(v=>/^en\b/i.test(v.lang));
 const lines=item.audio.flatMap(([text,speaker])=>text.split(/(?<=[.?!])\s+(?=[A-Z])/).map(line=>[line,speaker]));
 function speak(){
  if(!lines.length){stopSpeaking();after?.();return}
  const [line,speaker]=lines.shift();
  const code=({au:'AU',uk:'GB',gb:'GB',us:'US'})[speaker?.split(':')[1]]||'US';
  const lang='en-'+code, male=speaker?.startsWith('male');
  const matches=voices.filter(v=>v.lang.toUpperCase().replace('_','-')===lang.toUpperCase());
  const pool=matches.length?matches:voices;
  const u=new SpeechSynthesisUtterance(line);
  if(pool.length)u.voice=pool.find(v=>(male?/David|Mark|Daniel|Guy|Alex|James|Male\b/i:/Zira|Samantha|Jenny|Aria|Karen|Susan|Female\b/i).test(v.name))||pool[male&&pool.length>1?1:0];
  u.lang=u.voice?.lang||lang;u.rate=db.rate;
  if(item.t===4)u.pitch=male?.9:1.08;
  u.onerror=fallback;
  u.onstart=()=>clearTimeout(speechTimer);
  u.onend=()=>{clearTimeout(speechTimer);speak()};
  utterance=u;
  speechTimer=setTimeout(fallback,8000);
  try{synth.speak(u)}catch{fallback()}
 }
 $('.listen').innerHTML=icon('stop',17)+' 停止播放';
 $('.listen').classList.add('playing');
 speak();
}
async function record(){
 if(recorder?.state==='recording'){recorder.stop();return}
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return toast('此浏览器不支持录音，可直接口述后自评');
 stopSpeaking();
 const request=++requestNo,button=$('.record');
 let stream;
 button.disabled=true;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(request!==requestNo||reviewing){stopTracks(stream);return}
  $('audio').pause();
  const rec=new MediaRecorder(stream),chunks=[],started=Date.now();
  Mock.capture(rec,chunks);
  recorder=rec;
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  rec.onstop=()=>{
   stopTracks(stream);
   if(request!==requestNo)return;
   clearInterval(recordTimer);
   if(recUrl)URL.revokeObjectURL(recUrl);
   const blob=new Blob(chunks,{type:rec.mimeType});
   Coach.recorded(blob);
   recUrl=URL.createObjectURL(blob);
   const audio=$('audio');audio.src=recUrl;audio.hidden=false;
   button.innerHTML=icon('repeat',17)+' 重新录音';button.classList.remove('red');
  };
  rec.start();Coach.recorded(null);button.innerHTML=icon('stop',16)+' 停止录音';button.classList.add('red');
  $('#recordTime').textContent='00:00';
  recordTimer=setInterval(()=>{
   const n=Math.floor((Date.now()-started)/1000);
   $('#recordTime').textContent=fmt(n);
   if(n>=120&&rec.state==='recording')rec.stop();
  },500);
 }catch{stopTracks(stream);toast('无法使用麦克风，请检查权限，或直接口述后自评')}
 finally{button.disabled=false}
}
function backup(){
 const a=document.createElement('a');
 const out=new Blob([JSON.stringify(db,null,2)],{type:'application/json'});
 a.href=URL.createObjectURL(out);a.download='FluentLab-'+dateKey()+'.json';a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function render(){
 Mock.leave();
 stopMedia();item=null;
 document.body.classList.remove('in-exam');
 dialog.close();
 let [path,subpath]=location.hash.slice(1).split('/');
 if(!Object.hasOwn(navs,path)&&path!=='practice'&&path!=='sync')path='home';
 if(path==='practice'){
  runKey=db.last;run=db.runs[runKey];
  if(!run||!run.ids.every(id=>byId[id])){location.replace('#home');return}
 }
 const active=path==='sync'?'stats':path==='practice'?run.back.split('/')[0].slice(1):path;
 $('nav').innerHTML=Object.entries(navs).map(([id,[symbol,text]])=>`<a href="#${id==='vocab'?'vocab/book':id}" aria-label="${text}" ${active===id?'aria-current="page"':''}>${icon(symbol,18)}<span class="nav-long">${text}</span><span class="nav-short" aria-hidden="true">${({home:"今日",train:"专项",bank:"题库",vocab:"背词",mock:"模考",wrong:"错题",stats:"记录",links:"资料"})[id]}</span></a>`).join('');
 document.title=(navs[path]?.[1]||'练习中')+' · FluentLab';
 if(path==='train')return Train.page(subpath);
 if(path==='sync')return Sync.page();
 if(path==='vocab')return Vocab.page(subpath);
 if(path==='mock')return Mock.render(subpath);
 if(path==='practice'){drawQuestion();return}
 if(path!=='bank'){filterSrc=filterStatus='all';searchText=''}
 page=0;
 view.innerHTML=({bank:bankPage,home,links:resources,wrong:reviewPage,stats})[path](subpath);
 if(path==='bank')results();
 if(!saved)view.insertAdjacentHTML('afterbegin','<p class="red">本地保存不可用。请检查浏览器的存储设置。</p>');
 window.scrollTo(0,0);
}
function updateGap(el){
 const i=Number(el.dataset.index);
 const wasFull=ans.gaps[i].length>=el.maxLength;
 const letters=el.value.replace(/[^a-z]/gi,'').slice(0,el.maxLength);
 if(letters!==el.value)el.value=letters;
 ans.gaps[i]=letters;
 $('#gap-count').textContent=gapCount(item);
 storeAnswer();
 if(wasFull||letters.length!==el.maxLength||document.activeElement!==el)return;
 const next=$$('.fill .gap').slice(i+1).find(box=>!box.disabled&&box.value.length<box.maxLength);
 if(next){
  next.focus();
  next.setSelectionRange(next.value.length,next.value.length);
 }
}
function backToPreviousGap(e){
 const el=e.target;
 if(e.isComposing||!el.matches('.fill .gap:enabled')||el.value||el!==document.activeElement)return;
 const previous=$$('.fill .gap')[Number(el.dataset.index)-1];
 if(!previous||previous.disabled)return;
 e.preventDefault();
 previous.focus();
 previous.setSelectionRange(previous.value.length,previous.value.length);
}
document.addEventListener('keydown',e=>{
 if(e.key==='Backspace'&&!e.ctrlKey&&!e.altKey&&!e.metaKey)backToPreviousGap(e);
 if(!(item?.words||item?.opts)||dialog.open||e.defaultPrevented||e.isComposing||e.keyCode===229)return;
 if(e.ctrlKey||e.altKey||e.metaKey||e.target.isContentEditable)return;
 if(item.opts&&!e.target.closest('input,textarea,select')){
  const key=e.key.toUpperCase();
  if(key==='P'&&item.audio){
   e.preventDefault();
   if(!e.repeat)listen();
   return;
  }
  if(!reviewing&&/^[A-D]$/.test(key)){
   const option=$$('.choices .choice')['ABCD'.indexOf(key)];
   if(!option)return;
   e.preventDefault();
   if(!e.repeat){
    option.click();
    option.focus();
   }
   return;
  }
 }
 if(e.key!=='Enter'||e.shiftKey)return;
 if(e.target!==document.body&&!e.target.matches('.fill .gap,.choice.chosen,.actions [data-do="next"],.actions [data-do="submit"],.actions [data-do="mockNext"]'))return;
 e.preventDefault();
 if(e.repeat)return;
 if(Mock.active())return Mock.next();
 if(reviewing){
  advance();
  $('.fill .gap')?.focus();
  return;
 }
 const empty=$$('.fill .gap').find(box=>box.value.length<box.maxLength);
 if(empty){
  empty.focus();
  empty.setSelectionRange(empty.value.length,empty.value.length);
  return;
 }
 submit();
 $('.actions [data-do="next"]')?.focus({preventScroll:true});
});
// Some mobile keyboards only signal deletion through beforeinput.
document.addEventListener('beforeinput',e=>{
 if(e.inputType==='deleteContentBackward')backToPreviousGap(e);
});
document.addEventListener('compositionend',e=>{
 if(e.target.matches('.gap'))updateGap(e.target);
});
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='query'){searchText=el.value;page=0;results()}
 if(el.id==='mock-speech'){ans.speech=el.value;storeAnswer()}
 if(el.id==='essay'){ans.essay=el.value;$('#wc').textContent=countWords(el.value)+' 词';storeAnswer();Coach.edited()}
 if(el.matches('.gap')&&!e.isComposing)updateGap(el);
});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='source'||el.id==='status'){
  if(el.id==='source')filterSrc=el.value;else filterStatus=el.value;
  page=0;results();
 }
 if(el.id==='speed'){db.rate=Number(el.value);stopSpeaking();save()}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]');
 if(!b||b.disabled)return;
 const [cmd,key]=b.dataset.do.split(':'),i=Number(key);
 if(cmd.startsWith('mock'))return Mock.click(cmd,i);
 switch(cmd){
  case 'change':{
   const exclude=$$('#picks .row').map(r=>Number(r.dataset.do.split(':')[1]));
   const ids=shuffled(types.map((_,t)=>t).filter(t=>!exclude.includes(t)));
   $('#picks').innerHTML=ids.slice(0,3).map(t=>topicRow(t,'5 题')).join('');break;
  }
  case 'settings':settings();break;
  case 'connection':Coach.settings();break;
  case 'close':dialog.close();break;
  case 'saveSettings':
   db.target=Number($('#target').value);db.rate=Number($('#settings-rate').value);
   save();dialog.close();
   if($('#speed')){stopSpeaking();$('#speed').value=String(db.rate)}
   if($('.hero'))render();
   toast('设置已保存');break;
  case 'backup':backup();break;
  case 'clearFilters':
   filterSrc=filterStatus='all';searchText='';
   if(location.hash==='#bank')render();else location.hash='bank';break;
  case 'more': case 'prev':{
   page+=cmd==='more'?1:-1;
   const panel=$('.pagination').parentElement;
   const parent=panel.parentElement;
   panel.outerHTML=itemList();
   $('.pagination',parent).parentElement.scrollIntoView({block:'start'});break;
  }
  case 'daily':daily();break;
  case 'resume':launch(key,db.runs[key]);break;
  case 'batch':start('mix','综合练习',choose(list,5));break;
  case 'ordered':start('linear','顺序练习',list);break;
  case 'review':start('review','复习练习',list.slice(0,10));break;
  case 'one':start('single','单题练习',[byId[key]]);break;
  case 'pick':case 'type':{
   const pool=cmd==='pick'?list.filter(q=>q.t===i):byType[i];
   start('topic',types[i][1],choose(pool,5));break;
  }
  case 'star':{
   const on=!db.favorites.includes(item.id);
   db.favorites=on?[item.id,...db.favorites]:db.favorites.filter(id=>id!==item.id);
   b.classList.toggle('filled',on);b.setAttribute('aria-pressed',on);
   save();toast(on?'已加入我的收藏':'已取消收藏');break;
  }
  case 'opt':
   ans.option=i;
   $('#pick-state').textContent='已选 '+'ABCD'[i];
   $$('.choice').forEach((el,j)=>{
    el.classList.toggle('chosen',i===j);
    el.setAttribute('aria-pressed',i===j);
   });
   storeAnswer();break;
  case 'tile':case 'drop':
   if(cmd==='drop')ans.order.splice(i,1);
   else if(ans.order.length<item.parts.length)ans.order.push(i);
   else return toast('先点击上方词块撤回，再替换');
   $('#arrange').innerHTML=sentence(item);storeAnswer();break;
  case 'listen':listen();break;
  case 'record':record();break;
  case 'submit':submit();break;
  case 'retry':case 'master':commit(cmd==='master');advance();break;
  case 'skip':case 'next':advance();break;
  case 'again':start('retry','重练错题',run.results.filter(x=>!x.ok).map(r=>byId[r.id]));break;
 }
});
$('[data-do="settings"]').innerHTML=icon('gear',21);
window.addEventListener('hashchange',render);
window.addEventListener('pagehide',stopMedia);
window.addEventListener('pageshow',e=>{if(e.persisted)render()});
synth?.getVoices();Coach.init();Mock.init();Sync.init();render();
