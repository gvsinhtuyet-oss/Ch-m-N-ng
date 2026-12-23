import {build} from 'esbuild';
import {readFileSync,existsSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {resolve,join} from 'node:path';
import puppeteer from 'puppeteer-core';
const data=JSON.parse(readFileSync('src/components/station/guidedDiscoveryData.json','utf8'));
const reviewMode=process.env.GUIDED_REVIEW_IMAGES==='1';
const visiblePhoto=c=>c.photo||(reviewMode?c.referencePhoto:null)||c.contextPhoto||null;
const css=readFileSync('src/components/station/GuidedDiscovery.css','utf8');
const js=await build({stdin:{contents:`import React from 'react';import {createRoot} from 'react-dom/client';import {GuidedDiscovery} from './src/components/station/GuidedDiscovery';createRoot(document.querySelector('main')).render(<GuidedDiscovery id={new URLSearchParams(location.search).get('id')!}/>);`,resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,define:{'process.env.NODE_ENV':'"production"','import.meta.env.VITE_GUIDED_REVIEW_IMAGES':JSON.stringify(reviewMode?'1':'0')},loader:{'.css':'empty'},plugins:[{name:'no-audio-no-network',setup(b){b.onResolve({filter:/AudioService$/},()=>({path:'mock',namespace:'audio'}));b.onLoad({filter:/.*/,namespace:'audio'},()=>({contents:'export const audioService={stopNarration(){}}',loader:'js'}));}}]});
const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-setuid-sandbox']});
mkdirSync('guided-evidence',{recursive:true});
try{
 for(const width of [390,1366,1920]){
  const ctx=await browser.createBrowserContext();
  try{
   const page=await ctx.newPage();
   await page.setViewport({width,height:width===390?844:width===1366?768:1080,hasTouch:width===390,isMobile:width===390});
   const errors=[];
   page.on('pageerror',err=>errors.push(err.message));
   await page.setRequestInterception(true);
   page.on('request',req=>{
    const u=new URL(req.url());
    if(u.origin!=='http://local.invalid')return req.abort();
    if(req.isNavigationRequest())return req.respond({status:200,contentType:'text/html',body:'<!DOCTYPE html><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><style>body{margin:0;font-family:Arial,sans-serif}*{box-sizing:border-box}</style><main></main>'});
    if(/^\/(learning|images)\//.test(u.pathname)){
      const rel=u.pathname.slice(1);
      const file=join('public',rel),alt=join(process.env.GUIDED_BASE_PUBLIC||'public',rel);
      const path=existsSync(file)?file:alt;
      try{return req.respond({status:200,contentType:path.endsWith('.jpg')?'image/jpeg':'image/webp',body:readFileSync(path)});}catch{return req.respond({status:404});}
    }
    return req.abort();
   });
   const ids=width===1366?Object.keys(data):['g1-station-4','g2-station-1','g3-station-1','g5-ky-anh-me-nhu'];
   for(const id of ids){
    await page.goto('http://local.invalid/?id='+id);
    await page.addStyleTag({content:css});
    await page.addScriptTag({content:js.outputFiles[0].text});
    await page.waitForSelector('.guided-trigger');
    await page.click('.guided-trigger');
    await page.waitForSelector('dialog[open]');
    assert.equal(await page.$$eval('dialog[open]',d=>d.length),1);
    assert.equal(await page.$$eval('dialog nav',d=>d.length),0);
    assert.equal(await page.$$eval('dialog button',b=>b.some(el=>/Nghe nội dung|Thuyết minh/.test(el.textContent))),false);
    const s=data[id];const featured=s.cards.findIndex(c=>c.id===s.featuredCardId&&visiblePhoto(c));const initial=featured>=0?featured:Math.max(0,s.cards.some(c=>c.photo)?s.cards.findIndex(c=>c.photo):s.cards.findIndex(c=>visiblePhoto(c)));
    assert.equal(await page.$eval('.guided-copy h3',h=>h.textContent),s.cards[initial].title);
    assert.ok(await page.$eval('dialog',d=>d.getBoundingClientRect().right<=innerWidth+1&&d.getBoundingClientRect().bottom<=innerHeight+1&&d.scrollWidth<=d.clientWidth+1));
    if(width>700)assert.ok(await page.$eval('.guided-body',el=>{const fig=el.querySelector('figure'),copy=el.querySelector('article');return fig&&copy&&fig.getBoundingClientRect().width/(fig.getBoundingClientRect().width+copy.getBoundingClientRect().width)>=.68;}));
    if(visiblePhoto(s.cards[initial])){
      await page.waitForFunction(()=>document.querySelector('.guided-photo img')?.naturalWidth>0,{timeout:8000});
      const before=await page.$eval('.guided-photo',p=>p.getBoundingClientRect().height);
      await page.click('.guided-photo');
      await page.waitForSelector('.guided-dialog.guided-zoom');
      assert.ok(await page.$eval('.guided-photo',p=>p.getBoundingClientRect().height)>=before-6);
      assert.equal(await page.$('.guided-copy'),null);
      await page.keyboard.press('Escape');await page.waitForSelector('.guided-dialog:not(.guided-zoom)');
    }else assert.ok(await page.$('.guided-no-photo'));
    assert.equal(!!await page.$('.guided-review-notice'),!!(reviewMode&&s.cards[initial].referencePhoto&&!s.cards[initial].photo));
    assert.equal(!!await page.$('.guided-context-notice'),!!(s.cards[initial].contextPhoto&&visiblePhoto(s.cards[initial])===s.cards[initial].contextPhoto));
    if(width===1366){
      await page.$eval('.guided-photo img',async img=>{await img.decode();await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);});
      await page.screenshot({path:`guided-evidence/${reviewMode?'preview':'release'}-${id}-${width}.png`});
      for(let i=0;i<s.cards.length;i++){
        const c=s.cards[i];
        await page.select('.guided-select select',String(i));
        await page.waitForFunction(name=>document.querySelector('.guided-copy h3')?.textContent===name,{},c.title);
        assert.equal(!!await page.$('.guided-review-notice'),!!(reviewMode&&c.referencePhoto&&!c.photo));
        assert.ok(visiblePhoto(c),c.id);
        assert.equal(await page.$eval('.guided-lead',el=>el.textContent),c.brief||c.lead);
        assert.ok(await page.$eval('.guided-body',el=>el.scrollWidth<=el.clientWidth+1));
        assert.equal(!!await page.$('.guided-context-notice'),!!(c.contextPhoto&&visiblePhoto(c)===c.contextPhoto));
        if(visiblePhoto(c)) {
          await page.waitForFunction(src=>{const img=document.querySelector('.guided-photo img');return img?.getAttribute('src')===src&&img.naturalWidth>0;},{timeout:8000},visiblePhoto(c).src);
        }else{
          assert.equal(await page.$('.guided-photo img'),null);
          assert.ok(await page.$('.guided-no-photo'));
        }
      }
    }
    await page.select('.guided-select select',String(s.cards.length-1));
    await page.waitForFunction(name=>document.querySelector('.guided-copy h3')?.textContent===name,{},s.cards.at(-1).title);
    assert.equal(await page.$eval('.guided-next',b=>b.disabled),true);
    if(width!==1366){
      await page.select('.guided-select select','0');
      if(visiblePhoto(s.cards[0]))await page.waitForFunction(()=>document.querySelector('.guided-photo img')?.naturalWidth>0,{timeout:8000});
      await page.$eval('.guided-photo img',async img=>{await img.decode();await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);});
      await page.screenshot({path:`guided-evidence/${reviewMode?'preview':'release'}-${id}-${width}.png`});
    }
    await page.click('.guided-close');
    await page.waitForSelector('dialog',{hidden:true});
    assert.ok(await page.$eval('.guided-trigger',el=>document.activeElement===el));
   }
   assert.deepEqual(errors,[]);
   console.log('Browser OK:',width,ids.length,'stations');
  } finally{await ctx.close();}
 }
} finally{await browser.close();}
