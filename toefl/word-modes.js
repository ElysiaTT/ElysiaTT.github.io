'use strict';
const WordModes=(()=>{
 let loading;
 function loadArt(){
  if(typeof wordScenes!=='undefined')return Promise.resolve();
  return loading??=new Promise((resolve,reject)=>{
   const tag=document.createElement('script');
   tag.src='word-art.js?v=2';tag.onload=resolve;
   tag.onerror=()=>{loading=null;tag.remove();reject()};
   document.head.append(tag);
  });
 }
 function scene(w){
  const own=db.wordPictures?.[w];
  if(own?.icons&&[...own.icons].every(c=>wordIcons[c]))return [own.icons,own.caption];
  return Object.hasOwn(wordScenes,w)?wordScenes[w]:null;
 }
 const images=new Map();
 function image(c){
  if(!images.has(c))images.set(c,`<img aria-hidden="true" alt="" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(wordIcons[c])}">`);
  return images.get(c);
 }
 function picture(w,reveal,button){
  const row=scene(w);
  return `<div class="wm-photo">
   ${row?`<div class="wm-art" role="img" aria-label="联想画面">${[...row[0]].map(image).join('')}</div>`:'<b>这个词还没有配图</b>'}
   ${button('illustrate',row?'换个联想':'＋ 自选配图','wm-edit')}
   </div>
   ${reveal&&row?.[1]?`<p class="wm-caption">${esc(row[1])}</p>`:''}`;
 }
 function chooseArt(w,done){
  const row=scene(w),glyphs=[...Object.keys(wordIcons)];
  let chosen=[...(row?.[0]||'')];
  dialog.classList.remove('mock-wide');
  dialog.innerHTML=`<div class="wm-designer">
   <div class="heading"><h2>${esc(w)} · 图片联想</h2><button class="circle" data-do="close" aria-label="关闭">${icon('close',18)}</button></div>
   <small>选 1–3 张图串成画面，点击上方已选图可撤下。</small>
   <div id="wm-preview"></div>
   <input type="search" id="wm-search" aria-label="搜索图形" placeholder="按英文或中文搜图，如 tree、树" autocomplete="off">
   <div id="wm-pool"></div>
   <label>联想句<input id="wm-caption" placeholder="写一句记忆提示，可选" maxlength="100" value="${esc(row?.[1]||'')}"></label>
   <button class="btn primary" id="wm-save">保存联想</button>
   ${db.wordPictures?.[w]?.icons?'<button class="inline" id="wm-reset">清除自选图，恢复默认</button>':''}
   <small>图形取自 Twemoji · CC BY 4.0</small></div>`;
  const pool=$('#wm-pool');
  const search=$('#wm-search');
  const index=WordData.rows.map(([term,cn])=>{
   const [icons,clue]=wordScenes[term]||['',''];
   return [term,icons,cn+' '+clue];
  });
  let choices=[],shown=0;
  function showMore(){
   $('#wm-more')?.remove();
   const batch=choices.slice(shown,shown+48);
   shown+=batch.length;
   pool.insertAdjacentHTML('beforeend',batch.map(c=>`<button data-glyph="${glyphs.indexOf(c)}" aria-label="选择图案 ${esc(c)}">${image(c)}</button>`).join(''));
   if(shown<choices.length)pool.insertAdjacentHTML('beforeend','<button id="wm-more" class="inline v-entry">查看更多图形</button>');
   refresh();
  }
  function drawPool(){
   const query=search.value.toLowerCase().trim();
   const matches=new Set();
   if(query){
    for(const [term,icons] of index)if(term===query)for(const c of icons)matches.add(c);
    for(const [term,icons,text] of index)if(term.includes(query)||text.includes(query)||icons.includes(query))for(const c of icons)matches.add(c);
   }
   choices=query?[...matches]:glyphs;
   shown=0;
   pool.innerHTML=choices.length?'':'<small>没有匹配的图形，试试其他词。</small>';
   pool.scrollTop=0;
   showMore();
  }
  search.oninput=drawPool;
  function refresh(){
   $('#wm-preview').innerHTML=chosen.map((c,i)=>`<button aria-label="撤下 ${esc(c)}" data-drop="${i}">${image(c)}</button>`).join('');
   $('#wm-save').disabled=!chosen.length;
   for(const b of $$('#wm-pool [data-glyph]'))b.disabled=chosen.length>=3;
  }
  function saveScene(reset){
   (db.wordPictures??={})[w]={ts:Math.max(Date.now(),(db.wordPictures?.[w]?.ts||0)+1),icons:reset?'':chosen.join(''),caption:reset?'':$('#wm-caption').value.trim()};
   save();dialog.close();done();
  }
  $('.wm-designer').onclick=e=>{
   const target=e.target.closest('button');if(!target)return;
   if(target.id==='wm-more')return showMore();
   if(target.dataset.drop!==undefined)chosen.splice(Number(target.dataset.drop),1);
   else if(target.dataset.glyph!==undefined&&chosen.length<3)chosen.push(glyphs[target.dataset.glyph]);
   else if(target.id==='wm-save'||target.id==='wm-reset')return saveScene(target.id==='wm-reset');
   else return;
   refresh();
  };
  drawPool();dialog.showModal();dialog.scrollTop=0;
 }
 function listen(button){
  return `<div class="wm-listen">
   ${button('replay',icon('volume',36),'wm-play','aria-label="播放单词"')}
   <h2>你听到了哪个单词？</h2>
   <div class="flex">${button('replay','再听一遍 · P','inline v-entry')}${button('slow','慢速播放','inline v-entry')}</div>
   <small id="wm-status" role="status"></small></div>`;
 }
 function level(round){
  const i=round.done.length,first=Math.floor(i/5)*5,end=Math.min(first+5,round.ids.length);
  return {first,end,no:first/5+1,total:Math.ceil(round.ids.length/5)};
 }
 function progress(round){
  const {first,end,no,total}=level(round);
  return `<div class="wm-level">第 ${no} / ${total} 关 <span>${round.ids.slice(first,end).map((_,j)=>{
   const i=first+j,x=round.done[i]||(i===round.done.length&&round.result);
   return `<i class="${x?(x.ok?'pass':'miss'):i===round.done.length?'now':''}"></i>`;
  }).join('')}</span></div>`;
 }
 function spelling(w,data,round,button){
  const {cn,sentence}=data;
  const blank=sentence?sentence.split('~').map(esc).join('<b> ______ </b>'):'';
  return `<div class="wm-spell">
   <h2>${esc(cn)}</h2>
   ${blank?`<p lang="en">${blank}</p>`:''}
   <div class="flex">${button('replay',icon('volume',20)+' 听发音','inline v-entry')}${button('hint',round.hint?'首字母 '+w[0].toUpperCase():'首字母提示','inline v-entry')}</div>
   <input type="text" lang="en" id="wm-answer" aria-label="拼写完整单词" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" maxlength="40" placeholder="输入完整英文单词" value="${esc(round.typed||'')}">
   <small id="wm-count">${(round.typed||'').length} / ${w.length} 个字母</small>
   <small id="wm-status" role="status"></small>
  </div>`;
 }
 function score(round){
  const {total}=level(round);
  const rows=Array.from({length:total},(_,i)=>round.done.slice(i*5,i*5+5));
  const passes=rows.filter(row=>row.length&&row.every(x=>x.ok)).length;
  return `<section class="wm-score"><h2>${passes===total?'全部通关！':'拼写成绩'} · ${passes} / ${total} 关</h2>
  <div class="flex">${rows.map((row,i)=>`<span class="${row.every(x=>x.ok)?'passed':''}">第 ${i+1} 关　${row.filter(x=>x.ok).length}/${row.length}</span>`).join('')}</div></section>`;
 }
 return {loadArt,scene,picture,chooseArt,listen,progress,level,spelling,score};
})();