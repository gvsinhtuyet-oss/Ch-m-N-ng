import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
import puppeteer from 'puppeteer-core';

// Production-like UI smoke test: real guest flow, no protected API mutation.
const origin=process.env.QA_URL||'http://127.0.0.1:4173/';
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].find(x=>x&&existsSync(x));
assert.ok(chrome,'Chromium is required for mobile assistant audit');
mkdirSync('stage2-qa-screenshots',{recursive:true});
const browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
try {
  const sizes=[['compact-phone',320,568],['iphone',390,844],['android',412,915],['ipad',810,1080]];
  if(process.env.LIVE_READ_ONLY!=='true')sizes.push(['desktop',1366,844]);
  for(const [name,width,height] of sizes){
    const page=await browser.newPage();
    // For live Production QA, intercept all mutating requests.
    // This proves public UX without writing analytics, ratings or school data.
    if(process.env.LIVE_READ_ONLY==='true'){
      await page.setRequestInterception(true);
      page.on('request',request=>{
        if(['POST','PUT','PATCH','DELETE'].includes(request.method()))request.abort('blockedbyclient');
        else request.continue();
      });
    }
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.setViewport({width,height,isMobile:name!=='desktop',hasTouch:name!=='desktop',deviceScaleFactor:1});
    const touchOrClick=selector=>name==='desktop'?page.click(selector):page.tap(selector);
    const response=await page.goto(origin+'?qa-assistant-mobile=20261109',{waitUntil:'domcontentloaded',timeout:50000});
    if(response) assert.equal(response.status(),200,'Production navigation returned an HTTP error');
    else {
      // A previously installed PWA service worker may serve an app shell
      // without a navigation HTTPResponse in subsequent browser pages.
      // The separate strict preflight already requires HTTP 200 on /.
      const navigation=await page.evaluate(()=>({
        pathname:location.pathname,title:document.title,
        loaded:document.readyState!=='loading',
      }));
      assert.equal(navigation.pathname,'/','missing Production page navigation');
      assert.match(navigation.title,/CHẠM ĐÀ NẴNG/);
      assert.ok(navigation.loaded,'PWA app shell was not loaded');
      console.log('LIVE PWA SHELL',name,navigation.title);
    }
    await page.waitForFunction(()=>document.body.textContent?.includes('CHẠM ĐỂ KHÁM PHÁ'),{timeout:30000});
    // The landing shortcut is part of the mobile entry layout. Desktop exercises
    // the same knowledge/language flow from the named journey assistant below.
    if (name!=='desktop' && (process.env.LIVE_READ_ONLY !== 'true' || process.env.QA_EXPECT_LANDING_ASSISTANT === 'true')) {
      const shortcut = '.landing-assistant-shortcut';
      const chat = '[role="dialog"][aria-label="Trợ lý khám phá Đà Nẵng"]';
      await page.waitForSelector(shortcut, {visible: true, timeout: 10000});
      for (const question of ['Chùa Cầu là gì?', 'Gốm Thanh Hà làm bằng gì?']) {
        await touchOrClick(shortcut);
        await page.waitForSelector(chat, {visible: true, timeout: 15000});
        assert.equal(await page.$eval(chat, dialog => dialog.dataset.assistantAudience), 'student');
        await page.type('textarea[aria-label="Nhập câu hỏi"]', question);
        await touchOrClick('button[aria-label="Gửi câu hỏi"]');
        await page.waitForFunction(() => !!document.querySelector('[role="dialog"] a[href*="hoianheritage.danang.gov.vn"]'), {timeout: 10000});
        await touchOrClick('button[aria-label="Đóng trợ lý"]');
        await page.waitForSelector(chat, {hidden: true, timeout: 10000});
      }
      assert.equal(await page.$('.discovery-assistant'), null, 'Landing should have one entry button');
    }
    await page.evaluate(()=>[...document.querySelectorAll('button')].find(b=>b.textContent?.includes('CHẠM ĐỂ KHÁM PHÁ'))?.click());
    if (await page.$('.role-student')) {
      await page.click('.role-student');
      await page.waitForSelector('.student-guest',{timeout:15000});
      await page.click('.student-guest');
    } else if (await page.$('.cham-access-role-card.student')) {
      await page.click('.cham-access-role-card.student');
      await page.waitForSelector('.cham-access-student-secondary button',{timeout:15000});
      await page.evaluate(()=>[...document.querySelectorAll('.cham-access-student-secondary button')].find(b=>b.textContent?.includes('Khám phá tự do'))?.click());
    } else if (process.env.LIVE_READ_ONLY === 'true') {
      // Live Production may still serve its earlier entry design.
      await page.waitForSelector('button[aria-label="Khám phá tự do dành cho học sinh"]',{timeout:15000});
      await page.click('button[aria-label="Khám phá tự do dành cho học sinh"]');
    } else {
      throw Error('Missing student entry button across approved and legacy mobile layouts');
    }
    if(await page.$('#free-explorer-name')){await page.type('#free-explorer-name','Bạn kiểm tra');await page.click('button[type=submit]');}
    await page.waitForFunction(()=>!![...document.querySelectorAll('button')].find(b=>b.textContent?.includes('Khối 2')),{timeout:15000});
    await page.evaluate(()=>[...document.querySelectorAll('button')].find(b=>b.textContent?.includes('Khối 2'))?.click());
    await page.waitForSelector('.discovery-assistant button[aria-label="Mở Trợ lý khám phá Đà Nẵng"]',{visible:true,timeout:30000});
    const visibility=await page.evaluate(()=>{
      const wrapper=document.querySelector('.discovery-assistant');
      const button=wrapper?.querySelector('button[aria-label="Mở Trợ lý khám phá Đà Nẵng"]');
      const css=getComputedStyle(wrapper),r=button.getBoundingClientRect();
      return {display:css.display,visibility:css.visibility,label:wrapper.textContent?.includes('Trợ lý'),
        left:r.left,right:r.right,top:r.top,bottom:r.bottom,viewportWidth:innerWidth,viewportHeight:innerHeight};
    });
    assert.notEqual(visibility.display,'none',name+' launcher CSS hidden');
    assert.equal(visibility.visibility,'visible',name+' launcher visibility hidden');
    assert.ok(visibility.label,name+' missing assistant label');
    assert.ok(visibility.left>=0 && visibility.right<=visibility.viewportWidth+2
      && visibility.top>=0 && visibility.bottom<=visibility.viewportHeight+2,name+' launcher outside viewport: '+JSON.stringify(visibility));
    await page.click('.discovery-assistant button[aria-label="Mở Trợ lý khám phá Đà Nẵng"]');
    await page.waitForSelector('[role="dialog"][aria-label="Trợ lý khám phá Đà Nẵng"]',{visible:true,timeout:10000});
    assert.ok(await page.$('textarea[aria-label="Nhập câu hỏi"]'),name+' assistant question input missing');
    const quickLabels=await page.evaluate(()=>[...document.querySelectorAll('[aria-label="Gợi ý hỏi tiếp theo"] button')].map(b=>b.textContent?.trim()));
    assert.equal(quickLabels.length,3,name+' should show exactly 3 natural quick suggestions');
    assert.ok(quickLabels.includes('San hô là con vật à?'),name+' missing friendly, grounded quick suggestion');
    await page.evaluate(()=>[...document.querySelectorAll('[aria-label="Gợi ý hỏi tiếp theo"] button')].find(b=>b.textContent?.includes('San hô là con vật à?'))?.click());
    await page.waitForFunction(()=>document.querySelector('[role="dialog"][aria-label="Trợ lý khám phá Đà Nẵng"]')?.textContent?.includes('động vật'),{timeout:12000});

    await page.type('textarea[aria-label="Nhập câu hỏi"]','San hô là động vật hay thực vật?');
    await page.click('button[aria-label="Gửi câu hỏi"]');
    await page.waitForSelector('button[aria-label="Nghe đọc câu trả lời"]',{visible:true,timeout:12000});
    const answerVisible=await page.evaluate(()=>document.querySelector('[role="dialog"][aria-label="Trợ lý khám phá Đà Nẵng"]')?.textContent?.includes('động vật'));
    assert.ok(answerVisible,name+' expected a reviewed science answer');
    await page.click('button[aria-label="Nghe đọc câu trả lời"]');
    await page.waitForFunction(()=>!!document.querySelector('[role="dialog"][aria-label="Trợ lý khám phá Đà Nẵng"]'),{timeout:5000});
    await page.screenshot({path:'stage2-qa-screenshots/assistant-'+name+'.png'});
    // New draft-only flow; do not require new behavior on the unchanged live website.
    if(process.env.LIVE_READ_ONLY!=='true'){
      await page.type('textarea[aria-label="Nhập câu hỏi"]','Suối Hoa là gì?');
      await page.click('button[aria-label="Gửi câu hỏi"]');
      await page.waitForFunction(()=>!!document.querySelector('[role="dialog"] a[href*="hoavang.danang.gov.vn/vi/w/khu-sinh-thai-suoi-hoa"]'),{timeout:12000});
      await page.waitForFunction(()=>[...document.querySelectorAll('[aria-label="Luyện nói và viết"] button')].some(b=>b.textContent.includes('Luyện viết')),{timeout:10000});
      await page.evaluate(()=>[...document.querySelectorAll('[aria-label="Luyện nói và viết"] button')].find(b=>b.textContent.includes('Luyện viết')).click());
      await page.waitForSelector('[aria-label="Câu trả lời luyện tập"]',{visible:true,timeout:10000});
      await page.type('[aria-label="Câu trả lời luyện tập"]','Em biết Suối Hoa có cây rừng.');
      await page.evaluate(()=>[...document.querySelectorAll('[aria-label="Luyện một câu"] button')].find(b=>b.textContent.includes('Đối chiếu gợi ý')).click());
      await page.waitForFunction(()=>document.querySelector('[aria-label="Luyện một câu"]')?.textContent.includes('không được chấm điểm tự động'),{timeout:10000});
      assert.ok(await page.$eval('[role="dialog"]',d=>d.scrollWidth<=d.clientWidth+2),name+' guide overflows');
      await page.screenshot({path:'stage2-qa-screenshots/assistant-writing-'+name+'.png'});
      await page.evaluate(()=>[...document.querySelectorAll('[aria-label="Luyện nói và viết"] button')].find(b=>b.textContent.includes('Luyện nói')).click());
      // Check the NEW response reaches the visible chat viewport before collecting evidence.
      // Waiting only for text in DOM can capture the previous writing answer during smooth scroll.
      await page.waitForFunction(()=>{
        const p=[...document.querySelectorAll('[role="dialog"] [data-chat-role="assistant"] p')].find(x=>x.textContent.includes('trợ lý không thu âm giọng nói'));
        const pane=p?.closest('.overflow-y-auto');
        if(!p||!pane)return false;
        const a=p.getBoundingClientRect(),b=pane.getBoundingClientRect();
        // The scroll pane has bottom padding; a response can be visibly present
        // without scrollTop being exactly at the physical bottom.
        return Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>32;
      },{timeout:10000}).catch(async error=>{
        console.error(name+' speaking viewport',await page.evaluate(()=>{
          const p=[...document.querySelectorAll('[role="dialog"] [data-chat-role="assistant"] p')].find(x=>x.textContent.includes('trợ lý không thu âm giọng nói'));
          const pane=p?.closest('.overflow-y-auto');
          return {found:!!p,rect:p?.getBoundingClientRect().toJSON(),pane:pane?.getBoundingClientRect().toJSON(),scroll:pane?.scrollTop,scrollHeight:pane?.scrollHeight,clientHeight:pane?.clientHeight};
        }));
        await page.screenshot({path:'stage2-qa-screenshots/assistant-speaking-failure-'+name+'.png'});
        throw error;
      });
      // On compact phones the full guidance cannot fit in one image. Scroll to the
      // beginning of the already-visible new response as a reader would, then capture.
      await page.evaluate(()=>{
        const p=[...document.querySelectorAll('[role="dialog"] [data-chat-role="assistant"] p')].find(x=>x.textContent.includes('trợ lý không thu âm giọng nói'));
        p?.scrollIntoView({behavior:'instant',block:'start'});
      });
      await page.waitForFunction(()=>{
        const p=[...document.querySelectorAll('[role="dialog"] [data-chat-role="assistant"] p')].find(x=>x.textContent.includes('trợ lý không thu âm giọng nói'));
        const pane=p?.closest('.overflow-y-auto');
        if(!p||!pane)return false;
        const a=p.getBoundingClientRect(),b=pane.getBoundingClientRect();
        return a.top>=b.top-3 && a.top<b.bottom-40;
      },{timeout:10000});
      await page.screenshot({path:'stage2-qa-screenshots/assistant-speaking-'+name+'.png'});
      console.log('DISCOVERY ASSISTANT',name,'PASS: source, writing self-check and speaking guidance');
    }
    await page.click('button[aria-label="Đóng trợ lý"]');
    await page.waitForFunction(()=>!document.querySelector('[role="dialog"][aria-label="Trợ lý khám phá Đà Nẵng"]'),{timeout:10000});
    assert.deepEqual(errors,[],name+' uncaught browser errors');
    console.log('MOBILE ASSISTANT',name,'PASS: visible and in viewport, opens and closes');
    await page.close();
  }
}finally{await browser.close();}
