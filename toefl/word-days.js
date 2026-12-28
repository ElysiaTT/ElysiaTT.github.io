'use strict';
// Keep a set of spellings per local date. A repeat on another device counts once.
const WordDays=(()=>{
 const validDate=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&dateKey(new Date(d+'T12:00:00'))===d;
 function add(log,d,w){
  if(!validDate(d)||!/^[a-z]{2,40}$/.test(w))return;
  const list=log[d]??=[];
  if(!list.includes(w))list.push(w);
 }
 function oldDate(r){
  if(!r?.ts||r.day)return null;
  return dateKey(new Date(r.ts));
 }
 function mark(w,ts){
  const log=db.wordDays??={},d=dateKey(new Date(ts));
  const prev=oldDate(db.vocab?.[w]);
  if(prev)add(log,prev,w);
  add(log,d,w);
  log[d].sort();
  return d;
 }
 function collect(...stores){
  const days={};
  for(const state of stores){
   for(const [d,words] of Object.entries(state.wordDays||{})){
    days[d]=[...new Set([...(days[d]||[]),...words])].sort();
   }
   for(const [w,record] of Object.entries(state.vocab||{})){
    const d=oldDate(record);
    if(d)add(days,d,w);
   }
  }
  for(const words of Object.values(days))words.sort();
  return days;
 }
 const delta=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n,12);
 function stats(log){
  const now=new Date(),today=dateKey(now),n=log[today]?.length||0;
  let streak=0,day=n?now:delta(now,-1);
  while(log[dateKey(day)]?.length){streak++;day=delta(day,-1)}
  return {n,streak,total:Object.keys(log).length};
 }
 function strip(){
  const log=collect(db),{n,streak,total}=stats(log);
  const days=Array.from({length:7},(_,i)=>{
   const d=delta(new Date(),i-6),checked=log[dateKey(d)]?.length;
   return `<span class="${checked?'wd-hit':''}">${'日一二三四五六'[d.getDay()]}<i>${checked?icon('check',15):d.getDate()}</i></span>`;
  }).join('');
  return `<button class="panel wd-strip" data-days="open"><span><b>打卡日历</b><small>${n?'今日已练 '+n+' 词':'练习 1 词自动打卡'} · 连续 ${streak} 天 · 累计 ${total} 天</small></span><span class="wd-week">${days}</span>${icon('go',18)}</button>`;
 }
 let selected;
 function open(d){
  selected=d;
  const log=collect(db),today=dateKey(),date=dateKey(d),month=d.getMonth(),year=d.getFullYear();
  const count=new Date(year,month+1,0).getDate(),offset=(new Date(year,month,1).getDay()+6)%7;
  const items=log[date]||[];
  const grid=Array.from({length:count},(_,i)=>{
   const key=dateKey(new Date(year,month,i+1)),n=log[key]?.length||0;
   return `<button data-days="${i+1}" class="${n?'wd-hit':''}" aria-label="${key}，练习 ${n} 词" aria-pressed="${key===date}" ${key>today?'disabled':''}>${i+1}</button>`;
  }).join('');
  const prefix=date.slice(0,7);
  const n=Object.keys(log).filter(k=>k.startsWith(prefix)).length;
  dialog.classList.remove('mock-wide');
  dialog.innerHTML=`<div class="wd-calendar">
   <div class="heading"><h2>打卡日历</h2><button data-do="close" aria-label="关闭" class="circle">${icon('close')}</button></div>
   <div class="heading"><button class="circle" aria-label="上个月" data-days="prev">${icon('back',18)}</button><b>${year} 年 ${month+1} 月 · ${n} 天</b><button class="circle" aria-label="下个月" data-days="next" ${prefix>=today.slice(0,7)?'disabled':''}>${icon('go',18)}</button></div>
   <div class="wd-grid">${[...'一二三四五六日'].map(s=>'<small>'+s+'</small>').join('')}${'<span></span>'.repeat(offset)}${grid}</div>
   <div class="heading"><b>${d.getMonth()+1} 月 ${d.getDate()} 日 · ${items.length} 词</b><button data-days="open" class="inline v-entry">回到今天</button></div>
   <div class="wd-items">${items.map(w=>'<span>'+esc(w)+'</span>').join('')||'<small>当天没有可用的背词记录</small>'}</div>
   <small>同一天同一个词只算一次，包含补全错词。旧版只能还原每个词最后一次记录的日期。</small></div>`;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-days]');if(!b||b.disabled)return;
  const op=b.dataset.days;
  if(op==='open')return open(new Date());
  const month=selected.getMonth()+(op==='prev'?-1:op==='next'?1:0);
  const first=new Date(selected.getFullYear(),month,1,12);
  if(Number(op))first.setDate(Number(op));
  else{
   const prefix=dateKey(first).slice(0,7);
   const latest=Object.keys(collect(db)).filter(d=>d.startsWith(prefix)).sort().pop();
   if(latest)first.setDate(Number(latest.slice(-2)));
  }
  open(first);
 });
 return {mark,collect,validDate,strip};
})();