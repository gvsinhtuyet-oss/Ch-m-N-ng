import {build} from 'esbuild';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Mount the actual station component on a local test document, without a pupil session.
export async function checkDiscovery(browser, url) {
  const js = await build({stdin:{
    contents:`import React from 'react';
      import {createRoot} from 'react-dom/client';
      import {StationExtra} from './src/components/station/SeaExtra';
      createRoot(document.querySelector('main')).render(<StationExtra id="g1-station-3" />);`,
    resolveDir:process.cwd(),loader:'tsx'},bundle:true,write:false,
    define:{'import.meta.env':'{}','process.env.NODE_ENV':'"production"'},loader:{'.css':'empty'}});
  for(const width of [320,390,412,810,1366,1920]) {
    const ctx=await browser.createBrowserContext();
    try {
      const page=await ctx.newPage();
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.setViewport({width,height:width===320?568:844,isMobile:width<960,hasTouch:true});
      await page.setRequestInterception(true);
      page.on('request',r=>{
        if(r.isNavigationRequest()) return r.respond({status:200,contentType:'text/html',body:'<!DOCTYPE html><meta name="viewport" content="width=device-width, initial-scale=1"><main></main>'});
        if(r.method()==='GET' && r.url().startsWith(url+'/')) return r.continue();
        return r.abort();
      });
      await page.goto(url+'/discovery-check');
      await page.addStyleTag({content:readFileSync('src/components/station/DiscoveryGallery.css','utf8')});
      await page.addScriptTag({content:js.outputFiles[0].text});
      const tap=async text=>{
        const handle=await page.waitForFunction(q=>Array.from(document.querySelectorAll('button')).find(el=>el.textContent.includes(q)),{timeout:5000},text);
        const el=handle.asElement();
        await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))));
        if(width>=960) await el.click(); else await el.tap();
      };
      await tap('Khám phá thêm');
      await page.waitForSelector('dialog[open] .discovery-study-tabs');
      assert.equal(await page.evaluate(()=>document.querySelectorAll('.discovery-study-tabs button').length),3);
      assert.ok(await page.$eval('dialog',d=>d.scrollWidth<=d.clientWidth+1 && d.scrollHeight<=d.clientHeight+1));
      await page.waitForFunction(()=>document.querySelector('dialog img')?.naturalWidth>0,{timeout:8000});
      await tap('Suối Tiên');
      await page.waitForSelector('dialog figcaption');
      assert.ok(await page.$eval('dialog',d=>d.scrollWidth<=d.clientWidth+1));
      await page.screenshot({path:'stage2-qa-screenshots/streams-'+width+'.png'});
      await tap('Suối Hoa');
      await page.waitForSelector('dialog article[aria-label="Kiến thức về Suối Hoa"]');
      const fact='dialog article[aria-label="Kiến thức về Suối Hoa"]';
      assert.ok(await page.$eval('dialog',el=>el.textContent.includes('Chưa có ảnh riêng được đối chiếu')));
      assert.ok(await page.$eval(fact,el=>el.textContent.includes('Nghe kiến thức')));
      await page.$eval(fact+' summary',el=>el.click());
      assert.ok(await page.$eval(fact+' details',el=>el.open));
      assert.equal(await page.$eval(fact+' a',a=>a.hostname),'hoavang.danang.gov.vn');
      assert.ok(await page.$eval('dialog',d=>d.scrollWidth<=d.clientWidth+1));
      await page.screenshot({path:'stage2-qa-screenshots/knowledge-source-'+width+'.png'});
      await tap('Suối giữa rừng');
      await page.waitForFunction(()=>document.querySelector('dialog').textContent.includes('Suối Nà Nghệ'),{timeout:5000});
      await tap('Tìm hiểu');
      await tap('Khám phá liên quan');
      await page.waitForSelector('dialog article');
      await tap('Vận dụng');
      await page.waitForSelector('.discovery-apply article');
      await tap('Tìm hiểu');
      await tap('Câu hỏi mở rộng');
      await tap('Câu tiếp');
      await page.waitForFunction(()=>document.querySelector('dialog article')?.textContent.includes('2/10'),{timeout:5000});
      await tap('Đóng');
      await page.waitForSelector('dialog',{hidden:true});
      assert.deepEqual(errors,[]);
      console.log('DISCOVERY OK',width);
    } finally {await ctx.close();}
  }
}
