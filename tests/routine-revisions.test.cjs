// Exercise the production template/snapshot code without needing a browser.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {test}=require('node:test');
const root=path.resolve(__dirname,'..');
const plain=value=>JSON.parse(JSON.stringify(value));
function fixture(){
 const context={localStorage:{getItem:()=>null},storage:{set:async()=>{throw Error('Unexpected storage write');}},Backup:{KEYS:[]},LibApp:{render(){},_build(){}},ExLog:{date:'2026-11-17',plan:{},activeData:{},savePlan(){}}};
 context.window=context;vm.createContext(context);
 for(const file of ['exercise-library.js','gym-inventory.js','training-plan.js'])vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),context,{filename:file});
 context.ExLog.libByName=name=>context.GymInventory.find(name);
 context.RecordModel={activeDate:date=>date>=context.TRAINING_PLAN.equipmentDate,activeName:name=>!!context.GymInventory.find(name)};
 vm.runInContext(fs.readFileSync(path.join(root,'app-enhancements.js'),'utf8'),context,{filename:'app-enhancements.js'});
 const name=id=>context.GymInventory.available.find(e=>e.id===id).name;
 const rows=(day,date)=>context.AppFeatures.templateRoutine(day,date);
 return {...context,name,rows};
}
test('historical templates remain stable between revision dates',()=>{
 const c=fixture(),all=date=>plain(c.TRAINING_PLAN.cycle.map(day=>c.rows(day,date).map(r=>[r.name,r.sets,r.min,r.max])));
 assert.deepEqual(all('2026-10-19'),all('2026-11-01'));
 assert.deepEqual(all('2026-11-02'),all('2026-11-16'));
 assert.deepEqual(all('2026-11-17'),all('2026-12-02'));
 assert.deepEqual(all('2026-12-03'),all('2026-12-15'));
 assert.deepEqual(all('2026-12-16'),all('2026-12-23'));
 assert.deepEqual(all('2026-12-24'),all('2026-12-31'));
 assert.deepEqual(all('2027-01-01'),all('2027-01-08'));
 assert.deepEqual(all('2026-10-17'),[[],[],[],[],[],[]]);
 assert.equal(c.rows('Push B','2026-11-01').at(-1).name,c.name('cable-overhead'));
 assert.equal(c.rows('Push B','2026-11-16').at(-1).name,c.name('paramount-triceps'));
 assert.equal(c.rows('Push B','2026-11-17').at(-1).name,c.name('cable-overhead'));
 assert(c.rows('Legs B','2026-11-16').some(r=>r.name===c.name('forward-leg-extension')));
});
test('December rep review applies to every exercise and leaves order, sets and saved sessions intact',()=>{
 const c=fixture(),prior='2026-12-15',now='2026-12-16';
 const expected={
  'Push A':['8–12','12–20','8–12','10–15'],
  'Pull A':['8–12','8–12','12–20','10–15'],
  'Legs A':['8–12','10–15','10–15','12–20'],
  'Push B':['8–12','12–20','8–12','10–15','10–15'],
  'Pull B':['8–12','12–20','10–15','10–15'],
  'Legs B':['10–15','10–15','10–15','10–15']
 };
 let total=0;
 for(const day of c.TRAINING_PLAN.cycle){
  const before=c.rows(day,prior),after=c.rows(day,now);
  assert.deepEqual(plain(before.map(r=>[r.name,r.sets])),plain(after.map(r=>[r.name,r.sets])));
  assert.deepEqual(plain(after.map(r=>r.min+'–'+r.max)),expected[day]);
  for(const r of after){
   const p=c.TRAINING_PLAN.prescription(r.name,day,now);
   assert.deepEqual([p.sets,p.min,p.max],[r.sets,r.min,r.max]);total+=r.sets;
  }
  c.ExLog.plan[day]={config:Object.fromEntries(before.map(r=>[r.name,{sets:r.sets,min:r.min,max:r.max}]))};
  assert.deepEqual(plain(c.rows(day,now)),plain(after),'unchanged editor rows must migrate');
  c.ExLog.activeData[now]={day,exercises:[],routineSnapshots:{[day]:{rows:plain(before)}}};
  assert.deepEqual(plain(c.AppFeatures.routine(day,now)),plain(before));
 }
 assert.equal(total,63);
 for(const e of c.GymInventory.available){
  const r=c.TRAINING_PLAN.repsFor(e.name,now);
  assert(r.min>0&&r.max>=r.min&&e.sets.endsWith('×'+r.min+'–'+r.max),e.id);
 }
 const lateral=c.name('standing-lateral-raise-machine'),curl=c.name('cybex-arm-curl');
 c.ExLog.plan['Push A'].config[lateral]={sets:2,min:15,max:20,repEdited:true};
 assert.equal(c.rows('Push A',now)[1].min,15,'a new choice of the former range must stick');
 c.ExLog.plan['Push A'].config[lateral]={sets:2,min:15,max:20};
 const tuned=c.rows('Push A',now)[1];assert.deepEqual([tuned.sets,tuned.min,tuned.max],[2,12,20]);
 assert.equal(c.rows('Push A',prior)[1].min,15,'migration does not reinterpret earlier dates');
 c.ExLog.activeData[now]={day:'Push A',exercises:[],routineSnapshots:{'Push A':{rows:[{...tuned,min:15}]}}};
 assert.equal(c.AppFeatures.routine('Push A',now)[0].min,15,'a started workout keeps its narrower range');
 c.ExLog.plan['Pull B'].config[curl]={sets:4,min:9,max:14};
 const custom=c.rows('Pull B',now).at(-1);assert.deepEqual([custom.sets,custom.min,custom.max],[4,9,14]);
 const tri=c.name('cable-overhead');
 c.ExLog.plan['Push B'].swap={[tri]:c.name('paramount-triceps')};
 c.ExLog.plan['Push B'].config[tri]={sets:2,min:12,max:15};
 assert.equal(c.rows('Push B',now).at(-1).min,10);
 delete c.ExLog.plan['Push B'].config[tri];
 assert.equal(c.rows('Push B',prior).at(-1).min,10);
});
test('November balance revision has 64 sets with hinge before knee flexion',()=>{
 const c=fixture();
 assert.deepEqual(plain(c.TRAINING_PLAN.cycle.map(d=>c.rows(d).reduce((n,r)=>n+r.sets,0))),[10,11,11,11,10,11]);
 assert.deepEqual(plain(c.rows('Legs B').map(r=>[c.GymInventory.find(r.name).id,r.sets,r.min,r.max])),[
  ['cybex-45-legpress',3,10,15],['booty-loaded-back-extension',2,10,15],['lexco-masterpro-curl',3,10,15],['booty-hip-thrust',2,10,15],['cable-crunch',1,10,15]
 ]);
 for(const day of ['Push A','Pull A','Legs A','Pull B'])assert.deepEqual(plain(c.rows(day,'2026-11-16')),plain(c.rows(day,'2026-11-17')));
 assert.equal(c.TRAINING_PLAN.goals,undefined);
 assert.equal(c.TRAINING_PLAN.end,'2026-12-31');
 assert.deepEqual(plain(c.TRAINING_PLAN.cardio),{sessions:2,min:15,max:20});
});
test('December uses the Cybex curl and omits the home core exercise from gym volume',()=>{
 const c=fixture(),before='2026-12-02',after='2026-12-03';
 const ids=(day,date)=>plain(c.rows(day,date).map(r=>c.GymInventory.find(r.name).id));
 assert.deepEqual(ids('Pull B',before),['hammer-iso-high-row','gym80-pullover','cable-rear','cybex-arm-curl']);
 assert.deepEqual(ids('Pull B',after),['hammer-iso-high-row','cable-rear','gym80-pullover','cybex-arm-curl']);
 assert.deepEqual(ids('Legs B',after),['cybex-45-legpress','booty-hip-thrust','booty-loaded-back-extension','lexco-masterpro-curl']);
 assert.deepEqual(ids('Push A',after),ids('Push A',before));
 assert.equal(ids('Push B',after)[1],'standing-lateral-raise-machine');
 assert.deepEqual(plain(c.TRAINING_PLAN.cycle.map(d=>c.rows(d,after).reduce((n,r)=>n+r.sets,0))),[10,11,11,11,10,10]);
 const previousTargets=plain(c.TRAINING_PLAN.targets(before));
 assert.equal(previousTargets['코어'],1);delete previousTargets['코어'];
 assert.deepEqual(plain(c.TRAINING_PLAN.targets(after)),previousTargets);
 const dose=(day,id,date)=>plain(c.TRAINING_PLAN.defaultsFor(day,date)[c.name(id)]);
 assert(!Object.hasOwn(c.TRAINING_PLAN.defaultsFor('Push A',after),c.name('cable-crunch')));
 assert.deepEqual(dose('Pull B','cybex-arm-curl',after),dose('Pull B','cybex-arm-curl',before));
 assert.deepEqual(dose('Push B','standing-lateral-raise-machine',after),dose('Push B','db-lateral',before));
 for(const day of c.TRAINING_PLAN.cycle){
  const rows=c.rows(day,after);
  assert.deepEqual(plain(c.TRAINING_PLAN.exercisesFor(day,after)),plain(rows.map(r=>r.name)));
  if(['Legs A','Pull A'].includes(day))assert.deepEqual(plain(rows),plain(c.rows(day,before)));
 }
 const fly=c.name('cable-rear'),extra=c.name('pec-deck-fly');
 c.ExLog.plan={'Pull B':{config:{[fly]:{sets:2,min:15,max:18}}},'Push A':{add:[extra]}};
 const second=c.rows('Pull B',after)[1];
 assert.deepEqual([second.name,second.sets,second.min,second.max],[fly,2,15,18]);
 assert.equal(c.rows('Push A',after).at(-1).name,extra);
 assert.equal(ids('Push A',after)[1],'standing-lateral-raise-machine');
});
test('December 24 adds two independent adductor sets and keeps each upper body dose',()=>{
 const c=fixture(),p=c.TRAINING_PLAN,before='2026-12-23',after='2026-12-24';
 const describe=day=>plain(c.rows(day,after).map(r=>[c.GymInventory.find(r.name).id,r.sets,r.min,r.max]));
 assert.deepEqual(describe('Legs B'),[
  ['booty-hip-thrust',2,10,15],['cybex-45-legpress',3,10,15],['booty-loaded-back-extension',2,10,15],
  ['lexco-masterpro-curl',3,10,15],['forward-combo-adduction',2,12,20]
 ]);
 assert.deepEqual(describe('Pull A').at(-1),['cybex-arm-curl',2,10,15]);
 assert.deepEqual(describe('Push B')[2],['technogym-pure-chest-press',2,8,12]);
 assert.deepEqual(plain(p.cycle.map(day=>c.rows(day,after).reduce((n,r)=>n+r.sets,0))),[10,11,11,11,10,12]);
 assert.deepEqual(plain(p.targets(after)),{...plain(p.targets(before)),'내전근':2});
 for(const day of p.cycle){
  const old=c.rows(day,before),next=c.rows(day,after);
  if(day==='Legs A')assert.deepEqual(plain(old),plain(next));
  if(day!=='Legs B')assert.deepEqual(plain(old.map(r=>[r.sets,r.min,r.max])),plain(next.map(r=>[r.sets,r.min,r.max])));
  assert.deepEqual(plain(p.exercisesFor(day,after)),plain(next.map(r=>r.name)));
  assert.deepEqual(plain(p.exercisesFor(day,undefined,{})),plain(p.exercises[day]));
  for(const row of next){
   const {sets,min,max}=p.prescription(row.name,day,after);
   assert.deepEqual([sets,min,max],[row.sets,row.min,row.max]);
  }
  c.ExLog.plan[day]={config:Object.fromEntries(old.map(r=>[r.name,{sets:r.sets,min:r.min,max:r.max}]))};
  assert.deepEqual(plain(c.rows(day,after)),plain(next),'unchanged editor defaults follow the new template');
  c.ExLog.activeData[after]={day,exercises:[],routineSnapshots:{[day]:{rows:plain(old)}}};
  assert.deepEqual(plain(c.AppFeatures.routine(day,after)),plain(old),'started sessions stay on the saved version');
 }
});
test('December equipment changes preserve explicit settings, removals and separate core work',()=>{
 const c=fixture(),date='2026-12-24';
 for(const [day,from,to,other] of [['Pull A','db-curl','cybex-arm-curl','cable-curl'],['Push B','hammer-horizontal','technogym-pure-chest-press','seated-dip-press']]){
  const old=c.name(from),current=c.name(to),alt=c.name(other);
  const find=()=>c.rows(day,date).find(r=>r.original===current);
  assert.equal(c.TRAINING_PLAN.currentSlot(day,old),current);
  c.ExLog.plan={[day]:{swap:{[old]:alt}}};assert.equal(find().name,alt);
  c.ExLog.plan[day]={config:{[old]:{sets:3,min:9,max:13,repEdited:true}}};
  assert.deepEqual([find().name,find().sets,find().min,find().max],[old,3,9,13]);
  c.ExLog.plan[day]={rm:[old]};assert(!find());
  c.ExLog.plan[day]={add:[old]};assert.equal(find().name,current);assert.equal(c.rows(day,date).at(-1).name,old);
 }
 const inner=c.name('forward-combo-adduction'),alt=c.name('combo-a-adduction'),core=c.name('cable-crunch');
 const names=()=>plain(c.rows('Legs B',date).map(r=>r.name));
 c.ExLog.plan={'Legs B':{add:[inner],config:{[inner]:{sets:1,min:15,max:20,repEdited:true}}}};
 assert.equal(names().filter(n=>n===inner).length,1);
 assert.equal(c.rows('Legs B',date).at(-1).sets,1);
 c.ExLog.plan['Legs B']={add:[alt]};assert(!names().includes(inner));assert(names().includes(alt));
 c.ExLog.plan['Legs B']={rm:[inner]};assert(!names().includes(inner));
 c.ExLog.plan['Legs B']={config:{[core]:{sets:2,min:10,max:15}}};
 assert.deepEqual(names().slice(-2),[inner,core]);
 assert.equal(c.rows('Legs B',date).at(-1).sets,2);
});
test('leg-day crunch choices stay on the chosen day, distinct from an untouched editor save',()=>{
 const c=fixture(),date='2026-12-03',core=c.name('cable-crunch'),press=c.name('cable-pallof');
 const matching=day=>c.rows(day,date).filter(r=>r.original===core);
 c.ExLog.plan={'Legs B':{config:{[core]:{sets:1,min:10,max:15}}}};
 assert.equal(matching('Push A').length,0);assert.equal(matching('Legs B').length,0);
 c.ExLog.plan['Push A']={config:{[core]:{sets:1,min:10,max:15}}};
 assert.equal(matching('Push A').length,0);
 c.ExLog.plan['Push A'].config[core].sets=3;
 assert.equal(matching('Push A')[0].sets,3);delete c.ExLog.plan['Push A'];
 c.ExLog.plan['Legs B'].config[core]={sets:3,min:12,max:16};
 assert.equal(matching('Push A').length,0);
 assert.deepEqual(plain(matching('Legs B').map(r=>[r.name,r.sets,r.min,r.max])),[[core,3,12,16]]);
 c.ExLog.plan['Legs B']={swap:{[core]:press}};
 assert.equal(matching('Push A').length,0);assert.equal(matching('Legs B')[0].name,press);
 c.ExLog.plan['Legs B']={rm:[core]};
 assert.equal(matching('Push A').length+matching('Legs B').length,0);
 c.ExLog.plan['Push A']={add:[core]};
 assert.equal(matching('Push A').length,1);
 c.ExLog.plan['Push A'].config={[core]:{sets:2,min:12,max:16}};
 assert.equal(matching('Push A').length,1);assert.equal(matching('Push A')[0].sets,2);
 c.ExLog.plan={'Push A':{add:[core]},'Legs B':{add:[core],config:{[core]:{sets:3,min:8,max:12}}}};
 assert.equal(matching('Push A').length,1);assert.equal(matching('Legs B').length,1);
});
test('machine replacements honor recent and older settings and distinguish added exercises',()=>{
 const c=fixture(),date='2026-12-03',current=c.name('cybex-arm-curl'),machine=c.name('cable-curl'),hammer=c.name('db-hammer'),alt=c.name('db-curl');
 const find=()=>c.rows('Pull B',date).find(r=>r.original===current);
 for(const old of [machine,hammer]){
  assert.equal(c.TRAINING_PLAN.currentSlot('Pull B',old),c.name('db-curl'));
  c.ExLog.plan={'Pull B':{config:{[old]:{sets:2,min:10,max:15}}}};
  assert.equal(find().name,current);
  c.ExLog.plan['Pull B'].config[old]={sets:3,min:8,max:12};
  assert.deepEqual([find().name,find().sets,find().max],[old,3,12]);
  c.ExLog.plan['Pull B'].swap={[old]:alt};
  assert.equal(find().name,alt);
  c.ExLog.plan['Pull B'].rm=[old];assert.equal(find(),undefined);
 }
 c.ExLog.plan={'Pull B':{swap:{[hammer]:alt,[machine]:machine,[current]:current}}};
 assert.equal(find().name,current);
 c.ExLog.plan={'Pull B':{add:[machine],config:{[machine]:{sets:3,min:8,max:12}}}};
 assert.equal(find().name,current);assert.equal(c.rows('Pull B',date).at(-1).name,machine);
});
test('a saved December workout still opens with its original same-day machine and core position',()=>{
 const c=fixture(),date='2026-12-03',day='Legs B',old=plain(c.rows(day,'2026-12-02'));
 const get=id=>old.find(r=>r.original===c.name(id));
 const rows=['cybex-45-legpress','booty-hip-thrust','booty-loaded-back-extension','lexco-masterpro-curl','cable-crunch'].map((id,index)=>({...get(id),index}));
 c.ExLog.activeData[date]={day,exercises:[{name:c.name('cable-crunch'),sets:[{setId:'dec-session',reps:11}]}],routineSnapshots:{[day]:{rows}}};
 const original=JSON.stringify(c.ExLog.activeData);
 assert.deepEqual(plain(c.AppFeatures.routine(day,date)),rows);
 assert(!c.rows(day,date).some(r=>r.name===c.name('cable-crunch')));
 assert.equal(JSON.stringify(c.ExLog.activeData),original);
});
test('simply saving old defaults does not give a new hinge three leg-extension sets',()=>{
 const c=fixture(),old=c.name('forward-leg-extension'),next=c.name('booty-loaded-back-extension');
 c.ExLog.plan={'Legs B':{config:{[old]:{sets:3,min:10,max:15}}}};
 const row=c.rows('Legs B').find(r=>r.original===next);
 assert.deepEqual([row.name,row.sets,row.min,row.max],[next,2,10,15]);
 assert.equal(c.rows('Legs B','2026-11-16').find(r=>r.name===old).sets,3);
});
test('genuinely customised old dose stays with its exercise; explicit new dose wins',()=>{
 const c=fixture(),old=c.name('forward-leg-extension'),next=c.name('booty-loaded-back-extension');
 c.ExLog.plan={'Legs B':{config:{[old]:{sets:4,min:8,max:12}}}};
 let row=c.rows('Legs B').find(r=>r.original===next);
 assert.deepEqual([row.name,row.sets,row.min,row.max],[old,4,8,12]);
 c.ExLog.plan['Legs B'].config[next]={sets:2,min:12,max:18};
 row=c.rows('Legs B').find(r=>r.original===next);
 assert.deepEqual([row.name,row.sets,row.min,row.max],[next,2,12,18]);
});
test('explicit swaps, including opting into the new hinge, retain intended prescriptions',()=>{
 const c=fixture(),old=c.name('forward-leg-extension'),next=c.name('booty-loaded-back-extension'),custom=c.name('barbell-rdl');
 c.ExLog.plan={'Legs B':{swap:{[old]:custom},config:{[old]:{sets:2,min:8,max:12}}}};
 let row=c.rows('Legs B').find(r=>r.original===next);
 assert.deepEqual([row.name,row.sets,row.min,row.max],[custom,2,8,12]);
 c.ExLog.plan['Legs B']={swap:{[old]:next},config:{[old]:{sets:3,min:10,max:15}}};
 row=c.rows('Legs B').find(r=>r.original===next);assert.equal(row.sets,2);
 c.ExLog.plan['Legs B'].config[old]={sets:4,min:12,max:15};
 row=c.rows('Legs B').find(r=>r.original===next);assert.equal(row.sets,4);
});
test('removed previous or current slots do not reappear after a revision',()=>{
 const c=fixture(),old=c.name('forward-leg-extension'),next=c.name('booty-loaded-back-extension');
 for(const removed of [old,next]){
  c.ExLog.plan={'Legs B':{rm:[removed]}};
  assert(!c.rows('Legs B').some(r=>r.original===next));
 }
});
test('explicit machine alternatives survive the overhead-machine-overhead cycle',()=>{
 const c=fixture(),old=c.name('paramount-triceps'),next=c.name('cable-overhead'),custom=c.name('cybex-triceps-arm-extension');
 for(const source of [old,next]){
  c.ExLog.plan={'Push B':{swap:{[source]:custom},config:{[source]:{sets:3,min:12,max:18}}}};
  const row=c.rows('Push B').at(-1);
  assert.deepEqual([row.name,row.sets,row.min,row.max],[custom,3,12,18]);
 }
 c.ExLog.plan={'Push B':{swap:{[next]:old}}};
 assert.equal(c.rows('Push B').at(-1).name,old);
 c.ExLog.plan={'Push B':{swap:{[old]:custom,[next]:next}}};
 assert.equal(c.rows('Push B').at(-1).name,next);
 assert.equal(c.TRAINING_PLAN.currentSlot('Push B',next),c.name('cable-pushdown'));
 assert.equal(c.TRAINING_PLAN.currentSlot('Push B',old),c.name('cable-pushdown'));
});
test('existing November 2 migrations remain valid after the new revision',()=>{
 const c=fixture(),old=c.name('cable-crunch'),next=c.name('combo-a-abduction');
 c.ExLog.plan={'Legs A':{config:{[old]:{sets:1,min:10,max:15}}}};
 for(const date of ['2026-11-02','2026-11-17']){
  const row=c.rows('Legs A',date).at(-1);assert.deepEqual([row.name,row.sets,row.min,row.max],[next,2,15,20]);
 }
 c.ExLog.plan['Legs A'].config[old].sets=3;
 const row=c.rows('Legs A').at(-1);assert.equal(row.name,old);assert.equal(row.sets,3);
});
test('saved snapshots and original records remain unchanged, including future saved plans',()=>{
 const c=fixture(),saved=plain(c.rows('Legs B','2026-11-16'));
 for(const date of ['2026-11-16','2026-11-17','2026-11-20','2026-12-03','2026-12-04']){
  c.ExLog.activeData[date]={day:'Legs B',exercises:[{name:c.name('forward-leg-extension'),sets:[{setId:'stable-id',weight:50,reps:12}]}],routineSnapshots:{'Legs B':{day:'Legs B',source:'recorded',capturedAt:'2026-11-16T12:00:00Z',rows:plain(saved)}}};
 }
 const before=JSON.stringify({data:c.ExLog.activeData,plan:c.ExLog.plan});
 for(const date of Object.keys(c.ExLog.activeData)){
  assert.deepEqual(plain(c.AppFeatures.routine('Legs B',date)),saved);
  const copy=c.AppFeatures.routine('Legs B',date);copy[0].sets=99;
 }
 c.rows('Push B');c.rows('Legs B');c.TRAINING_PLAN.preparation('Legs B');
 assert.equal(JSON.stringify({data:c.ExLog.activeData,plan:c.ExLog.plan}),before);
});

test('volume checks gate 65 → 67 → 70 independently of calendar year and existing sessions',()=>{
 const c=fixture(),p=c.TRAINING_PLAN;
 const totals=date=>plain(p.cycle.map(day=>c.rows(day,date).reduce((s,r)=>s+r.sets,0)));
 const sum=date=>Object.values(p.targets(date)).reduce((a,b)=>a+b,0);
 const shoulders={date:'2027-01-07',level:1},legs={date:'2027-01-21',level:2};
 assert.equal(p.volumeState('2027-01-06').due,false);
 assert.equal(p.volumeState('2027-01-07').due,true);
 assert.equal(sum('2027-02-01'),65,'no automatic increase without recovery');
 const before=totals('2026-12-24');
 const frozen=plain(c.rows('Legs B',legs.date));
 c.ExLog.activeData[legs.date]={routineSnapshots:{'Legs B':{rows:frozen}}};
 p.config.volumeHistory=[shoulders,legs];
 assert(p.validVolumeHistory(p.config.volumeHistory));
 assert.deepEqual(totals('2027-01-06'),before);
 assert.deepEqual(totals(shoulders.date),[11,11,11,12,10,12]);
 assert.deepEqual(totals(legs.date),[11,11,12,12,10,14]);
 assert.equal(sum(shoulders.date),67);assert.equal(sum(legs.date),70);
 assert.equal(p.volumeState('2027-02-01').next,null);
 assert.deepEqual(plain(c.AppFeatures.routine('Legs B',legs.date)),frozen);
 for(const day of p.cycle){
  const defaults=c.rows(day,'2026-12-24');
  c.ExLog.plan[day]={config:Object.fromEntries(defaults.map(r=>[r.name,{sets:r.sets,min:r.min,max:r.max}]))};
  for(const row of c.rows(day,legs.date)){
   const dose=p.defaultsFor(day,legs.date)[row.name],base=defaults.find(r=>p.currentSlot(day,r.original)===row.original);
   assert.deepEqual([row.sets,row.min,row.max],[dose.sets,base.min,base.max]);
   assert.equal(row.sets,p.prescription(row.name,day,legs.date).sets);
  }
 }
 const raise=c.name('standing-lateral-raise-machine'),curl=c.name('lexco-masterpro-curl');
 c.ExLog.plan['Push A'].config[raise]={sets:3,setsEdited:true};
 c.ExLog.plan['Push B'].config[raise]={sets:5,min:13,max:16,repEdited:true};
 assert.equal(c.rows('Push A',legs.date)[1].sets,3);
 assert.equal(c.rows('Push B',legs.date)[1].sets,5);
 c.ExLog.plan['Legs A'].swap={[curl]:c.name('cybex-prone-curl')};
 assert.equal(c.rows('Legs A',legs.date)[1].sets,4);
 c.ExLog.plan['Legs A'].swap[curl]=c.name('booty-standing-abductor');
 assert.equal(c.rows('Legs A',legs.date)[1].sets,3);
});
test('delayed recovery checks and stepping back retain prior dates',()=>{
 const p=fixture().TRAINING_PLAN;
 const entries=[{date:'2027-01-07',level:0},{date:'2027-01-14',level:1},{date:'2027-01-28',level:2},{date:'2027-01-30',level:1}];
 assert(p.validVolumeHistory(entries));
 assert.equal(p.volumeState('2027-01-12',entries).next,'2027-01-14');
 assert.equal(p.volumeState('2027-01-21',entries).next,'2027-01-28');
 assert.equal(p.volumeState('2027-01-29',entries).total,70);
 assert.equal(p.volumeState('2027-01-31',entries).total,67);
 for(const bad of [null,'',{},[null],[{date:'2027-01-06',level:1}],[entries[2]],[entries[0],entries[0]],
  [{date:'2027-02-30',level:1}],[entries[0],{date:'2027-01-08',level:1}]]){
  assert.equal(p.validVolumeHistory(bad),false);
 }
});
test('busy station suggestions use distinct catalog entries, movement and free slots',()=>{
 const c=fixture(),g=c.GymInventory;
 const ids=id=>plain(g.alternatives(c.name(id),new Set(),true).map(e=>e.id));
 assert.deepEqual(ids('lexco-masterpro-curl'),['cybex-prone-curl','forward-lying-curl']);
 assert.deepEqual(ids('arsenal-multi-row'),['cybex-eagle-nx-row','hammer-middle-row','hammer-selector-row']);
 assert.deepEqual(ids('booty-hip-thrust'),['smith-hip-thrust']);
 assert.deepEqual(ids('forward-combo-adduction'),['combo-a-adduction']);
 assert.deepEqual(ids('forward-leg-extension'),[]);
 assert.equal(ids('cybex-arm-curl')[0],'cable-curl');
 for(const day of c.TRAINING_PLAN.cycle){
  const plan=c.rows(day,'2026-12-24'),present=new Set(plan.map(r=>r.name));
  for(const row of plan){
   const current=g.find(row.name),alts=g.alternatives(row.name,present,true);
   assert(g.stationFit[current.id]?.length>25,'missing station comparison for '+current.id);
   if(current.id!=='forward-leg-extension')assert(alts.length>0,current.id);
   assert(alts.length<=3);
   for(const alt of alts){
    assert(!present.has(alt.name));assert.equal(alt.vol.p,current.vol.p);
    if(current.stationId)assert.notEqual(alt.stationId,current.stationId);
   }
  }
 }
});

test('A/B share only the seated curl and preserve previous choices, custom sets and records',()=>{
 const c=fixture(),p=c.TRAINING_PLAN,date='2026-12-24';
 const key=e=>e.stationId||e.source.file||(e.equipmentType==='dumbbell'?'dumbbells':e.id);
 const equipment=side=>p.cycle.filter(day=>day.endsWith(side)).flatMap(day=>c.rows(day,date).map(r=>c.GymInventory.find(r.name)));
 const a=equipment('A'),b=equipment('B');
 assert.equal(new Set([...a,...b].map(e=>e.id)).size,25);
 assert.deepEqual(plain(b.filter(e=>a.some(x=>key(x)===key(e))).map(e=>e.id)),['lexco-masterpro-curl']);
 const changed=[
  ['Push A','technogym-pure-chest-press','nautilus-vertical-chest','hammer-horizontal'],
  ['Push A','cable-pushdown','paramount-triceps','cybex-triceps-arm-extension'],
  ['Pull A','cybex-eagle-nx-row','arsenal-multi-row','hammer-middle-row'],
  ['Push B','standing-lateral-raise-machine','db-lateral','cable-lateral'],
  ['Pull B','cybex-arm-curl','db-curl','cable-curl'],
  ['Legs B','cybex-prone-curl','lexco-masterpro-curl','forward-lying-curl']
 ];
 for(const [day,oldId,newId,altId] of changed){
  c.ExLog.plan={};c.ExLog.activeData={};
  const old=c.name(oldId),name=c.name(newId),alt=c.name(altId);
  const get=()=>c.rows(day,date).find(r=>r.original===name);
  const current=get(),dose=p.replacedDose(day,name,date);
  assert.equal(current.name,name);
  assert.equal(p.currentSlot(day,old),name);
  assert.deepEqual([current.sets,current.min,current.max],[dose.sets,dose.min,dose.max]);
  c.ExLog.plan[day]={config:{[old]:{...dose}}};assert.equal(get().name,name);
  c.ExLog.plan[day]={swap:{[old]:alt}};assert.equal(get().name,alt);
  c.ExLog.plan[day]={rm:[old]};assert.equal(get(),undefined);
  c.ExLog.plan[day]={config:{[old]:{sets:5,setsEdited:true,min:11,max:18,repEdited:true}}};
  assert.deepEqual([get().name,get().sets,get().min,get().max],[old,5,11,18]);
  c.ExLog.plan={};
  const snapshot={...current,name:old,original:old};
  c.ExLog.activeData[date]={day,exercises:[{name:old,sets:[{weight:27,reps:11}]}],routineSnapshots:{[day]:{rows:[snapshot]}}};
  const before=JSON.stringify(c.ExLog.activeData);
  assert.deepEqual(plain(c.AppFeatures.routine(day,date)),[plain(snapshot)]);
  assert(c.AppFeatures.routine(day,'2026-12-25').some(r=>r.name===name));
  assert.equal(JSON.stringify(c.ExLog.activeData),before);
 }
});

test('Jan 1 uses overhead Paramount on A and cable pushdown on B without rewriting past workouts',()=>{
 const c=fixture(),p=c.TRAINING_PLAN,day='Push B',before='2026-12-31',after='2027-01-01';
 const overhead=c.name('cable-overhead'),paramount=c.name('paramount-triceps'),normal=c.name('cybex-triceps-arm-extension'),down=c.name('cable-pushdown');
 const oldRows=plain(c.rows(day,before)),next=plain(c.rows(day,after));
 assert.equal(oldRows.at(-1).name,overhead);
 assert.equal(c.rows('Push A',after).at(-1).name,paramount);
 assert.deepEqual(next,oldRows.map(r=>r.name===overhead?{...r,name:down,original:down}:r));
 assert.deepEqual(plain(p.targets(before)),plain(p.targets(after)));
 assert.equal(p.targets(after)['삼두'],4);
 for(const d of p.cycle){
  assert.deepEqual(plain(p.exercises[d]),plain(c.rows(d,after).map(r=>r.name)));
  if(d!==day)assert.deepEqual(plain(c.rows(d,before)),plain(c.rows(d,after)));
 }
 assert.deepEqual(plain(p.defaults[day][down]),{sets:2,min:10,max:15});
 assert.equal(p.prescription(overhead,day,after),null);
 assert.equal(p.prescription(down,day,before),null);
 const prep=rows=>p.preparation(day,rows).flat().join(' ');
 assert.match(prep(oldRows),/케이블 오버헤드/);assert.match(prep(next),/푸시다운/);
 assert.match(p.focusFor(day,oldRows),/오버헤드/);assert.match(p.focusFor(day,next),/푸시다운/);
 const state={exercises:[{name:overhead,sets:[{weight:12,reps:13}]}],routineSnapshots:{[day]:{rows:oldRows}}};
 const saved=JSON.stringify(state);
 c.ExLog.activeData[after]=state;
 assert.deepEqual(plain(c.AppFeatures.routine(day,after)),oldRows);
 assert.deepEqual(plain(c.AppFeatures.routine(day,'2027-01-02')),next);
 assert.equal(JSON.stringify(state),saved);
 const last=()=>c.rows(day,after).at(-1);
 c.ExLog.plan[day]={config:{[overhead]:{sets:2,min:10,max:15}}};
 assert.equal(last().name,down);
 const custom={sets:3,min:11,max:16,repEdited:true,setsEdited:true};
 c.ExLog.plan[day]={config:{[overhead]:custom}};
 assert.deepEqual([last().name,last().sets,last().min,last().max],[overhead,3,11,16]);
 for(const name of [paramount,overhead,down]){
  c.ExLog.plan[day]={swap:{[name]:normal},config:{[name]:custom}};
  assert.deepEqual([last().name,last().sets,last().min,last().max],[normal,3,11,16]);
  assert.match(prep(c.rows(day,after)),/Cybex 일반형/);
  c.ExLog.plan[day]={rm:[name]};assert(!c.rows(day,after).some(r=>r.name===down));
 }
 c.ExLog.plan[day]={swap:{[overhead]:normal,[down]:down}};
 assert.equal(last().name,down);
 c.ExLog.plan[day]={add:[overhead]};
 assert.deepEqual(plain(c.rows(day,after).slice(-2).map(r=>r.name)),[down,overhead]);
 c.ExLog.plan[day]={add:[down]};assert.equal(c.rows(day,after).filter(r=>r.name===down).length,1);
});
test('opt-in 8-week cycle applies the same work sets to cards, templates and body-part targets',()=>{
 const c=fixture(),p=c.TRAINING_PLAN,h=[{date:'2027-01-04',start:true,level:0}];
 const totals=date=>plain(p.cycle.map(day=>c.rows(day,date).reduce((n,r)=>n+r.sets,0)));
 p.config.leanHistory=h;
 assert.equal(p.leanState('2027-01-03'),null);
 assert.deepEqual(totals('2027-01-03'),[10,11,11,11,10,12]);
 assert.deepEqual(totals('2027-01-04'),[7,7,8,9,7,10]);
 assert.equal(p.leanState('2027-01-17').due,false);
 assert.equal(p.leanState('2027-01-18').due,true);
 assert.equal(p.leanState('2027-06-18').total,48);
 for(const e of [{date:'2027-01-04',level:0},{date:'2027-01-17',level:1},{date:'2027-01-18',level:2},{date:'2027-02-29',level:1},{date:'2027-01-20',level:0,start:true}])assert(!p.validLeanHistory([...h,e]));
 h.push({date:'2027-01-18',level:0});assert.equal(p.leanState('2027-01-24').next,'2027-01-25');
 h.push({date:'2027-01-25',level:1},{date:'2027-02-08',level:2});
 assert(p.validLeanHistory(h));assert.equal(p.leanState('2027-01-24').total,48);
 assert.deepEqual(totals('2027-01-25'),[9,9,9,10,8,11]);
 assert.deepEqual(totals('2027-02-08'),[10,11,11,11,10,12]);
 for(const {date} of h){
  const state=p.leanState(date);
  assert.equal(Object.values(p.targets(date)).reduce((a,b)=>a+b,0),state.total);
  for(const d of p.cycle)for(const r of c.rows(d,date)){
   assert.equal(p.defaultsFor(d,date)[r.name].sets,r.sets);
   assert.equal(p.prescription(r.name,d,date).sets,r.sets);
   assert.equal(c.AppFeatures.prescription(r.name,d,date).rir,state.rir);
  }
 }
 h.push({date:'2027-02-09',level:1});
 assert.equal(p.leanState('2027-02-09').next,'2027-02-23');
 assert.equal(p.leanState('2027-02-28').complete,false);
 assert.equal(p.leanState('2027-03-01').complete,true);
 assert(p.validLeanHistory([...h,{date:'2027-03-01',level:0,start:true}]));
 assert(!p.validLeanHistory([{date:'2027-02-01',level:1}]));
 const day='Push A',date=h[0].date,snapshot=plain(c.rows(day,date));
 c.ExLog.activeData[date]={day,routineSnapshots:{[day]:{rows:snapshot}}};
 const slot=snapshot[0].name;
 c.ExLog.plan[day]={swap:{[slot]:c.name('smith-incline')},config:{[slot]:{sets:5,setsEdited:true}}};
 assert.equal(c.rows(day,date)[0].sets,5);assert.equal(c.AppFeatures.routine(day,date)[0].sets,2);
 delete c.ExLog.plan[day].config[slot];
 assert.equal(c.rows(day,date)[0].sets,2);
});
