const ets='https://www.ets.org/content/dam/ets-org/pdfs/toefl/';
const official='https://www.ets.org/toefl/teachers-advisors-agents/ibt/teaching/preparing-students.html';
const fluova='https://github.com/emrecpn/fluova';
const share='https://creativecommons.org/licenses/by-sa/4.0/';
const tatoeba='https://tatoeba.org/en/downloads';
const cc0='https://creativecommons.org/publicdomain/zero/1.0/';
function resources(){
 const other=[
 ['ETS 中文官网','官方备考书、在线体验与 TPO','https://www.toefl.cn/test-takers/ibt/prepare.html'],
 ['ETS 考试结构','新版题型、各科时间和评分说明','https://www.ets.org/toefl/test-takers/ibt/about/content.html'],
 ['Fluova','英文界面的整套模拟与分项练习','https://emrecpn.github.io/fluova/en/'],
 ['ToeflHub','新版题型专项与整套练习','https://toeflhub.com/tools/practice'],
 ['小站托福','综合题库与模考','https://top.zhan.com/toefl/'],
 ['Turbo','听写练习、写作与口语反馈','https://toefl.testmagic.cn/']
 ];
 const guides=[
 ['口语评分标准','speaking-rubrics.pdf'],['写作评分标准','writing-rubrics.pdf'],['口语分级示例','speaking-performance-levels.pdf'],['示例录音','sample-responses-audio-files.zip']
 ];
 return `<h1>备考资源</h1><p class="muted lead">这些链接在原站打开，部分平台可能需要注册或付费。</p>
 <div class="flex block"><a class="btn primary" href="#vocab/ets">ETS 补词练习 · 14 篇 ${icon('arrow',16)}</a><a class="inline" href="#vocab/ets/short">只练两三字母词 ${icon('go',16)}</a></div>
 <section class="panel block"><div class="heading"><h2>ETS 官方练习卷</h2>${ext(official,'资源原页')}</div>
 ${['files','files','file','file','','files','files'].map((ending,i)=>{
  const num=i<2?i+1:i-1;
  const stem=i<2?'full-length':'teachers-resources';
  const pdf=ets+`toefl-ibt-${stem}-practice-test-${num}.pdf`;
  const zip=ets+`${i<2?'student':'teacher'}-practice-test-${num}-audio${ending?'-'+ending:''}.zip`;
  return `<div class="row resource"><b class="grow">${i<2?'学生':'教师'}练习卷 0${num}</b>${ext(pdf,'试卷 PDF')}${ext(zip,'音频 ZIP')}</div>`;
 }).join('')}
 <div class="flex guides">${guides.map(([name,path])=>ext(ets+path,name,'btn')).join('')}</div></section>
 ${OfficialPractice.pastSources()}
 <section class="block"><div class="heading"><h2>更多题库与模考</h2></div><div class="pair">
 ${other.map(([title,desc,url])=>`<a class="panel row" href="${url}" rel="noopener noreferrer" target="_blank"><span class="grow"><b>${title}</b><small>${desc}</small></span>${icon('link')}</a>`).join('')}</div></section>
 <section class="panel block sources"><h2>站内题目来源</h2><p>FluentLab 原创练习覆盖全部 12 种题型。本站独立开发，与 ETS 无隶属关系，常规题库和模拟卷均为非官方材料。「ETS 练习」单列官方文件索引，可在本机选入 PDF 练习。</p>
 <p>第 6–10 套为 FluentLab 原创固定卷，仅用于模考。第 1–5 套模拟练习改编自 © 2026 ${ext(fluova,'Fluova contributors')}，依 ${ext(share,'CC BY-SA 4.0')} 共享。我们将题组拆分为独立练习，保留英文解析，加入中文界面与自评提示。这里包含不同难度的题目，未复现自适应组卷和计分。</p>
 <p>补充复述句选自 ${ext(tatoeba,'Tatoeba')} 的英语 ${ext(cc0,'CC0 1.0')} 语料，单句可查看出处。站内听力调用设备英语朗读，声音取决于系统和浏览器。</p></section>`;
}
