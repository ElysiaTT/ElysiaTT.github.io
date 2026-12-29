const ets='https://www.ets.org/content/dam/ets-org/pdfs/toefl/';
const etsEndings=['files','files','file','file','','files','files'];
const etsAudio=i=>ets+`${i<2?'student':'teacher'}-practice-test-${i<2?i+1:i-1}-audio${etsEndings[i]?'-'+etsEndings[i]:''}.zip`;
const official='https://www.ets.org/toefl/teachers-advisors-agents/ibt/teaching/preparing-students.html';
const fluova='https://github.com/emrecpn/fluova';
const share='https://creativecommons.org/licenses/by-sa/4.0/';
const tatoeba='https://tatoeba.org/en/downloads';
const cc0='https://creativecommons.org/publicdomain/zero/1.0/';
// Only resources explicitly aligned with the TOEFL iBT revision of 21 January 2026.
function updatedSources(){
 const root='https://www.ets.org/pdfs/toefl/';
 const lessons=[
  ['阅读','reading',[[12,'补全单词 · 课堂练习'],[18,'课程说明'],[30,'大学专业与细节题']]],
  ['听力','listening',[[15,'学生住宿'],[25,'准备课堂报告']]],
  ['口语','speaking',[[8,'书店场景跟读'],[17,'生活习惯访谈'],[24,'学生社团']]],
  ['写作','writing',[[6,'构建句子'],[18,'学术讨论 · 自主就业']]]
 ];
 return `<section class="panel ep-source">
  <div class="heading"><h2>新版四科讲义</h2>${ext(official,'ETS 资源页')}</div>
  <p>2026 年 1 月 21 日起适用。以下链接定位到讲义中的课堂练习，配套音频按科目下载。部分示例与练习卷重合，单独列出，不计入卷数。</p>
  ${lessons.map(([section,file,links])=>`<div class="ep-lessons"><b>${section}</b><div class="flex">${links.map(([p,title])=>ext(root+'toefl-ibt-lesson-plan-'+file+'.pdf#page='+p,title+' p.'+p)).join('')}
    ${['listening','speaking'].includes(file)?ext(root+file+'-lesson-plans-audio.zip',section+'音频 ZIP'):''}</div></div>`).join('')}
  </section>
  <section class="panel ep-source">
   <h2>新版在线体验与备考书</h2>
   <p>ETS 两个免费机考体验入口分别对应学生卷 1 和 2。第八版官方指南另附两套新版练习，需购买或借阅。均为备考材料。</p>
   <div class="flex">${[1,2].map(n=>ext('https://www.ets.org/toefl/test-takers/ibt/prepare/sample-test-jan-2026-'+n+'.html','在线体验 '+n)).join('')}
    ${ext('https://www.mheducation.com/highered/mhp/product/official-guide-toefl-ibt-test-eighth-edition.html','官方指南 · 第八版')}
    ${ext('https://www.ets.org/newsroom/toefl-studycom-partnership.html','ETS 与 Study.com 合作课程 · 订阅')}</div>
  </section>`;
}
function resources(){
 const other=[
 ['ETS 中文官网','官方备考书、在线体验与 TPO','https://www.toefl.cn/test-takers/ibt/prepare.html'],
 ['ETS 考试结构','新版题型、各科时间和评分说明','https://www.ets.org/toefl/test-takers/ibt/about/content.html'],
 ['Fluova','英文界面的整套模拟与分项练习','https://emrecpn.github.io/fluova/en/'],
 ['ToeflHub','新版题型专项与整套练习','https://toeflhub.com/tools/practice']
 ];
 const guides=[
 ['口语评分标准','speaking-rubrics.pdf'],['写作评分标准','writing-rubrics.pdf'],['口语分级示例','speaking-performance-levels.pdf'],['示例录音','sample-responses-audio-files.zip']
 ];
 return `<h1>新版托福备考资源</h1><p class="muted lead">仅选用适配 2026 年 1 月 21 日起考试的资料。部分外部平台需要注册或付费。</p>
 <div class="flex block"><a class="btn primary" href="#vocab/ets">ETS 补词练习 · 14 篇 ${icon('arrow',16)}</a><a class="btn" href="#vocab/ets/reading">阅读选择 · 140 题 ${icon('arrow',16)}</a><a class="btn" href="#vocab/ets/listening">听力 · 238 题</a><a class="btn" href="#vocab/ets/speaking">口语 · 77 题</a><a class="btn" href="#vocab/ets/writing">写作 · 84 题</a><a class="inline" href="#vocab/ets/short">只练两三字母词 ${icon('go',16)}</a></div>
 <section class="panel block"><div class="heading"><h2>ETS 官方练习卷</h2>${ext(official,'资源原页')}</div>
 ${etsEndings.map((_,i)=>{
  const num=i<2?i+1:i-1;
  const stem=i<2?'full-length':'teachers-resources';
  const pdf=ets+`toefl-ibt-${stem}-practice-test-${num}.pdf`;
  const zip=etsAudio(i);
  return `<div class="row resource"><b class="grow">${i<2?'学生':'教师'}练习卷 0${num}</b>${ext(pdf,'试卷 PDF')}${ext(zip,'音频 ZIP')}</div>`;
 }).join('')}
 <div class="flex guides">${guides.map(([name,path])=>ext(ets+path,name,'btn')).join('')}</div></section>
 ${updatedSources()}
 <section class="block"><div class="heading"><h2>考试说明与新版模拟练习</h2></div><div class="pair">
 ${other.map(([title,desc,url])=>`<a class="panel row" href="${url}" rel="noopener noreferrer" target="_blank"><span class="grow"><b>${title}</b><small>${desc}</small></span>${icon('link')}</a>`).join('')}</div></section>
 <section class="panel block sources"><h2>站内题目来源</h2><p>FluentLab 原创练习覆盖全部 12 种题型。本站独立开发，与 ETS 无隶属关系，常规题库和模拟卷均为非官方材料。「ETS 练习」单列新版官方文件索引，可在本机选入 PDF 练习。</p>
 <p>第 6–10 套为 FluentLab 原创固定卷，仅用于模考。第 1–5 套模拟练习改编自 © 2026 ${ext(fluova,'Fluova contributors')}，依 ${ext(share,'CC BY-SA 4.0')} 共享。我们将题组拆分为独立练习，保留英文解析，加入中文界面与自评提示。这里包含不同难度的题目，未复现自适应组卷和计分。</p>
 <p>补充复述句选自 ${ext(tatoeba,'Tatoeba')} 的英语 ${ext(cc0,'CC0 1.0')} 语料，单句可查看出处。站内听力调用设备英语朗读，声音取决于系统和浏览器。</p></section>`;
}
