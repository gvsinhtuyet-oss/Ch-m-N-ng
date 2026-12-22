import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readdirSync,readFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import puppeteer from 'puppeteer-core';
import {ALL_25_STATIONS} from './src/data/allStations.ts';

const origin='http://127.0.0.1:4173'; // Deliberately no live URL override.
const station=ALL_25_STATIONS.find(s=>s.id==='g2-station-4');
assert.ok(station);
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(p=>p&&existsSync(p));
assert.ok(chrome,'Chromium needed');
const root=path.resolve('dot4-qa');mkdirSync(root,{recursive:true});
const browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
function record(stage){
 const done=stage>1,second=stage>2,third=stage>3;
 return {studentId:'guest-dot4-test',stationId:station.id,stage1Completed:done,stage2Completed:second,stage3Completed:third,stage4Completed:false,stationCompleted:false,exploredHotspotIds:done?station.hotspots.map(p=>p.id):[station.hotspots[0].id],rewardsCollected:station.rewards.filter(r=>r.stage<stage).map(r=>r.id),stampReceived:false,journeyMapReceived:false,keyFragmentReceived:false,startedAt:'2026-01-01T00:00:00Z',lastVisitedAt:'2026-01-01T00:00:00Z',syncStatus:'local_only',...(third?{checkInResponse:{emotionId:station.checkIn.emotions[0].id,rememberOptionIds:[station.checkIn.rememberOptions[0].id],actionOptionIds:[station.checkIn.actionOptions[0].id],submittedAt:'2026-01-01T00:00:00Z'}}:{})};
}
try{
 for(const [name,width,height,stage] of [['compact',320,568,1],['iphone',390,844,1],['android',412,915,2],['tablet',810,1080,3],['desktop',1366,844,4]]){
  const context=await browser.createBrowserContext();const page=await context.newPage();
  try{
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.setViewport({width,height,isMobile:name!=='desktop',hasTouch:name!=='desktop',deviceScaleFactor:1});
   await page.setBypassServiceWorker(true);
   await page.setRequestInterception(true);
   page.on('request',req=>{const url=req.url();if(url.startsWith(origin+'/api/')||(/^https?:/.test(url)&&!url.startsWith(origin+'/')))return req.abort('blockedbyclient');return req.continue();});
   await page.evaluateOnNewDocument((saved)=>{if(location.origin!=='http://127.0.0.1:4173')return;localStorage.setItem('cham_danang_guest_id_v1',saved.studentId);localStorage.setItem('cham_danang_progress_v2',JSON.stringify({[saved.studentId+':::'+saved.stationId]:saved}));},record(stage));
   await page.goto(origin+'/?qa=student-experience',{waitUntil:'domcontentloaded',timeout:50000});
   const clickText=async(selector,needle)=>{await page.waitForFunction((sel,text)=>[...document.querySelectorAll(sel)].some(b=>b.textContent?.includes(text)),{timeout:20000},selector,needle);await page.evaluate((sel,text)=>[...document.querySelectorAll(sel)].find(b=>b.textContent?.includes(text)).click(),selector,needle);};
   await clickText('button','CHẠM ĐỂ KHÁM PHÁ');
   await page.waitForSelector('.cham-access-role-card.student',{visible:true,timeout:20000});await page.click('.cham-access-role-card.student');
   await clickText('.cham-access-student-secondary button','Khám phá tự do');
   await page.waitForFunction(()=>!!document.querySelector('#free-explorer-name')||[...document.querySelectorAll('button')].some(b=>b.textContent?.includes('Khối 2')),{timeout:20000});
   if(await page.$('#free-explorer-name')){await page.type('#free-explorer-name','Bạn kiểm tra');await page.click('button[type=submit]');}
   await clickText('button','Khối 2');
   const card=`[data-station-id="${station.id}"] button[data-resume-stage]`;
   await page.waitForSelector(card,{timeout:20000});
   assert.equal(await page.$eval(card,b=>b.dataset.resumeStage),String(stage));
   await page.$eval(card,b=>{b.scrollIntoView({block:'center'});b.click();});
   await page.waitForSelector(`.station-viewport[data-stage="${stage}"]`,{timeout:25000});
   if(stage===1){await page.waitForFunction(title=>document.querySelector('.stage1-point-heading h2')?.textContent?.includes(title),{timeout:10000},station.hotspots[1].titleVi.replace(/^\d+\.\s*/,''));}
   // On smaller layouts the download button lives in the existing tools menu.
   const visibleTool=()=>[...document.querySelectorAll('button')].find(b=>(b.getAttribute('aria-label')==='Học liệu ngoại tuyến'||b.textContent?.trim()==='Học liệu ngoại tuyến')&&b.getBoundingClientRect().width>0&&b.getBoundingClientRect().height>0);
   if(!await page.evaluate(visibleTool))await page.click('.station-touch-tools summary');
   await page.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(b=>(b.getAttribute('aria-label')==='Học liệu ngoại tuyến'||b.textContent?.trim()==='Học liệu ngoại tuyến')&&b.getBoundingClientRect().width>0&&b.getBoundingClientRect().height>0);b?.click();});
   await page.waitForSelector('dialog[open][aria-labelledby="study-pack-title"]',{visible:true,timeout:10000});
   if(name!=='iphone')await page.click('dialog input[type=checkbox]'); // one real audio/media download; other viewports test text-only
   await clickText('dialog button','Tạo học liệu');
   await page.waitForSelector('dialog a[download]',{visible:true,timeout:90000});
   const info=await page.$eval('dialog',async dlg=>{const a=dlg.querySelector('a[download]');const response=await fetch(a.href);const html=await response.text();const r=dlg.getBoundingClientRect();return {html,filename:a.download,box:{left:r.left,top:r.top,right:r.right,bottom:r.bottom},scrollWidth:dlg.scrollWidth,clientWidth:dlg.clientWidth};});
   assert.match(info.html,/Content-Security-Policy/);assert.ok(info.html.includes(station.titleVi));assert.equal((info.html.match(/<section>/g)||[]).length,station.hotspots.length);
   if(name==='iphone')assert.match(info.html,/data:audio\/mpeg;base64,/,'expected at least one matching shipped audio file');
   else assert.doesNotMatch(info.html,/<audio controls/);
   assert.ok(info.box.left>=0&&info.box.top>=0&&info.box.right<=width+2&&info.box.bottom<=height+2,`${name} dialog outside viewport`);
   assert.ok(info.scrollWidth<=info.clientWidth+2,`${name} dialog horizontal overflow`);
   await page.screenshot({path:path.join(root,`${name}-study-pack.png`)});
   const target=path.join(root,name);mkdirSync(target,{recursive:true});
   const cdp=await page.createCDPSession();await cdp.send('Page.setDownloadBehavior',{behavior:'allow',downloadPath:target});
   await page.click('dialog a[download]');
   const file=path.join(target,info.filename);
   for(let i=0;i<80&&!existsSync(file);i++)await wait(250);
   assert.ok(existsSync(file),`No download: ${readdirSync(target)}`);assert.equal(readFileSync(file,'utf8'),info.html);
   const offline=await context.newPage();await offline.setViewport({width,height,deviceScaleFactor:1});await offline.setOfflineMode(true);
   await offline.goto(pathToFileURL(file).href,{waitUntil:'load'});assert.ok((await offline.$eval('h1',h=>h.textContent)).includes(station.titleVi));
   assert.equal(await offline.$$eval('main>section',nodes=>nodes.length),station.hotspots.length);await offline.screenshot({path:path.join(root,`${name}-offline.png`)});await offline.close();
   await page.click('dialog button[aria-label="Đóng học liệu ngoại tuyến"]');
   assert.equal(await page.$('dialog[open][aria-labelledby="study-pack-title"]'),null);
   const after=await page.evaluate(key=>JSON.parse(localStorage.getItem('cham_danang_progress_v2'))[key],`guest-dot4-test:::${station.id}`);
   assert.equal(after.stampReceived,false);assert.equal(after.stationCompleted,false);assert.deepEqual(after.exploredHotspotIds,record(stage).exploredHotspotIds);assert.deepEqual(after.checkInResponse,record(stage).checkInResponse);
   assert.deepEqual(errors,[],`${name} page errors`);console.log('PASS',name,width,height,'stage',stage,'offline handout');
  }finally{await context.close();}
 }
}finally{await browser.close();}
