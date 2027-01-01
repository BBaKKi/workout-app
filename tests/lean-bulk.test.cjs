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
  await p.clock.install({time:today('2027-01-02')});
  const reload=async()=>{await p.reload();await p.waitForFunction(()=>window.ReferenceHistory?.ready);};
  const date=async d=>{await p.clock.setSystemTime(today(d));await p.evaluate(d=>ExLog.goDate(d),d);};
  const total=()=>p.evaluate(()=>TRAINING_PLAN.cycle.flatMap(d=>AppFeatures.templateRoutine(d)).reduce((s,r)=>s+r.sets,0));
  const click=s=>p.locator(s).click(),see=s=>p.locator(s).textContent(),choose=async s=>{await click('#volume-check');await click(s);};
  const fits=async()=>assert(await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open],#lean-plan,#lean-meals')].every(x=>x.scrollWidth<=x.clientWidth+1)));
  await p.goto('http://127.0.0.1:'+server.address().port);await p.waitForFunction(()=>window.ReferenceHistory?.ready);
  assert.equal(await total(),65);assert.match(await see('#volume-check'),/시작일 설정/);
  await click('#volume-check');await fits();assert.equal(await p.locator('#lean-start').inputValue(),'2027-01-02');
  await p.fill('#lean-start','2027-01-04');await click('#lean-start-btn');
  assert.equal(await total(),65);await reload();assert.match(await see('#volume-check'),/01\/04/);
  await choose('#lean-cancel');await choose('#lean-start-btn');assert.equal(await total(),48);
  await choose('#lean-undo');assert.equal(await total(),65);await click('.lbl-b');
  await click('#bulk-open');await click('#lean-start-btn');await fits();
  await click('.lbl-w');await reload();
  assert.equal(await total(),48);assert.match(await see('#volume-check'),/3–4회 여유/);
  assert.match(await see('#core-dose'),/2세트/);
  assert.equal(await p.evaluate(()=>Object.values(RECO_TARGET).reduce((s,v)=>s+v,0)),48);
  await p.evaluate(()=>ExLog.switchDay('Push A'));
  assert.match(await p.locator('.af-current .tag.t-s').innerText(),/2×/);
  assert.match(await p.locator('.af-current .t-progression').innerText(),/자세 우선/);
  const prefill=await p.evaluate(()=>{
   const prev=ExLog.prevSession;
   try{
    ExLog.prevSession=()=>({date:'2026-12-30',sets:[{weight:80,reps:10}]});
    const button=document.querySelector('.af-current .ex-log-add-btn');
    ExLog.startSet(button);
    return document.querySelector('.af-current .wl-kg-input').value;
   }finally{ExLog.prevSession=prev;}
  });
  assert.equal(prefill,'');await reload();
  const target=await p.evaluate(()=>ExLog.suggestTarget(AppFeatures.routine('Push A')[0].name,'Push A'));
  assert.equal(target.up,false);assert.equal(target.repGoals.length,2);assert.match(target.html,/3–4회/);
  await date('2027-01-15');await click('#volume-check');assert.equal(await p.locator('#lean-advance').count(),0);
  await click('#volume-dialog .af-dialog-head button');
  await date('2027-01-16');await choose('#lean-hold');assert.equal(await total(),48);
  assert.equal(await p.evaluate(()=>TRAINING_PLAN.leanState(_todayKey()).next),'2027-01-23');
  await date('2027-01-23');await p.evaluate(()=>{ExLog.switchDay('Push A');WorkoutTools.capture('Push A');});
  await choose('#lean-advance');assert.equal(await total(),56);
  assert.equal(await p.evaluate(()=>AppFeatures.routine('Push A')[0].sets),2);
  await date('2027-01-24');assert.match(await p.locator('.af-current .t-progression').innerText(),/중량 유지/);
  await date('2027-02-01');assert.match(await p.locator('.af-current .t-progression').innerText(),/반복 우선/);
  await date('2027-02-06');await choose('#lean-advance');assert.equal(await total(),65);
  await choose('#lean-undo');assert.equal(await total(),56);await choose('#lean-advance');
  await date('2027-02-07');await choose('#lean-down');assert.equal(await total(),56);
  await reload();assert.equal(await total(),56);
  assert(await p.evaluate(async()=>{
   const data=await Backup._collect(),valid=SafeBackup.validate(JSON.stringify({app:'fit-tracker',version:2,data}));
   const cfg=JSON.parse(valid.training_config_v1);if(cfg.leanHistory.length!==5)return false;
   cfg.leanHistory[1].level=2;data.training_config_v1=JSON.stringify(cfg);
   try{SafeBackup.validate(JSON.stringify({app:'fit-tracker',version:2,data}));return false;}catch(_){return true;}
  }));
  await date('2027-02-27');assert.match(await see('#volume-check'),/8주 돌아보기/);
  await choose('#lean-start-btn');assert.equal(await total(),48);
  await click('.lbl-b');
  await p.evaluate(()=>{
   const weights={};
   for(let i=-20;i<=1;i++){
    const date=new Date(Date.parse(_todayKey())+86400000*i).toISOString().slice(0,10);
    if(i>=-13&&i<-9)continue;
    weights[date]={date,wt:i===1?120:i===-1?125:72+Math.floor((i+20)/7)*0.1,deleted:i===-1};
   }
   AppFeatures.weights=weights;AppFeatures.renderWeights();
   InBody._log=[{date:'2027-02-09',waist:81},{date:'2027-02-26',waist:81.4},{date:'2027-02-28',waist:83}];
   const name=GymInventory.available.find(e=>e.id==='hammer-incline').name;
   const rep=n=>({weight:45,reps:n});
   for(const [date,sets] of [['2027-02-10',[rep(8),rep(9),rep(8)]],['2027-02-17',[{...rep(5),warmup:true},rep(10),rep(9)]]])
    ExLog.activeData[date]={day:'Push A',exercises:[{name,sets}]};
  });
  await click('#lean-meals > summary');await p.waitForFunction(()=>document.querySelector('#bulk-lifts').textContent.includes('Hammer'));
  await fits();
  const values=()=>p.locator('#bulk-weeks input').evaluateAll(inputs=>inputs.map(el=>el.value));
  assert.deepEqual(await values(),['72.00','','72.20']);assert.match(await see('#bulk-lifts'),/앞 2세트 합계 \+2회/);
  assert.match(await see('#bulk-waist-info'),/81\.4cm/);assert.doesNotMatch(await see('#bulk-waist-info'),/83cm/);
  const waist=x=>p.selectOption('#bulk-waist',x),effort=x=>p.selectOption('#bulk-effort',x),result=()=>see('#bulk-feedback');
  await p.fill('#bulk-w2','72.1');await waist('steady');await effort('same');
  assert.match(await result(),/지금 분량을 유지/);
  await p.fill('#bulk-w2','72');await p.fill('#bulk-w3','72');assert.match(await result(),/더해/);
  await effort('up');assert.match(await result(),/유지/);
  await waist('up');await p.fill('#bulk-w3','72.4');assert.match(await result(),/덜어/);
  await effort('down');assert.match(await result(),/회복/);
  await effort('other');assert.match(await result(),/보류/);
  await p.evaluate(()=>LeanBulk.renderMeals());assert.deepEqual(await values(),['72.00','72','72.4']);
  await click('#bulk-fill');assert.deepEqual(await values(),['72.00','','72.20']);
  for(const width of [320,390,768]){await p.setViewportSize({width,height:820});await fits();}
  assert.deepEqual(errors,[]);console.log('PASS: opt-in start, holds, transitions, snapshots, rollback, backup and 21-day nutrition review at phone widths');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
