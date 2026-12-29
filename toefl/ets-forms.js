// Matched only to PDF editions verified by ets-reader. All text remains in the tab.
function join(rows){
 return rows.map(r=>r.s).join(' ').replace(/\s+([,.;?!])/g,'$1').trim();
}
function check(condition,label){
 if(!condition)throw Error('Unsupported layout: '+label);
}
async function pageText(doc,num){
 const {items}=await (await doc.getPage(num)).getTextContent();
 const cells=items.filter(t=>t.str?.trim()&&t.transform[5]>51).map(t=>({
  x:Math.round(t.transform[4]),y:Math.round(t.transform[5]),s:t.str.trim().replace(/\s+/g,' ')
 }));
 const lines=[];
 for(const cell of cells.sort((a,b)=>b.y-a.y||a.x-b.x)){
  if(lines.length&&lines.at(-1).y-cell.y<=4)lines.at(-1).parts.push(cell);
  else lines.push({y:cell.y,parts:[cell]});
 }
 return {cells,lines:lines.map(r=>({page:num,y:r.y,s:join(r.parts.sort((a,b)=>a.x-b.x))}))
  .filter(r=>!/^(?:(?:Writing|Speaking) Section|Listening Section,? Module [12]|Choose the best response\.)$/.test(r.s))};
}
function listen(rows,keys,mod,keyPage){
 const marks=rows.flatMap((r,i)=>/^\(A\)/.test(r.s)?[i]:[]);
 const groups=rows.flatMap((r,i)=>/^Listen to an? (?:conversation|announcement|talk)\b/i.test(r.s)?[i]:[]);
 check(marks.length===(mod===1?18:16)&&keys.length===marks.length&&groups.length===(mod===1?4:3),'listening '+mod);
 const starts=marks.map((a,j)=>{
  const label=new RegExp('^'+(j+1)+'\\.');
  for(let k=a-1;k>=Math.max(0,a-3);k--)if(label.test(rows[k].s))return k;
  // In some layouts the list numbers are graphics, not text.
  let k=a-1;
  while(k>0&&rows[k-1].page===rows[k].page&&rows[k-1].y-rows[k].y<20&&!/^\([A-D]\)/.test(rows[k-1].s))k--;
  return k;
 });
 return marks.map((a,j)=>{
  const num=j+1,from=starts[j],end=Math.min(starts[j+1]??rows.length,groups.find(k=>k>a)??rows.length);
  const opts=join(rows.slice(a,end)).split(/\([ABCD]\)/).slice(1).map(s=>s.trim());
  const stem=join(rows.slice(from,a)).replace(/^\d+\.\s*/,'');
  const first=num<=8?num:num<=10?9:mod===1&&num<=12?11:num<=(mod===1?14:12)?(mod===1?13:11):(mod===1?15:13);
  const group=groups.filter(k=>k<from).at(-1);
  const transcript=num<=8?stem:join(rows.slice(group,starts[first-1]));
  const type=num<=8?'听句选答':first===(mod===1?15:13)?'学术讲座':first===(mod===1?13:11)?'校园公告':'日常对话';
  check(stem&&opts.length===4&&opts.every(Boolean)&&transcript,'question '+num);
  return {mod,num,first,type,page:rows[from].page,keyPage,question:num<=8?'Choose the best response.':stem,transcript,opts,correct:keys[j],track:'L'+mod+'-'+first};
 });
}
function speak(rows,repeat){
 const start=repeat?/^Trainer\s*:/i:/^Interviewer\s*:/i;
 const points=rows.flatMap((r,i)=>start.test(r.s)?[i]:[]);
 check(points.length===(repeat?7:4),'speaking');
 const context=join(rows.slice(0,points[0])).split(/(?:No time for preparation(?: will be provided)?\.?|No preparation time\.?)/i).at(-1).trim();
 return points.map((p,i)=>({type:repeat?'听后复述':'模拟面试',repeat,context,page:rows[p].page,num:i+1,
  transcript:join(rows.slice(p,points[i+1])).replace(start,'').trim(),track:(repeat?'R':'I')+(i+1)}));
}
export const normalizeSentence=s=>s.toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9']+/g,' ').trim();
function sentences(rows,answers,keyPage){
 const numbered=rows.flatMap((r,i)=>/^\d+\./.test(r.s)?[i]:[]);
 check(numbered.length===10&&answers.length===10,'writing');
 return numbered.map((start,j)=>{
  const [lead,frame,tokens]=rows.slice(start,numbered[j+1]);
  const pieces=tokens.s.split(/\s*\/\s*/).filter(Boolean);
  const template=frame.s.split(/_{2,}/).map(s=>s.trim());
  check(pieces.length>1&&template.length>1&&tokens.s.includes('/'),'tiles '+(j+1));
  return {type:'构建句子',page:lead.page,num:j+1,question:lead.s.replace(/^\d+\.\s*/,''),template,pieces,answer:answers[j],keyPage};
 });
}
function essay(lines,email){
 const paragraphs=[];
 for(const [i,r] of lines.entries()){
  if(!i||lines[i-1].y-r.y>20||/^(?:[•●]|To:|Subject:|[A-Za-z]+:)/.test(r.s))paragraphs.push(r.s);
  else paragraphs[paragraphs.length-1]+=' '+r.s;
 }
 return {type:email?'撰写邮件':'学术讨论',page:lines[0].page,num:email?11:12,paragraphs};
}
export async function parseSections(doc,volume){
 const n=doc.numPages,start1=volume===2?16:17,start2=[22,22,21,22,24,24,23][volume];
 const pages=[];
 for(let j=start1;j<=n;j++)pages[j]=await pageText(doc,j);
 const range=(a,b)=>pages.slice(a,b).flatMap(p=>p.lines);
 const keys=p=>pages[p].cells.filter(c=>/^[ABCD]$/.test(c.s)).map(c=>c.s);
 const listening=[...listen(range(start1,start2-1),keys(n-10),1,n-10),...listen(range(start2,n-10),keys(n-9),2,n-9)];
 const speaking=[...speak(pages[n-1].lines,true),...speak(pages[n].lines,false)];
 const answers=pages[n-3].cells.filter(c=>c.x>=130&&c.y<676&&c.s!=='Answer'&&!/^\d+$/.test(c.s)).map(c=>c.s);
 const writing=[...sentences(range(n-7,n-5),answers,n-3),essay(pages[n-5].lines,true),essay(pages[n-4].lines,false)];
 return {listening,speaking,writing,normalizeSentence};
}