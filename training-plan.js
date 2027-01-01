/* 순환 루틴·반복 범위·8주 린 벌크. 기존 기록과 날짜별 계획은 변경하지 않습니다. */
(function(){
 const cycle=['Push A','Pull A','Legs A','Push B','Pull B','Legs B'];
 const equipmentDate='2026-10-18';
 const station=id=>{const e=window.GymInventory.available.find(e=>e.id===id);if(!e)throw new Error('Missing routine equipment: '+id);return e.name;};
 const stations={
  'Push A':[['hammer-incline',3,8,12],['standing-lateral-raise-machine',3,12,20],['technogym-pure-chest-press',2,8,12],['cable-pushdown',2,10,15]],
  'Pull A':[['panatta-circular-lat',3,8,12],['cybex-eagle-nx-row',3,8,12],['rear-delt-fly-machine',3,12,20],['db-curl',2,10,15]],
  'Legs A':[['cybex-hack',3,8,12],['lexco-masterpro-curl',3,10,15],['forward-leg-extension',3,10,15],['cable-crunch',1,10,15]],
  'Push B':[['nautilus-nitro-overhead-press',2,8,12],['db-lateral',3,12,20],['hammer-horizontal',2,8,12],['pec-deck-fly',2,12,15],['cable-overhead',2,10,15]],
  'Pull B':[['hammer-iso-high-row',3,8,12],['gym80-pullover',2,10,15],['cable-rear',3,12,20],['db-hammer',2,10,15]],
  'Legs B':[['cybex-45-legpress',3,10,15],['lexco-masterpro-curl',3,10,15],['booty-hip-thrust',2,10,15],['forward-leg-extension',3,10,15],['cable-crunch',1,10,15]]
 };
 const firstRevisionDate='2026-11-02',balanceDate='2026-11-17',revisionDate='2026-12-03';
 // Replacements apply only to new templates from this date. Rows are [id, sets, min, max].
 const changes={
  'Legs A':{'cable-crunch':['combo-a-abduction',2,15,20]},
  'Push B':{'cable-overhead':['paramount-triceps',2,10,15]},
  'Pull B':{'db-hammer':['cybex-arm-curl',2,10,15]}
 };
 const buildItems=revised=>Object.fromEntries(cycle.map(day=>[day,stations[day].map(row=>{
  const [id,...dose]=(revised&&changes[day]?.[row[0]])||row;
  return [station(id),...dose];
 })]));
 const balanceChanges={
  'Push B':{'paramount-triceps':['cable-overhead',2,10,15]},
  'Legs B':{'forward-leg-extension':['booty-loaded-back-extension',2,10,15]}
 };
 const equipmentChanges={
  'Push B':{'db-lateral':['standing-lateral-raise-machine',3,12,20]},
  'Pull B':{'cybex-arm-curl':['cable-curl',2,10,15]}
 };
 const priorItems=buildItems(false),novemberItems=buildItems(true);
 const applyChanges=(base,edits)=>Object.fromEntries(cycle.map(day=>[day,base[day].map(row=>{
  const replacement=Object.entries(edits[day]||{}).find(([old])=>station(old)===row[0])?.[1];
  return replacement?[station(replacement[0]),...replacement.slice(1)]:row;
 })]));
 const balancedItems=applyChanges(novemberItems,balanceChanges);
 const inOrder=(rows,ids)=>ids.map(id=>rows.find(row=>row[0]===station(id)));
 balancedItems['Legs B']=inOrder(balancedItems['Legs B'],['cybex-45-legpress','booty-loaded-back-extension','lexco-masterpro-curl','booty-hip-thrust','cable-crunch']);
 const orderedItems={...balancedItems,
  'Pull B':inOrder(balancedItems['Pull B'],['hammer-iso-high-row','cable-rear','gym80-pullover','cybex-arm-curl']),
  'Legs B':inOrder(balancedItems['Legs B'],['cybex-45-legpress','booty-hip-thrust','booty-loaded-back-extension','lexco-masterpro-curl','cable-crunch'])
 };
 const equipmentItems=applyChanges(orderedItems,equipmentChanges);
 const curlRestore={'Pull B':{'cable-curl':['cybex-arm-curl',2,10,15]}};
 const restoredItems=applyChanges(equipmentItems,curlRestore);
 const crunch=station('cable-crunch');
 const crunchRow=restoredItems['Legs B'].find(([name])=>name===crunch);
 const decemberItems={...restoredItems,'Legs B':restoredItems['Legs B'].filter(([name])=>name!==crunch)};
 const decemberWithCrunch={...restoredItems,'Push A':[...decemberItems['Push A'],crunchRow]};
 // Rep targets belong to a movement. Set count and exercise order still belong to the slot.
 const repDate='2026-12-16';
 function readRange(sets){
  const range=sets.match(/×\s*(\d+)(?:[–~-](\d+))?/);
  return {min:Number(range[1]),max:Number(range[2]||range[1])};
 }
 const repRanges=new Map(window.EXERCISE_LIBRARY.map(e=>[e.name,readRange(e.sets)]));
 // An unchanged editor row saved in 7.6.18 can contain the short-lived narrower range.
 const previousRanges=new Map(window.EXERCISE_LIBRARY.filter(e=>e.previousSets).map(e=>[e.name,readRange(e.previousSets)]));
 function wasDefaultRange(name,cfg){
  const before=previousRanges.get(name);
  return !!before&&cfg.min===before.min&&cfg.max===before.max;
 }
 function repsFor(name,date){
  return date&&date<repDate?null:repRanges.get(name);
 }
 const reviewed=plan=>Object.fromEntries(cycle.map(day=>[day,plan[day].map(([name,sets])=>{
  const {min,max}=repsFor(name);return [name,sets,min,max];
 })]));
 const repItems=reviewed(decemberItems),repItemsWithCrunch=reviewed(decemberWithCrunch);
 const reviewDate='2026-12-24';
 const machineReview={
  'Pull A':{'db-curl':['cybex-arm-curl',2,10,15]},
  'Push B':{'hammer-horizontal':['technogym-pure-chest-press',2,8,12]}
 };
 const adduction=station('forward-combo-adduction');
 // Keep adduction independent of the hip thrust and of any custom core exercise.
 function reviewRoutine(base){
  const plan=applyChanges(base,machineReview);
  const legs=plan['Legs B'];
  plan['Legs B']=[
   ...inOrder(legs,['booty-hip-thrust','cybex-45-legpress','booty-loaded-back-extension','lexco-masterpro-curl']),
   [adduction,2,12,20],...legs.filter(([name])=>name===crunch)
  ];
  return plan;
 }
 // Editor values saved before 12/16 still need their original ranges for comparison.
 // Match saved editor defaults against the initial Dec 24 doses. The A/B
 // split and the later row change use distinct slots in this same template.
 const firstReview=reviewRoutine(decemberItems);
 const splitEquipment={
  'Push A':{
   'technogym-pure-chest-press':['nautilus-vertical-chest',2,8,12],
   'cable-pushdown':['paramount-triceps',2,10,15]
  },
  'Pull A':{'cybex-eagle-nx-row':['arsenal-multi-row',3,8,12]},
  'Push B':{'standing-lateral-raise-machine':['db-lateral',3,12,20]},
  'Pull B':{'cybex-arm-curl':['db-curl',2,10,15]}
 };
 const legacyReview=applyChanges(firstReview,splitEquipment);
 const legacyReviewWithCrunch=applyChanges(reviewRoutine(decemberWithCrunch),splitEquipment);
 const decemberReview=reviewed(legacyReview),decemberReviewWithCrunch=reviewed(legacyReviewWithCrunch);
 // Only the Push B triceps slot changes. Keep the December volume clock and all saved sessions.
 const tricepsDate='2027-01-01';
 const tricepsChanges={'Push B':{'cable-overhead':['cable-pushdown',2,10,15]}};
 const januaryLegacy=applyChanges(legacyReview,tricepsChanges);
 const items=reviewed(januaryLegacy);
 function hasCustomCrunch(plan,day){
  if(day!=='Legs B'&&day!=='Push A')return false;
  const saved=plan?.[day];
  if(!saved||saved.add?.includes(crunch))return false;
  const cfg=saved.config?.[crunch];
  // An editor save includes unchanged rows. Keep only a deliberately customized crunch slot.
  return Object.hasOwn(saved.swap||{},crunch)||
   ['sets','min','max'].some((key,i)=>Number.isFinite(cfg?.[key])&&cfg[key]!==crunchRow[i+1]);
 }
 const isPrior=date=>date&&date<firstRevisionDate;
 const isBalanced=date=>!date||date>=balanceDate;
 const itemsAt=(date,plan,day,legacyReps=false)=>{
  if(isPrior(date))return priorItems;
  if(!isBalanced(date))return novemberItems;
  if(date&&date<revisionDate)return balancedItems;
  const custom=hasCustomCrunch(plan,day);
  if(!date||date>=reviewDate){
   // Custom crunch slots exist only on Push A and Legs B, unchanged in January.
   if(custom)return legacyReps?legacyReviewWithCrunch:decemberReviewWithCrunch;
   if(date&&date<tricepsDate)return legacyReps?legacyReview:decemberReview;
   return legacyReps?januaryLegacy:items;
  }
  if(legacyReps||date&&date<repDate)return custom?decemberWithCrunch:decemberItems;
  return custom?repItemsWithCrunch:repItems;
 };
 const focus={'Push A':'가슴 · 측면 어깨 · 삼두','Pull A':'수직 당기기 · 가슴 지지 로우','Legs A':'앞허벅지 · 시티드 컬 · 외전','Push B':'어깨·가슴 · 삼두 푸시다운','Pull B':'등 · 후면 어깨','Legs B':'레그프레스 · 힌지 · 햄스트링·둔근'};
 const lib=window.EXERCISE_LIBRARY||[];
 const canonical=n=>{const e=lib.find(e=>e.name===n)||lib.find(e=>(e.aka||[]).includes(n));return e?e.name:n;};
 // The declared day sequence is the training order; library priority is only explanatory.
 const makeDefaults=rows=>Object.fromEntries(cycle.map(day=>[day,Object.fromEntries(rows[day].map(x=>[x[0],{sets:x[1],min:x[2],max:x[3]}]))]));
 const dosesByRevision=new Map([priorItems,novemberItems,balancedItems,equipmentItems,decemberItems,decemberWithCrunch,
  repItems,repItemsWithCrunch,legacyReview,legacyReviewWithCrunch,decemberReview,decemberReviewWithCrunch,januaryLegacy,items].map(rows=>[rows,makeDefaults(rows)]));
 const defaultsAt=(date,plan,day,legacyReps)=>dosesByRevision.get(itemsAt(date,plan,day,legacyReps));
 const defaults=defaultsAt();
 const config={start:'2026-10-12',end:'2026-12-31',weightMin:83.5,weightMax:84.5};
 try{const c=JSON.parse(localStorage.getItem('training_config_v1')||'null');if(c&&/^\d{4}-\d{2}-\d{2}$/.test(c.start)&&/^\d{4}-\d{2}-\d{2}$/.test(c.end)&&c.end>c.start&&Number.isFinite(c.weightMin)&&Number.isFinite(c.weightMax)&&c.weightMin>=20&&c.weightMax<=300&&c.weightMax>c.weightMin)Object.assign(config,c);}catch(_){}
 // Dated volume decisions are independent of the body-composition goal period.
 // Time alone cannot add sets. A delayed start also delays the next check.
 const volumeDays=(date,days)=>new Date(Date.parse(date+'T00:00:00Z')+86400000*days).toISOString().slice(0,10);
 const levels=[65,67,70];
 function volumeState(date,history=config.volumeHistory){
  let level=0,next=volumeDays(reviewDate,14),last=reviewDate;
  if(Array.isArray(history))for(const event of history){
   if(event.date>date)break;
   const held=event.level===level;
   level=event.level;last=event.date;
   next=level===2?null:volumeDays(last,held?7:14);
  }
  return {level,total:levels[level],next,last,due:!!next&&date>=next};
 }
 function validVolumeHistory(history){
  if(!Array.isArray(history))return false;
  let level=0,last=reviewDate,due=volumeDays(last,14);
  for(const event of history){
   const d=event?.date,n=event?.level;
   if(typeof d!=='string'||!/^\d{4}-\d\d-\d\d$/.test(d)||d<=last||d>'9998-12-31'||
      !Number.isFinite(Date.parse(d+'T00:00:00Z'))||volumeDays(d,0)!==d||!Number.isInteger(n)||
      n<0||n>=levels.length||Math.abs(n-level)>1||(n>=level&&(level===2||d<due)))return false;
   due=volumeDays(d,n===level?7:14);last=d;level=n;
  }
  return true;
 }
 if(!validVolumeHistory(config.volumeHistory))delete config.volumeHistory;
 // A start is a dated opt-in. A review can hold, advance one step or go back.
 // Calendar time alone never increases the training dose. Preserve old volumeHistory
 // for dates before the first block, and resolve replacements by original slot.
 const leanDate='2027-01-02';
 const leanStages=[
  {total:48,period:'1–2주',reserve:'3–4',rir:3},
  {total:56,period:'3–4주',reserve:'2–3',rir:2},
  {total:65,period:'5–8주',reserve:'약 2',rir:2}
 ];
 const reduced=[
  [[2,2,2,1],[2,2,2,1],[2,2,2,2],[2,2,2,2,1],[2,2,2,1],[2,2,2,2,2]],
  [[3,2,2,2],[3,2,2,2],[3,2,2,2],[2,2,2,2,2],[2,2,2,2],[2,3,2,2,2]]
 ].map(phase=>Object.fromEntries(cycle.map((day,i)=>[day,
   Object.fromEntries(items[day].map(([slot,n],j)=>[slot,phase[i][j]-n]))])));
 function leanState(date,history=config.leanHistory){
  if(!date||date<leanDate||!history?.length)return null;
  let start,last,level,next,since;
  for(const e of history){
   if(e.date>date)break;
   const held=!e.start&&level===e.level;
   if(e.start)start=e.date;
   if(!held)since=e.date;
   last=e.date;level=e.level;
   next=level===2?null:volumeDays(last,held?7:14);
  }
  if(!start)return null;
  const days=Math.floor((Date.parse(date)-Date.parse(start))/86400000);
  return {...leanStages[level],start,since,last,level,next,holdLoad:level===0||date<volumeDays(since,7),due:!!next&&date>=next,
   week:Math.min(8,1+Math.floor(days/7)),days,complete:days>=56,end:volumeDays(start,55)};
 }
 function effort(date){
  const s=leanState(date);
  return s?{rir:s.rir,leanReserve:s.reserve,holdLoad:s.holdLoad}:{rir:2};
 }
 function validLeanHistory(history){
  if(!Array.isArray(history))return false;
  let last='',start,level,due;
  for(const e of history){
   const d=e?.date,n=e?.level;
   if(typeof d!=='string'||!/^\d{4}-\d\d-\d\d$/.test(d)||d<leanDate||d<=last||d>'9998-12-31'||
      !Number.isFinite(Date.parse(d))||volumeDays(d,0)!==d||!Number.isInteger(n)||n<0||n>2||
      (e.start!==undefined&&typeof e.start!=='boolean'))return false;
   if(e.start){
    if(n!==0||start&&d<volumeDays(start,56))return false;
    start=d;
   }else if(!start||Math.abs(n-level)>1||n>=level&&(level===2||d<due))return false;
   due=volumeDays(d,!e.start&&n===level?7:14);
   last=d;level=n;
  }
  return true;
 }
 if(!validLeanHistory(config.leanHistory))delete config.leanHistory;
 const stages={
  'Push A':{[station('standing-lateral-raise-machine')]:1},
  'Push B':{[station('db-lateral')]:1},
  'Legs A':{[station('lexco-masterpro-curl')]:2},
  'Legs B':{[station('booty-hip-thrust')]:2,[station('booty-loaded-back-extension')]:2}
 };
 function extraSet(day,original,name,date){
  const lean=leanState(date);
  if(lean)return reduced[lean.level]?.[day]?.[original]||0;
  const level=stages[day]?.[original];
  if(!level||volumeState(date).level<level)return 0;
  const a=window.GymInventory.find(original),b=window.GymInventory.find(name);
  return a&&b&&a.movementPattern===b.movementPattern&&a.vol.p===b.vol.p?1:0;
 }
 // Old weight bounds remain transport-compatible but no longer drive goals or pass/fail.
 const previousSlots={
  'Push A':{[station('standing-lateral-raise-machine')]:station('db-lateral')},
  'Pull A':{[station('rear-delt-fly-machine')]:station('cable-rear')},
  'Push B':{[station('pec-deck-fly')]:station('decline-chest-fly')},
  'Legs B':{[station('booty-hip-thrust')]:station('barbell-rdl')}
 };
 const aliasesFor=edits=>Object.fromEntries(Object.entries(edits).map(([day,rows])=>[day,Object.fromEntries(Object.entries(rows).map(([old,[next]])=>[station(next),station(old)]))]));
 const equipmentSlots=aliasesFor(equipmentChanges);
 const restoredSlots=aliasesFor(curlRestore);
 const reviewedSlots=aliasesFor(machineReview);
 const splitSlots=aliasesFor(splitEquipment);
 const tricepsSlots=aliasesFor(tricepsChanges);
 // Legs B briefly used the prone curl in 7.8.1. Match its editor settings
 // separately from the upper-body changes, without renaming either machine's logs.
 const beforeSplit=makeDefaults(reviewed(firstReview));
 splitSlots['Legs B']={[station('lexco-masterpro-curl')]:station('cybex-prone-curl')};
 beforeSplit['Legs B'][station('cybex-prone-curl')]={sets:3,min:10,max:15};
 const revisions=[
  {date:tricepsDate,slots:tricepsSlots,before:dosesByRevision.get(decemberReview)},
  {date:reviewDate,slots:splitSlots,before:beforeSplit},
  {date:reviewDate,slots:reviewedSlots,before:dosesByRevision.get(repItems)},
  {date:revisionDate,slots:restoredSlots,before:dosesByRevision.get(equipmentItems)},
  {date:revisionDate,slots:equipmentSlots,before:dosesByRevision.get(balancedItems)},
  {date:balanceDate,slots:aliasesFor(balanceChanges),before:dosesByRevision.get(novemberItems)},
  {date:firstRevisionDate,slots:aliasesFor(changes),before:dosesByRevision.get(priorItems)},
  {slots:previousSlots}
 ];
 function slotHistory(day,original,date){
  let name=original;
  const history=[];
  const keepTuned=(!date||date>=tricepsDate)&&!!tricepsSlots[day]?.[original]||
   (!date||date>=reviewDate)&&!!(splitSlots[day]?.[original]||reviewedSlots[day]?.[original])||
   (!date||date>=revisionDate)&&!!(restoredSlots[day]?.[original]||equipmentSlots[day]?.[original]);
  for(const revision of revisions){
   if(date&&revision.date&&date<revision.date)continue;
   const prior=revision.slots[day]?.[name];
   if(!prior)continue;
   name=prior;
   if(name!==original&&!history.some(row=>row.name===name))history.push({name,dose:revision.before?.[day]?.[name],keepTuned});
  }
  return history;
 }
 const tricepsPrep={
  'paramount-triceps':['Paramount 오버헤드','등받이에 기대고 굽은 바를 대칭으로 잡습니다. 위팔은 귀 옆에 두고 머리 뒤에서 머리 위로 팔꿈치를 펴세요.'],
  'cybex-triceps-arm-extension':['Cybex 일반형','앞쪽 팔 받침과 명판의 방향을 확인하세요. 위팔을 받치고 팔꿈치를 펴서 손잡이를 아래로 밉니다.'],
  'cable-pushdown':['케이블 푸시다운','높은 풀리를 마주 보고 위팔을 옆구리에 둡니다. 손목은 곧게 두고 손잡이를 허벅지 쪽으로 누르세요.'],
  'cable-overhead':['케이블 오버헤드','타워에 등을 돌리고 로프를 머리 뒤로 보냅니다. 갈비뼈를 들지 않고 위팔을 귀 옆에 둔 채 팔꿈치를 폅니다.']
 };
 function armExercises(day,rows){
  return (rows||items[day]||[]).map(r=>window.GymInventory.find(r.name||r[0])?.id).filter(id=>tricepsPrep[id]);
 }
 const P=window.TRAINING_PLAN={version:leanDate+'.lean.1',leanDate,leanStages,leanState,effort,validLeanHistory,revisionDate,repDate,reviewDate,repsFor,wasDefaultRange,config,mode:'current',items,defaults,focus,equipmentDate,cycle,
  volumeState,validVolumeHistory,extraSet,volumeTotals:levels,
  storageKey:'plan_v3',start:config.start,end:config.end,
  exercises:Object.fromEntries(cycle.map(d=>[d,items[d].map(x=>x[0])])),
  exercisesFor(day,date,plan){
   if(date<equipmentDate)return [];
   const names=(itemsAt(date,plan,day)[day]||[]).map(x=>x[0]);
   if(day!=='Legs B'||!names.includes(adduction))return names;
   const saved=plan?.[day];
   // An alternate inner-thigh machine explicitly added or swapped in already fills this slot.
   if(saved&&!saved.swap?.[adduction]&&!saved.config?.[adduction]&&!saved.add?.includes(adduction)){
    const alternate=station('combo-a-adduction');
    const inUse=names.concat(saved.add||[]).some(n=>!saved.rm?.includes(n)&&(saved.swap?.[n]||n)===alternate);
    if(inUse)return names.filter(n=>n!==adduction);
   }
   return names;
  },
  hasAdduction(rows){return rows.some(r=>window.GymInventory.find(r.name)?.vol?.p==='내전근');},
  focusFor(day,rows){
   if(day==='Push B'){
    const arms=armExercises(day,rows);
    return arms.length===1?'어깨·가슴 · '+tricepsPrep[arms[0]][0]:'어깨·가슴'+(arms.length?' · 삼두':'');
   }
   return day==='Legs B'&&this.hasAdduction(rows)?'둔근 · 햄스트링 · 내전근':focus[day];
  },
  defaultsFor(day,date,plan,legacyReps){
   const base=defaultsAt(date,plan,day,legacyReps)[day];
   if(!base||legacyReps||(!leanState(date)&&(!stages[day]||!volumeState(date).level)))return base;
   return Object.fromEntries(Object.entries(base).map(([name,dose])=>[name,{...dose,sets:dose.sets+extraSet(day,name,name,date)}]));
  },
  cardio:{sessions:2,min:15,max:20},
  preparation(day,rows){return /^Legs/.test(day)?[
   ['준비 세트','첫 하체 종목은 가벼운 중량부터 필요한 만큼 올립니다. 준비운동은 기록하지 않고, 실제 본세트부터 입력하세요.'],
   ['시티드 레그컬 · A와 B 공통','무릎 옆을 회전축에 맞추고 허벅지와 골반을 고정하세요. 발목은 편하게 두고 무릎을 펴는 동안 허벅지 뒤로 무게를 받으세요. 자리가 없으면 기구 대안에서 라잉을 선택할 수 있습니다.'],
   ['그립이 먼저 풀리면','로디드 백 익스텐션도 손잡이를 잡아야 합니다. 손이 먼저 풀리면 중량·손잡이·스트랩 체결을 확인하고, 하체가 한계에 도달한 것으로 판단해 증량하지 않습니다.']
  ].concat(day==='Legs B'?[
   ['둔근과 허벅지 안쪽','힙 쓰러스트는 골반을 들어 엉덩이를 조이고, 내전은 허벅지 안쪽으로 패드를 모읍니다. 힙 쓰러스트 자리가 없으면 레그프레스를 먼저 하고, 자리가 나면 돌아오세요.'],
   ['백 익스텐션 · 몸통과 골반','패드가 골반 접힘선을 막지 않게 맞춥니다. 무릎 각도와 등의 모양을 유지하며 고관절에서 접고, 몸통과 다리가 이어지는 지점까지만 올라옵니다. 허리를 뒤로 젖히거나 팔꿈치를 굽혀 손잡이를 당기지 않습니다.']
  ]:[]):[
   ['주 2–3회 · 약 5분','상체 운동 전 아래 두 동작을 맨손이나 아주 가볍게 연습합니다. 4회 이상 더 할 여유를 남기고 본운동 전에 지치지 않게 하세요. 본세트와 별도로 진행하는 준비동작입니다.'],
   ['전완 월슬라이드 · 2×8–12','벽 앞에 반걸음 떨어져 팔꿈치를 어깨보다 살짝 낮게 둡니다. 아래팔을 어깨너비로 벽에 대고 가볍게 밀며 위로 미끄러뜨립니다. 날개뼈가 위로 돌게 두고 갈비뼈가 들리거나 허리가 꺾이기 직전에 내립니다.'],
   ['가슴 지지 Y 레이즈 · 2×10–12','인클라인 벤치 윗끝이 목을 누르지 않게 가슴을 댑니다. 엄지를 위로 두고 양팔을 10시와 2시 방향으로 멀리 뻗습니다. 위팔이 몸통과 나란해지거나 턱이 들리기 직전에 멈추고 천천히 내립니다.'],
   ['첫 종목 준비 세트',day.startsWith('Pull')?'가볍게 2–3회 당겨 보세요. 팔도 함께 씁니다. 이두나 손이 먼저 한계에 와서 위팔이 멈추거나 자세가 바뀌면 한 단계 낮추세요. 돌아갈 때 날개뼈가 팔을 따라 움직여도 가슴과 골반은 제자리에 둡니다.':'가벼운 중량으로 손목과 팔꿈치가 미는 방향에 맞는지 확인합니다. 머리 위로 밀 때는 팔과 함께 날개뼈가 위로 회전하도록 두세요.']
  ].concat(day.startsWith('Push')?armExercises(day,rows).map(id=>tricepsPrep[id]):[],day==='Push B'?[
   ['가슴 플라이 · 한 자리 선택','펙덱 자리는 Gymleco 인클라인 플라이나 케이블 플라이로 교체할 수 있습니다. 플라이를 추가하기보다 같은 자리를 바꾸고, 새 기구의 중량은 따로 정합니다.']
  ]:day==='Pull A'?[
   ['Cybex 암컬 자리가 없을 때','기구 대안에서 케이블 바이셉스 컬을 선택하면 이 날짜만 바뀝니다.']
  ]:day==='Pull B'?[
   ['덤벨 컬','손바닥을 앞으로 두고 위팔을 몸 옆에 고정합니다. 팔꿈치가 앞으로 밀리거나 몸통이 젖혀지면 중량을 낮추세요.']
  ]:[]);},
  cardioHint(day){return (/^Legs/.test(day)?'하체 날은 웨이트 우선. 추가 유산소는 필수가 아니며 가벼운 걷기 정도로 마칩니다. ':'유산소가 가능하면 상체 운동 후 주 '+this.cardio.sessions+'회, 회당 '+this.cardio.min+'–'+this.cardio.max+'분부터 시작하세요. ')+
   '문장으로 대화 가능한 강도. 걷기는 경사 0–3%부터 조절하고, 종아리가 먼저 지치면 경사를 낮추거나 낮은 저항의 자전거로 바꾸세요.';},
  slotHistory,
  previousSlot(day,name,date){return slotHistory(day,name,date)[0]?.name;},
  replacedDose(day,name,date){return slotHistory(day,name,date)[0]?.dose||null;},
  currentSlot(day,name){
   if(items[day]?.some(row=>row[0]===name))return name;
   return items[day]?.find(([current])=>slotHistory(day,current).some(old=>old.name===name))?.[0]||name;
  },
  prescription(name,day,date){if(date<equipmentDate)return null;const cn=canonical(name);
   const rows=itemsAt(date);
   const all=Object.values(rows).flat(), row=(rows[day]||[]).find(x=>canonical(x[0])===cn)||all.find(x=>canonical(x[0])===cn);
   if(!row)return null;
   const sets=row[1]+extraSet(day,row[0],row[0],date);
   return {sets,min:row[2],max:row[3],baseSets:sets,...effort(date)};},
  targets(date){
   const v={};
   for(const [day,rows] of Object.entries(itemsAt(date)))for(const [name] of rows){const count=this.prescription(name,day,date)?.sets||0,key=window.GymInventory.find(name).vol.p;v[key]=(v[key]||0)+count;}
   return v;
  }
 };
})();
