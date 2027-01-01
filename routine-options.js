/* Busy-station choices use the existing date-only swap and snapshot path. */
(function(){
 'use strict';
 const $=selector=>document.querySelector(selector);
 const label=name=>GymInventory.find(name)?.displayName||name;
 const volume=()=>TRAINING_PLAN.volumeState(ExLog.date);
 const stages=TRAINING_PLAN.volumeTotals;
 const variations={
  'Push A':['paramount-triceps','cable-pushdown'],'Pull A':['arsenal-multi-row','cybex-eagle-nx-row'],'Legs A':['combo-a-abduction'],
  'Push B':['pec-deck-fly'],'Pull B':['gym80-pullover'],'Legs B':['cybex-prone-curl','lexco-masterpro-curl']
 };
 function button(text,className,click){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.className=className;b.onclick=click;return b;
 }
 function writable(day){
  return RecordModel.activeDate(ExLog.date)&&day===AppFeatures.activeDay()&&
   (!ExLog.hasSessionRecords()||ExLog.dayType(ExLog.date)===day)&&!window.RecordCache?.unavailable();
 }
 function started(day,name){
  return WorkoutTools.sets(ExLog.date,name).length>0||
   !!WorkoutTools.drafts[JSON.stringify([ExLog.date,day,name])];
 }
 function nextPending(rows,name){
  const at=rows.findIndex(r=>r.name===name),counts=ExLog.workingCounts();
  return [...rows.slice(at+1),...rows.slice(0,at)].find(r=>(counts.get(r.name)||0)<r.sets);
 }
 function choices(day,row){
  const rows=ExLog.activeSession().routineSnapshots?.[day]?.rows||AppFeatures.routine(day);
  const excluded=new Set(rows.map(r=>r.name));
  for(const e of GymInventory.available)if(started(day,e.name))excluded.add(e.name);
  const candidates=GymInventory.alternatives(row.name,excluded,true);
  const original=AppFeatures.templateRoutine(day).find(r=>r.original===row.original)?.name;
  // A date-only swap should be reversible even when it changed the pulling angle.
  const back=original&&!excluded.has(original)&&GymInventory.find(original);
  const list=candidates.filter(e=>e!==back).map(e=>({e,previous:ExLog.prevSession(e.name)}));
  // Keep the closest upper-arm position first for extensions, even if it was used recently.
  if(GymInventory.find(row.name)?.movementPattern!=='삼두 신전'){
   list.sort((a,b)=>(a.previous?.date||'').localeCompare(b.previous?.date||''));
  }
  if(back)list.unshift({e:back,previous:ExLog.prevSession(back.name),restore:true});
  return list;
 }
 function selectExercise(day,name){
  AppFeatures.selected[day]=name;
  AppFeatures.renderFocus();
  const card=$('.tab-w .af-current');
  const details=card?.querySelector('details.ex-card');
  if(details)details.open=true;
  card?.querySelector('.ex-log-add-btn')?.focus({preventScroll:true});
  (AppFeatures.focus?$('.af-tools'):card)?.scrollIntoView({block:'start'});
 }
 function liveRow(context){
  const {day,old,date,original}=context;
  if(date!==ExLog.date||!writable(day)||started(day,old))return;
  return AppFeatures.routine(day).find(r=>r.original===original&&r.name===old);
 }
 function showOptions(day,row){
  const dialog=$('#station-options'),list=$('#station-list'),notice=$('#station-note');
  const ctx={day,old:row.name,date:ExLog.date,original:row.original};
  const stale=()=>{dialog.close();AppFeatures.announce('운동 상태가 바뀌었어요. 현재 카드를 다시 확인해 주세요.');};
  if(!liveRow(ctx))return stale();
  const options=choices(day,row),next=nextPending(AppFeatures.routine(day),row.name);
  const from=GymInventory.find(row.name),fit=$('#station-fit');
  fit.textContent=GymInventory.stationFit[from?.id]||from?.targetCheck?.focus||'';
  fit.hidden=!fit.textContent;
  $('#station-from').textContent=label(row.name)+' · '+row.sets+'세트';
  $('#station-date').textContent=ExLog.date===_todayKey()?'오늘만 변경':ExLog.date+'만 변경';
  list.replaceChildren();
  for(const {e,previous,restore} of options){
   const b=button('','station-option',async()=>{
    const current=liveRow(ctx);
    if(!current||!choices(day,current).some(x=>x.e===e))return stale();
    const ok=await WorkoutTools.applySwap('today',{...ctx,name:e.name});
    if(!ok)return stale();
    dialog.close();$('#routine-overview').open=false;selectExercise(day,e.name);
   });
   b.dataset.station=e.id;
   const heading=document.createElement('strong'),detail=document.createElement('small');
   heading.textContent=(restore?'원래 기구 · ':'')+label(e.name);
   const last=previous?.sets?.at(-1);
   const cue=document.createElement('span');cue.className='station-focus';
   cue.textContent=e.targetCheck?.focus||e.movementPattern;
   const angle=from?.id==='hammer-iso-high-row'?'각도 변경 · '+e.movementPattern+' · ':'';
   detail.textContent=angle+(last?previous.date.slice(5).replace('-','/')+' '+RecordModel.formatSet(e.name,last):'이전 기록 없음');
   b.append(heading,cue,detail);list.append(b);
  }
  notice.textContent=options.length?'한 가지를 누르면 이 날짜에만 바뀌어요. 처음 쓰는 기구는 가볍게 시작하세요.':
   '바로 교체할 같은 동작의 기구가 없어요.'+(next?' 다음 운동 후 돌아올 수 있어요.':' 다른 기구가 비면 다시 시도해 보세요.');
  const later=$('#station-next');later.hidden=!next;
  later.textContent=next?'다른 운동 먼저 · '+label(next.name):'';
  later.onclick=()=>{
   if(!liveRow(ctx)||nextPending(AppFeatures.routine(day),row.name)?.name!==next.name)return stale();
   dialog.close();$('#routine-overview').open=false;selectExercise(day,next.name);
  };
  dialog.showModal();
 }
 function variationButton(day){
  const b=$('#routine-variation');b.hidden=true;
  if(!writable(day))return;
  const row=AppFeatures.routine(day).find(r=>variations[day]?.includes(GymInventory.find(r.name)?.id));
  if(!row||started(day,row.name)||ExLog.activeSession().dayOverrides?.[day]?.[row.original])return;
  const choice=choices(day,row)[0];
  if(!choice)return;
  b.hidden=false;b.querySelector('strong').textContent=label(choice.e.name);
  b.querySelector('small').textContent=label(row.name)+' 대신 · '+row.sets+'세트';
  b.onclick=()=>showOptions(day,row);
 }
 function displayDate(d){return d.replace(/^(\d+)-0?(\d+)-0?(\d+)$/,'$1년 $2월 $3일');}
 function showVolume(){
  const dialog=$('#volume-dialog'),actions=$('#volume-choices'),s=volume(),date=ExLog.date;
  const today=date===_todayKey(),editable=today&&s.last<date;
  const titles=['기본 구성','측면 어깨 보강','하체 후면 보강'];
  $('#volume-status').textContent=titles[s.level]+' · 6회 합계 '+s.total+'세트';
  dialog.querySelectorAll('li').forEach((li,i)=>li.classList.toggle('volume-on',i===s.level));
  $('#volume-info').textContent=!today?'오늘 날짜에서 단계를 조절할 수 있어요.':
   s.due?'피로가 남거나 통증이 있거나 같은 무게로 반복 수가 계속 줄었다면 현재 단계를 유지하세요.':
   s.next?displayDate(s.next)+'부터 회복 상태를 확인하고 다음 단계로 갈 수 있어요.':'마지막 단계예요. 회복이 더 필요하면 세트를 줄여도 돼요.';
  $('#volume-error').textContent='';actions.replaceChildren();
  const add=(level,text,style='')=>actions.append(button(text,style,async()=>{
   if(date!==_todayKey()||ExLog.date!==date||s.level!==volume().level){dialog.close();return;}
   const cfg=TRAINING_PLAN.config;
   const history=level===null?cfg.volumeHistory.slice(0,-1):[...(cfg.volumeHistory||[]),{date,level}];
   if(!TRAINING_PLAN.validVolumeHistory(history))return;
   actions.querySelectorAll('button').forEach(b=>b.disabled=true);
   try{
    await window.storage.set('training_config_v1',JSON.stringify({...cfg,volumeHistory:history}));
   }catch(_){
    $('#volume-error').textContent='저장하지 못했어요. 저장 상태를 확인해 주세요.';
    actions.querySelectorAll('button').forEach(b=>b.disabled=false);return;
   }
   cfg.volumeHistory=history;
   Object.assign(RECO_TARGET,TRAINING_PLAN.targets(_todayKey()));
   dialog.close();ExLog.refresh();ExLog.injectTargets();
   AppFeatures.announce(level===null?'오늘 선택을 취소했어요.':level===s.level?'일주일 뒤 다시 확인해요.':'새로 시작하는 운동부터 적용했어요.');
  }));
  if(editable&&s.due){
   add(s.level+1,'회복 양호 · '+stages[s.level+1]+'세트로','af-primary');
   add(s.level,'일주일 더 유지');
  }
  if(editable&&s.level>0)add(s.level-1,'이전 단계로 · '+stages[s.level-1]+'세트');
  if(today&&TRAINING_PLAN.config.volumeHistory?.at(-1)?.date===date)add(null,'오늘 선택 취소');
  dialog.showModal();
 }
 window.RoutineOptions={
  attach(add,recorded){
   let b=add.parentElement.querySelector('.station-open');
   if(!b){
    b=button('기구 대안','station-open',()=>{
     const log=b.closest('.ex-log'),day=ExLog.panelDayOf(log.closest('.day-panel'));
     const row=AppFeatures.routine(day).find(r=>r.name===log.dataset.exname);
     if(row)showOptions(day,row);
    });add.after(b);
   }
   b.hidden=recorded||!writable(ExLog.panelDayOf(add.closest('.day-panel')));
  },
  refresh(date){
   const active=date>=TRAINING_PLAN.reviewDate&&RecordModel.activeDate(ExLog.date);
   const state=TRAINING_PLAN.volumeState(date);
   const notice=$('#volume-check'),review=$('#volume-review');
   notice.hidden=!active||!state.due||ExLog.date!==_todayKey();
   if(!notice.hidden)notice.textContent='회복 확인 · '+state.total+' → '+stages[state.level+1]+'세트';
   review.hidden=!active;
   review.textContent='세트 단계 · '+state.total+'세트 기준'+(state.next?' · '+(state.due?'회복 확인':state.next.slice(5).replace('-','/')+'부터 확인'):'');
   if(active)variationButton(AppFeatures.activeDay());else $('#routine-variation').hidden=true;
  },
  mount(){
   const header=button('','routine-link',showVolume);header.id='volume-check';header.hidden=true;
   $('.routine-home').append(header);
   const progress=button('','routine-link',showVolume);progress.id='volume-review';
   const suggest=button('','routine-link');suggest.id='routine-variation';suggest.hidden=true;
   suggest.innerHTML='<span>한 종목 바꿔보기</span><strong></strong><small></small>';
   $('#routine-cycle-total').after(progress,suggest);
   const makeDialog=(id,title,html)=>{
    const dialog=document.createElement('dialog');dialog.id=id;dialog.className='af-dialog routine-dialog';
    dialog.setAttribute('aria-labelledby',id+'-title');
    dialog.innerHTML='<div class="af-dialog-head"><h3 id="'+id+'-title">'+title+'</h3></div>'+html;
    dialog.querySelector('.af-dialog-head').append(button('닫기','',()=>dialog.close()));
    document.body.append(dialog);
   };
   makeDialog('station-options','기구 대안',
    '<p id="station-from"></p><p id="station-fit"></p><span id="station-date"></span><div id="station-list"></div><p id="station-note"></p><button type="button" id="station-next"></button>');
   makeDialog('volume-dialog','세트 단계',
    '<p id="volume-status"></p><ol><li><b>65세트</b> 6회 기본 구성으로 2주</li>'+
    '<li><b>67세트</b> Push A·B 래터럴 레이즈 각 4세트로 2주</li>'+
    '<li><b>70세트</b> Legs A 레그컬 4세트, Legs B 힙 쓰러스트와 백 익스텐션 각 3세트</li></ol>'+
    '<p id="volume-info"></p><p>새로 시작하는 운동에 적용해요. 이미 시작한 운동과 직접 정한 세트 수는 유지돼요.</p>'+
    '<div id="volume-choices"></div><p id="volume-error" role="alert"></p>');
  }
 };
})();
