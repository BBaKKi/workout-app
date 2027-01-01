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
    notice:card.querySelector('.coach-notice')?.textContent,details:card.querySelectorAll('details').length,
    open:card.querySelector('.form-guide')?.open,focusArea:card.querySelector('.form-guide strong')?.textContent,
    form:card.querySelector('.form-practice')?.textContent,check:e.targetCheck,rom:e.rom,
    focus:card.querySelector('.coach-progression b')?.textContent,rule:card.querySelector('.coach-progression span')?.textContent,
    cue:e.progression?.cue};
  }));
  for(const g of workoutGuides){
   assert.deepEqual(g.labels,['시작 자세','왕복 범위','자극점','흐트러지면'],g.id);
   assert.deepEqual(g.text,g.expected,g.id);
   assert(g.text.every(cue=>cue.trim()&&cue.length<=70),g.id);
   assert(g.linked,g.id);assert.equal(g.details,1,g.id);assert.equal(g.open,true,g.id);
   assert.equal(g.focusArea,g.check.focus);
   const guide=guides.find(e=>e.id===g.id);
   for(const text of [g.check.practice,g.check.sign,g.check.fix,g.rom,guide.execution.setup,guide.execution.grip,guide.execution.brace,guide.execution.drive,guide.execution.feel]){
    assert(text&&g.form.includes(text)&&guide.html.includes(text),g.id+' should show the same instructions in both tabs');
   }
   assert(['중량 우선','반복 우선','반복 후 보조↓'].includes(g.focus),g.id);
   assert(g.cue&&g.rule.includes(g.cue)&&g.rule.length<=75,g.id);
   assert(guides.find(e=>e.id===g.id).html.includes(g.rule),g.id+' must match the catalog');
  }
  assert.equal(new Set(workoutGuides.map(g=>g.text[3])).size,workoutGuides.length,'each exercise needs its own correction');
  for(const key of ['practice','fix'])assert.equal(new Set(workoutGuides.map(g=>g.check[key])).size,workoutGuides.length,key+' should match the station');
  const formFor=id=>workoutGuides.find(g=>g.id===id).form;
  const cardFor=id=>workoutGuides.find(g=>g.id===id).text;
  for(const cue of ['손과 어깨','좌석을 올리고','목을 숙여','내려오는 곡선','팔꿈치가 몸통 옆선','날개뼈','이두','손목','동작 그림 17쪽'])assert(formFor('cybex-eagle-nx-row').includes(cue),cue);
  const overhead=formFor('paramount-triceps'),standard=formFor('cybex-triceps-arm-extension');
  for(const phrase of ['등받이','한 칸 내리고','양쪽 사선','머리 뒤에서 머리 위로','위팔','허리'])assert(overhead.includes(phrase),phrase);
  assert.doesNotMatch(overhead+cardFor('paramount-triceps').join(' ')+guides.find(e=>e.id==='paramount-triceps').html,/위팔을 패드|팔꿈치를 받침|앞·아래/);
  assert.match(standard,/앞쪽 받침.*아래로/);assert.doesNotMatch(standard,/머리 위로/);
  assert.match(cardFor('cable-pushdown')[1],/허벅지/);
  assert.match(cardFor('cable-overhead')[0],/로프.*머리 뒤/);
  assert.match(formFor('panatta-circular-lat'),/겨드랑이.*팔꿈치/);
  for(const cue of ['가슴 패드','시작 범위','세 위치','팔꿈치','날개뼈 사이','이두·전완','몸통 옆','제조사'])assert(formFor('arsenal-multi-row').includes(cue),cue);
  for(const cue of ['끝이 열린 두 갈래','손등이 위','수직','좌석을 올리고','45–60°','몸통 옆선','2초'])assert(formFor('arsenal-multi-row').includes(cue),cue);
  assert.match(cardFor('arsenal-multi-row')[1],/45–60°.*옆선/);
  assert.match(formFor('lexco-masterpro-curl'),/회전축.*등받이.*종아리/);
  assert.match(formFor('hammer-incline'),/쇄골.*좌석을.*손목.*팔꿈치/);
  assert.match(formFor('cable-rear'),/풀리.*어깨 높이.*반걸음/);
  for(const key of ['setup','grip','drive']){
   assert.equal(new Set(guides.map(e=>e.execution[key])).size,guides.length,key+' should match each station');
  }
  assert.match(formFor('hammer-iso-high-row'),/대각선 아래/);
  for(const id of ['lexco-masterpro-curl','cybex-prone-curl','forward-lying-curl']){
   for(const cue of ['골반','발목','종아리','롤러'])assert(formFor(id).includes(cue),id+' '+cue);
  }
  const [pressStart,pressRange,,pressCorrection]=cardFor('cybex-45-legpress');
  assert.match(pressStart,/등받이/);assert.match(pressRange,/골반.*밀어/);assert.match(pressCorrection,/뒤꿈치.*직전/);
  const [,flyRange,flyTarget,flyCorrection]=cardFor('cable-rear');
  assert.match(flyRange,/양옆.*가슴 앞/);assert.match(flyTarget,/어깨 뒤/);assert.match(flyCorrection,/팔꿈치.*등 가운데/);
  assert.match(cardFor('newtech-assisted-pullup')[3],/보조량을 늘려/);
  assert.match(cardFor('hammer-front-lat')[0],/한 팔.*양쪽 허벅지/);
  for(const [ids,label] of [
    ['hammer-incline cybex-eagle-nx-row hammer-front-lat cybex-hack cybex-45-legpress booty-hip-thrust','중량 우선'],
    ['standing-lateral-raise-machine cybex-arm-curl cable-curl cable-pallof gym80-pullover lexco-masterpro-curl booty-loaded-back-extension','반복 우선'],
    ['newtech-assisted-pullup newtech-assisted-dip','반복 후 보조↓']
  ])for(const id of ids.split(' '))assert.equal(workoutGuides.find(g=>g.id===id).focus,label,id);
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
  const summary=current.locator('.form-guide>summary');
  assert(await summary.locator('.form-collapse').isVisible());
  assert(await current.locator('.form-fix').isVisible());
  assert.equal(await current.locator('.workout-cues:visible').count(),0);
  await summary.click();assert(await summary.locator('.form-expand').isVisible());
  assert.deepEqual(await current.locator('.workout-cues dt:visible').allTextContents(),['시작 자세','왕복 범위','자극점','흐트러지면']);
  assert.equal(await current.locator('.workout-range dt').textContent(),'왕복 범위');
  for(const width of [320,390,768,1200]){
   await p.setViewportSize({width,height:844});
   assert.equal(await current.locator('.workout-cues dd:visible').count(),4);
   assert.equal(await current.locator('.t-progression:visible').textContent(),'중량 우선');
   assert.equal(await current.locator('.coach-progression b:visible').textContent(),'중량 우선');
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'workout at '+width);
  }
  await p.setViewportSize({width:390,height:844});
  assert.equal(await current.locator('.coach-action,.exercise-guide').count(),0);
  await summary.focus();await p.keyboard.press('Enter');
  assert.equal(await current.locator('.workout-cues:visible').count(),0);
  assert(await current.locator('.form-fix').isVisible());
  for(const width of [320,390,768,1200]){
   await p.setViewportSize({width,height:844});
   assert(await current.locator('.form-practice').isVisible());
   assert(await current.locator('.form-guide').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   assert(!await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth));
  }
  await p.setViewportSize({width:390,height:844});
  await summary.click();assert(await current.locator('.workout-cues').isVisible());
  await current.locator('.workout-guide-link').click();await p.clock.runFor(100);
  assert(await p.locator('#tl').isChecked());
  assert.equal(await p.locator('.lib-card[open]').evaluate(el=>LibApp._items[+el.dataset.i].name),name);
  assert.equal(await p.locator('.lib-card[open] .coach-action-row:visible').count(),6);
  await p.locator('.lbl-w').click();assert.equal(await current.locator('.ex-nm').textContent(),name);
  await p.locator('.lbl-l').click();await p.clock.runFor(100);
  for(const id of ['lexco-masterpro-curl','cybex-arm-curl','cybex-triceps-arm-extension','paramount-triceps','newtech-cable-row','hammer-front-lat','cybex-hack','newtech-assisted-dip','db-lateral','pec-deck-fly','rear-delt-fly-machine','standing-lateral-raise-machine','gymleco-incline-fly']){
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
  const escaped=await p.evaluate(()=>{const e=structuredClone(EXERCISE_LIBRARY.find(e=>e.id==='cybex-arm-curl'));e.execution.grip='<img src=x onerror=alert(1)>';e.executionNotice.text='<script>bad()</script>';e.coaching.corrections=[{sign:'<img src=x>',fix:'<script>bad()</script>'}];e.targetCheck.fix='<img src=x>';e.targetCheck.focus='<script>bad()</script>';return ExerciseCoaching.html(e)+ExerciseCoaching.workoutHTML(e);});
  assert(!escaped.includes('<img'));assert(!escaped.includes('<script>'));assert(escaped.includes('&lt;img'));
  const escapedCues=await p.evaluate(()=>{
   const e=structuredClone(EXERCISE_LIBRARY.find(e=>e.id==='cybex-arm-curl'));
   for(const key of Object.keys(e.workoutCues))e.workoutCues[key]='<b>'+key+'</b>';
   e.executionNotice.workoutText='<i>notice</i>';e.name='" onclick="oops';
   const box=document.createElement('div');box.innerHTML=ExerciseCoaching.workoutHTML(e);
   return [[...box.querySelectorAll('dd')].map(el=>el.textContent),box.querySelector('.coach-notice').textContent,box.querySelector('button').dataset.guide,box.querySelectorAll('dd b,aside i').length];
  });
  assert.deepEqual(escapedCues,[['<b>contact</b>','<b>move</b>','<b>feel</b>','<b>adjust</b>'],'<i>notice</i>','" onclick="oops',0]);
  // Re-render an existing card after editing the plan. A snapshot can use different
  // targets for the very same machine on another day.
  const progression=await p.evaluate(()=>{
   const nameFor=id=>GymInventory.available.find(e=>e.id===id).name;
   const press=nameFor('hammer-incline'),raise=nameFor('standing-lateral-raise-machine'),assist=nameFor('newtech-assisted-pullup');
   ExLog.date='2026-12-10';
   const config={[press]:{sets:4,min:6,max:9},[raise]:{sets:2,min:14,max:17}};
   ExLog.plan={'Push A':{config}};
   ExLog.data={};ExLog.refresh();ExLog.injectTargets();
   const read=(n,day='Push A')=>{
    const card=[...document.querySelectorAll('.day-panel .ex-wrap')].find(w=>ExLog.panelDayOf(w.closest('.day-panel'))===day&&w.dataset.cname===n);
    return [card.querySelector('.tag.t-s').textContent,card.querySelector('.coach-progression').textContent,card.querySelector('.ex-week-target').textContent];
   };
   const edited=read(press),custom=read(raise),other=read(raise,'Push B');
   const rows=AppFeatures.routine('Push A').map(r=>r.name===press?{...r,sets:2,min:7,max:10}:r);
   ExLog.data[ExLog.date]={day:'Push A',exercises:[],routineSnapshots:{'Push A':{rows}}};
   ExLog.refresh();ExLog.injectTargets();const frozen=read(press);
   const session=(name,sets)=>({day:'Push A',exercises:[{name,sets:sets.map(([weight,reps,rpe,pain])=>({weight,reps,rpe,pain}))}]});
   const target=(name,sets)=>{ExLog.data['2026-12-08']=session(name,sets);return ExLog.suggestTarget(name,'Push A');};
   const ramp=target(press,[[30,10],[40,8,7]]),hard=target(press,[[30,10],[40,8,9]]),low=target(press,[[30,10],[40,6,8]]),mixed=target(press,[[30,10],[40,10,8]]);
   const full=[[30,10],[30,10,8]];
   ExLog.data['2026-12-05']=session(press,full);
   const qualified=target(press,full);
   const pain=target(press,[[30,10],[30,10,8,true]]);
   ExLog.data['2026-12-05']={...session(press,full),routineSnapshots:{'Push A':{rows:[{name:press,sets:3,max:10}]}}};
   const incomplete=target(press,full);
   const aided=[[30,12],[30,12,8]];
   const single=target(assist,aided);
   ExLog.data['2026-12-05']=session(assist,aided);const reduce=target(assist,aided);
   return {edited,custom,other,frozen,ramp,hard,low,mixed,qualified,pain,incomplete,single,reduce};
  });
  assert.equal(progression.edited[0],'본세트 4×6–9');assert.match(progression.edited[1],/4세트 모두 6회/);
  assert.match(progression.custom[1],/17회까지/);assert.match(progression.other[1],/20회까지/);
  assert.match(progression.custom[2],/14회 후/);assert.match(progression.other[2],/12회 후/);
  assert.match(progression.custom[2],/2세트 × 17회/);assert.match(progression.other[2],/3세트 × 20회/);
  assert.equal(progression.frozen[0],'본세트 2×7–10');assert.match(progression.frozen[1],/2세트 모두 7회/);
  assert.match(progression.ramp.html,/2세트째 40kg × 9회/);assert.equal(progression.ramp.fillW,undefined);
  assert.match(progression.hard.html,/횟수 유지/);assert.match(progression.low.html,/무게를 낮춰/);
  assert.match(progression.mixed.html,/세트마다 무게가 달라/);
  assert(progression.qualified.up);assert.match(progression.qualified.html,/7회부터/);
  for(const k of ['pain','incomplete','single','ramp','hard','low','mixed'])assert(!progression[k].up,k);
  assert(progression.reduce.up&&progression.reduce.nextW<30);
  const goals=await p.evaluate(()=>{
   const day='Legs A',n=GymInventory.available.find(e=>e.id==='cybex-hack').name;
   const session=sets=>({day,exercises:[{name:n,sets:sets.map(([weight,reps,rpe,pain])=>({weight,reps,rpe,pain}))}]});
   ExLog.date='2026-12-18';ExLog.plan={};ExLog.data={};
   const suggest=()=>ExLog.suggestTarget(n,day);
   const first=suggest().repGoals;
   const previous=sets=>{ExLog.data['2026-12-16']=session(sets);return suggest().repGoals;};
   const uneven=previous([[50,8,7.5],[50,12,7.5],[50,12,8.5]]);
   const enough=previous([[50,12,8],[50,12,8],[60,10,8]]);
   const unknown=previous([[50,8],[50,11,0],[50,10]]);
   const steady=previous([[50,8,7.5],[50,11,8],[50,11,8]]);
   const oneOnly=previous([[50,8,7],[50,9,7],[55,10,7]]);
   const close=previous([[50,11,7],[50,11,8],[60,9,9]]);
   const minimum=previous([[50,11,7],[50,10,8],[60,8,9]]);
   const easeOff=suggest().html;
   const pain=previous([[50,8,7,true],[50,9,8],[50,10,8]]);
   const hard=previous([[50,12,7],[50,12,8],[60,9,8.5]]);
   const ramp=previous([[50,12,7],[50,12,8],[60,9,7]]);
   ExLog.syncPanel(day);AppFeatures.selected[day]=n;ExLog.refresh();ExLog.injectTargets();AppFeatures.renderFocus();
   const card=document.querySelector('.dp3 .af-current'),button=card.querySelector('.ex-log-add-btn');
   const read=()=>[...card.querySelectorAll('.wt-rep-plan span')].map(s=>+s.textContent);
   const visible=read();ExLog.startSet(button);
   const weight=card.querySelector('.wl-kg-input').value;ExLog.cancelSet(card.querySelector('.wl-cancel-btn'));
   ExLog.data[ExLog.date]=session([[50,12,7],[50,12,8]]);
   ExLog.data[ExLog.date].exercises[0].sets.unshift({weight:25,reps:8,warmup:true});
   ExLog.refresh();
   const highlighted=card.querySelector('.wt-rep-plan [aria-current]')?.textContent;
   ExLog.startSet(button);
   const chip=card.querySelector('.wl-rep-chip.rep-goal')?.textContent;
   const hint=card.querySelector('.ex-log-sn').textContent;
   const empty=card.querySelector('.wl-rp-input').value;
   ExLog.cancelSet(card.querySelector('.wl-cancel-btn'));
   ExLog.data[ExLog.date]=session([[50,12,9]]);ExLog.refresh();const paused=read();
   delete ExLog.data[ExLog.date];
   const full=session([[50,12,8],[50,12,8],[50,12,8]]);
   const drill={day,exercises:[],routineSnapshots:{[day]:{rows:AppFeatures.routine(day)}}};
   ExLog.data={'2026-12-12':full,'2026-12-16':full,[ExLog.date]:drill};
   const up=suggest();
   const big=session([[10,12,7],[10,12,8],[10,12,8]]);
   ExLog.data={'2026-12-12':big,'2026-12-16':big,[ExLog.date]:drill};const largeStep=suggest();
   return {first,uneven,enough,unknown,steady,oneOnly,close,minimum,easeOff,pain,hard,ramp,visible,weight,highlighted,chip,hint,empty,paused,up,largeStep};
  });
  assert.deepEqual(goals.first,[8,8,8]);assert.deepEqual(goals.uneven,[8,12,12]);
  assert.deepEqual(goals.enough,[12,12,10]);assert.deepEqual(goals.unknown,[8,11,10]);
  assert.deepEqual(goals.steady,[8,11,11]);assert.deepEqual(goals.oneOnly,[9,9,10]);
  assert.deepEqual(goals.close,[11,11,8]);assert.deepEqual(goals.minimum,[11,10,8]);
  assert.match(goals.easeOff,/부하를 낮춰/);
  assert.equal(goals.largeStep.up,false);assert.match(goals.largeStep.html,/작은 단위/);
  assert.equal(goals.pain,undefined);assert.deepEqual(goals.hard,[12,12,9]);
  assert.deepEqual(goals.ramp,[12,12,10]);assert.deepEqual(goals.visible,goals.ramp);
  assert.equal(goals.weight,'50');assert.equal(goals.highlighted,'10');
  assert.equal(goals.hint,'3세트 · 60kg 기준 목표 10회');
  assert.equal(goals.chip,'10');assert.equal(goals.empty,'');assert.deepEqual(goals.paused,[]);
  assert.equal(goals.up.up,true);assert.deepEqual(goals.up.repGoals,[8,8,8]);
  assert.equal(goals.up.repLabel,'증량 시');
  assert.deepEqual(errors,[]);
  console.log('PASS: 88 annotated workout cards and guides, exercise priorities, custom and frozen targets, mixed loads, effort, assistance, unchanged records/plans, 320–1200px and escaped content');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
