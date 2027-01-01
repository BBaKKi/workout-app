/* Busy-station choices use the existing date-only swap and snapshot path. */
(function(){
 'use strict';
 const $=selector=>document.querySelector(selector);
 const label=name=>GymInventory.find(name)?.displayName||name;
 const showVolume=()=>LeanBulk.open();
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
   LeanBulk.workout(date,active);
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
   makeDialog('volume-dialog','린 벌크 · 8주',
    '<p id="volume-status"></p><ol></ol><p id="volume-info"></p><div id="volume-choices"></div><p id="volume-error" role="alert"></p>'+
    '<p>새로 시작하는 운동에 적용해요. 기록을 시작한 날의 계획과 직접 편집한 세트 수는 유지돼요.</p>');
   LeanBulk.mount();
  }
 };
})();
