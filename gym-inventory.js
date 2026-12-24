/* One catalog: equipment confirmed at All Day, with immutable record names. */
(function(){
 'use strict';
 const available=window.EXERCISE_LIBRARY;
 const accessories=available.filter(e=>e.equipmentRole==='accessory');
 const machines=available.filter(e=>!accessories.includes(e));
 const confirmed=machines.filter(e=>e.status==='confirmed');
 const reported=machines.filter(e=>e.status==='reported');
 const labels={confirmed:'사진 확인',reported:'보유 확인 · 사용자'};
 const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const evidenceFiles=e=>e.source.files||(e.source.file?[e.source.file]:[]);
 const types={cable:'케이블',barbell:'바벨',smith:'스미스 머신',dumbbell:'덤벨',tbar:'T바',machine:'전용 머신'};
 // Shortlists for a busy station. Keep the direction of the movement, not just a broad
 // muscle bucket (e.g. hip abduction, leg curls and hip thrusts share one bucket).
 const preferred={
  'nautilus-vertical-chest':['hammer-horizontal','technogym-pure-chest-press','smith-bench'],
  'paramount-triceps':['cybex-triceps-arm-extension','cable-pushdown'],
  'db-lateral':['standing-lateral-raise-machine','cable-lateral'],
  'db-curl':['cybex-arm-curl','cable-curl'],
  'cybex-prone-curl':['forward-lying-curl','lexco-masterpro-curl'],
  'hammer-incline':['smith-incline','barbell-incline'],
  'standing-lateral-raise-machine':['cable-lateral','db-lateral'],
  'technogym-pure-chest-press':['hammer-horizontal','nautilus-vertical-chest','smith-bench'],
  'cable-pushdown':['paramount-triceps','cybex-triceps-arm-extension'],
  'panatta-circular-lat':['hammer-front-lat','citadel-lat-pulldown','cable-lat-station'],
  'cybex-eagle-nx-row':['hammer-middle-row','arsenal-multi-row','hammer-selector-row'],
  'rear-delt-fly-machine':['cable-rear','cable-facepull'],
  'cybex-arm-curl':['cable-curl','db-curl','db-hammer'],
  'cybex-hack':['movement-pendulum','newtech-hack-press','rogers-power-squat'],
  'lexco-masterpro-curl':['cybex-prone-curl','forward-lying-curl'],
  'combo-a-abduction':['booty-standing-abductor','lexco-link-abductor','forward-combo-abduction'],
  'nautilus-nitro-overhead-press':['legend-shoulder-press','telju-shoulder-press','smith-shoulder'],
  'pec-deck-fly':['gymleco-incline-fly','cable-fly','decline-chest-fly'],
  'cable-overhead':['cybex-triceps-arm-extension','paramount-triceps'],
  'hammer-iso-high-row':['hammer-front-lat','hammer-iso-dy-row','watson-low-row'],
  'cable-rear':['rear-delt-fly-machine'],
  'gym80-pullover':['cable-straight-arm'],
  'booty-hip-thrust':['smith-hip-thrust'],
  'cybex-45-legpress':['bodymasters-legpress','seated-legpress-stack','cybex-squat-press'],
  'booty-loaded-back-extension':['cable-pullthrough','smith-rdl','barbell-rdl'],
  'forward-combo-adduction':['combo-a-adduction']
 };
 const pattern=e=>e.movementPattern==='경사 프레스'?'인클라인 프레스':e.movementPattern;
 function alternatives(name,excluded=new Set(),short=false){
  const from=available.find(e=>e.name===name);
  if(!from)return [];
  const ids=preferred[from.id]||[],rank=e=>ids.includes(e.id)?ids.indexOf(e.id):ids.length;
  const list=available.filter(e=>{
   if(e===from||excluded.has(e.name)||e.archived||e.vol.p!==from.vol.p)return false;
   if(short&&from.stationId&&from.stationId===e.stationId)return false;
   if(short&&e.id==='barbell-deadlift')return false;
   return pattern(e)===pattern(from)||ids.includes(e.id);
  }).sort((a,b)=>rank(a)-rank(b));
  return short?list.slice(0,3):list;
 }
 window.GymInventory={entries:available,available,confirmed,reported,accessories,stations:window.ALLDAY_STATIONS,labels,types,catalog:'allday-gamil',
  alternatives,
  evidenceFiles,
  library(){return available;},
  find(name){return available.find(e=>e.name===name);},
  badge(e){return '<span class="gym-status '+e.status+'">'+labels[e.status]+'</span>';},
  sourceHTML(e){return '<div class="lib-r gym-source"><span class="lib-l">확인 근거</span><span>'+esc(e.source.title)+' · '+esc(e.source.date)+evidenceFiles(e).map(f=>'<br>'+esc(f)).join('')+'</span></div>';},
  select(){InterfaceTools.filter='all';InterfaceTools.equipment='all';InterfaceTools.equipmentType='all';LibApp.q='';LibApp.cat='all';document.querySelector('.lib-search').value='';this.refresh();LibApp.render();},
  open(){document.querySelector('.lbl-l').click();this.select();document.querySelector('.lib-search').focus();},
  refresh(){const scope=document.querySelector('#library-scope');if(!scope)return;scope.value=InterfaceTools.filter;const select=document.querySelector('#library-equipment');select.replaceChildren(new Option('전체','all'),...[...new Set(available.map(e=>e.brand))].map(n=>new Option(n,n)));select.value=InterfaceTools.equipment;const type=document.querySelector('#library-type');if(type)type.value=InterfaceTools.equipmentType;},
  mount(){
   const typeField=document.createElement('div');typeField.className='library-type-field';
   typeField.innerHTML='<label for="library-type">기구 종류</label><select id="library-type"><option value="all">전체 기구 · '+available.length+'개</option>'+Object.entries(types).map(([id,label])=>'<option value="'+id+'">'+label+' · '+available.filter(e=>e.equipmentType===id).length+'개</option>').join('')+'</select><button type="button" onclick="GymInventory.select()">필터 초기화</button>';
   document.querySelector('.library-filter-panel').before(typeField);
   typeField.querySelector('select').onchange=e=>{InterfaceTools.equipmentType=e.target.value;LibApp.render();};
   const info=document.createElement('details');info.id='gym-photo-info';info.className='gym-draft-info';info.innerHTML='<summary>올데이 · 운동 '+available.length+'개 <span>기구 안내</span></summary><p>사진 확인 전용 기구 운동 '+confirmed.length+'개, 사용자 보유 확인 전용 기구 운동 '+reported.length+'개, 덤벨·케이블·T바·바벨·스미스 활용 운동 '+accessories.length+'개예요. 같은 기구의 추가 사진은 기존 항목에 보완하고, 수행 방식이 다르면 운동을 나누어 기록해요.</p>'+this.stations.map(s=>'<p><strong>'+esc(s.title)+'</strong><br>'+esc(s.note)+'</p>').join('')+'<p>사진에서 확인되지 않은 브랜드·손잡이·조절 장치는 현장 안내를 확인하세요. 새 기구의 중량은 가벼운 준비 세트부터 정하고 좌석·그립·원판 입력 기준을 저장하세요.</p>';
   document.querySelector('.library-filter-panel').after(info);this.refresh();
  }
 };
})();
