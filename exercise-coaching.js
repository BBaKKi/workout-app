/* Workout cards show short movement cues. The catalog carries the detailed guide. */
(function(){
 'use strict';
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function noticeHTML(notice,compact=false){
  if(!notice)return '';
  if(compact&&notice.workoutText)return '<aside class="coach-notice" aria-label="기구 확인">'+esc(notice.workoutText)+'</aside>';
  return '<aside class="coach-notice" aria-label="기구 확인 주의"><b>'+esc(notice.title)+'</b><p>'+esc(notice.text)+'</p></aside>';
 }
 window.ExerciseCoaching={
  get(e){return e?.coaching?{...e.coaching,variant:e.coaching.variant||[]}:null;},
  workoutHTML(e){
   const cues=e.workoutCues;
   const link='<button type="button" class="workout-guide-link" data-guide="'+esc(e.name)+'" onclick="LibApp.goto(this.dataset.guide)">도감에서 자세히 보기</button>';
   if(!cues)return noticeHTML(e.executionNotice,true)+link;
   return noticeHTML(e.executionNotice,true)+'<dl class="workout-cues" aria-label="운동 수행 요령">'+
    '<div><dt>시작 자세</dt><dd>'+esc(cues.contact)+'</dd></div>'+
    '<div class="workout-range"><dt>왕복 범위</dt><dd>'+esc(cues.move)+'</dd></div>'+
    '<div><dt>자극점</dt><dd>'+esc(cues.feel)+'</dd></div>'+
    '<div><dt>흐트러지면</dt><dd>'+esc(cues.adjust)+'</dd></div></dl>'+link;
  },
  html(e){
   const g=this.get(e);if(!g)return '';
   const row=(label,value)=>value?'<section class="coach-section"><h4>'+esc(label)+'</h4><p>'+esc(value)+'</p></section>':'';
   const group=(number,title,subtitle,body,open=false)=>'<details class="coach-group"'+(open?' open':'')+'><summary><span class="coach-index">'+number+'</span><span><b>'+title+'</b><small>'+subtitle+'</small></span></summary><div class="coach-group-body">'+body+'</div></details>';
   const breath=e.breath||'힘을 보내며 내쉬고 되돌아오며 들이쉽니다. 다음 반복 전에 몸통 지지와 그립을 다시 잡습니다.';
   const fields=[['setup','높이·몸 위치'],['grip','그립'],['brace','유지할 자세'],['drive','이동 경로'],['feel','힘·자극 방향'],['watch','자세 교정']];
   const action=e.execution?'<section class="coach-action" aria-label="수행 핵심"><h4>이렇게 수행하세요</h4><dl>'+fields.map(([key,label])=>'<div class="coach-action-row coach-action-'+key+'" data-cue="'+key+'"><dt>'+label+'</dt><dd>'+esc(e.execution[key])+'</dd></div>').join('')+'</dl></section>':'';
   const corrections=g.corrections?.length?'<dl class="coach-corrections">'+g.corrections.map(c=>'<div><dt>'+esc(c.sign)+'</dt><dd>'+esc(c.fix)+'</dd></div>').join('')+'</dl>':'';
   return noticeHTML(e.executionNotice)+action+'<details class="exercise-guide"><summary><span class="guide-title">놓치기 쉬운 포인트·복귀</span><span class="guide-subtitle">접촉 위치 · 끝 범위 · 다음 반복</span></summary><div class="coach-body">'+
    group('01','복귀·다음 반복','내려놓는 구간까지 같은 자세로',row('돌아오는 구간',g.returnCue)+row('가동범위',e.rom)+row('호흡·속도',breath),true)+
    group('02','놓치기 쉬운 2가지','관찰할 부분 → 바로 조정할 것',corrections)+'</div></details>';
  }
 };
})();
