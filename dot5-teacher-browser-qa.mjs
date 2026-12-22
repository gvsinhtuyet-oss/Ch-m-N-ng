import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync} from 'node:fs';
import puppeteer from 'puppeteer-core';
import JSZip from 'jszip';
import ExcelJS from 'exceljs';

const url='http://127.0.0.1:4173';
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(x=>x&&existsSync(x));assert.ok(chrome);
const browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-gpu']});
const evidence=resolve('dot5-qa');mkdirSync(evidence,{recursive:true});
const fixtures=mkdtempSync(join(tmpdir(),'cham-dot5-'));
const cid='a'.repeat(64);
const classroom={id:cid,name:'2/24',grade:2,teacherId:'teacher-qa',students:['Học sinh kiểm thử A','Học sinh kiểm thử B'],academicYear:'2026-2027'};
const user={id:'teacher-qa',role:'teacher',name:'Giáo viên kiểm thử',email:'qa@example.invalid',assignedClasses:[cid],schoolName:'Trường kiểm thử'};
const profile={id:'student-qa',name:'Học sinh kiểm thử A',className:'2/24',classId:cid,grade:2};
const report={className:'2/24',academicYear:'2026-2027',rosterCount:2,linkedCount:1,students:[{name:profile.name,completedStations:0,totalStamps:0,stations:[{stationId:'g2-station-4',completed:false,stamp:false,completedStages:1,lastVisitedAt:'2026-12-01T00:00:00Z'}]}]};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
function pdf(pages,withText=true){
 const entries=['<< /Type /Catalog /Pages 2 0 R >>','', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
 const stream=withText?'BT /F1 10 Tf 1 0 0 1 35 760 Tm (Mon hoc) Tj 1 0 0 1 150 760 Tm (Ten bai) Tj 1 0 0 1 320 760 Tm (Noi dung tich hop) Tj 1 0 0 1 35 735 Tm (TNXH) Tj 1 0 0 1 150 735 Tm (Bai kiem thu PDF) Tj 1 0 0 1 320 735 Tm (Hoi An) Tj ET':'';
 const kids=[];
 for(let i=0;i<pages;i++){
  const id=entries.length+1;kids.push(id+' 0 R');
  entries.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Resources << /Font << /F1 3 0 R >> >> /Contents '+(id+1)+' 0 R >>');
  entries.push('<< /Length '+Buffer.byteLength(stream)+' >>\nstream\n'+stream+'\nendstream');
 }
 entries[1]='<< /Type /Pages /Count '+pages+' /Kids ['+kids.join(' ')+'] >>';
 let out='%PDF-1.4\n';const offsets=[0];
 entries.forEach((body,i)=>{offsets.push(Buffer.byteLength(out));out+=(i+1)+' 0 obj\n'+body+'\nendobj\n';});
 const start=Buffer.byteLength(out);out+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+start+'\n%%EOF\n';return out;
}
for(const [name,body] of [['valid.pdf',pdf(1)],['twenty.pdf',pdf(20)],['too-many.pdf',pdf(21)],['scan.pdf',pdf(1,false)],['too-large.pdf',Buffer.alloc(5*1024*1024+1)]]){
 writeFileSync(join(fixtures,name),body);
}
const waitText=(page,needle)=>page.waitForFunction(t=>document.body.textContent?.includes(t),{timeout:25000},needle);
const click=async(page,label,root='body')=>{
 await page.waitForFunction((label,root)=>[...document.querySelectorAll(root+' button')].some(b=>b.textContent?.includes(label)&&!b.disabled&&b.getBoundingClientRect().width>0&&b.getBoundingClientRect().height>0),{timeout:20000},label,root);
 await page.evaluate((label,root)=>[...document.querySelectorAll(root+' button')].find(b=>b.textContent?.includes(label)&&!b.disabled&&b.getBoundingClientRect().width>0&&b.getBoundingClientRect().height>0).click(),label,root);
};
async function navigation(page,width,name){if(width<1024)await page.click('button[aria-controls="teacher-navigation"]');await click(page,name,'#teacher-navigation');}
async function downloadPath(page,dir){
 mkdirSync(dir,{recursive:true});const cdp=await page.createCDPSession();await cdp.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
}
async function downloaded(dir,suffix){for(let i=0;i<120;i++){const file=readdirSync(dir).find(f=>f.endsWith(suffix));if(file)return join(dir,file);await pause(250);}throw Error('Missing '+suffix);}
function checkWidth(page){return page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth})).then(({width,scroll})=>assert.ok(scroll<=width+8,'Horizontal overflow '+scroll+'/'+width));}

async function setup(page,device,mode,state){
 const [name,width,height]=device;
 const calls=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewport({width,height,isMobile:width<800,hasTouch:width<800,deviceScaleFactor:1});
 await page.setBypassServiceWorker(true);await page.setRequestInterception(true);
 page.on('request',req=>{
  const u=new URL(req.url());if(u.protocol!=='http:'&&u.protocol!=='https:')return req.continue();
  if(u.origin!==url)return req.abort('blockedbyclient');
  if(!u.pathname.startsWith('/api/'))return req.continue();
  const base=u.pathname,method=req.method();calls.push(method+' '+base);
  const response=(data,status=200)=>req.respond({status,contentType:'application/json',body:JSON.stringify(data)});
  if(base==='/api/auth/login'&&mode==='teacher')return response({user});
  if(base==='/api/auth/session')return response({user:mode==='teacher'?user:null});
  if(base==='/api/auth/google/config')return response({clientId:''});
  if(base==='/api/content')return response({schemaVersion:1,stations:{}});
  if(base==='/api/teacher/classes'&&mode==='teacher')return response({classes:[classroom]});
  if(base==='/api/teacher/workspace'&&mode==='teacher')return response({workspace:null});
  if(base==='/api/teacher/learning-tasks'&&mode==='teacher'){
   if(method==='GET'){assert.equal(u.searchParams.get('classId'),cid);return response({tasks:state.tasks,limit:30});}
   const data=JSON.parse(req.postData()||'{}');assert.equal(data.classId,cid);
   if(method==='POST'){assert.equal(data.stationId,'g2-station-4');const task={id:'slot-1',title:data.title,stationId:data.stationId,instructions:data.instructions,dueDate:data.dueDate,createdAt:'2026-12-22T00:00:00Z',closedAt:null};state.tasks=[task];return response({task},201);}
   if(method==='PUT'){state.tasks=[{...state.tasks[0],closedAt:'2026-12-22T00:00:00Z'}];return response({task:state.tasks[0]});}
  }
  if(base==='/api/teacher/progress'&&mode==='teacher')return response(report);
  if(base==='/api/student/sync/restore'&&mode==='student')return response({profile,progress:{}});
  if(base==='/api/student/sync/progress'&&mode==='student')return response({saved:true,progress:{}});
  if(base==='/api/student/learning-tasks'&&mode==='student'){
   assert.deepEqual(Object.keys(JSON.parse(req.postData()||'{}')),['syncCode']);return response({tasks:state.tasks.filter(t=>!t.closedAt)});
  }
  return response({error:'Fixture: not available'},503);
 });
 await page.goto(url+'/?dot5qa='+name,{waitUntil:'domcontentloaded',timeout:50000});
 await click(page,'CHẠM ĐỂ KHÁM PHÁ');
 return {calls,errors};
}
try{
 for(const device of [['desktop',1366,900],['iphone',390,844],['tablet',810,1080],['android',412,915]]){
  const [name,width]=device,state={tasks:[]};
  const context=await browser.createBrowserContext();const page=await context.newPage();
  const {calls,errors}=await setup(page,device,'teacher',state);
  await page.click('.cham-access-role-card.teacher');
  await page.click('.cham-access-account-trigger');
  await page.type('input[autocomplete=username]','qa@example.invalid');await page.type('input[autocomplete=current-password]','fake-test-password');
  await page.click('#cham-access-account-form button[type=submit]');await page.waitForSelector('.teacher-workspace');
  await navigation(page,width,'Tiết dạy · Nhiệm vụ');
  const selects=await page.$$('[aria-label="Tiết dạy và nhiệm vụ"] select');await selects[1].select('g2-station-4');
  await waitText(page,'Tiến trình 35 phút');
  await checkWidth(page);
  await page.screenshot({path:join(evidence,name+'-lesson.png')});
  const dir=join(evidence,name);await downloadPath(page,dir);
  await page.evaluate(()=>[...document.querySelectorAll('label')].find(x=>x.textContent.includes('Tôi đã xem nội dung')).querySelector('input').click());
  await click(page,'Tải Word tiết 35 phút');const doc=await downloaded(dir,'.docx');const zip=await JSZip.loadAsync(readFileSync(doc));const xml=await zip.file('word/document.xml').async('string');assert.match(xml,/35 PHÚT/);assert.match(xml,/Hội An/);
  await click(page,'Nhiệm vụ và nhận xét');
  assert.ok(!calls.includes('GET /api/teacher/classes'),'Classes load only on demand');
  await click(page,'Tải danh sách lớp của tôi');await waitText(page,'Tải nhiệm vụ của lớp');
  await click(page,'Tải nhiệm vụ của lớp');await waitText(page,'Giao nhiệm vụ mới');
  const options=await page.$$eval('[aria-label="Tiết dạy và nhiệm vụ"] select',nodes=>nodes.map(n=>[...n.options].map(o=>o.value)));
  assert.equal(options[1].filter(Boolean).length,5);assert.ok(options[1].includes('g2-station-4'));
  await page.evaluate(()=>{const select=[...document.querySelectorAll('select')].find(el=>[...el.options].some(o=>o.value==='g2-station-4'));select.value='g2-station-4';select.dispatchEvent(new Event('change',{bubbles:true}));});
  await page.evaluate(()=>[...document.querySelectorAll('label')].find(x=>x.textContent.includes('Tôi đã kiểm tra lớp')).querySelector('input').click());
  await click(page,'Giao cho lớp');await waitText(page,'Đã giao nhiệm vụ.');
  await checkWidth(page);await page.screenshot({path:join(evidence,name+'-task.png')});
  await click(page,'Tiến độ và nhận xét');assert.ok(!calls.includes('GET /api/teacher/progress'),'Never fetch progress on open');
  await click(page,'Lấy tiến độ đã đồng bộ');await waitText(page,'Bản chụp lúc');
  await click(page,'Xuất minh chứng và phiếu nhận xét Excel');const file=await downloaded(dir,'.xlsx');
  const wb=new ExcelJS.Workbook();await wb.xlsx.readFile(file);assert.equal(wb.getWorksheet('Phiếu quan sát').getCell('B7').value,'HS-001');assert.equal(wb.getWorksheet('Phiếu quan sát').getCell('D7').value,null);

  if(name==='desktop'){
   await navigation(page,width,'Kế hoạch bài dạy');await waitText(page,'Kế hoạch tích hợp của tôi');
   const upload=async file=>{const input=await page.$('input[type=file][accept*=".pdf"]');await input.uploadFile(join(fixtures,file));};
   for(const [fixture,message] of [['too-large.pdf','không quá 5 MB'],['too-many.pdf','hơn 20 trang'],['scan.pdf','bản scan hoặc ảnh']]){
    await upload(fixture);await waitText(page,message);
   }
   await upload('twenty.pdf');await waitText(page,'Xem trước dữ liệu nhập: twenty.pdf');await waitText(page,'20 bài');
   await click(page,'Hủy nhập');
   await upload('valid.pdf');await waitText(page,'Xem trước dữ liệu nhập: valid.pdf');
   assert.equal(await page.evaluate(()=>[...document.querySelectorAll('button')].find(b=>b.textContent==='Dùng bảng đã xem').disabled),true);
   await page.screenshot({path:join(evidence,'pdf-review.png')});
   await page.evaluate(()=>[...document.querySelectorAll('label')].find(x=>x.textContent.includes('Tôi đã kiểm tra các dòng đọc được')).querySelector('input').click());
   await click(page,'Dùng bảng đã xem');await waitText(page,'Đã nhập bảng vào bản nháp.');
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('cham-teacher-integration-drafts-v2:teacher-qa')||'{}')['2026-2027|2']?.records?.length===1);
   await upload('valid.pdf');await waitText(page,'Xem trước dữ liệu nhập: valid.pdf');
   await page.evaluate(()=>[...document.querySelectorAll('label')].find(x=>x.textContent.includes('Tôi đã kiểm tra các dòng đọc được')).querySelector('input').click());
   await click(page,'Dùng bảng đã xem');await page.waitForFunction(()=>JSON.parse(localStorage.getItem('cham-teacher-integration-drafts-v2:teacher-qa')||'{}')['2026-2027|2']?.records?.length===2);
   assert.ok(!calls.includes('PUT /api/teacher/workspace'));
  }
  const studentContext=await browser.createBrowserContext();const studentPage=await studentContext.newPage();
  const studentAudit=await setup(studentPage,device,'student',state);
  await studentPage.click('.cham-access-role-card.student');await studentPage.type('#cham-access-student-code','ABCD-EFGH-JKLM');await click(studentPage,'Bắt đầu khám phá');
  await studentPage.waitForSelector('button[data-task-launcher]',{timeout:20000});
  const launch=await studentPage.evaluate(()=>{
    const button=[...document.querySelectorAll('button[data-task-launcher]')].find(b=>{
      const r=b.getBoundingClientRect();
      return r.width>0&&r.height>0&&r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    });
    if(!button)return null;
    const r=button.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2};
  });
  assert.ok(launch,'Nhiệm vụ launcher must be visible and physically tappable');
  await studentPage.screenshot({path:join(evidence,name+'-student-launcher.png')});
  await studentPage.mouse.click(launch.x,launch.y);
  await studentPage.waitForSelector('dialog[open][aria-labelledby="student-task-title"]',{visible:true});
  await waitText(studentPage,'Nhiệm vụ thầy cô giao');
  assert.ok(!studentAudit.calls.includes('POST /api/student/learning-tasks'));
  await click(studentPage,'Xem nhiệm vụ','dialog');await waitText(studentPage,'Khám phá Di sản');
  const modal=await studentPage.$eval('dialog[open][aria-labelledby="student-task-title"]',element=>{
    const r=element.getBoundingClientRect();return {visible:r.top>=0&&r.left>=0&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1,overflow:element.scrollWidth>element.clientWidth+2};
  });assert.equal(modal.visible,true);assert.equal(modal.overflow,false);
  await checkWidth(studentPage);await studentPage.screenshot({path:join(evidence,name+'-student-task.png')});
  await click(studentPage,'Mở trạm','dialog');await studentPage.waitForSelector('.station-viewport[data-stage="1"]');
  assert.deepEqual(studentAudit.errors,[]);assert.deepEqual(errors,[]);
  await studentContext.close();await context.close();
  console.log('PASS',name,'35 minute DOCX, task publishing, learner access, anonymous evidence workbook',name==='desktop'?'PDF 1/20/21 pages, scan, 5MB, append':'');
 }
}finally{await browser.close();}
