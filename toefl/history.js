'use strict';
function MockHistory({result,popup,begin,pending,time}){
 const link=`<a class="btn history-link" href="#mock/history">${icon('bars',16)} 模考历史</a>`;
 const label=p=>p.retry?'错题重练':`第 ${Number(p.set)} 套 · ${esc(p.name)}`;
 const stamp=(t,short=false)=>{
  const d=new Date(t),day=pad(d.getMonth()+1)+'/'+pad(d.getDate());
  return short?day:`${d.getFullYear()}/${day} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
 };
 const warn=()=>toast('模考历史存储不可用，请检查浏览器空间。原卷仍保留在本机。');
 let connection,storageIssue=false;
 function database(){
  return connection??=new Promise((resolve,reject)=>{
   const open=indexedDB.open('fluentlab-mock-history',1);
   open.onupgradeneeded=()=>open.result.createObjectStore('papers',{keyPath:'start'});
   open.onsuccess=()=>resolve(open.result);
   open.onerror=()=>reject(open.error);
  });
 }
 async function transaction(value,id){
  const db=await database();
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('papers',value?'readwrite':'readonly');
   const store=tx.objectStore('papers');
   const request=value?store.put(value):id==null?store.getAll():store.get(id);
   tx.oncomplete=()=>resolve(request.result);
   tx.onabort=()=>reject(tx.error);
  });
 }
 // One record per sitting. Reopening a v1 report, adding a flag or finishing
 // an audio write updates that same sitting, never a different paper.
 const save=p=>p?.finished?transaction(p):Promise.resolve();
 async function find(id,current){
  if(current?.finished&&id===current.start)return current;
  try{return await transaction(null,id)}catch{warn()}
 }
 async function load(current){
  let records=[];
  try{records=await transaction();storageIssue=false}
  catch{storageIssue=true;warn()}
  const byStart=new Map(records.map(p=>[p.start,p]));
  if(current?.finished)byStart.set(current.start,current);
  return [...byStart.values()].sort((a,b)=>a.finished-b.finished||a.start-b.start);
 }
 const percentage=(n,total)=>total?Math.round(n*100/total)+'%':'—';
 function summarize(p){
  const entries=[];
  p.ids.forEach((id,i)=>{
   const q=byId[id];
   if(q&&!self(q))entries.push({q,outcome:result(q,i,p)});
  });
  const right=entries.filter(e=>e.outcome==='正确').length;
  return {p,entries,right,total:entries.length,rate:percentage(right,entries.length)};
 }
 function curve(data){
  if(!data.length)return '<p class="hist-empty">暂无客观题成绩。口语和作文可在报告内单独复盘。</p>';
  const latest=data.at(-1),prev=data.at(-2);
  const change=prev?Math.round(100*(latest.right/latest.total-prev.right/prev.total)):null;
  const total=data.reduce((s,r)=>s+r.total,0),correct=data.reduce((s,r)=>s+r.right,0);
  const numbers=[['最近一次',latest.rate],['较上次',prev?(change>0?'+':'')+change+' 个百分点':'—'],['累计正确率',percentage(correct,total)]];
  const points=data.map(({right,total},i)=>[data.length===1?50:100*i/(data.length-1),100-100*right/total]);
  const path=points.map(pair=>pair.join(',')).join(' ');
  return `<div class="hist-summary">${numbers.map(([name,value])=>`<div><small>${name}</small><b>${value}</b></div>`).join('')}</div>
   <div class="plot-scroll" tabindex="0" role="region" aria-label="历史正确率趋势"><div class="hist-plot" style="min-width:${Math.max(155,data.length*57)}px">
   ${[100,75,50,25,0].map(n=>`<div class="hist-gridline" style="top:${100-n}%"><span>${n}%</span></div>`).join('')}
   <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
   <defs><linearGradient id="hist-fill" x2="0" y2="1"><stop stop-color="#36a680" stop-opacity=".24"/><stop offset="1" stop-color="#36a680" stop-opacity=".015"/></linearGradient></defs>
   ${data.length<2?'':`<polygon points="0,100 ${path} 100,100" fill="url(#hist-fill)"/><polyline points="${path}" fill="none" stroke="#12805f" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`}
   </svg>
   ${data.map(({p,rate,right,total},i)=>{
    const [x,y]=points[i],desc=`${stamp(p.finished)} · ${label(p)} · ${right}/${total} · ${rate}`;
    return `<a href="#mock/report/${p.start}" class="hist-dot" style="left:${x}%;top:${y}%" title="${desc}" aria-label="${desc}"><b>${rate}</b></a>
     <small class="hist-date" style="left:${x}%">${stamp(p.finished,true)}</small>`;
   }).join('')}
  </div></div><small>${data.length===1?'再完成一份含客观题的试卷，即可看到变化。':'共 '+data.length+' 场含客观题的模考，按交卷顺序排列。点击圆点查看报告。'}<span id="plot-hint"></span></small>`;
 }
 function analyze(list){
  const groups=new Map();
  for(const {entries} of list)for(const {q,outcome} of entries){
   const row=groups.get(q.t)||{t:q.t,total:0,right:0,miss:0};
   row.total++;
   if(outcome==='正确')row.right++;
   if(outcome==='未答')row.miss++;
   groups.set(q.t,row);
  }
  return [...groups.values()].sort((a,b)=>a.right/a.total-b.right/b.total||b.total-a.total);
 }
 // Group by question ID across attempts. A later correct answer retires the
 // item from automatic sets, but leaves the original report untouched.
 function collect(data){
  const pool=new Map();
  for(const {entries,p} of data)for(const {q,outcome} of entries){
   if(outcome==='正确'){pool.delete(q.id);continue}
   const entry=pool.get(q.id)||{q,errors:0};
   if(outcome==='错误')entry.errors++;
   entry.when=p.finished;
   pool.set(q.id,entry);
  }
  return [...pool.values()].sort((a,b)=>b.errors-a.errors||b.when-a.when);
 }
 let candidates=[],draft=[],visible=[],limit=10;
 function retryButton(sessions){
  candidates=collect(sessions.map(summarize));
  if(pending())return '<a class="btn" href="#mock/run">继续当前模考</a>';
  return candidates.length?action('mockRetry:-1',icon('repeat',17)+' 错题组卷','btn primary'):'';
 }
 function prepare(t){
  if(pending())return toast('请先交卷，再开始错题重练。');
  const pool=candidates.filter(e=>t===-1||e.q.t===t);
  if(!pool.length)return toast('这类题已全部答对');
  const errors=pool.filter(e=>e.errors).length;
  const omitted=pool.length-errors;
  popup(t===-1?'错题自动组卷':types[t][1]+'重练',`<p>可重练 ${errors} 道错题，另有 ${omitted} 道未答题。相同题目只出一次，优先选反复答错的题。</p>
   ${omitted?`<label class="include-miss"><input id="retry-miss" type="checkbox" ${errors?'':'checked'}> 加入未答题</label>`:''}
   <div class="mock-fields retry-fields"><label>题量上限<input id="retry-count" type="number" min="1" max="${pool.length}" step="1" value="${Math.min(10,errors||omitted)}" required></label>
   <label>总时长（分钟）<input id="retry-minutes" type="number" min="1" max="240" step="1" required></label></div>
   <div id="retry-outline" aria-live="polite"></div>
   <div class="mock-dialog-foot">${action('close','取消')}${action('mockRemix','开始重练','btn primary')}</div>`);
  const count=$('#retry-count'),field=$('#retry-minutes');
  let customTime=false;
  field.oninput=()=>{customTime=true};
  function update(){
   const available=pool.filter(e=>e.errors||$('#retry-miss')?.checked);
   const n=Number(count.value);
   draft=available.slice(0,Math.max(0,n)).map(e=>e.q);
   const breakdown=new Map();
   for(const q of draft)breakdown.set(q.t,(breakdown.get(q.t)||0)+1);
   if(!customTime)field.value=Math.min(240,Math.max(1,Math.ceil(draft.reduce((sum,q)=>sum+(q.words?3:q.t===3?.5:1.5),0))));
   $('#retry-outline').innerHTML=`<b>本卷 ${draft.length} 题</b><small>${[...breakdown].map(([type,num])=>types[type][1]+' × '+num).join(' · ')||'请加入未答题或调整题量'}</small>`;
   $('[data-do="mockRemix"]').disabled=!draft.length;
  }
  let customCount=false;
  count.oninput=()=>{customCount=true;update()};
  if($('#retry-miss'))$('#retry-miss').onchange=e=>{
   if(!customCount)count.value=Math.min(10,e.target.checked?pool.length:errors||omitted);
   update();
  };
  update();
 }
 function launch(){
  if(!draft.length||!$('#retry-count').reportValidity())return;
  const ids=draft.map(q=>q.id);
  begin({ids,retry:true,name:'错题重练',subject:-1});
 }
 function weakTable(list){
  const stats=analyze(list);
  if(!stats.length)return '<p class="hist-empty">完成含客观题的模考后，可按题型查看表现。</p>';
  return `<p class="muted">按正确率从低到高排列。未答计错，单词补全整篇全对计 1 题。少于 5 题时仅供参考。</p>
   ${stats.map(({t,total,right,miss})=>{
    const rate=percentage(right,total);
    const canRetry=!pending()&&candidates.some(e=>e.q.t===t);
    return `<div class="weak-row"><div><b>${types[t][1]}</b><small>${right} / ${total} 正确 · 错 ${total-right-miss} · 未答 ${miss}</small></div>
     <div class="track"><div style="width:${rate}"></div></div><strong>${rate}</strong>
     ${canRetry?action('mockRetry:'+t,'重练','inline'):'<span></span>'}</div>`;
   }).join('')}`;
 }
 function listRows(){
  $('#hist-list').innerHTML=visible.slice(0,limit).map(({p,total,rate,right})=>`<a class="hist-row" href="#mock/report/${p.start}">
   <div><b>${label(p)}${!p.retry&&[0,1,-1].includes(p.subject)?' · '+(p.branch==='fixed'?'固定卷':p.branch==='hard'?'进阶':'基础'):''}</b>
    <small>${stamp(p.finished)} · ${time(Math.max(0,Math.floor((p.finished-p.start)/1000)))} · ${p.ids.length} 题${p.timeout?' · 自动交卷':''}</small></div>
   <div><b>${total?rate:'待自评'}</b><small>${total?right+' / '+total:'口语'}</small></div>${icon('go',17)}</a>`).join('')+
   (visible.length>limit?action('mockMore','加载更多','btn'):'');
 }
 function more(){limit+=10;listRows()}
 function dashboard(records){
  const all=records.filter(p=>p.ids.every(id=>byId[id])).map(summarize);
  view.innerHTML=`<div class="mock-page hist-page"><div class="heading stats-top"><h1>模考历史</h1><div class="flex">${Sync.link()}<a href="#mock/new" class="btn">${pending()?'继续模考':'新建模考'} ${icon('arrow',16)}</a></div></div>
   <p class="lead muted">当前浏览器共保存 ${records.length} 场。点击报告可查看原卷、答案和录音。</p>
   ${storageIssue?'<p class="red">暂时无法读取全部历史。请检查浏览器的存储权限。</p>':''}
   ${all.length<records.length?'<p class="red">部分旧卷的题目暂不可用，已保留原始记录。</p>':''}
   <div class="hist-tools"><select id="hist-filter" aria-label="筛选模考范围">
   <option value="standard">全部正式卷</option><option value="-1">全科模考</option>${[0,1,3,2].map(s=>`<option value="${s}">${subjects[s][0]}单科</option>`).join('')}<option value="retry">错题重练</option></select>
   <span id="hist-retry"></span></div><div id="hist-content"></div></div>`;
  const filter=$('#hist-filter');
  if(all.length&&all.every(r=>r.p.retry))filter.value='retry';
  filter.onchange=()=>{
   const scope=filter.value;
   const data=all.filter(({p})=>scope==='retry'?p.retry:!p.retry&&(scope==='standard'||p.subject===Number(scope)));
   visible=data.slice().reverse();limit=10;
   const ids=new Set(data.flatMap(r=>r.entries.map(e=>e.q.id)));
   candidates=collect(all).filter(e=>ids.has(e.q.id));
   const scored=data.filter(d=>d.total);
   $('#hist-retry').innerHTML=candidates.length&&!pending()?action('mockRetry:-1',icon('repeat',16)+' 错题组卷','btn primary'):'';
   if(!visible.length){
    $('#hist-content').innerHTML='<div class="panel hist-empty">暂无该范围的模考记录。交卷后，报告会自动保存在这里。</div>';return;
   }
   $('#hist-content').innerHTML=`<section class="panel"><div class="heading"><h2>客观题正确率</h2><small>${scope==='retry'?'仅统计重练':'不含错题重练'}</small></div>
    ${curve(scored)}</section>
    <section class="panel"><h2>薄弱题型分析</h2>${weakTable(data)}
    ${scored.length?'<small>组卷会跳过后来答对的题。要重做某场的原始错题，请打开该场报告。</small>':''}</section>
    <section class="panel"><h2>历次报告 · ${visible.length}</h2><div id="hist-list"></div></section>`;
   listRows();
   const plot=$('.plot-scroll');
   if(plot&&plot.scrollWidth>plot.clientWidth){
    plot.scrollLeft=plot.scrollWidth;
    $('#plot-hint').textContent=' 左右滑动可查看更早的场次。';
   }
  };
  filter.onchange();
 }
 return {save,load,find,warn,label,link,stamp,retryButton,prepare,launch,dashboard,more,database};
}
