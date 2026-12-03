const fs=require('fs'),http=require('http'),path=require('path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':'text/html');r.end(fs.readFileSync(f));});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.clock.install({time:new Date('2026-10-26T10:00:00Z')});
  await p.goto('http://127.0.0.1:'+server.address().port);await p.waitForFunction(()=>InterfaceTools.ready);
  const unchanged=await p.evaluate(()=>JSON.stringify({plan:TRAINING_PLAN,custom:ExLog.plan,records:ExLog.data}));
  const guides=await p.evaluate(()=>EXERCISE_LIBRARY.map(e=>({id:e.id,execution:e.execution,html:ExerciseCoaching.html(e),cat:e.cat,groups:e.libraryGroups})));
  assert.equal(guides.length,88);assert.equal(new Set(guides.map(e=>e.id)).size,88);
  for(const e of guides){
   assert.deepEqual(Object.keys(e.execution),['setup','grip','brace','drive','feel','watch']);
   for(const [key,text]of Object.entries(e.execution)){assert(text.length>=15&&text.length<=130,e.id+' '+key+' must stay concise');assert(e.html.includes('data-cue="'+key+'"'));}
   assert.equal((e.html.match(/class="coach-action-row /g)||[]).length,6);
   assert(!/coach-stop|coach-safety|날카로운 통증·저림/.test(e.html),e.id+' repeats generic advice');
   assert(e.html.indexOf('coach-action')<e.html.indexOf('<details class="exercise-guide"'));
  }
  const workoutGuides=await p.evaluate(()=>EXERCISE_LIBRARY.map(e=>{
   const card=document.createElement('div');card.innerHTML=ExerciseCoaching.workoutHTML(e);
   return {id:e.id,labels:[...card.querySelectorAll('dt')].map(el=>el.textContent),text:[...card.querySelectorAll('dd')].map(el=>el.textContent),
    expected:[e.workoutCues.contact,e.workoutCues.move,e.workoutCues.feel,e.workoutCues.adjust],linked:card.querySelector('[data-guide]')?.dataset.guide===e.name,
    notice:card.querySelector('.coach-notice')?.textContent,details:card.querySelectorAll('details').length};
  }));
  for(const g of workoutGuides){
   assert.deepEqual(g.labels,['시작 자세','왕복 범위','자극점','흐트러지면'],g.id);
   assert.deepEqual(g.text,g.expected,g.id);
   assert(g.text.every(cue=>cue.trim()&&cue.length<=70),g.id);
   assert(g.linked,g.id);assert.equal(g.details,0,g.id);
  }
  assert.equal(new Set(workoutGuides.map(g=>g.text[3])).size,workoutGuides.length,'each exercise needs its own correction');
  const cardFor=id=>workoutGuides.find(g=>g.id===id).text;
  const [pressStart,pressRange,,pressCorrection]=cardFor('cybex-45-legpress');
  assert.match(pressStart,/등받이/);assert.match(pressRange,/골반.*밀어/);assert.match(pressCorrection,/뒤꿈치.*직전/);
  const [,flyRange,flyTarget,flyCorrection]=cardFor('cable-rear');
  assert.match(flyRange,/양옆.*가슴 앞/);assert.match(flyTarget,/어깨 뒤/);assert.match(flyCorrection,/팔꿈치.*등 가운데/);
  assert.match(cardFor('newtech-assisted-pullup')[3],/보조량을 늘려/);
  assert.match(workoutGuides.find(g=>g.id==='cybex-arm-curl').notice,/직원.*확인/);
  await p.locator('.lbl-l').click();await p.waitForFunction(()=>document.querySelectorAll('.lib-card').length===88);
  for(const cat of ['push','pull','legs','core','small']){
   await p.locator('.lib-chip[data-c='+cat+']').click();
   const expected=guides.filter(e=>e.cat===cat||e.groups.includes(cat));
   assert(expected.length>0,cat+' must not be an empty category');
   assert.equal(await p.locator('.lib-card').count(),expected.length);
   assert.equal(await p.locator('.lib-chip[data-c='+cat+']').getAttribute('aria-pressed'),'true');
   assert.equal(await p.locator('.lib-chip[aria-pressed=true]').count(),1);
  }
  assert.equal(await p.locator('.lib-card').count(),19);assert(await p.locator('#lib-category-note').isVisible());
  assert((await p.locator('#lib-category-note').innerText()).includes('중복 집계하지'));
  assert.deepEqual(await p.evaluate(()=>LibApp._items.map(e=>e.id).sort()),['seated-dip-press','paramount-triceps','cybex-triceps-arm-extension','db-lateral','db-curl','db-hammer','db-calf','cable-rear','cable-pushdown','cable-overhead','cable-facepull','newtech-assisted-dip','cybex-arm-curl','rear-delt-fly-machine','standing-lateral-raise-machine','cable-lateral','cable-curl','barbell-curl','smith-calf'].sort());
  await p.locator('.lib-search').fill('암컬');await p.clock.runFor(150);
  assert.equal(await p.locator('.lib-card').count(),1);
  await p.locator('.lib-card>summary').click();
  await p.clock.runFor(50);await p.locator('.lib-card .coach-notice').waitFor({state:'visible'});
  assert(await p.locator('.lib-card .coach-notice').isVisible());
  assert((await p.locator('.lib-card .coach-notice').innerText()).includes('모순'));
  assert((await p.locator('.lib-card [data-cue=drive]').innerText()).includes('어깨 쪽으로'));
  assert.equal(await p.locator('.lib-card .coach-action-row:visible').count(),6);
  assert(!(await p.locator('.lib-card .coach-reference').evaluate(e=>e.open)));
  assert(!(await p.locator('.lib-card .coach-body').isVisible()));
  const curl=await p.evaluate(()=>{const e=EXERCISE_LIBRARY.find(e=>e.id==='cybex-arm-curl');return {name:e.name,cat:e.cat,type:ExLog.loadTypeOf(e.name),source:e.source.file};});
  assert.deepEqual(curl,{name:'올데이 감일 · Cybex 바이셉스 암컬',cat:'pull',type:'normal',source:'IMG_5866.jpeg'});
  // The same curl remains in Pull; secondary grouping never duplicates an entry.
  await p.locator('.lib-chip[data-c=pull]').click();assert.equal(await p.locator('.lib-card').count(),1);
  assert(!(await p.locator('#lib-category-note').isVisible()));
  await p.evaluate(()=>GymInventory.select());
  assert.equal(await p.locator('.lib-chip[data-c=all]').getAttribute('aria-pressed'),'true');
  await p.locator('.library-filter-panel>summary').click();await p.locator('#library-equipment').selectOption('Cybex');
  await p.locator('.lib-chip[data-c=small]').click();assert.deepEqual(await p.evaluate(()=>LibApp._items.map(e=>e.id).sort()),['cybex-arm-curl','cybex-triceps-arm-extension']);
  // Open the exact guide from a workout, even with a different catalog filter active.
  await p.locator('.lbl-w').click();
  const current=p.locator('.day-panel:visible .af-current'),name=await current.locator('.ex-nm').textContent();
  assert.deepEqual(await current.locator('.workout-cues dt:visible').allTextContents(),['시작 자세','왕복 범위','자극점','흐트러지면']);
  assert.equal(await current.locator('.workout-range dt').textContent(),'왕복 범위');
  for(const width of [320,390,768,1200]){
   await p.setViewportSize({width,height:844});
   assert.equal(await current.locator('.workout-cues dd:visible').count(),4);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'workout at '+width);
  }
  await p.setViewportSize({width:390,height:844});
  assert.equal(await current.locator('.coach-action,.exercise-guide').count(),0);
  await current.locator('.workout-guide-link').click();await p.clock.runFor(100);
  assert(await p.locator('#tl').isChecked());
  assert.equal(await p.locator('.lib-card[open]').evaluate(el=>LibApp._items[+el.dataset.i].name),name);
  assert.equal(await p.locator('.lib-card[open] .coach-action-row:visible').count(),6);
  await p.locator('.lbl-w').click();assert.equal(await current.locator('.ex-nm').textContent(),name);
  await p.locator('.lbl-l').click();await p.clock.runFor(100);
  for(const id of ['lexco-masterpro-curl','cybex-arm-curl','cybex-triceps-arm-extension','newtech-cable-row','hammer-front-lat','cybex-hack','newtech-assisted-dip','db-lateral','pec-deck-fly','rear-delt-fly-machine','standing-lateral-raise-machine','gymleco-incline-fly']){
   await p.evaluate(id=>LibApp.goto(EXERCISE_LIBRARY.find(e=>e.id===id).name),id);
   assert.equal(await p.locator('.lib-card .coach-action-row:visible').count(),6);
   await p.locator('.lib-card .exercise-guide>summary').click();
   await p.locator('.lib-card .coach-group').nth(1).locator('summary').click();
   assert.equal(await p.locator('.lib-card .coach-corrections dt:visible').count(),2);
   for(const width of [320,390,768,1200]){
    await p.setViewportSize({width,height:850});
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,id+' at '+width);
   }
  }
  assert.equal(await p.evaluate(()=>JSON.stringify({plan:TRAINING_PLAN,custom:ExLog.plan,records:ExLog.data})),unchanged);
  const seated=guides.find(e=>e.id==='lexco-masterpro-curl');
  for(const cue of ['회전축','허벅지','엉덩이가 앞으로 밀리면 중량'])assert(JSON.stringify(seated.execution).includes(cue));
  const escaped=await p.evaluate(()=>{const e=structuredClone(EXERCISE_LIBRARY.find(e=>e.id==='cybex-arm-curl'));e.execution.grip='<img src=x onerror=alert(1)>';e.executionNotice.text='<script>bad()</script>';e.coaching.corrections=[{sign:'<img src=x>',fix:'<script>bad()</script>'}];return ExerciseCoaching.html(e);});
  assert(!escaped.includes('<img'));assert(!escaped.includes('<script>'));assert(escaped.includes('&lt;img'));
  const escapedCues=await p.evaluate(()=>{
   const e=structuredClone(EXERCISE_LIBRARY.find(e=>e.id==='cybex-arm-curl'));
   for(const key of Object.keys(e.workoutCues))e.workoutCues[key]='<b>'+key+'</b>';
   e.executionNotice.workoutText='<i>notice</i>';e.name='" onclick="oops';
   const box=document.createElement('div');box.innerHTML=ExerciseCoaching.workoutHTML(e);
   return [[...box.querySelectorAll('dd')].map(el=>el.textContent),box.querySelector('.coach-notice').textContent,box.querySelector('button').dataset.guide,box.querySelectorAll('dd b,aside i').length];
  });
  assert.deepEqual(escapedCues,[['<b>contact</b>','<b>move</b>','<b>feel</b>','<b>adjust</b>'],'<i>notice</i>','" onclick="oops',0]);
  assert.deepEqual(errors,[]);
  console.log('PASS: 88 workout cards with starting position, range, target and correction and detailed catalog guides, exact guide navigation, Cybex label warning, unchanged records/plans, 320–1200px and escaped content');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
