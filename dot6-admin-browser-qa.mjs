import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readdirSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import puppeteer from 'puppeteer-core';
import JSZip from 'jszip';
import ExcelJS from 'exceljs';
const url='http://127.0.0.1:4173';
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(x=>x&&existsSync(x));assert.ok(chrome);
const browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-gpu']});
const evidence=resolve('dot6-qa');mkdirSync(evidence,{recursive:true});
const cid='a'.repeat(64),tid='teacher-qa',year='2026-2027';
const user={id:'admin-qa',role:'admin',name:'Quản trị kiểm thử',email:'admin@example.invalid'};
const snapshot={year,createdAt:'2026-12-22T00:00:00Z',scope:'deployment',classes:[{id:cid,name:'2/24 (kiểm thử)',grade:2,teacherId:tid,roster:4}],teachers:[{id:tid,name:'Giáo viên kiểm thử',active:true}],logs:[{classId:cid,grade:2,stationId:'g2-station-4',date:'2026-12-01',method:'Dạy trực tiếp trên lớp'}],plans:[{teacherId:tid,grade:2,status:'accepted'}],excluded:{classes:0,logs:0,plans:0,unassignedYearLogs:0,unassignedYearPlans:0}};
const detail={year,classId:cid,grade:2,createdAt:snapshot.createdAt,roster:4,issued:3,linked:2,learning:1,invalid:1,excludedTasks:0,stations:[{stationId:'g2-station-4',started:1,completed:1,openTasks:1,closedTasks:0}]};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const waitText=(page,t)=>page.waitForFunction(t=>document.body.textContent?.includes(t),{timeout:25000},t);
const click=async(page,label,root='body')=>{
 await page.waitForFunction((label,root)=>[...document.querySelectorAll(root+' button')].some(b=>b.textContent?.includes(label)&&!b.disabled&&b.getBoundingClientRect().width>0&&b.getBoundingClientRect().height>0),{timeout:20000},label,root);
 await page.evaluate((label,root)=>[...document.querySelectorAll(root+' button')].find(b=>b.textContent?.includes(label)&&!b.disabled&&b.getBoundingClientRect().width>0&&b.getBoundingClientRect().height>0).click(),label,root);
};
async function widthCheck(page){const w=await page.evaluate(()=>({w:innerWidth,s:document.documentElement.scrollWidth}));assert.ok(w.s<=w.w+8,'Overflow '+JSON.stringify(w));}
async function downloaded(dir,suffix){for(let i=0;i<120;i++){const file=readdirSync(dir).find(f=>f.endsWith(suffix));if(file)return join(dir,file);await pause(250);}throw Error('Missing '+suffix);}
try{
 for(const [name,width,height] of [['desktop',1366,900],['iphone',390,844],['android',412,915],['tablet',810,1080]]){
  const context=await browser.createBrowserContext();const page=await context.newPage();const errors=[],calls=[];let fail=false;
  page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width,height,isMobile:width<800,hasTouch:width<800,deviceScaleFactor:1});
  await page.setBypassServiceWorker(true);await page.setRequestInterception(true);
  page.on('request',req=>{
   const u=new URL(req.url());if(!['http:','https:'].includes(u.protocol))return req.continue();if(u.origin!==url)return req.abort('blockedbyclient');
   if(!u.pathname.startsWith('/api/'))return req.continue();
   calls.push(req.method()+' '+u.pathname);
   const response=(data,status=200)=>req.respond({status,contentType:'application/json',body:JSON.stringify(data)});
   switch(u.pathname){
   case '/api/auth/login':return response({user});
   case '/api/auth/session':return response({user:null});
   case '/api/auth/google/config':return response({clientId:''});
   case '/api/content':return response({schemaVersion:1,stations:{}});
   case '/api/teacher/classes':return response({classes:[]});
   case '/api/teacher/implementations':case '/api/teacher/proposals':return response({records:[]});
   case '/api/admin/users':return response({users:[]});
   case '/api/admin/school-report':assert.equal(req.method(),'GET');return fail?response({error:'Firestore đã chạm hạn mức.'},503):response(snapshot);
   case '/api/admin/school-class-report':assert.equal(req.method(),'GET');assert.equal(u.searchParams.get('classId'),cid);return response(detail);
   default:return response({error:'Fixture unavailable'},503);
   }
  });
  await page.goto(url+'/?dot6qa='+name,{waitUntil:'domcontentloaded',timeout:50000});await click(page,'CHẠM ĐỂ KHÁM PHÁ');
  await page.click('.cham-access-role-card.teacher');await page.click('.cham-access-account-trigger');
  await page.type('input[autocomplete=username]','admin@example.invalid');await page.type('input[autocomplete=current-password]','fake-test-password');
  await page.click('#cham-access-account-form button[type=submit]');await page.waitForSelector('.admin-workspace');
  await click(page,'Báo cáo nhà trường','[aria-label="Lối tắt quản trị"]');
  await page.waitForSelector('section[aria-label="Báo cáo nhà trường"]');
  assert.equal(calls.filter(x=>x.includes('school-report')).length,0);
  await click(page,'Tải báo cáo');await waitText(page,'Triển khai theo khối');await widthCheck(page);
  await page.screenshot({path:join(evidence,name+'-overview.png')});
  await page.select('[aria-label="Lọc khối báo cáo"]','2');
  assert.equal(calls.filter(x=>x.includes('school-report')).length,1);
  await page.select('[aria-label="Lớp báo cáo"]',cid);await click(page,'Tải tiến độ lớp');await waitText(page,'Hồ sơ khớp');await widthCheck(page);
  await page.evaluate(()=>document.querySelector('[aria-label="Lớp báo cáo"]').scrollIntoView({block:'center'}));await page.screenshot({path:join(evidence,name+'-class.png')});
  if(name==='desktop'){
   const dir=join(evidence,'downloads');mkdirSync(dir,{recursive:true});const cdp=await page.createCDPSession();await cdp.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
   await click(page,'Xuất Excel');const file=await downloaded(dir,'.xlsx');const wb=new ExcelJS.Workbook();await wb.xlsx.readFile(file);assert.equal(wb.worksheets.length,5);
   await click(page,'Xuất Word');const doc=await downloaded(dir,'.docx');const zip=await JSZip.loadAsync(readFileSync(doc));const xml=await zip.file('word/document.xml').async('string');assert.ok(xml.includes('khảo sát trước/sau'));assert.ok(!xml.includes(tid));
  }
  fail=true;await click(page,'Tải lại báo cáo');await waitText(page,'Firestore đã chạm hạn mức.');
  assert.equal(await page.evaluate(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Xuất Excel'))),false);
  assert.deepEqual(errors,[]);assert.equal(calls.filter(x=>x.includes('school-class-report')).length,1);
  console.log('PASS',name,'admin report, filtered snapshot, no auto-read, class detail, 503');await context.close();
 }
}finally{await browser.close();}
