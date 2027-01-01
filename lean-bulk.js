/* Dated training decisions use the existing preferences store. The meal check
 * is deliberately ephemeral and never writes a body or exercise record. */
(()=>{
 'use strict';
 const plan=window.TRAINING_PLAN, by=id=>document.getElementById(id);
 const shift=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
 const md=date=>date.slice(5).replace('-','/');
 const history=()=>plan.config.leanHistory||[];
 const scheduled=date=>history().find(e=>e.start&&e.date>date)?.date;
 const el=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node;};
 let ready=false,weights=[],savedDate='';
 function status(s,upcoming){
  if(upcoming)return upcoming+' 시작 예정'+(s?' · 현재 '+s.total+'세트 유지':'');
  if(!s)return '시작일 미정 · 기존 루틴 유지 중';
  return (s.complete?'8주 완료':s.week+'주차')+' · 기본 '+s.total+'세트 · '+s.reserve+'회 여유';
 }
 function nextStep(s,upcoming){
  if(upcoming)return '예약한 날부터 기본 48세트로 시작해요.';
  if(!s)return '운동 가능한 범위를 확인한 뒤 시작일을 정하세요. 표의 세트 수는 6회 합계예요.';
  if(s.complete)return '최근 3주의 수행과 허리둘레를 돌아보세요. 새 계획을 시작할 때까지 이 단계를 유지해요.';
  return md(s.start)+' – '+md(s.end)+' · '+(s.due?'회복 확인 후 단계 선택':s.next&&s.next<=s.end?md(s.next)+'부터 회복 점검':'현재 단계에서 회복 점검');
 }
 function renderPlan(){
  if(!ready)return;
  const today=_todayKey(),s=plan.leanState(today),upcoming=scheduled(today);
  Object.assign(RECO_TARGET,plan.targets(today));
  by('ph-label').textContent=status(s,upcoming);
  by('ph-days').textContent=nextStep(s,upcoming);
  by('ph-prog').parentNode.hidden=!s;
  by('ph-prog').style.width=(s?Math.min(100,(s.days+1)*100/56):0)+'%';
  by('bulk-open').textContent=upcoming?'예약 변경':!s?'시작일 설정':s.complete?'8주 돌아보기':s.due?'회복 확인':'단계 조절';
  by('bulk-stages').replaceChildren(...plan.leanStages.map((stage,i)=>{
   const box=el('div','');box.append(el('small',stage.period),el('b',stage.total+'세트'),el('small',stage.reserve+'회 여유'));
   if(i===s?.level)box.setAttribute('aria-current','step');
   return box;
  }));
  renderMeals();
 }
 function workout(date,active){
  if(!ready)return;
  const s=plan.leanState(date),upcoming=scheduled(date),today=_todayKey();
  const check=by('volume-check'),review=by('volume-review');
  check.hidden=review.hidden=!active||date!==today||today<plan.leanDate;
  check.textContent='린 벌크 · '+(upcoming?md(upcoming)+' 시작 예정':!s?'시작일 설정':s.complete?'8주 돌아보기':
   s.week+'주차 · '+s.total+'세트 · '+(s.due?'회복 확인':s.reserve+'회 여유'));
  review.textContent=upcoming?'시작일 변경':!s?'8주 계획 보기':s.due?'회복 확인하고 단계 조절':'단계별 세트와 회복 기준';
  by('bulk-reserve').textContent=s?s.reserve+'회':'2회 정도';
  by('core-dose').textContent=s?'8–10회씩 2세트 · 주 2일 · 회복되면 각 3세트까지':'10회씩 4세트 · 주 4일 정도';
  by('base-load-rule').hidden=by('base-rep-rule').hidden=!!s;
  by('base-increase-rule').hidden=!!s?.holdLoad;
  by('bulk-progression').textContent=s?s.level===0?'첫 단계에는 중량을 올리지 마세요. 3–4회 여유를 남기고 같은 자세로 마치는 게 먼저예요.':'단계 전환 주에는 중량을 유지하세요. 이후에는 여유가 충분한 한 세트에 1회 더 하고, 모든 세트가 상한에 닿으면 증량을 검토하세요.':'';
  if(savedDate!==today)renderPlan();
 }
 function open(){
  const dialog=by('volume-dialog'),choices=by('volume-choices'),error=by('volume-error');
  const date=_todayKey(),past=history(),s=plan.leanState(date),upcoming=scheduled(date);
  const baseline=JSON.stringify(past),prior=upcoming?past.slice(0,-1):past;
  const current=localStorage.getItem('training_config_v1');
  choices.replaceChildren();error.textContent='';
  by('volume-status').textContent=status(s,upcoming);
  dialog.querySelector('ol').replaceChildren(...plan.leanStages.map((stage,i)=>{
   const row=el('li','');row.append(el('b',stage.period),el('span',stage.total+'세트 · '+stage.reserve+'회 여유'));
   if(s?.level===i)row.className='volume-on';return row;
  }));
  by('volume-info').textContent=(!s||upcoming?'운동 가능한 범위를 확인한 뒤 시작하세요. 복귀 첫 단계에는 중량을 올리지 마세요. ':
   nextStep(s,upcoming)+' ')+(s?.due&&!s.complete?'이 단계에서 2주 이상 훈련하고 통증 없이 다음 운동까지 회복됐을 때만 늘리세요. 같은 중량에서 두 번 연속 반복수가 줄면 유지하세요. ':'')+
   '주차가 지나도 세트 수는 자동으로 늘지 않아요.';
  const action=(id,label,fn,primary=false)=>{
   const b=el('button',label);b.id=id;b.type='button';b.onclick=fn;
   if(primary)b.className='af-primary';choices.append(b);
  };
  async function save(next){
   if(date!==_todayKey()||baseline!==JSON.stringify(history())||current!==localStorage.getItem('training_config_v1')){
    error.textContent='날짜나 설정이 바뀌었어요. 새로고침 후 다시 확인하세요.';return;
   }
   if(!plan.validLeanHistory(next)){error.textContent='날짜와 단계를 다시 확인하세요.';return;}
   const buttons=choices.querySelectorAll('button');buttons.forEach(b=>b.disabled=true);
   try{
    await window.storage.set('training_config_v1',JSON.stringify({...plan.config,leanHistory:next}));
   }catch(_){
    error.textContent='설정을 저장하지 못했어요. 저장 공간을 확인하고 다시 시도하세요.';
    buttons.forEach(b=>b.disabled=false);return;
   }
   plan.config.leanHistory=next;
   dialog.close();renderPlan();ExLog.refresh();ExLog.injectTargets();PlanApp.renderAnalysis(true);
   AppFeatures.announce('린 벌크 설정을 저장했어요.');
  }
  if(!s||s.complete||upcoming){
   const label=el('label',s?'다음 8주 시작일':'8주 시작일'),input=el('input','');
   input.id='lean-start';input.type='date';input.min=date<plan.leanDate?plan.leanDate:date;input.max='9998-12-31';input.required=true;
   input.value=upcoming||input.min;label.append(input);choices.append(label);
   action('lean-start-btn',upcoming?'시작일 변경':'이 날짜부터 시작',()=>{
    if(!input.reportValidity()||input.value<input.min)return;
    save([...prior,{date:input.value,level:0,start:true}]);
   },true);
   if(upcoming)action('lean-cancel','시작 예약 취소',()=>save(prior));
  }
  if(s&&!upcoming){
   const change=level=>save([...past,{date,level}]);
   if(s.due&&!s.complete){
    action('lean-advance','회복 양호 · '+plan.leanStages[s.level+1].total+'세트로',()=>change(s.level+1),true);
    action('lean-hold','일주일 더 유지',()=>change(s.level));
   }
   if(s.last===date)action('lean-undo',s.start===date?'오늘 시작 취소':'오늘 변경 취소',()=>save(past.slice(0,-1)));
   else if(s.level>0)action('lean-down','피로 누적 · '+plan.leanStages[s.level-1].total+'세트로 낮추기',()=>change(s.level-1));
  }
  if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
 }
 function lifts(start,end){
  const entries=Object.entries(ExLog.activeData).filter(([date])=>date>=start&&date<=end).sort(([a],[b])=>b.localeCompare(a));
  const rows=[];
  for(const [id,title] of [['hammer-incline','Hammer 인클라인'],['panatta-circular-lat','Panatta 풀다운'],['cybex-hack','Cybex 핵스쿼트']]){
   const name=GymInventory.available.find(x=>x.id===id)?.name;if(!name)continue;
   const recent=[];
   for(const [date,session] of entries){
    const sets=TrendModel.workSets(session.exercises?.find(e=>e.name===name)?.sets);
    if(sets.length)recent.push({date,sets});
    if(recent.length===2)break;
   }
   if(recent.length!==2)continue;
   const [b,a]=recent,n=Math.min(a.sets.length,b.sets.length);
   const common=r=>({date:r.date,sets:r.sets.slice(0,n)});
   const t=TrendModel.compare(common(a),common(b));
   const result=t.comparable&&(!b.sets[0].unit||b.sets[0].unit==='reps')?
    '앞 '+n+'세트 합계 '+(t.delta>0?'+':'')+t.delta+'회':t.label;
   const item=el('div',title+' · '+result);item.append(el('small',md(a.date)+' → '+md(b.date)));rows.push(item);
  }
  by('bulk-lifts').replaceChildren(...(rows.length?[el('b','주요 기구 · 최근 두 번'),...rows,el('small','자세와 반복 여유도 비슷했는지 확인하세요.')]:
   [el('small','최근 3주 같은 기구·중량에서의 반복수와 피로를 떠올려 보세요.')]));
 }
 function renderMeals(force=false){
  if(!ready)return;
  const today=_todayKey(),start=shift(today,-20),reset=force||today!==savedDate;
  if(today!==savedDate){by('bulk-waist').value='';by('bulk-effort').value='';}
  savedDate=today;
  weights.forEach((input,i)=>{
   const w=AppFeatures.weightStats(shift(today,7*(i-2)));
   input.parentNode.querySelector('span').textContent=md(w.start)+'–'+md(w.end);
   input.parentNode.querySelector('small').textContent=w.count+'/7일'+(w.count<4?' · 직접 입력':' · 평균');
   if(reset||!input.dataset.manual){input.value=w.count>=4?w.mean.toFixed(2):'';delete input.dataset.manual;}
  });
  const waist=(InBody._log||[]).filter(e=>e.date>=start&&e.date<=today&&Number.isFinite(e.waist)&&e.waist>0).sort((a,b)=>a.date.localeCompare(b.date));
  const measurement=e=>md(e.date)+' '+e.waist+'cm';
  by('bulk-waist-info').textContent=waist.length?'허리 기록 · '+measurement(waist[0])+(waist.length>1?' → '+measurement(waist.at(-1)):''):'같은 위치와 시간대에 잰 줄자 기록을 비교하세요.';
  if(by('lean-meals').open)lifts(start,today);
  calc();
 }
 function calc(){
  let summary='';
  const waist=by('bulk-waist').value,performance=by('bulk-effort').value;
  function show(head,detail='',flag='ok'){
   const box=by('bulk-feedback');box.dataset.flag=flag;
   box.querySelector('b').textContent=head;box.querySelector('span').textContent=detail;box.querySelector('small').textContent=summary;
  }
  if(weights.some(x=>!x.validity.valid))return show('입력한 체중을 확인하세요.','주간 평균 체중을 kg 단위로 입력하세요.','wait');
  if(weights.some(x=>x.value===''))return show('세 주의 평균 체중을 모두 입력하세요.');
  const [a,b,c]=weights.map(x=>Math.round(x.valueAsNumber*1000)),u=b-a,v=c-b;
  const signed=x=>(x>0?'+':'')+(x/1000).toFixed(2)+'kg';
  summary='1→2주 '+signed(u)+' · 2→3주 '+signed(v);
  if(!waist||!performance)return show('허리둘레 변화와 수행을 선택하세요.');
  if(performance==='other'||Math.abs(u)>2000||Math.abs(v)>2000)return show('지금은 비교를 보류하세요.','일정과 측정 조건을 확인하세요. 설명하기 어려운 급격한 체중 변화가 지속되면 의료진과 상의하세요.','wait');
  if(performance==='down')return show('회복부터 점검하세요.','식사량을 줄이거나 세트 수를 늘리기 전에 수면과 훈련량을 살펴보세요. 피로가 지속되면 한 단계 낮추세요.','wait');
  if((u>200&&v>200)||(waist==='up'&&c>a))return show('증가 속도를 다시 확인하세요.','같은 조건에서 추세가 이어지면 최근 추가한 음식에서 하루 100–150kcal를 덜어 보세요. 단백질은 유지하세요.','wait');
  if(waist==='up'||waist==='unknown')return show('허리둘레를 다시 확인하세요.','같은 위치에서 아침에 측정하고, 비교할 때까지 식사량을 유지하세요.','wait');
  if((u<0&&v<0)||(u<100&&v<100&&performance==='same'))return show('하루 100–150kcal를 더해 보세요.','복귀 후 점심에 익힌 밥 약 80g을 더하는 방법이 있어요. 이미 조정했다면 2주가 지난 뒤 다시 확인하세요.');
  if((u>=100&&u<=200&&v>=100&&v<=200)||(u>=0&&u<=200&&v>=0&&v<=200&&performance==='up'))return show('지금 분량을 유지하세요.',performance==='up'?'운동 수행이 좋아지고 있어요. 더 빨리 증량할 필요는 없어요.':'체중이 천천히 늘고 있어요.');
  show('같은 분량으로 한 주 더 지켜보세요.','두 주의 변화가 일정하지 않아요. 다음 주 평균이 나오면 최근 세 주로 다시 확인하세요.');
 }
 function mount(){
  if(ready)return;
  weights=[1,2,3].map(i=>{
   const label=el('label',i+'주 평균 kg'),input=el('input','');
   Object.assign(input,{type:'number',id:'bulk-w'+i,min:'20',max:'300',step:'any',inputMode:'decimal',placeholder:'kg',autocomplete:'off'});
   label.append(el('span',''),input,el('small',''));by('bulk-weeks').append(label);
   input.oninput=()=>{input.dataset.manual='1';calc();};
   return input;
  });
  by('bulk-open').onclick=open;by('bulk-fill').onclick=()=>renderMeals(true);
  by('bulk-waist').onchange=by('bulk-effort').onchange=calc;
  by('lean-meals').addEventListener('toggle',()=>{if(by('lean-meals').open)renderMeals();});
  ready=true;renderPlan();
 }
 window.LeanBulk={mount,workout,open,renderPlan,renderMeals};
})();
