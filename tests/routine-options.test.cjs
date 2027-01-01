// Check the real controls at phone width using isolated storage and local assets only.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const server=http.createServer((q,r)=>{
 const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);
 if(!fs.existsSync(f)){r.writeHead(404);return r.end();}
 r.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':'text/html');r.end(fs.readFileSync(f));
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:320,height:720},timezoneId:'Asia/Seoul',serviceWorkers:'block'});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(6500);
  const today=d=>new Date(d+'T06:00:00Z');
  await p.clock.install({time:today('2027-01-07')});
  const reload=async()=>{await p.reload();await p.waitForFunction(()=>window.ReferenceHistory?.ready);};
  const date=async d=>{await p.clock.setSystemTime(today(d));await p.evaluate(d=>ExLog.goDate(d),d);};
  const totals=()=>p.evaluate(()=>TRAINING_PLAN.cycle.map(d=>AppFeatures.templateRoutine(d).reduce((s,r)=>s+r.sets,0)));
  const click=s=>p.locator(s).click(),swap=()=>click('.af-current .station-open');
  const active=()=>p.locator('.af-current .ex-nm').textContent();
  const choose=id=>click('#station-list [data-station="'+id+'"]');
  const noOverflow=async()=>assert(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open]')].every(x=>x.scrollWidth<=x.clientWidth+1)));
  // Imported volume decisions still determine dates before the first lean-bulk block.
  await p.addInitScript(()=>{if(!localStorage.getItem('training_config_v1'))localStorage.setItem('training_config_v1',JSON.stringify({
   start:'2026-10-12',end:'2026-12-31',weightMin:83.5,weightMax:84.5,volumeHistory:[{date:'2027-01-07',level:0}]
  }));});
  await p.goto('http://127.0.0.1:'+server.address().port);await p.waitForFunction(()=>window.ReferenceHistory?.ready);
  assert.deepEqual(await totals(),[10,11,11,11,10,12]);
  await click('#volume-check');await noOverflow();assert.doesNotMatch(await p.locator('#volume-dialog').innerText(),/67세트|70세트/);
  await p.locator('#volume-dialog .af-dialog-head button').click();await reload();
  const legacy=level=>p.evaluate(async level=>{
   TRAINING_PLAN.config.volumeHistory.push({date:_todayKey(),level});
   await window.storage.set('training_config_v1',JSON.stringify(TRAINING_PLAN.config));
   Object.assign(RECO_TARGET,TRAINING_PLAN.targets(_todayKey()));ExLog.refresh();
  },level);
  assert.equal(await p.evaluate(()=>TRAINING_PLAN.volumeState(_todayKey()).next),'2027-01-14');
  await date('2027-01-14');
  await p.evaluate(()=>{ExLog.switchDay('Push A');WorkoutTools.capture('Push A');});
  await legacy(1);
  assert.deepEqual(await totals(),[11,11,11,12,10,12]);
  assert.equal(await p.evaluate(()=>AppFeatures.routine('Push A')[1].sets),3);
  await date('2027-01-21');assert.match(await p.locator('#volume-check').textContent(),/시작일 설정/);
  await date('2027-01-28');await legacy(2);
  await reload();assert.deepEqual(await totals(),[11,11,12,12,10,14]);
  assert.equal(await p.evaluate(()=>RECO_TARGET['측면삼각']),8);
  assert.equal(await p.evaluate(()=>RECO_TARGET['후면사슬']),15);
  assert(await p.evaluate(async()=>SafeBackup.validate(JSON.stringify({app:'fit-tracker',version:2,data:await Backup._collect()})).training_config_v1.includes('volumeHistory')));
  await p.evaluate(()=>ExLog.switchDay('Legs B'));await swap();await noOverflow();
  await click('#station-next');assert.match(await active(),/45도 레그프레스/);
  assert(!(await p.evaluate(()=>!!ExLog.session().routineSnapshots?.['Legs B'])),'waiting must not skip or save');
  await p.locator('#focus-exercise').selectOption('0');await swap();await choose('smith-hip-thrust');
  assert.match(await active(),/스미스 힙 쓰러스트/);assert.match(await p.locator('#log-progress .lp-txt').textContent(),/14/);
  await swap();await choose('booty-hip-thrust');assert.match(await active(),/Booty Builder 힙 쓰러스트/);
  await p.locator('#focus-exercise').selectOption('3');assert.match(await active(),/LEXCO MASTERPRO 시티드 레그컬/);
  const guide=p.locator('.af-current .form-guide');
  assert(await guide.locator('.form-practice').isVisible());assert.match(await guide.innerText(),/좌석 아래/);
  assert.match(await guide.locator('.form-fix').innerText(),/종아리/);
  await guide.locator('summary').click();assert(await p.locator('.af-current .workout-cues').isVisible());
  await swap();await choose('forward-lying-curl');
  assert.match(await active(),/FORWARD 라잉 레그컬/);
  assert(await guide.evaluate(el=>el.open));
  assert.match(await guide.innerText(),/엎드/);
  assert.doesNotMatch(await guide.innerText(),/좌석 아래/);
  await guide.locator('summary').click();
  await click('.af-current .ex-log-add-btn');await p.locator('.af-current .wl-kg-input').fill('15');
  await p.locator('.af-current .wl-rp-input').fill('12');await click('.af-current .wl-confirm-btn');
  assert(!(await p.locator('.af-current .station-open').isVisible()));
  assert.equal(await p.locator('#log-progress .lp-bar').getAttribute('aria-valuenow'),'1');
  const day=()=>p.evaluate(()=>[AppFeatures.routine('Legs B')[3].name,ExLog.activeSession().exercises[0].name,AppFeatures.routine('Legs B','2027-01-29')[3].name]);
  const saved=await day();assert.equal(saved[0],saved[1]);assert.match(saved[2],/LEXCO MASTERPRO 시티드 레그컬/);
  await reload();assert.deepEqual(await day(),saved);
  await date('2027-01-29');await p.evaluate(()=>{ExLog.stopRest();ExLog.switchDay('Legs A');});
  await p.locator('#focus-exercise').selectOption('1');await swap();
  assert.equal(await p.locator('#station-list button').first().getAttribute('data-station'),'cybex-prone-curl');
  assert.match(await p.locator('#station-list').textContent(),/15kg × 12회/);
  await choose('forward-lying-curl');assert.equal(await p.evaluate(()=>AppFeatures.routine('Legs A')[1].sets),4);
  await p.locator('#focus-exercise').selectOption('2');await swap();
  assert.equal(await p.locator('#station-list button').count(),0);await click('#station-next');assert.match(await active(),/외전/);
  await click('#routine-overview > summary');await click('#routine-variation');await noOverflow();
  await click('#station-list button:first-child');assert.match(await active(),/스탠딩 힙 어브덕션/);
  await click('#routine-overview > summary');await click('#volume-review');await p.locator('#volume-dialog .af-dialog-head button').click();await legacy(1);
  assert.deepEqual(await totals(),[11,11,11,12,10,12]);
  assert.equal(await p.evaluate(()=>AppFeatures.routine('Legs A')[1].sets),4);
  assert.equal(await p.evaluate(()=>AppFeatures.routine('Legs B','2027-01-28')[0].sets),3);
  await date('2027-01-30');
  for(const [day,idx,pattern,count] of [
   ['Push A',2,/Nautilus Nitro 버티컬 체스트/,2],['Push A',3,/Paramount 오버헤드/,2],['Push B',4,/케이블 트라이셉스 푸시다운/,2],
   ['Push B',1,/덤벨 래터럴/,4],['Push B',2,/Technogym/,2],
   ['Pull A',3,/Cybex 바이셉스 암컬/,2],['Pull B',3,/덤벨 바이셉스 컬/,2]
  ]){
   await p.evaluate(day=>ExLog.switchDay(day),day);
   await p.locator('#focus-exercise').selectOption(String(idx));
   assert.match(await active(),pattern);
   assert((await p.locator('.af-current .tag.t-s').innerText()).includes(count+'×'));
   if((await active()).includes('덤벨')){
    await click('.af-current .ex-log-add-btn');
    assert(await p.locator('.af-current .wl-kg-input').getAttribute('aria-label')==='덤벨 한 손 중량 (kg)');
    await noOverflow();await click('.af-current .wl-cancel-btn');
   }
   await noOverflow();
  }
  // Selecting the regular machine for one date keeps the two independent record keys intact.
  await p.evaluate(()=>ExLog.switchDay('Push A'));await p.locator('#focus-exercise').selectOption('3');
  assert.match(await guide.innerText(),/머리 뒤에서 머리 위로/);
  assert.equal(await p.locator('.af-current .ex-log').getAttribute('data-exname'),'올데이 감일 · Paramount 트라이셉스 익스텐션');
  await swap();await noOverflow();
  assert.match(await p.locator('#station-fit').innerText(),/머리 위/);
  assert.equal(await p.locator('#station-list [data-station]').first().getAttribute('data-station'),'cable-overhead');
  assert.match(await p.locator('[data-station="cybex-triceps-arm-extension"]').innerText(),/일반형/);
  await choose('cybex-triceps-arm-extension');await noOverflow();
  assert.match(await active(),/Cybex.*일반형/);
  assert.match(await guide.innerText(),/앞쪽 받침/);
  assert.match(await p.locator('.day-panel:visible .wu-card').textContent(),/Cybex 일반형/);
  assert.equal(await p.locator('.af-current .ex-log').getAttribute('data-exname'),'올데이 감일 · Cybex 트라이셉스 암 익스텐션');
  await swap();await choose('paramount-triceps');
  assert.match(await active(),/Paramount 오버헤드/);assert.match(await guide.innerText(),/머리 뒤에서 머리 위로/);
  await p.evaluate(()=>ExLog.switchDay('Push B'));await p.locator('#focus-exercise').selectOption('4');await swap();
  assert.equal(await p.locator('#station-list [data-station="cable-overhead"]').count(),0);
  assert.equal(await p.locator('#station-list [data-station]').first().getAttribute('data-station'),'cybex-triceps-arm-extension');
  await p.evaluate(()=>document.getElementById('station-options').close());
  await date('2027-01-31');await p.evaluate(()=>ExLog.switchDay('Pull A'));
  await p.locator('#focus-exercise').selectOption('1');
  assert.match(await active(),/Arsenal/);
  assert.match(await guide.innerText(),/등 중앙/);
  const diagram=guide.locator('.row-handles svg');
  assert(await diagram.isVisible());
  assert.match(await diagram.getAttribute('aria-label'),/두 갈래 중 위쪽/);
  await noOverflow();
  await guide.locator('summary').click();assert(!(await diagram.isVisible()));
  assert.match(await p.locator('.af-current .workout-cues').innerText(),/바깥 위로/);
  await guide.locator('summary').click();
  assert.match(await guide.locator('.form-illustration').getAttribute('href'),/myarsenalstrength.*multi-row/);
  assert.doesNotMatch(await guide.locator('.form-illustration').innerText(),/PDF/);
  await swap();await noOverflow();
  assert.match(await p.locator('#station-fit').textContent(),/그립.*가슴 패드/);
  assert.equal(await p.locator('#station-list .station-focus:visible').count(),3);
  assert.match(await p.locator('[data-station="cybex-eagle-nx-row"] .station-focus').innerText(),/몸 옆/);
  await choose('cybex-eagle-nx-row');assert.match(await active(),/EAGLE NX/);
  assert.equal(await diagram.count(),0);
  assert.match(await guide.innerText(),/동작 그림 17쪽/);
  assert(await guide.locator('.form-practice').isVisible());
  assert.match(await p.locator('.af-current .tag.t-s').innerText(),/3×8–12/);
  await swap();assert.match(await p.locator('#station-list button:first-child').textContent(),/원래 기구.*Arsenal/);
  await choose('arsenal-multi-row');assert.match(await active(),/Arsenal/);
  assert(await diagram.isVisible());
  await noOverflow();assert.deepEqual(errors,[]);
  console.log('PASS: recovery decisions, reload, backup, frozen dates, rotation, alternative history and deferred exercises at phone width');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
