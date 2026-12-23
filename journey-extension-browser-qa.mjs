import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import puppeteer from 'puppeteer-core';
const origin='http://127.0.0.1:4173';
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(p=>p&&existsSync(p));
assert.ok(chrome,'Chromium required');
const root='smart-teaching-evidence';mkdirSync(root,{recursive:true});
const browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-gpu']});
const dialog='.extension-dialog[open]',body=dialog+' .extension-body';
const waitText=async(page,selector,needle)=>page.waitForFunction((s,n)=>[...document.querySelectorAll(s)].some(e=>e.textContent?.includes(n)),{timeout:20000},selector,needle);
const clickText=async(page,selector,needle)=>{
 await waitText(page,selector,needle);
 const el=await page.evaluateHandle((s,n)=>[...document.querySelectorAll(s)].find(e=>e.textContent?.includes(n)),selector,needle);
 await el.asElement().click();await el.dispose();
};
const dimensions=async(page,selector)=>page.$eval(selector,e=>({w:e.clientWidth,sw:e.scrollWidth,h:e.clientHeight,sh:e.scrollHeight,top:e.getBoundingClientRect().top,bottom:e.getBoundingClientRect().bottom}));
const ensureWidth=async(page,selector)=>{const x=await dimensions(page,selector);assert.ok(x.sw<=x.w+3,JSON.stringify(x));};
try{
 for(const [name,w,h] of [['original-screen',1918,877],['desktop',1366,768],['tablet',810,1080],['phone',390,844],['compact-phone',320,568]]){
  const context=await browser.createBrowserContext(),page=await context.newPage(),errors=[],writes=[];
  try{
   page.on('pageerror',e=>errors.push(e.message));
   await page.setViewport({width:w,height:h,isMobile:w<=640,hasTouch:w<=640,deviceScaleFactor:1});
   await page.setBypassServiceWorker(true);await page.setRequestInterception(true);
   page.on('request',req=>{const url=req.url();if(url.startsWith(origin+'/api/')){if(/^(POST|PUT|PATCH|DELETE)$/.test(req.method()))writes.push(req.method()+' '+url);if(url===origin+'/api/effectiveness'&&req.method()==='POST')return req.respond({status:204,body:''});return req.abort('blockedbyclient');}if(/^https?:/.test(url)&&!url.startsWith(origin+'/'))return req.abort('blockedbyclient');return req.continue();});
   await page.goto(origin+'/?qa=journey-extension-'+name,{waitUntil:'domcontentloaded',timeout:50000});
   await clickText(page,'button','CHẠM ĐỂ KHÁM PHÁ');
   await page.waitForSelector('.cham-access-role-card.student',{visible:true});await page.click('.cham-access-role-card.student');
   await clickText(page,'.cham-access-student-secondary button','Khám phá tự do');
   await page.waitForFunction(()=>!!document.querySelector('#free-explorer-name')||[...document.querySelectorAll('button')].some(b=>b.textContent?.includes('Khối 4')),{timeout:20000});
   if(await page.$('#free-explorer-name')){await page.type('#free-explorer-name','Bạn kiểm tra');await page.click('button[type=submit]');}
   await clickText(page,'button','Khối 4');
   await page.waitForSelector('.extension-launcher button');
   assert.equal(await page.$$eval('.journey-station-grid article[data-station-id]',a=>a.length),5);
   assert.ok(!await page.$(dialog),'Optional material starts closed');
   // Production analytics has a 1.5s debounce after entering the journey.
   // Settle only the EXISTING visit with our intercepted 204; never contact the live server.
   await new Promise(resolve=>setTimeout(resolve,2100));
   assert.ok(writes.every(x=>x==='POST '+origin+'/api/effectiveness'),'Unexpected setup write: '+JSON.stringify(writes));
   const progressState=await page.evaluate(()=>localStorage.getItem('cham_danang_progress_v2'));
   const writesBefore=writes.length;
   if(w>=1000){
    const cards=await page.$$eval('.journey-station-grid article[data-station-id]',els=>els.map(el=>({height:el.clientHeight,scrollHeight:el.scrollHeight,top:el.getBoundingClientRect().top,bottom:el.getBoundingClientRect().bottom})));
    assert.ok(cards.every(c=>c.height>=175&&c.bottom<=h),JSON.stringify(cards));
    const launcher=await dimensions(page,'.extension-launcher');assert.ok(launcher.h<110&&launcher.bottom<=h,JSON.stringify(launcher));
    await page.screenshot({path:join(root,'extension-'+name+'-journey.png')});
   }
   await page.$eval('.extension-launcher button',b=>b.scrollIntoView({block:'center'}));
   await page.click('.extension-launcher button');
   await page.waitForSelector(dialog,{visible:true});await ensureWidth(page,body);
   await page.waitForFunction(()=>{const i=document.querySelector('.extension-image-button img');return i?.complete&&i.naturalWidth>0;},{timeout:15000});
   const bounds=await dimensions(page,dialog),overview=await dimensions(page,body);
   assert.ok(bounds.top>=-1&&bounds.bottom<=h+1,JSON.stringify(bounds));
   if(w>=1000||name==='phone')assert.ok(overview.sh<=overview.h+3,'Normal screen must fit the overview: '+JSON.stringify(overview));
   if(name==='compact-phone'){
    assert.ok(overview.sh>overview.h,'Short display should offer internal scrolling');
    await page.$eval(body,e=>e.scrollTo(0,e.scrollHeight));assert.ok(await page.$eval(body,e=>e.scrollTop>0),'Scrolled short content');
    await page.$eval(body,e=>e.scrollTo(0,0));
   }
   await page.screenshot({path:join(root,'extension-'+name+'-overview.png')});
   // The original file is shown with its exact source, not invented gallery images.
   await page.click(dialog+' button[aria-label="Phóng lớn ảnh"]');assert.ok(await page.$(dialog+' .extension-zoom'));
   await page.click(dialog+' button[aria-label="Thu nhỏ ảnh"]');
   await page.click(dialog+' .extension-credit summary');await waitText(page,dialog+' .extension-credit','CC BY-SA 4.0');
   assert.ok(await page.$(dialog+' .extension-credit a[href*="creativecommons.org"]'));
   await page.click(dialog+' .extension-credit summary');
   await page.click(dialog+' [data-answer-index="1"]');
   await waitText(page,dialog+' [role="status"]','Chưa chính xác');
   await page.click(dialog+' [data-answer-index="0"]');
   await waitText(page,dialog+' [role="status"]','Chính xác');
   // Every original content point remains accessible, one at a time.
   await clickText(page,dialog+' .extension-tabs button','Tìm hiểu thêm');
   for(let i=1;i<=4;i++){
    await waitText(page,dialog+' .extension-page-top','Điểm khám phá '+i+'/4');await ensureWidth(page,body);
    assert.ok((await page.$eval(dialog+' .extension-narration',e=>e.textContent)).length>150);
    if(i<4)await clickText(page,dialog+' .extension-pagination button','Tiếp theo');
   }
   await clickText(page,dialog+' .extension-pagination button','Thử tài');
   for(let i=1;i<=5;i++){
    await waitText(page,dialog+' .extension-page-top','Câu hỏi '+i+'/5');await ensureWidth(page,body);
    assert.equal(await page.$$eval(dialog+' .extension-answers button',a=>a.length),3);
    if(i<5)await clickText(page,dialog+' .extension-pagination button','Tiếp theo');
   }
   await clickText(page,dialog+' .extension-pagination button','Kết thúc');
   await page.waitForFunction(s=>!document.querySelector(s),{},dialog);
   await page.click('.extension-launcher button');await page.waitForSelector(dialog,{visible:true});
   await page.keyboard.press('Escape');
   await page.waitForFunction(s=>!document.querySelector(s),{},dialog);
   assert.equal(await page.$$eval('.journey-station-grid article[data-station-id]',a=>a.length),5);
   assert.equal(await page.evaluate(()=>localStorage.getItem('cham_danang_progress_v2')),progressState,'Extension must not change progress');
   await new Promise(resolve=>setTimeout(resolve,1750));
   assert.equal(writes.length,writesBefore,'Optional lesson must not write API: '+JSON.stringify(writes.slice(writesBefore)));assert.deepEqual(errors,[]);
   console.log('PASS extension '+name+' '+JSON.stringify(overview));
  }finally{await context.close();}
 }
}finally{await browser.close();}
