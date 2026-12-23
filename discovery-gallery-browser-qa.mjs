import assert from 'node:assert/strict';
import {existsSync,mkdirSync,readFileSync} from 'node:fs';
import {build} from 'esbuild';
import puppeteer from 'puppeteer-core';
const origin='http://127.0.0.1:4173';
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(p=>p&&existsSync(p));
assert.ok(chrome,'Chromium required');
const out='smart-teaching-evidence';mkdirSync(out,{recursive:true});
const js=await build({stdin:{contents:`import React from 'react';import {createRoot} from 'react-dom/client';
import {StationExtra} from './src/components/station/SeaExtra';
createRoot(document.querySelector('main')).render(<StationExtra id={new URLSearchParams(location.search).get("station")||"g4-station-1"}/>);`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,define:{'import.meta.env':'{}','process.env.NODE_ENV':'"production"'},loader:{'.css':'empty'}});
const browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-gpu']});
const dialog='dialog.cdn-extra[open]',frame='.discovery-photo-frame',image=frame+' img';
const clickText=async(page,selector,text)=>{await page.waitForFunction((s,t)=>Array.from(document.querySelectorAll(s)).some(b=>b.textContent?.trim()===t),{timeout:12000},selector,text);await page.evaluate((s,t)=>Array.from(document.querySelectorAll(s)).find(b=>b.textContent?.trim()===t).click(),selector,text);};
const loaded=async(page,name)=>{await page.waitForFunction((selector,n)=>{const f=document.querySelector(selector),i=f?.querySelector('img');return f?.dataset.photoName===n&&i?.complete&&i.naturalWidth>0;},{timeout:15000},frame,name);return page.$eval(frame,f=>({name:f.dataset.photoName,w:f.clientWidth,h:f.clientHeight,top:Math.round(f.getBoundingClientRect().top),scroll:f.closest('.discovery-study-body').scrollTop,src:f.querySelector('img').getAttribute('src')}));};
try{
 for(const [name,width,height] of [['original',1918,877],['desktop',1366,768],['phone',390,844],['compact',320,568]]){
  const context=await browser.createBrowserContext(),page=await context.newPage(),errors=[],writes=[];
  try{
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(18000);
   await page.setViewport({width,height,isMobile:width<700,hasTouch:width<700});
   await page.setRequestInterception(true);
   page.on('request',r=>{if(r.isNavigationRequest())return r.respond({status:200,contentType:'text/html',body:'<!DOCTYPE html><meta name="viewport" content="width=device-width, initial-scale=1"><main></main>'});if(/^(POST|PUT|PATCH|DELETE)$/.test(r.method()))writes.push(r.url());if(r.method()==='GET'&&r.url().startsWith(origin+'/')&&!r.url().includes('/api/'))return r.continue();return r.abort();});
   await page.goto(origin+'/discovery-gallery-qa');
   await page.addStyleTag({content:'*{box-sizing:border-box}body{font-family:system-ui,sans-serif;margin:0}button{font:inherit;color:inherit}'+readFileSync('src/components/station/DiscoveryGallery.css','utf8')});
   await page.addScriptTag({content:js.outputFiles[0].text});
   await page.waitForSelector('button[aria-haspopup="dialog"]');await page.click('button[aria-haspopup="dialog"]');
   await page.waitForSelector('.discovery-study-tabs');
   assert.deepEqual(await page.$$eval('.discovery-study-tabs button',buttons=>buttons.map(b=>b.textContent.trim())),['Quan sát','Tìm hiểu','Vận dụng']);
   assert.equal(await page.$eval('.discovery-study-tabs button[aria-pressed="true"]',b=>b.textContent.trim()),'Quan sát');
   await clickText(page,'.discovery-groups button','Hang động');
   const first=await loaded(page,'Huyền Không');
   assert.ok(first.src.endsWith('/huyen-khong.jpg'));
   assert.equal(await page.$eval(image,i=>getComputedStyle(i).objectFit),'contain');
   await page.screenshot({path:out+'/gallery-'+name+'-huyen-khong.png'});
   await page.click('.discovery-photo-zoom');await page.waitForSelector('dialog.cdn-presentation .discovery-gallery.is-zoomed');
   const viewport=await page.$eval(dialog,d=>({w:d.getBoundingClientRect().width,h:d.getBoundingClientRect().height}));
   assert.ok(viewport.w>=width-2&&viewport.h>=height-2,JSON.stringify(viewport));
   assert.ok(await page.$eval(frame,e=>e.clientHeight)>first.h,'Presentation frame enlarged');
   assert.ok(await page.$('.discovery-photo-information:not([hidden])'));
   await page.screenshot({path:out+'/gallery-'+name+'-zoom.png'});
   const shown=await page.$eval(frame,e=>({w:e.clientWidth,h:e.clientHeight}));
   await clickText(page,'.discovery-presentation-button','Ẩn kiến thức');
   await page.waitForSelector('.discovery-photo-information[hidden]');
   const maximized=await page.$eval(frame,e=>({w:e.clientWidth,h:e.clientHeight}));
   assert.ok(maximized.w*maximized.h>shown.w*shown.h*1.12,'Hide facts for larger image');
   await page.screenshot({path:out+'/gallery-'+name+'-fullscreen.png'});
   await clickText(page,'.discovery-presentation-button','Hiện kiến thức');
   await page.waitForSelector('.discovery-photo-information:not([hidden])');
   await page.keyboard.press('ArrowRight');await loaded(page,'Âm Phủ');
   assert.ok(await page.$('dialog.cdn-presentation'),'Keyboard navigation must stay in presentation');
   await page.keyboard.press('ArrowLeft');await loaded(page,'Huyền Không');
   await page.keyboard.press('Escape');await page.waitForFunction(()=>!document.querySelector('.discovery-gallery.is-zoomed'));
   assert.ok(await page.$(dialog),'Escape first exits presentation, not lesson');
   assert.equal(await page.$eval(frame,e=>e.dataset.photoName),'Huyền Không');
   const before=await loaded(page,'Huyền Không');
   await page.$eval('.discovery-gallery-controls button[aria-label="Ảnh tiếp theo"]',b=>b.click());const second=await loaded(page,'Âm Phủ');
   assert.ok(second.src.endsWith('/am-phu.jpg'));
   assert.equal(second.h,before.h,'Switching an image must keep frame height');assert.equal(second.w,before.w);
   assert.equal(second.scroll,before.scroll,'No programmatic scroll when changing image');
   await new Promise(r=>setTimeout(r,700));assert.equal(await page.$eval(frame,f=>f.dataset.photoName),'Âm Phủ','No auto-advance');
   await page.$eval('.discovery-gallery-controls button[aria-label="Ảnh tiếp theo"]',b=>b.click());
   await page.waitForFunction(()=>document.querySelector('.discovery-photo-frame')?.dataset.photoName==='Linh Nham');
   assert.ok(await page.$eval(frame,f=>f.textContent.includes('Chưa có ảnh riêng được đối chiếu')));
   assert.ok(await page.$('.discovery-photo-information .discovery-listen'));
   await clickText(page,'.discovery-groups button','Sông quê');
   await page.waitForFunction(()=>Array.from(document.querySelectorAll('.discovery-gallery-choices>button')).some(b=>b.textContent.includes('Sông Thu Bồn')));
   await page.evaluate(()=>Array.from(document.querySelectorAll('.discovery-gallery-choices>button')).find(b=>b.textContent.includes('Sông Thu Bồn')).click());
   const river=await loaded(page,'Sông Thu Bồn');assert.ok(river.src.endsWith('/thu-bon-2018.webp'));
   await page.$eval('.discovery-source summary',s=>s.click());
   assert.ok(await page.$('.discovery-source a[href*="commons.wikimedia.org"]'));
   await page.$eval('.discovery-source summary',s=>s.click());
   await page.screenshot({path:out+'/gallery-'+name+'-thu-bon.png'});
   const d=await page.$eval(dialog,e=>({w:e.clientWidth,sw:e.scrollWidth,h:e.clientHeight,sh:e.scrollHeight,top:e.getBoundingClientRect().top,bottom:e.getBoundingClientRect().bottom}));
   assert.ok(d.sw<=d.w+2&&d.top>=-1&&d.bottom<=height+1,JSON.stringify(d));
   if(width>=1000)assert.ok(await page.$eval('.discovery-photo-layout', e=>e.children[1].getBoundingClientRect().left>e.children[0].getBoundingClientRect().left),'Facts beside image');
   const body=await page.$eval('.discovery-study-body',e=>({h:e.clientHeight,sh:e.scrollHeight,w:e.clientWidth,sw:e.scrollWidth}));
   assert.ok(body.sw<=body.w+2,'No horizontal overflow');
   if(width<=700&&body.sh>body.h){await page.$eval('.discovery-study-body',e=>e.scrollTo(0,e.scrollHeight));assert.ok(await page.$eval('.discovery-study-body',e=>e.scrollTop)>0,'Internal vertical scrolling works');}
   await clickText(page,'.discovery-study-tabs button','Tìm hiểu');
   await page.waitForSelector('.discovery-learn .discovery-study-card h2');
   assert.ok(await page.$eval('.discovery-learn',e=>e.textContent.includes('Vì sao bản đồ cần chú giải?')));
   await page.screenshot({path:out+'/study-'+name+'-knowledge.png'});
   await clickText(page,'.discovery-learn-tabs button','Câu hỏi mở rộng (10)');
   await page.waitForFunction(()=>document.querySelector('.discovery-learn article')?.textContent.includes('1/10'));
   for(let i=2;i<=10;i++){
     await clickText(page,'.discovery-learn article button','Câu tiếp ›');
     await page.waitForFunction(n=>document.querySelector('.discovery-learn article')?.textContent.includes(n+'/10'),{},i);
   }
   await clickText(page,'.discovery-learn-tabs button','Khám phá liên quan (3)');
   await page.waitForFunction(()=>document.querySelector('.discovery-learn article')?.textContent.includes('Khám phá liên quan · 1/3'));
   await clickText(page,'.discovery-learn article .discovery-gallery-controls button','Tiếp');
   await page.waitForFunction(()=>document.querySelector('.discovery-learn article')?.textContent.includes('Khám phá liên quan · 2/3'));
   await page.click('button[aria-label="Phóng lớn ảnh liên quan"]');
   await page.waitForSelector('dialog.cdn-presentation .is-presenting-related');
   await page.keyboard.press('Escape');
   await page.waitForSelector('dialog.cdn-study-mode:not(.cdn-presentation) .discovery-related-layout');
   await clickText(page,'.discovery-study-tabs button','Vận dụng');
   await page.waitForFunction(()=>document.querySelector('.discovery-apply')?.textContent.includes('Vẽ bản đồ tưởng tượng'));
   await page.screenshot({path:out+'/study-'+name+'-apply.png'});
   await clickText(page,'.discovery-study-tabs button','Quan sát');
   await loaded(page,'Sông Thu Bồn');
   await page.keyboard.press('Escape');await page.waitForSelector(dialog,{hidden:true});
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
   console.log('PASS discovery gallery '+name+' '+JSON.stringify(d));
  }finally{await context.close();}
 }
 for(const station of ['g3-station-2','g3-station-1']){
  const context=await browser.createBrowserContext(),page=await context.newPage(),errors=[],writes=[];
  try{
   page.on('pageerror',e=>errors.push(e.message));await page.setViewport({width:1366,height:768});
   await page.setRequestInterception(true);page.on('request',r=>{
    if(r.isNavigationRequest())return r.respond({status:200,contentType:'text/html',body:'<!DOCTYPE html><meta name="viewport" content="width=device-width, initial-scale=1"><main></main>'});
    if(/^(POST|PUT|PATCH|DELETE)$/.test(r.method()))writes.push(r.url());
    if(r.method()==='GET'&&r.url().startsWith(origin+'/')&&!r.url().includes('/api/'))return r.continue();return r.abort();
   });
   await page.goto(origin+'/discovery-gallery-qa?station='+station);
   await page.addStyleTag({content:'*{box-sizing:border-box}body{font-family:system-ui,sans-serif;margin:0}button{font:inherit;color:inherit}'+readFileSync('src/components/station/DiscoveryGallery.css','utf8')});
   await page.addScriptTag({content:js.outputFiles[0].text});
   await page.waitForSelector('button[aria-haspopup="dialog"]');await page.click('button[aria-haspopup="dialog"]');
   if(station==='g3-station-2'){
    await page.waitForSelector('.discovery-related-groups');
    assert.deepEqual(await page.$$eval('nav[aria-label="Nhóm học liệu chính"] button',b=>b.map(e=>e.textContent.trim())),['Người có công']);
    assert.equal(await page.$eval('.discovery-related-groups',d=>d.open),false);
    await page.click('.discovery-related-groups summary');
    await clickText(page,'nav[aria-label="Nhóm học liệu liên quan"] button','Đền tháp và bảo tàng');
    await loaded(page,'Mỹ Sơn');
    await page.screenshot({path:out+'/study-danh-nhan-related.png'});
   }else{
    await clickText(page,'.discovery-study-tabs button','Tìm hiểu');
    await clickText(page,'.discovery-learn-tabs button','Câu chuyện bãi biển');
    for(let i=1;i<=5;i++){
     await page.waitForFunction(n=>document.querySelector('.discovery-learn article')?.textContent.includes(n+'/5'),{},i);
     if(i<5)await clickText(page,'.discovery-gallery-controls button','Tiếp');
    }
    await clickText(page,'.discovery-link-button','Xem gợi ý');
    assert.ok(await page.$eval('.discovery-activity-box',el=>el.textContent.includes('Chưa, vì nhiều bãi biển')));
   }
   await page.keyboard.press('Escape');await page.waitForSelector(dialog,{hidden:true});
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
   console.log('PASS station content '+station);
  }finally{await context.close();}
 }
}finally{await browser.close();}
