import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import puppeteer from 'puppeteer-core';
const origin='http://127.0.0.1:4173';
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(x=>x&&existsSync(x));
assert.ok(chrome,'Chromium required');
const browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-gpu']});
const out='smart-teaching-evidence';mkdirSync(out,{recursive:true});
const classroom='[aria-label="Dạy ngay theo trạm"]',presentation='[aria-label="Trình chiếu dạy ngay"]';
const clickText=async(page,needle,root='body')=>{
 await page.waitForFunction((n,r)=>[...document.querySelectorAll(r+' button')].some(b=>b.textContent?.includes(n)&&!b.disabled&&b.getBoundingClientRect().width>0&&b.getBoundingClientRect().height>0),{timeout:20000},needle,root);
 const el=await page.evaluateHandle((n,r)=>[...document.querySelectorAll(r+' button')].find(b=>b.textContent?.includes(n)&&!b.disabled&&b.getBoundingClientRect().width>0&&b.getBoundingClientRect().height>0),needle,root);
 await el.asElement().click();await el.dispose();
};
const choose=async(page,id)=>{const input=await page.waitForSelector(classroom+' [data-station-id="'+id+'"] input');await input.click();};
const text=async(page,root,match)=>page.waitForFunction((r,m)=>document.querySelector(r)?.textContent?.includes(m),{timeout:15000},root,match);
const width=async(page,root)=>assert.ok(await page.$eval(root,x=>x.scrollWidth<=x.clientWidth+5),'Unexpected horizontal overflow');
try{
 for(const [name,w,h] of [['desktop',1366,900],['iphone',390,844],['tablet',810,1080]]){
  const context=await browser.createBrowserContext(),page=await context.newPage();
  await page.setViewport({width:w,height:h,isMobile:w<800,hasTouch:w<800,deviceScaleFactor:1});
  await page.setBypassServiceWorker(true);await page.setRequestInterception(true);
  const calls=[],errors=[];page.on('pageerror',e=>errors.push(e.message));
  const user={id:'smart-qa',name:'Giáo viên thử nghiệm',role:'teacher',email:'qa@example.invalid',assignedClasses:[]};
  page.on('request',req=>{
   const url=new URL(req.url());
   if(!['http:','https:'].includes(url.protocol))return req.continue();
   if(url.origin!==origin)return req.abort('blockedbyclient');
   if(!url.pathname.startsWith('/api/'))return req.continue();
   calls.push(req.method()+' '+url.pathname);
   const response=(v,status=200)=>req.respond({status,contentType:'application/json',body:JSON.stringify(v)});
   if(url.pathname==='/api/auth/login')return response({user});
   if(url.pathname==='/api/auth/session')return response({user});
   if(url.pathname==='/api/auth/google/config')return response({clientId:''});
   if(url.pathname==='/api/content')return response({schemaVersion:1,stations:{}});
   return response({error:'Fixture only'},503);
  });
  await page.goto(origin+'/?smartqa='+name,{waitUntil:'domcontentloaded',timeout:50000});
  await clickText(page,'CHẠM ĐỂ KHÁM PHÁ');
  await page.click('.cham-access-role-card.teacher');await page.click('.cham-access-account-trigger');
  await page.type('input[autocomplete=username]','qa@example.invalid');await page.type('input[autocomplete=current-password]','fixture-only');
  await page.click('#cham-access-account-form button[type=submit]');
  await page.waitForSelector(classroom);
  assert.equal(await page.$$eval(classroom+' [data-station-id]',els=>els.length),25);
  await page.select('#smart-teaching-grade','4');
  await choose(page,'g2-station-4');await choose(page,'g4-station-2');await choose(page,'g4-thu-bon-hon-kem');
  await text(page,classroom,'Một dòng sông – hai di sản thế giới');
  await width(page,classroom);await page.screenshot({path:join(out,name+'-selection.png')});
  const writesBefore=calls.filter(c=>/^(POST|PUT|PATCH|DELETE) /.test(c)).length;
  await clickText(page,'DẠY NGAY',classroom);await page.waitForSelector(presentation);await text(page,presentation,'Một dòng sông – hai di sản thế giới');
  await width(page,presentation);await page.screenshot({path:join(out,name+'-opening.png')});
  await clickText(page,'Tiếp theo',presentation);await text(page,presentation,'Mỹ Sơn trong thung lũng');
  await page.waitForFunction(r=>[...document.querySelectorAll(r+' img')].some(i=>i.src.endsWith('/learning/discovery/reviewed/my-son.jpg')&&i.complete&&i.naturalWidth>=1280),{timeout:15000},presentation); // new reviewed photo
  await clickText(page,'Tiếp theo',presentation);await text(page,presentation,'Dấu ấn nhiều thế kỉ');
  assert.ok((await page.$eval(presentation,x=>x.textContent)).includes('chưa có ảnh cục bộ')); // next point still has honest fallback
  await clickText(page,'Trước',presentation);await text(page,presentation,'Mỹ Sơn trong thung lũng');
  await clickText(page,'Kết thúc',presentation);await page.waitForFunction(r=>!document.querySelector(r),{},presentation);
  assert.equal(calls.filter(c=>/^(POST|PUT|PATCH|DELETE) /.test(c)).length,writesBefore,'Presentation must not write API');
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('cham-smart-class-v1:smart-qa')||'null'));
  assert.equal(stored.grade,4);assert.equal(stored.ids.length,3);
  // Switch to an open local photo lesson and check actual image decode, zoom and navigation.
  await choose(page,'g2-station-4');await choose(page,'g4-station-2');await choose(page,'g4-thu-bon-hon-kem');await choose(page,'g1-station-4');
  await clickText(page,'DẠY NGAY',classroom);await page.waitForSelector(presentation);await clickText(page,'Tiếp theo',presentation);
  await page.waitForFunction(r=>[...document.querySelectorAll(r+' img')].some(i=>i.complete&&i.naturalWidth>0),{timeout:15000},presentation);
  await page.click(presentation+' button[aria-label="Phóng lớn ảnh"]');
  assert.equal(await page.$eval(presentation+' button[aria-label="Thu nhỏ ảnh"]',b=>b.getAttribute('aria-pressed')),'true');
  await width(page,presentation);await page.screenshot({path:join(out,name+'-photo.png')});
  await clickText(page,'Kết thúc',presentation);
  assert.deepEqual(errors,[]);await context.close();console.log('PASS',name);
 }
}finally{await browser.close();}
