/* Exercise-specific practice cues and corrections share the same source in both tabs. */
(function(){
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function noticeHTML(notice,compact=false){
  if(!notice)return '';
  if(compact&&notice.workoutText)return '<aside class="coach-notice" aria-label="기구 확인">'+esc(notice.workoutText)+'</aside>';
  return '<aside class="coach-notice" aria-label="기구 확인 주의"><b>'+esc(notice.title)+'</b><p>'+esc(notice.text)+'</p></aside>';
 }
 // A library entry describes the movement. Only the selected session knows its working sets.
 function progression(e,p,type=e?.loadType){
  if(!e?.progression)return null;
  const {cue,focus}=e.progression;
  const all=p?.sets>1?p.sets+'세트 모두':'매 세트';
  const min=p?.min?p.min+'회':'목표 하한',max=p?.max?p.max+'회':'목표 상한';
  if(type==='time')return {label:'시간 우선',text:'자세를 지킬 수 있는 시간부터 조금씩 늘려요.'};
  if(type==='distance')return {label:'거리 우선',text:'같은 무게로 자세가 유지되는 거리를 조금씩 늘려요.'};
  if(p?.rir===3)return {label:'자세 우선',text:cue+' '+all+' 3–4회 여유를 남겨요. 첫 단계는 가벼운 무게와 일정한 자세가 우선이에요.'};
  if(p?.holdLoad)return {label:'중량 유지',text:cue+' '+all+' '+p.leanReserve+'회 여유를 남겨요. 단계 전환 주에는 무게를 올리지 않아요.'};
  if(p?.leanReserve)return {label:'반복 우선',text:cue+' '+all+' '+p.leanReserve+'회 여유를 남겨요. 여유가 충분했던 한 세트에만 1회 더 해요.'};
  if(type==='assist')return {label:'반복 후 보조↓',text:cue+' '+all+' '+max+' 후 2회 정도 여유가 남으면 보조 감소를 검토해요.'};
  if(focus==='load'&&type==='normal')return {label:'중량 우선',text:cue+' '+all+' '+min+' 후에도 2회 정도 여유가 남는 무게로 시작해요.'};
  const target=p?.max&&p.min===p.max?max+' 후에도 2회 정도 여유를 남겨요.':'3회 이상 여유가 있을 때만 '+max+'까지 1회 더 해요.';
  return {label:'반복 우선',text:cue+' '+target};
 }
 function progressionHTML(e,p,type,catalog=false){
  const rule=progression(e,p,type);
  const range=catalog&&window.TRAINING_PLAN?.repsFor(e.name);
  const dose=range?'<br>세트당 '+range.min+'–'+range.max+'회':'';
  return rule?'<div class="coach-progression"><b>'+esc(rule.label)+dose+'</b><span>'+esc(rule.text)+'</span></div>':'';
 }
 // Static seat-side schematic. Keep the gym photograph off the public site.
 function rowHandles(){
  return '<figure class="row-handles">'+
   '<svg viewBox="0 0 200 108" role="img" aria-label="좌석에서 본 손잡이. 각 세로 봉 밑에서 바깥으로 갈라진 두 갈래 중 위쪽을 잡습니다.">'+
   '<rect x="80" y="9" width="40" height="68" rx="8" fill="#334a56"/><path d="M100 77v20" stroke="#334a56" stroke-width="8"/>'+
   '<g fill="none" stroke-linecap="round" stroke-linejoin="round">'+
   '<path d="M26 11L66 37V68L21 98M174 11L134 37V68L179 98" stroke="#84939c" stroke-width="7"/>'+
   '<path d="M66 68L15 44M134 68L185 44" stroke="#087059" stroke-width="10"/>'+
   '<path d="M32 46l-5 11m13-7-5 11m133-15 5 11m-13-7 5 11" stroke="white" stroke-width="2.5"/></g></svg>'+
   '<figcaption>좌석에서 본 모습 · 그림의 흰 줄이 잡는 곳</figcaption></figure>';
 }
 function practiceHTML(e,catalog=false){
  const check=e.targetCheck,x=e.execution;
  if(!check||!x)return '';
  const line=(label,...texts)=>'<div><b>'+esc(label)+'</b>'+texts.filter(Boolean).map(t=>'<p>'+esc(t)+'</p>').join('')+'</div>';
  const trial=line('가볍게 확인하기',check.practice);
  const fix='<div class="form-fix"><b>'+esc(check.sign)+'</b><p>'+esc(check.fix)+'</p></div>';
  const source=window.EXERCISE_GUIDE?.sources?.[check.illustration];
  const illustration=typeof source==='string'&&source.startsWith('https://')?
   '<a class="form-illustration" href="'+esc(source)+'" target="_blank" rel="noopener noreferrer">'+esc(check.illustration)+(/\.pdf(?:[?#]|$)/i.test(source)?' (PDF)':'')+'</a>':'';
  const picture=e.id==='arsenal-multi-row'?rowHandles():'';
  if(catalog)return '<section class="form-practice"><h4>'+esc(check.focus)+'</h4>'+picture+trial+fix+illustration+'</section>';
  const contact=e.cat==='legs'?'발 위치와 지지':'그립 선택';
  const setup=line('높이와 시작 위치',x.setup);
  const grip=line(contact,x.grip);
  // Start with the full guide. Collapsing only this card reveals the short cues.
  return '<details class="form-guide" open><summary><strong>'+esc(check.focus)+'</strong><span class="form-collapse">요약 보기</span><span class="form-expand">자세·자극 자세히</span></summary>'+
   '<div class="form-practice">'+(picture?picture+grip+setup:setup+grip)+
   line('유지할 자세',x.brace)+line('움직임과 끝점',x.drive)+line('범위와 복귀',e.rom)+
   line('자극 확인',x.feel)+trial+fix+illustration+
   '<small>각도와 폭은 시작 기준이에요. 한 번에 한 가지만 조절하고 통증이나 저림이 생기면 멈추세요.</small></div></details>';
 }
 window.ExerciseCoaching={
  progression,
  threshold(p,type){
   if(!p||!['normal','assist'].includes(type))return '';
   if(p.rir===3)return '첫 단계에서는 중량을 올리지 않아요. 3–4회 여유가 남지 않으면 부하를 낮춰요.';
   if(p.holdLoad)return '단계를 바꾼 주에는 중량을 유지하고 '+p.leanReserve+'회 여유를 남겨요.';
   const action=type==='assist'?'보조를 한 칸 줄이고':'무게를 한 단계 올리고';
   return '같은 무게·범위로 '+p.sets+'세트 × '+p.max+'회를 14일 안에 두 번 연속 마쳤는지 확인해요. 마지막 세트 RPE가 매번 8 이하이고 통증이나 RPE 8 초과가 없으면, 회복 상태에 따라 '+action+' '+p.min+'회부터 여유를 확인해요.';
  },
  get(e){return e?.coaching?{...e.coaching,variant:e.coaching.variant||[]}:null;},
  workoutHTML(e,p,type){
   const cues=e.workoutCues;
   const link='<button type="button" class="workout-guide-link" data-guide="'+esc(e.name)+'" onclick="LibApp.goto(this.dataset.guide)">도감에서 자세히 보기</button>';
   if(!cues)return noticeHTML(e.executionNotice,true)+link;
   return noticeHTML(e.executionNotice,true)+practiceHTML(e)+'<dl class="workout-cues" aria-label="운동 수행 요령">'+
    '<div><dt>시작 자세</dt><dd>'+esc(cues.contact)+'</dd></div>'+
    '<div class="workout-range"><dt>왕복 범위</dt><dd>'+esc(cues.move)+'</dd></div>'+
    '<div><dt>자극점</dt><dd>'+esc(cues.feel)+'</dd></div>'+
    '<div><dt>흐트러지면</dt><dd>'+esc(cues.adjust)+'</dd></div></dl>'+progressionHTML(e,p,type)+link;
  },
  html(e){
   const g=this.get(e);if(!g)return '';
   const row=(label,value)=>value?'<section class="coach-section"><h4>'+esc(label)+'</h4><p>'+esc(value)+'</p></section>':'';
   const group=(number,title,subtitle,body,open=false)=>'<details class="coach-group"'+(open?' open':'')+'><summary><span class="coach-index">'+number+'</span><span><b>'+title+'</b><small>'+subtitle+'</small></span></summary><div class="coach-group-body">'+body+'</div></details>';
   const breath=e.breath||'힘을 보내며 내쉬고 되돌아오며 들이쉽니다. 다음 반복 전에 몸통 지지와 그립을 다시 잡습니다.';
   const fields=[['setup','높이·몸 위치'],['grip',e.cat==='legs'?'발 위치·지지':'그립 선택'],['brace','유지할 자세'],['drive','이동 경로'],['feel','힘·자극 방향'],['watch','자세 교정']];
   const action=e.execution?'<section class="coach-action" aria-label="수행 핵심"><h4>이렇게 수행하세요</h4><dl>'+fields.map(([key,label])=>'<div class="coach-action-row coach-action-'+key+'" data-cue="'+key+'"><dt>'+label+'</dt><dd>'+esc(e.execution[key])+'</dd></div>').join('')+'</dl></section>':'';
   const corrections=g.corrections?.length?'<dl class="coach-corrections">'+g.corrections.map(c=>'<div><dt>'+esc(c.sign)+'</dt><dd>'+esc(c.fix)+'</dd></div>').join('')+'</dl>':'';
   return noticeHTML(e.executionNotice)+progressionHTML(e,null,e.loadType,true)+practiceHTML(e,true)+action+'<details class="exercise-guide"><summary><span class="guide-title">놓치기 쉬운 포인트·복귀</span><span class="guide-subtitle">접촉 위치 · 끝 범위 · 다음 반복</span></summary><div class="coach-body">'+
    group('01','복귀·다음 반복','내려놓는 구간까지 같은 자세로',row('돌아오는 구간',g.returnCue)+row('가동범위',e.rom)+row('호흡·속도',breath),true)+
    group('02','놓치기 쉬운 2가지','관찰할 부분 → 바로 조정할 것',corrections)+'</div></details>';
  }
 };
})();
