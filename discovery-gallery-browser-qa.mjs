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
createRoot(document.querySelector('main')).render(<StationExtra id="g4-station-1"/>);`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,define:{'import.meta.env':'{}','process.env.NODE_ENV':'"production"'},loader:{'.css':'empty'}});
const browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-gpu']});
const dialog='dialog.cdn-extra[open]',frame='.discovery-photo-frame',image=frame+' img';
const clickText=async(page,selector,text)=>{await page.waitForFunction((s,t)=>Array.from(document.querySelectorAll(s)).some(b=>b.textContent?.trim()===t),{timeout:12000},selector,text);await page.evaluate((s,t)=>Array.from(document.querySelectorAll(s)).find(b=>b.textContent?.trim()===t).click(),selector,text);};
const loaded=async(page,name)=>{await page.waitForFunction((selector,n)=>{const f=document.querySelector(selector),i=f?.querySelector('img');return f?.dataset.photoName===n&&i?.complete&&i.naturalWidth>0;},{timeout:15000},frame,name);return page.$eval(frame,f=>({name:f.dataset.photoName,w:f.clientWidth,h:f.clientHeight,top:Math.round(f.getBoundingClientRect().top),scroll:f.closest('dialog').scrollTop,src:f.querySelector('img').getAttribute('src')}));};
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
   await clickText(page,'.cdn-tile','Núi và sông');await clickText(page,'.discovery-groups button','Hang động');
   const first=await loaded(page,'Huyền Không');
   assert.ok(first.src.endsWith('/huyen-khong.jpg'));
   assert.equal(await page.$eval(image,i=>getComputedStyle(i).objectFit),'contain');
   await page.screenshot({path:out+'/gallery-'+name+'-huyen-khong.png'});
   await page.click('.discovery-photo-zoom');await page.waitForSelector('.discovery-gallery.is-zoomed');
   assert.ok(await page.$eval(frame,e=>e.clientHeight)>first.h);
   assert.ok(await page.$('.discovery-photo-information'));
   if(width>=700)await page.screenshot({path:out+'/gallery-'+name+'-zoom.png'});
   await page.click('.discovery-photo-zoom');await page.waitForFunction(()=>!document.querySelector('.discovery-gallery.is-zoomed'));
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
   if(width<=700&&d.sh>d.h){await page.$eval(dialog,e=>e.scrollTo(0,e.scrollHeight));assert.ok(await page.$eval(dialog,e=>e.scrollTop)>0,'Internal vertical scrolling works');}
   await page.keyboard.press('Escape');await page.waitForSelector(dialog,{hidden:true});
   assert.deepEqual(errors,[]);assert.deepEqual(writes,[]);
   console.log('PASS discovery gallery '+name+' '+JSON.stringify(d));
  }finally{await context.close();}
 }
}finally{await browser.close();}
