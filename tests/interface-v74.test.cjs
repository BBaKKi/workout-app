const fs=require('fs'),http=require('http'),path=require('path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':f.endsWith('.json')?'application/json':'text/html');r.end(fs.readFileSync(f));});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Seoul',serviceWorkers:'block'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install({time:new Date('2026-10-26T10:00:00Z')});
  await p.goto('http://127.0.0.1:'+server.address().port);await p.waitForFunction(()=>InterfaceTools.ready);
  await p.evaluate(()=>{ExLog.date=_todayKey();ExLog.syncPanel('Push A');ExLog.updateBar();ExLog.injectTargets();ExLog.refresh();});
  assert.equal(await p.locator('.brand-version').innerText(),require('../package.json').version);
  // Only the initial header accounts for the safe area. The date leaves the viewport.
  await p.evaluate(()=>document.documentElement.style.setProperty('--safe-top','24px'));
  assert.equal(await p.locator('.app-brand').evaluate(x=>getComputedStyle(x).paddingTop),'32px');
  assert.equal(await p.locator('.log-date-bar').evaluate(x=>getComputedStyle(x).position),'static');
  await p.evaluate(()=>window.scrollTo({top:330,behavior:'instant'}));
  assert(await p.locator('.log-date-bar').evaluate(x=>x.getBoundingClientRect().bottom<=0));
  await p.evaluate(()=>{window.scrollTo({top:0,behavior:'instant'});document.documentElement.style.removeProperty('--safe-top');});
  await p.locator('#log-date-txt').click();await p.locator('#workout-date').fill('2026-10-25');
  assert.equal(await p.evaluate(()=>ExLog.date),'2026-10-25');assert(!await p.locator('#log-calendar').isVisible());
  await p.locator('#log-date-txt').click();await p.locator('#log-calendar button').click();
  assert.equal(await p.evaluate(()=>ExLog.date),'2026-10-26');
  // Calendar jumps keep partially filled sets local to their own date.
  await p.locator('.af-current .ex-log-add-btn').click();await p.locator('.af-current .wl-kg-input').fill('37.5');
  await p.locator('#log-date-txt').click();await p.locator('#workout-date').fill('2026-10-24');
  assert(!await p.locator('.af-current .wl-kg-input').isVisible());
  await p.locator('#log-date-txt').click();await p.locator('#log-calendar button').click();
  assert.equal(await p.locator('.af-current .wl-kg-input').inputValue(),'37.5');
  await p.locator('.af-current .wl-cancel-btn').click();
  const name=await p.locator('.af-current .ex-nm').textContent();
  assert(name.startsWith('올데이 감일 · '));assert.equal(await p.evaluate(n=>ExLog.libByName(n).name,name),name);
  // Saving an actual set starts the dock, without turning the title into a new record key.
  await p.locator('.af-current .ex-log-add-btn').click();
  await p.locator('.af-current .wl-kg-input').fill('20');await p.locator('.af-current .wl-rp-input').fill('10');
  await p.locator('.af-current .wl-confirm-btn').click();
  assert.equal(await p.evaluate(()=>ExLog.session().exercises[0].name),name);
  assert.equal(await p.locator('.rm-toggle').getAttribute('aria-expanded'),'false');assert(!(await p.locator('#rest-controls').isVisible()));
  const before=await p.evaluate(()=>JSON.stringify(ExLog.data));
  for(const width of [320,390,768,1200]){
   await p.setViewportSize({width,height:850});
   await p.locator('.top-nav').evaluate(x=>x.style.paddingBottom=innerWidth<760?'46px':'');
   for(const tab of ['tw','td','tl','tp','tb']){
    await p.locator('label[for='+tab+']').click();await p.clock.runFor(50);
    assert.equal(await p.locator('label[for='+tab+']').getAttribute('aria-pressed'),'true');
    const boxes=await p.evaluate(()=>{const rect=s=>{const b=document.querySelector(s).getBoundingClientRect();return {x:b.x,y:b.y,right:b.right,bottom:b.bottom,width:b.width,height:b.height};};return {nav:rect('.top-nav'),timer:rect('.rest-mini'),overflow:document.documentElement.scrollWidth>innerWidth,w:innerWidth,h:innerHeight};});
    if(boxes.overflow)console.log(await p.evaluate(()=>[...document.querySelectorAll('body *')].filter(x=>{const b=x.getBoundingClientRect();return b.width&&b.right>innerWidth+1}).map(x=>({tag:x.tagName,cls:x.className,id:x.id,text:x.textContent.slice(0,80),right:x.getBoundingClientRect().right})).slice(-20)));assert(!boxes.overflow,tab+' at '+width);assert(boxes.timer.width<=200);assert(boxes.timer.y>boxes.h/2);
    if(width<760)assert(boxes.timer.bottom<=boxes.nav.y-10,'timer must clear bottom navigation');
    else assert(boxes.nav.right<=188,'desktop side navigation');
    await p.locator('.rm-toggle').click();
    const wide=await p.locator('.rest-mini').boundingBox();assert(wide.x>=0&&wide.x+wide.width<=width);
    if(width<760)assert(wide.y+wide.height<=boxes.nav.y-10,'expanded timer clears a taller navigation bar');
    assert(await p.locator('.rm-btn').last().evaluate(btn=>{const b=btn.getBoundingClientRect();return btn.contains(document.elementFromPoint(b.x+b.width/2,b.bottom-4));}));
    await p.locator('.rm-toggle').press('Escape');
   }
  }
  for(const height of [360,390,560]){
   await p.setViewportSize({width:844,height});
   assert(await p.evaluate(()=>{
    const bounds=s=>document.querySelector(s).getBoundingClientRect();
    return bounds('.lbl-b').bottom<=bounds('#sync-status').top&&bounds('.top-nav').right<=bounds('.rest-mini').left;
   }),'landscape navigation, save status and timer stay separate');
   await p.locator('.rm-toggle').click();
   assert(await p.locator('.rm-end').evaluate(e=>{const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.x+10,b.y+10));}));
   await p.locator('.rm-toggle').click();
  }
  assert.equal(await p.evaluate(()=>JSON.stringify(ExLog.data)),before,'navigation and timer must not rewrite exercise records');
  assert.equal(await p.locator('.management-version').innerText(),'v'+require('../package.json').version);
  assert.equal(await p.locator('#sec-history #reference-history,#sec-history #cloud-history').count(),2);
  assert.equal(await p.locator('#sec-sync #connection-details,#sec-sync #settings-message,#sec-sync #sync-activity').count(),3);
  assert(await p.locator('#daily-weight').evaluate(x=>x.getBoundingClientRect().top<document.querySelector('#sec-history').getBoundingClientRect().top));
  assert(await p.locator('.tab-b .plan-nav-chip').evaluateAll(buttons=>buttons.every(btn=>document.getElementById(btn.getAttribute('onclick').split("'")[1]))));
  await p.setViewportSize({width:390,height:844});await p.locator('.lbl-w').click();
  await p.locator('.rm-toggle').click();const end=await p.evaluate(()=>ExLog.rest.endAt);
  await p.locator('.rm-btn').first().click();assert.equal(await p.evaluate(()=>ExLog.rest.endAt),end+30000);
  // Reload restores the deadline, not a new full-duration timer.
  const deadline=await p.evaluate(()=>ExLog.rest.endAt);await p.reload();await p.waitForFunction(()=>InterfaceTools.ready);
  assert.equal(await p.evaluate(()=>ExLog.rest.endAt),deadline);assert.equal(await p.locator('.rm-toggle').getAttribute('aria-expanded'),'false');
  // Expired timers extend from now; stale completion cleanup cannot stop a later set.
  await p.evaluate(()=>{ExLog.rest.endAt=Date.now()-5000;ExLog.tickRest();});
  assert(await p.locator('.rest-mini').evaluate(x=>x.classList.contains('done')));
  await p.locator('.rm-toggle').click();await p.locator('.rm-btn').first().click();
  const remaining=await p.evaluate(()=>ExLog.rest.endAt-Date.now());assert(remaining>29000&&remaining<=30000);
  await p.evaluate(n=>{ExLog.rest.endAt=Date.now()-100;ExLog.tickRest();ExLog.startRest(n,5);},name);
  await p.clock.runFor(8100);assert.equal(await p.evaluate(()=>ExLog.rest.name),name);assert(await p.locator('.rest-mini').isVisible());
  assert(await p.locator('.rest-mini').evaluate(x=>x.classList.contains('done')));
  await p.evaluate(n=>ExLog.startRest(n,120),name);
  // A reduced visual viewport while typing leaves the entry area clear.
  await p.locator('.af-current .ex-log-add-btn').click();
  await p.evaluate(()=>{Object.defineProperty(visualViewport,'height',{configurable:true,value:innerHeight-300});document.querySelector('.af-current .wl-kg-input').focus();visualViewport.dispatchEvent(new Event('resize'));});
  assert.equal(await p.locator('.rest-mini').evaluate(x=>getComputedStyle(x).visibility),'hidden');
  await p.evaluate(()=>{delete visualViewport.height;document.activeElement.blur();visualViewport.dispatchEvent(new Event('resize'));});
  assert(await p.locator('.rest-mini').isVisible());
  await p.locator('.af-current .wl-cancel-btn').click();
  const cues=p.locator('.af-current .workout-cues');
  assert(await p.locator('.af-current .form-guide[open] .form-practice').isVisible());
  await p.locator('.af-current .form-guide>summary').click();
  assert.deepEqual(await cues.locator('dd:visible').allTextContents(),await p.evaluate(n=>{const c=ExLog.libByName(n).workoutCues;return [c.contact,c.move,c.feel,c.adjust];},name));
  await p.locator('.af-current .workout-guide-link').click();await p.clock.runFor(100);
  await p.locator('.lib-card[open] .exercise-guide>summary').click();
  await p.locator('.lib-card[open] .coach-group').nth(1).locator('summary').click();
  const guide=await p.locator('.lib-card[open] .coach-body').innerText();for(const word of ['팔꿈치','복귀·다음 반복','가동범위','놓치기 쉬운 2가지'])assert(guide.includes(word),word);
  await p.locator('.lbl-w').click();
  await p.locator('.rm-toggle').click();await p.locator('.rm-end').click();
  assert(!(await p.locator('.rest-mini').isVisible()));assert.equal(await p.evaluate(()=>document.activeElement.htmlFor),'tw');
  assert.equal(await p.evaluate(()=>JSON.stringify(ExLog.data)),before);assert.deepEqual(errors,[]);
  console.log('PASS: mobile dock and desktop navigation, rest controls and deadlines, keyboard viewport clearance, exact-name records, compact workout and full catalog coaching');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
