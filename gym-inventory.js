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
 // What the station contributes to this movement. The comparison sheet
 // presents this before the alternatives, outside the set entry workflow.
 const stationFit={
  'hammer-incline':'윗가슴을 밀 때 좌우 손잡이가 따로 움직여 한쪽 어깨가 먼저 들리는지 확인하기 좋아요. 궤도가 불편하면 스미스에서 벤치 위치를 조절하세요.',
  'standing-lateral-raise-machine':'측면 어깨를 쓸 때 양팔의 경로를 일정하게 맞추기 좋아요. 기구의 축과 어깨가 맞지 않으면 한 팔씩 케이블을 써 보세요.',
  'nautilus-vertical-chest':'등을 기댄 채 가슴 높이에서 밀어요. 인클라인 다음에도 핀으로 무게를 조금씩 조절하며 어깨가 들리지 않는 범위를 찾기 좋아요.',
  'paramount-triceps':'등을 기대고 굽은 바를 머리 뒤에서 머리 위로 올려요. 같은 팔 위치를 원하면 케이블 오버헤드, 팔을 올리기 불편하면 Cybex 일반형이나 푸시다운을 선택하세요.',
  'panatta-circular-lat':'팔꿈치를 옆구리로 내리는 원호에서 광배가 길어졌다 짧아지는지 확인하세요. 손목이 불편하면 회전 손잡이가 있는 Citadel도 맞춰 보세요.',
  'arsenal-multi-row':'두 갈래 중 바깥 위 사선 그립을 잡고 가슴 패드에 기대세요. 위팔을 45–60° 벌려 몸 옆까지 당겨요. 빈 기구도 무거우면 핀 방식 Cybex로 낮춰 연습하세요.',
  'cybex-eagle-nx-row':'가슴을 지지하고 핀으로 부하를 낮추기 편해요. 팔꿈치 경로를 바꿔 등 중앙을 찾고 싶을 때는 Arsenal의 다른 그립도 써 보세요.',
  'rear-delt-fly-machine':'가슴을 지지하고 위팔을 양옆으로 보내기 편해요. 손잡이 높이가 어깨에 맞지 않으면 케이블에서 높이와 폭을 바꿔 보세요.',
  'cybex-arm-curl':'위팔을 받쳐 몸의 반동을 줄여요. 이두 컬 기구임을 확인한 뒤 사용하고, 명판과 동작이 다르거나 축이 맞지 않으면 케이블 컬을 선택하세요.',
  'cybex-hack':'등과 골반을 패드에 붙이고 앞허벅지로 받는 깊이를 반복하기 좋아요. 뒤꿈치가 계속 들리면 펜듈럼의 다른 궤도를 시험해 보세요.',
  'lexco-masterpro-curl':'허벅지와 골반을 고정하고 허벅지 뒤가 길어진 자세로 시작해요. 종아리가 먼저 지치면 발목과 롤러를 확인하고 자리가 없을 때 라잉을 쓰세요.',
  'forward-leg-extension':'허벅지 앞을 위해 고관절을 고정하고 무릎만 펴요. 등록된 다른 기구에는 같은 동작이 없어 자리가 나면 돌아오는 편이 좋아요.',
  'combo-a-abduction':'앉아서 골반을 받치고 허벅지를 바깥으로 벌려요. 서서 할 때 균형이나 종아리가 먼저 힘들다면 다른 좌식 외전 기구가 편해요.',
  'nautilus-nitro-overhead-press':'등받이와 핀 중량을 이용해 허리를 젖히지 않고 어깨로 밀기 좋아요. 손목과 팔꿈치가 맞지 않으면 다른 손잡이 각도를 시험하세요.',
  'db-lateral':'팔이 올라가는 각도를 자유롭게 조절하고 케이블 대기를 줄여요. 몸을 흔들게 되면 무게를 낮추거나 지지대를 잡고 한 팔씩 해 보세요.',
  'technogym-pure-chest-press':'두 손잡이가 따로 움직여 가슴을 밀 때 양쪽 깊이를 맞추기 좋아요. 한쪽 어깨가 들리면 가벼운 핀 방식으로 비교해 보세요.',
  'pec-deck-fly':'팔꿈치 각도를 유지하고 가슴 앞에서 위팔을 모아 삼두로 밀어내는 동작을 줄여요. 시작 폭이 너무 넓으면 케이블로 조절하세요.',
  'cable-overhead':'위팔을 귀 옆에 두고 로프를 머리 위로 뻗어요. Paramount에서도 같은 자세로 등을 기대고 할 수 있어요. 팔을 올리기 불편하면 Cybex 일반형을 선택하세요.',
  'cable-pushdown':'위팔을 옆구리에 두고 손잡이를 허벅지 쪽으로 눌러요. 케이블이 사용 중이면 팔을 받치고 아래로 미는 Cybex 일반형을 먼저 확인하세요.',
  'cybex-triceps-arm-extension':'일반형은 앞쪽에 팔을 받치고 아래로 밀어요. 팔을 올리지 않고 하려면 케이블 푸시다운을, 머리 위로 펴려면 Paramount를 고르세요.',
  'hammer-iso-high-row':'가슴을 받치고 팔꿈치를 대각선 아래로 당겨 옆등과 등 위쪽을 함께 써요. 대안은 당기는 방향이 달라요.',
  'cable-rear':'어깨 높이에 맞게 풀리를 조절할 수 있어요. 팔을 접거나 몸을 흔들게 되면 가슴을 받칠 수 있는 리어 델트 머신이 편해요.',
  'gym80-pullover':'위팔 패드를 눌러 팔꿈치를 접는 동작을 줄여요. 로우에서 이두가 먼저 지치는 날에도 옆등을 연습하기 좋아요.',
  'db-curl':'양손이 독립적으로 움직여 손목이 편한 방향을 찾기 좋아요. 팔꿈치가 계속 앞으로 나가면 위팔을 받치는 암컬이 편해요.',
  'booty-hip-thrust':'등과 골반을 받쳐 엉덩이로 고관절을 펴는 동작에 집중하기 좋아요. 벨트와 발판이 맞지 않으면 스미스에서 거리를 조절하세요.',
  'cybex-45-legpress':'골반과 발뒤꿈치를 붙인 채 허벅지와 둔근으로 받아요. 빈 썰매도 무겁거나 골반이 말리면 핀 방식 수평 프레스로 깊이를 맞춰 보세요.',
  'booty-loaded-back-extension':'다리와 골반을 받쳐 고관절을 접을 때 허벅지 뒤와 엉덩이에 집중해요. 손으로도 부하를 받으니 그립이 먼저 풀리면 무게를 낮추세요.',
  'forward-combo-adduction':'허벅지 안쪽으로 패드를 모으는 자리예요. 시작 폭이 넓어 골반이 돌아가면 다른 좌식 내전 기구에서 좁게 시작하세요.'
 };
 // Shortlists for a busy station. Keep the direction of the movement, not just a broad
 // muscle bucket (e.g. hip abduction, leg curls and hip thrusts share one bucket).
 const preferred={
  'nautilus-vertical-chest':['hammer-horizontal','technogym-pure-chest-press','smith-bench'],
  'paramount-triceps':['cable-overhead','cybex-triceps-arm-extension','cable-pushdown'],
  'cybex-triceps-arm-extension':['cable-pushdown','paramount-triceps','cable-overhead'],
  'db-lateral':['standing-lateral-raise-machine','cable-lateral'],
  'db-curl':['cybex-arm-curl','cable-curl'],
  'cybex-prone-curl':['forward-lying-curl','lexco-masterpro-curl'],
  'hammer-incline':['smith-incline','barbell-incline'],
  'standing-lateral-raise-machine':['cable-lateral','db-lateral'],
  'technogym-pure-chest-press':['hammer-horizontal','nautilus-vertical-chest','smith-bench'],
  'cable-pushdown':['cybex-triceps-arm-extension','paramount-triceps'],
  'panatta-circular-lat':['hammer-front-lat','citadel-lat-pulldown','cable-lat-station'],
  'cybex-eagle-nx-row':['hammer-middle-row','arsenal-multi-row','hammer-selector-row'],
  'arsenal-multi-row':['cybex-eagle-nx-row','hammer-middle-row','hammer-selector-row'],
  'rear-delt-fly-machine':['cable-rear','cable-facepull'],
  'cybex-arm-curl':['cable-curl','db-curl','db-hammer'],
  'cybex-hack':['movement-pendulum','newtech-hack-press','rogers-power-squat'],
  'lexco-masterpro-curl':['cybex-prone-curl','forward-lying-curl'],
  'combo-a-abduction':['booty-standing-abductor','lexco-link-abductor','forward-combo-abduction'],
  'nautilus-nitro-overhead-press':['legend-shoulder-press','telju-shoulder-press','smith-shoulder'],
  'pec-deck-fly':['gymleco-incline-fly','cable-fly','decline-chest-fly'],
  'cable-overhead':['paramount-triceps','cybex-triceps-arm-extension'],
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
   // A dip is a press, not a like-for-like replacement for an elbow extension.
   if(short&&ids.length&&from.movementPattern==='삼두 신전')return ids.includes(e.id);
   return pattern(e)===pattern(from)||ids.includes(e.id);
  }).sort((a,b)=>rank(a)-rank(b));
  return short?list.slice(0,3):list;
 }
 window.GymInventory={entries:available,available,confirmed,reported,accessories,stations:window.ALLDAY_STATIONS,labels,types,catalog:'allday-gamil',
  alternatives,stationFit,
  // A visible title may change with better equipment identification. Records always use the original key.
  cardName(node){
   const label=node?.matches('.ex-nm')?node:node?.querySelector('.ex-nm');
   return label?.dataset.recordName||label?.textContent.trim()||'';
  },
  matches(e,q){
   return !q||[e.name,e.displayName,e.searchTerms,e.mus,...(e.aka||[])].some(s=>s?.toLowerCase().includes(q));
  },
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
