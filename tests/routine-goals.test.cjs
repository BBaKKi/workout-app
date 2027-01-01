const fs=require('fs'),http=require('http'),path=require('path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const server=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.setHeader('Content-Type',f.endsWith('.js')?'application/javascript':f.endsWith('.css')?'text/css':'text/html');r.end(fs.readFileSync(f));});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',args:['--no-sandbox']});
 try{
  const p=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Asia/Seoul',serviceWorkers:'block'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.clock.install({time:new Date('2026-10-30T10:00:00Z')});
  const seed={training_config_v1:{start:'2026-10-12',end:'2026-12-31',weightMin:83.5,weightMax:84},deload_v1:{start:'2026-10-29'},block_v1:{start:'2026-09-01'},inbody_log:[{date:'2026-10-24',wt:82,sm:38.1,bf:19.9,ab:0.89}]};
  await p.addInitScript(seed=>{if(localStorage.getItem('seed'))return;for(const[k,v]of Object.entries(seed))localStorage.setItem(k,JSON.stringify(v));localStorage.setItem('seed','1');},seed);
  await p.goto('http://127.0.0.1:'+server.address().port);await p.waitForFunction(()=>window.ReferenceHistory?.ready);
  const base=await p.evaluate(async()=>{
   await InBody.render();PlanApp.renderPhase();
   const rows=date=>Object.fromEntries(TRAINING_PLAN.cycle.map(d=>[d,AppFeatures.templateRoutine(d,date).map(r=>({id:GymInventory.find(r.name).id,sets:r.sets}))]));
   return {early:rows('2026-10-19'),today:rows('2026-10-30'),before:rows('2026-11-01'),revised:rows('2026-11-02'),balanced:rows('2026-11-17'),late:rows('2026-12-30'),goals:IB_GOALS,end:TRAINING_PLAN.end,pass:GOAL_MODEL.judge(82,19.9,38.1),fail:GOAL_MODEL.judge(84,20.1,37.9),missing:GOAL_MODEL.judge(84,null,null),removed:[TRAINING_PLAN.phase,TRAINING_PLAN.schedule,ExLog.startDeload,ExLog.deloadDay,ExLog.startBlock,PlanApp.renderBlock].every(x=>x===undefined)};
  });
  assert.deepEqual(base.early,base.today);assert.deepEqual(base.before,base.today);assert(base.removed);
  assert.deepEqual(base.late['Legs A'],base.balanced['Legs A']);
  assert.deepEqual(base.balanced['Pull A'][1],{id:'cybex-eagle-nx-row',sets:3});
  assert.deepEqual(base.late['Pull A'].slice(0,-1),[
   base.balanced['Pull A'][0],{id:'arsenal-multi-row',sets:3},base.balanced['Pull A'][2]
  ]);
  assert.deepEqual(base.late['Pull A'].at(-1),{id:'cybex-arm-curl',sets:2});
  assert.deepEqual(base.late['Push A'].slice(-2),[{id:'nautilus-vertical-chest',sets:2},{id:'paramount-triceps',sets:2}]);
  assert.deepEqual(base.late['Push B'][1],{id:'db-lateral',sets:3});
  assert.deepEqual(base.late['Push B'][2],{id:'technogym-pure-chest-press',sets:2});
  assert.deepEqual(base.late['Legs B'].map(r=>r.id),['booty-hip-thrust','cybex-45-legpress','booty-loaded-back-extension','lexco-masterpro-curl','forward-combo-adduction']);
  assert.deepEqual(base.late['Pull B'].map(r=>r.id),['hammer-iso-high-row','cable-rear','gym80-pullover','db-curl']);
  assert.deepEqual(base.goals,{wt:84,sm:38,bf:20,ab:0.9});assert.equal(base.end,'2026-12-31');
  assert(base.pass.cond.every(x=>x.ok));assert(base.fail.cond.every(x=>!x.ok));assert(base.missing.cond.every(x=>!x.ok));assert.equal(base.pass.cond.length,2);
  assert.deepEqual(Object.values(base.today).map(rows=>rows.reduce((n,r)=>n+r.sets,0)),[10,11,10,11,10,12]);
  assert.deepEqual(Object.values(base.revised).map(rows=>rows.reduce((n,r)=>n+r.sets,0)),[10,11,11,11,10,12]);
  for(const [day,id] of [['Legs A','combo-a-abduction'],['Push B','paramount-triceps'],['Pull B','cybex-arm-curl']]){
   assert.equal(base.revised[day].at(-1).id,id);assert.equal(base.revised[day].at(-1).sets,2);
  }
  assert.deepEqual(Object.values(base.balanced).map(rows=>rows.reduce((n,r)=>n+r.sets,0)),[10,11,11,11,10,11]);
  assert.equal(base.balanced['Push B'].at(-1).id,'cable-overhead');
  assert.deepEqual(base.balanced['Legs B'].map(r=>r.id),['cybex-45-legpress','booty-loaded-back-extension','lexco-masterpro-curl','booty-hip-thrust','cable-crunch']);
  for(const day of ['Push A','Pull A','Legs B'])assert.deepEqual(base.revised[day],base.before[day]);
  const carry=await p.evaluate(()=>{
   const name=id=>GymInventory.available.find(e=>e.id===id).name,old=name('cable-crunch'),next=name('combo-a-abduction');
   const saved=ExLog.plan,data=ExLog.data,date=ExLog.date;
   try{
    ExLog.date='2026-11-02';ExLog.plan={'Legs A':{config:{[old]:{sets:1,min:10,max:15}}},'Push B':{swap:{[name('cable-overhead')]:name('cybex-triceps-arm-extension')}}};
    const leg=()=>AppFeatures.templateRoutine('Legs A').at(-1),summary=r=>[r.name,r.sets,r.min,r.max];
    const revised=summary(leg()),arm=AppFeatures.templateRoutine('Push B').at(-1).name;
    ReferenceHistory.refresh();const total=document.querySelector('#routine-cycle-total').textContent;
    const snap={day:'Legs A',source:'recorded',capturedAt:'2026-11-02T00:00:00Z',rows:AppFeatures.templateRoutine('Legs A','2026-11-01')};
    ExLog.data={[ExLog.date]:{day:'Legs A',exercises:[],routineSnapshots:{'Legs A':snap}}};
    const frozen=AppFeatures.routine('Legs A').at(-1).name;
    ExLog.plan['Legs A'].config[old]={sets:3,min:8,max:12};const tuned=summary(leg());
    ExLog.plan['Legs A'].config[next]={sets:2,min:12,max:18};const own=summary(leg());
    ExLog.plan['Legs A'].rm=[old];const removed=!AppFeatures.templateRoutine('Legs A').some(r=>r.original===next);
    return {revised,tuned,own,arm,frozen,total,removed,old,next,triceps:name('cybex-triceps-arm-extension')};
   }finally{ExLog.plan=saved;ExLog.data=data;ExLog.date=date;ExLog.refresh();}
  });
  assert.deepEqual(carry.revised,[carry.next,2,15,20]);assert.deepEqual(carry.tuned,[carry.old,3,8,12]);assert.deepEqual(carry.own,[carry.next,2,12,18]);
  assert.equal(carry.arm,carry.triceps);assert.equal(carry.frozen,carry.old);assert(carry.total.includes('65본세트'));assert(carry.removed);
  assert(base.today['Push A'].some(r=>r.id==='standing-lateral-raise-machine'));
  assert(base.today['Pull A'].some(r=>r.id==='rear-delt-fly-machine'));
  assert(base.today['Push B'].some(r=>r.id==='pec-deck-fly'));
  assert.equal(base.today['Legs B'].find(r=>r.id==='booty-hip-thrust').sets,2);assert.equal(base.today['Legs B'].find(r=>r.id==='lexco-masterpro-curl').sets,3);assert(!base.today['Legs B'].some(r=>r.id==='barbell-rdl'));
  assert.equal(await p.locator('#block-chip,#block-deload-note,.tr-deload').count(),0);
  assert.equal(await p.locator('#inbody-cards .plan-stat-card').first().locator('.plan-stat-bar').count(),0);
  assert((await p.locator('#inbody-projection').textContent()).includes('84kg · 달성 판정에서 제외'));
  const beforePrep=await p.evaluate(()=>JSON.stringify(ExLog.data));
  assert(!await p.locator('.dp1 .wu-card').isVisible());await p.locator('#prep-toggle').click();
  assert(await p.locator('.dp1 .wu-card').isVisible());assert.equal(await p.locator('#prep-toggle').getAttribute('aria-expanded'),'true');
  assert((await p.locator('.dp1 .wu-card').innerText()).includes('전완 월슬라이드'));
  assert((await p.locator('.dp1 .wu-card').innerText()).includes('Y 레이즈'));
  assert.equal(await p.evaluate(()=>JSON.stringify(ExLog.data)),beforePrep,'reading preparation must not create work sets');
  const support=await p.evaluate(()=>({
   cardio:TRAINING_PLAN.cardio,upper:TRAINING_PLAN.cardioHint('Push A'),lower:TRAINING_PLAN.cardioHint('Legs B'),
   curl:EXERCISE_LIBRARY.find(e=>e.id==='lexco-masterpro-curl').execution,
   rdl:EXERCISE_LIBRARY.find(e=>e.id==='barbell-rdl').coaching.corrections
  }));
  assert.deepEqual(support.cardio,{sessions:3,min:20,max:25});assert(support.upper.includes('0–3%'));assert(support.lower.includes('필수가 아니며'));
  assert(support.curl.watch.includes('종아리가 먼저'));assert(support.rdl.some(c=>c.fix.includes('그립 제한')));
  const rdlCompatibility=await p.evaluate(()=>{
   const name=id=>GymInventory.available.find(e=>e.id===id).name,old=name('barbell-rdl'),next=name('booty-hip-thrust');
   const plan=ExLog.plan,data=ExLog.data;
   try{
    ExLog.plan={'Legs B':{swap:{[old]:old},config:{[old]:{sets:2,min:8,max:12}}}};
    const row=AppFeatures.templateRoutine('Legs B').find(r=>r.original===next);
    const frozen={...row,original:old};ExLog.data={'2026-10-29':{day:'Legs B',exercises:[{name:old,sets:[{_id:'rdl-original',weight:60,reps:8}]}],routineSnapshots:{'Legs B':{day:'Legs B',source:'recorded',capturedAt:'2026-10-29T10:00:00Z',rows:[frozen]}}}};
    return {name:row.name,sets:row.sets,min:row.min,kept:AppFeatures.routine('Legs B','2026-10-29')[0].name===old,id:ExLog.data['2026-10-29'].exercises[0].sets[0]._id};
   }finally{ExLog.plan=plan;ExLog.data=data;}
  });
  assert(rdlCompatibility.name.includes('루마니안'));assert.equal(rdlCompatibility.sets,2);assert.equal(rdlCompatibility.min,8);assert(rdlCompatibility.kept);assert.equal(rdlCompatibility.id,'rdl-original');

  // Existing user choices and recorded two-set day plans remain intact across the new defaults.
  const preservation=await p.evaluate(async()=>{
   const name=id=>GymInventory.available.find(e=>e.id===id).name;
   const old=name('db-lateral'),next=name('standing-lateral-raise-machine'),custom=name('cable-rear');
   ExLog.plan={'Push A':{swap:{[old]:custom},config:{[old]:{sets:4,min:10,max:16}}},'Push B':{rm:[name('decline-chest-fly')]}};
   const original=JSON.stringify(ExLog.plan),mapped=AppFeatures.templateRoutine('Push A').find(r=>r.original===next);
   const removed=!AppFeatures.templateRoutine('Push B').some(r=>r.name===name('pec-deck-fly'));
   ExLog.plan['Push A'].swap[next]=old;ExLog.plan['Push A'].config[next]={sets:5,min:8,max:12};
   const explicit=AppFeatures.templateRoutine('Push A').find(r=>r.original===next);
   ExLog.plan=JSON.parse(original);
   const frozen={...mapped,original:old,name:old,sets:2,baseSets:3},date='2026-10-29';
   ExLog.data={[date]:{day:'Push A',exercises:[{name:old,sets:[{_id:'original-set',weight:10,reps:15}]}],routineSnapshots:{'Push A':{day:'Push A',capturedAt:'2026-10-29T10:00:00Z',source:'recorded',rows:[frozen]}}}};
   const before=JSON.stringify(ExLog.data),snapshot=AppFeatures.routine('Push A',date);
   ExLog.refresh();await PlanApp.renderTrends();ExLog.markDirty(date);await ExLog.save();const backup=await Backup._collect();
   return {mapped,removed,explicit,frozen,snapshot,planUnchanged:original===JSON.stringify(ExLog.plan),recordsUnchanged:before===JSON.stringify(ExLog.data),stored:JSON.parse(backup['wl_v2:2026-10'])[date],oldSettings:[backup.deload_v1,backup.block_v1]};
  });
  assert.equal(preservation.mapped.sets,4);assert.equal(preservation.mapped.min,10);assert(preservation.removed);
  assert.equal(preservation.explicit.sets,5);assert(preservation.explicit.name.includes('덤벨'));
  assert.deepEqual(preservation.snapshot,[preservation.frozen]);assert(preservation.planUnchanged&&preservation.recordsUnchanged);
  assert.equal(preservation.stored.exercises[0].sets[0]._id,'original-set');assert(preservation.oldSettings.every(Boolean));

  const editing=await p.evaluate(async()=>{
   const name=id=>GymInventory.available.find(e=>e.id===id).name,old=name('db-lateral'),next=name('standing-lateral-raise-machine');
   ExLog.date='2026-10-29';
   ExLog.plan['Push A'].swap[next]=next;
   WorkoutTools.swap={date:ExLog.date,day:'Push A',old,name:name('cable-rear'),original:old};await WorkoutTools.applySwap('permanent');
   const oldSlotSwap=AppFeatures.templateRoutine('Push A').find(r=>r.original===next).name===name('cable-rear');
   InterfaceTools.change={action:'remove',date:ExLog.date,day:'Push A',name:old,original:old};await InterfaceTools.applyChange(true);
   const oldSlotRemoved=!AppFeatures.templateRoutine('Push A').some(r=>r.original===next);
   ExLog.plan={'Push A':{add:[old]}};ExLog.data={};ExLog.date='2026-10-30';WorkoutTools.capture('Push A');
   InterfaceTools.change={action:'remove',date:ExLog.date,day:'Push A',name:old,original:old};await InterfaceTools.applyChange(true);
   const keptNew=AppFeatures.templateRoutine('Push A').some(r=>r.name===next),removedExtra=!ExLog.plan['Push A'].add.includes(old);
   ExLog.plan={'Push A':{rm:[old,next]}};ExLog.data={};
   InterfaceTools.change={action:'add',date:ExLog.date,day:'Push A',name:next};await InterfaceTools.applyChange(true);
   return {oldSlotSwap,oldSlotRemoved,keptNew,removedExtra,restored:AppFeatures.templateRoutine('Push A').some(r=>r.name===next)};
  });
  assert.deepEqual(editing,{oldSlotSwap:true,oldSlotRemoved:true,keptNew:true,removedExtra:true,restored:true});

  const sequence=await p.evaluate(()=>{
   const name=GymInventory.available.find(e=>e.id==='hammer-incline').name,session=(day,sets=[])=>({day,exercises:sets.length?[{name,sets}]:[]});
   ExLog.plan={};ExLog.data={'2026-10-26':session('Push A',[{weight:20,reps:10}]),'2026-10-27':{...session('REST'),cardio:[{type:'걷기',min:30}]},'2026-10-28':session('Pull A',[{weight:10,reps:10,warmup:true}])};
   const next=ExLog.dayType('2026-10-30'),gap=ExLog.dayType('2026-11-04');
   ExLog.data={...ExLog.data,'2026-10-30':session('Legs B')};const manual=ExLog.dayType('2026-10-30');
   const updated={...ExLog.data,'2026-10-29':session('Pull A',[{weight:20,reps:10}])};delete updated['2026-10-30'];ExLog.data=updated;const afterPull=ExLog.dayType('2026-10-30');
   // Only saved plans count toward weekly plan totals; warmups and unsaved-day work stay distinct.
   const row={...AppFeatures.templateRoutine('Push A')[0],sets:3};
   ExLog.data={'2026-10-26':session('Push A',[{weight:20,reps:10}]),'2026-10-29':{...session('Push A',[{weight:10,reps:10,warmup:true},{weight:20,reps:10},{weight:20,reps:10}]),routineSnapshots:{'Push A':{day:'Push A',capturedAt:'2026-10-29T10:00:00Z',source:'recorded',rows:[row]}}}};
   ExLog.date='2026-10-30';ExLog.refresh();
   return {next,gap,manual,afterPull,weekly:AppFeatures.weekly(),suggestion:ExLog.suggestTarget(name).html,report:document.getElementById('weekly-report').textContent};
  });
  assert.deepEqual([sequence.next,sequence.gap,sequence.manual,sequence.afterPull],['Pull A','Pull A','Legs B','Legs A']);
  assert.equal(sequence.weekly.sessions,1);assert.equal(sequence.weekly.total,3);assert.equal(sequence.weekly.matched,2);assert.equal(sequence.weekly.unplannedSets,1);assert.equal(sequence.weekly.unknown,1);
  assert(!/디로드|55%|최대 2세트/.test(sequence.suggestion));
  assert(sequence.report.includes('60–75분/주'));assert(!sequence.report.includes('/150분'));

  // A non-Monday date is valid for a sequential plan; legacy bounds survive only as backup data.
  await p.locator('.lbl-b').click();await p.locator('#training-config-form [name=start]').fill('2026-10-20');
  await p.locator('#training-config-form button').click();await p.waitForFunction(()=>window.ReferenceHistory?.ready&&TRAINING_PLAN.start==='2026-10-20');
  const restored=await p.evaluate(async()=>{const values=await Backup._collect();SafeBackup.validate(JSON.stringify({app:'fit-tracker',version:2,data:values}));return JSON.parse(values.training_config_v1);});
  assert.deepEqual(restored,{...seed.training_config_v1,start:'2026-10-20'});
  for(const width of [320,390,768]){
   await p.setViewportSize({width,height:844});
   for(const tab of ['.lbl-w','.lbl-b']){await p.locator(tab).click();await p.clock.runFor(100);const overflow=await p.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1&&getComputedStyle(e).position!=='fixed').map(e=>({tag:e.tagName,cls:e.className,right:e.getBoundingClientRect().right})));assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,JSON.stringify({width,tab,overflow}));}
  }
  await p.locator('.lbl-w').click();
  await p.evaluate(()=>{ExLog.date='2026-12-03';ExLog.syncPanel('Pull B');ExLog.refresh();});
  await p.locator('#routine-overview > summary').click();
  assert(await p.locator('#home-core-routine').isVisible());
  assert.match(await p.locator('#home-core-routine').innerText(),/무릎 꿇고 AB 휠 롤아웃 · 10회씩 4세트 · 주 4일 정도/);
  assert.match(await p.locator('#routine-cycle-total').innerText(),/63본세트/);
  const switched=await p.evaluate(async()=>{
   const name=id=>GymInventory.available.find(e=>e.id===id).name;
   const card=[...document.querySelectorAll('.day-panel .ex-wrap')].find(w=>ExLog.panelDayOf(w.closest('.day-panel'))==='Pull B'&&w.dataset.cname===name('cybex-arm-curl'));
   ExLog.toggleSwap(card.querySelector('.ex-swap-btn'));
   const cable=[...card.querySelectorAll('.ex-swap-row')].find(r=>r.textContent.includes(GymInventory.find(name('cable-curl')).displayName));
   cable.querySelector('.ex-swap-pick').click();
   document.querySelector('#swap-scope [data-scope="today"]').click();
   const id=date=>GymInventory.find(AppFeatures.routine('Pull B',date).at(-1).name).id;
   return [id('2026-12-03'),id('2026-12-04')];
  });
  assert.deepEqual(switched,['cable-curl','cybex-arm-curl']);
  await p.setViewportSize({width:320,height:720});
  await p.evaluate(()=>{ExLog.goDate('2026-12-24');ExLog.switchDay('Legs B');});
  assert.match(await p.locator('#routine-cycle-total').textContent(),/65본세트/);
  assert.match(await p.locator('#log-progress .lp-region').innerText(),/내전근/);
  assert.equal(await p.locator('#log-progress .lp-bar').getAttribute('aria-valuemax'),'12');
  assert.match(await p.locator('.af-current .ex-nm').textContent(),/힙 쓰러스트/);
  await p.locator('#focus-exercise').selectOption('4');
  assert.match(await p.locator('.af-current .ex-nm').textContent(),/FORWARD 이너·아웃타이 · 내전/);
  assert.match(await p.locator('.af-current .tag.t-s').innerText(),/2×12–20/);
  assert.match(await p.locator('.af-current .form-guide[open] .form-practice').innerText(),/허벅지/);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await p.locator('.af-current .ex-log-add-btn').click();
  await p.locator('.af-current .wl-kg-input').fill('15');await p.locator('.af-current .wl-rp-input').fill('12');
  await p.locator('.af-current .wl-confirm-btn').click();
  assert.equal(await p.locator('#log-progress .lp-bar').getAttribute('aria-valuenow'),'1');
  assert.equal(await p.evaluate(()=>ExLog.session().routineSnapshots['Legs B'].rows.length),5);
  await p.evaluate(()=>{ExLog.goDate('2026-12-23');ExLog.syncPanel('Legs B');ExLog.refresh();});
  assert.equal(await p.locator('#log-progress .lp-bar').getAttribute('aria-valuemax'),'10');
  assert.equal(await p.locator('#focus-exercise option').count(),4);
  assert.match(await p.locator('#routine-cycle-total').textContent(),/63본세트/);
  assert.deepEqual(errors,[]);
  console.log('PASS: original goals, weight reference only, uncapped working sets, inert legacy deload, preserved records/slot overrides/snapshots, sequential PPL, snapshot-only weekly totals, date preferences and mobile layout');
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
