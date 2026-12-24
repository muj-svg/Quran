function home(){return `
<header class="todayDate"><time></time></header>
<main><button class="progress"><svg class="gauge" width="86" height="86" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle id="arc" cx="50" cy="50" r="44" pathLength="100"/><text x="50" y="58" text-anchor="middle"></text></svg><div>تقدم الحفظ<span dir="ltr"></span></div></button>
${cycleCard()}${linkingCard()}<div class="tasksTitle"><h2>مهام اليوم</h2><button aria-label="تفاصيل الورد والعرض الأسبوعي" onclick="go('wird')">التفاصيل ‹</button></div><div id="list"></div><button class="start" onclick="freeStart()"><svg viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></svg>التسميع الحر</button></main>`}
const $=id=>document.getElementById(id),key='ward-v1',backup=key+'-rollback',root=$('app')
let state,raw,locked=false,d=today(),a,screen='home',arg=0,stack=[],focusMode=false,timer,trial,tab='week'
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const toast=t=>{clearTimeout(timer);$('toast').hidden=false;$('toast').textContent=t;timer=setTimeout(()=>$('toast').hidden=true,3200)}
try{raw=localStorage.getItem(key);state=migrate(raw?JSON.parse(raw):{logs:{},checks:{}},d);if(raw&&!JSON.parse(raw).version)localStorage.setItem(key+'-original',raw)}
catch{locked=true;state=migrate({logs:{},checks:{}},d)}
function save(next=state,snapshot=false){
 try{
  if(locked&&next===state)throw Error()
  if(localStorage.getItem(key)!==raw){toast('تغيّرت البيانات في نافذة أخرى. أعد تحميل الصفحة');return false}
  if(snapshot)localStorage.setItem(backup,raw||JSON.stringify(state))
  const data=JSON.stringify(next);localStorage.setItem(key,data);state=next;raw=data;locked=false;return true
 }catch{if(raw&&!locked)state=migrate(JSON.parse(raw),today());toast('تعذر الحفظ. صدّر نسخة من الإعدادات');return false}
}
function ask(t,yes){
 const m=$('modal');m.innerHTML='<h3>تأكيد الإجراء</h3><p>'+esc(t)+'</p><div class="actions"><button class="btn" id="no">إلغاء</button><button class="btn primary" id="yes">تأكيد</button></div>'
 $('no').onclick=()=>m.close();$('yes').onclick=()=>{m.close();yes()};m.showModal()
}
const labels={drill:'تثبيت مستقل',manage:'إدارة المحفوظ السابق',mushaf:'المصحف',prior:'إضافة محفوظ سابق',home:'الرئيسية',wird:'الورد اليومي',plan:'الخطة',statsScreen:'تقدمي',settingsScreen:'الإعدادات',ghareeb:'غريب القرآن',fresh:'الحفظ',y:'تكرار الأمس',l:'الربط',r:'المراجعة',w:'العرض الأسبوعي',practice:'تكرار الحفظ',page:'سجل الوجه',weak:'مواضع الضعف',map:'خريطة المصحف',history:'سجل الإنجاز'}
const navs=['home','mushaf','plan','statsScreen','settingsScreen']
const btn=(t,fn,c='')=>'<button class="btn '+c+'" onclick="'+fn+'">'+t+'</button>'
const link=(t,k,p=0,c='')=>btn(t,"go('"+k+"',"+p+")",c)
const options=(items,val)=>items.map(([v,t])=>'<option value="'+v+'" '+(v==val?'selected':'')+'>'+t+'</option>').join('')
const span=p=>bounds[p-1].map(x=>x.join(' ')).join(' — ')
function ranges(ps){
 let out=[]
 for(let p of ps){let t=out.at(-1);if(t&&t[1]===p-1)t[1]=p;else out.push([p,p])}
 return out.map(([s,e])=>s===e?s:'\u2066'+s+'–'+e+'\u2069').join('، ')||'لا يوجد'
}
function go(k,p=0){
 if(k==='prior'||k==='manage')d=today();if(navs.includes(k)&&!(k==='mushaf'&&p)){stack=[];if(k==='home')d=today();trial=undefined}
 else stack.push([screen,arg,scrollY])
 screen=k;arg=p;focusMode=false;draw();scrollTo(0,0)
}
function back(){if(focusMode){toggleFocus();return}let [k,p,y]=stack.pop()||['home',0,0];screen=k;arg=p;draw();scrollTo(0,y)}
function setDay(n){if(!Number.isInteger(n)||n>today())return;d=n;draw()}
function dateBar(){return `<section class="flex">${btn('‹','setDay(d-1)')}<input aria-label="تاريخ الورد" type="date" max="${iso(today())}" value="${iso(d)}" onchange="setDay(day(this.value))">${btn('›','setDay(d+1)')}</section>`}
function draw(){
 a=plan(state,d);document.documentElement.dataset.theme=state.theme;document.body.classList.toggle('focus',focusMode)
 const active=['practice','fresh','l','r','w','y'].includes(screen)?'home':navs.includes(screen)?screen:stack[0]?.[0]
 let title=screen==='practice'&&practiceKind()==='y'?'تكرار الأمس':screen==='practice'?('تكرار الحفظ'):labels[screen]
 let content=screen==='mushaf'?reader():screen==='home'?home():`<header class="small"><button aria-label="رجوع" onclick="back()">›</button><h1>${title}</h1></header><main class="inner">${({manage:managePrior,prior:priorScreen,wird:daily,plan:plans,statsScreen:stats,settingsScreen:settings,practice,ghareeb:words,page:detail,weak:weakList,map:mapView,history:historyView}[screen]||tasks)()}</main>`
 root.innerHTML=content+'<nav>'+navs.map(k=>`<button class="${active===k?'active':''}" onclick="go('${k}')">${svgIcon(k==='mushaf'?'wird':k)}${k==='wird'?'الورد':labels[k]}</button>`).join('')+'</nav>'
 if(locked)root.insertAdjacentHTML('afterbegin','<section>تعذرت قراءة بياناتك. لم نستبدلها. افتح الإعدادات لتصديرها واستعادتها.</section>')
 if(screen==='home')drawHome()
 if(screen==='mushaf')mountReader()
 else clearBookURL()
}
function drawHome(){
 const find=s=>root.querySelector(s),total=a.total
 find('time').textContent=['islamic-umalqura','gregory'].map((c,i)=>new Intl.DateTimeFormat('ar-SA-u-ca-'+c+'-nu-latn',{weekday:i?undefined:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date())).join(' | ')
 find('.progress').onclick=()=>go('statsScreen')
 find('text').textContent=(total===604?100:Math.min(99,Math.round(total/604*100)))+'%'
 find('#arc').setAttribute('stroke-dasharray',total/604*100+' 100');find('#arc').style.opacity=total?1:0
 find('.progress span').textContent=total+' / 604'
 const counts=[a.fresh,a.y,a.l,a.r].map(x=>x.length)
 ;[['fresh','الحفظ'],['y','تكرار الأمس'],['l','الربط'],['r','المراجعة']].forEach(([key,label],i)=>{
 const b=document.createElement('button');b.className='row'
 const pic=[ '<path d="M5 2h9l5 5v15H5zM14 2v6h5M8 13h8M8 17h8"/>','<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l3 2"/>',taskIcons.l,icons.wird,icons.wird][i]
 b.innerHTML='<svg viewBox="0 0 24 24">'+pic+'</svg>'+label+'<b>'+counts[i]+'</b><svg viewBox="0 0 16 16"><path d="M11 2L5 8l6 6"/></svg>'
 b.onclick=()=>{go(key)};find('#list').append(b)
 })
}
function quota(){
 return `<section><h3>نصاب ${d===today()?'اليوم':iso(d)}</h3><div class="actions"><select id="quota" aria-label="النصاب">${options(seq(0,11).map(n=>[n,n||'توقف']),a.q)}</select>${btn('تطبيق','applyQuota()','primary')}</div><small>الصفر يوقف الجديد فقط. ${d===today()?'يستمر الاختيار حتى تغييره.':'التعديل لهذا التاريخ فقط.'}</small></section>`
}
function applyQuota(){
 const q=+$('quota').value
 state.targets[iso(d)]={q};if(d===today())Object.assign(state,{quota:q})
 if(save(state,true))toast('حُفظ النصاب');draw()
}
const checked=(k,p)=>k==='fresh'?a.done.includes(p):!!state.checks[ck(k==='w'?a.week:d,k,p)]
function daily(){return dateBar()+voiceButton('free')+quota()+'<section>'+['fresh','y','l','r','w'].map(k=>`<button class="line" onclick="go('${k}')"><div><strong>${labels[k]}</strong><small>${ranges(a[k])}</small></div><b dir="ltr">${a[k].filter(p=>checked(k,p)).length} / ${a[k].length} ‹</b></button>`).join('')+'</section>'+link('مواضع الضعف','weak',0,'full')}
function mark(k,ps,v){
 if(k==='fresh'){
 if(v&&ps.some(p=>previous(state,today()).full.has(p)))return toast('هذا الوجه محفوظ سابقًا')
 let pages=v?[...new Set([...a.done,...ps])].sort((x,y)=>x-y):a.done.filter(p=>!ps.includes(p))
 const next=structuredClone(state);next.targets[iso(d)]={q:a.planned}
 next.logs[iso(d)]={count:pages.length,pages}
 if(!save(next,true))return
 }else{
 for(let p of ps)state.checks[ck(k==='w'?a.week:d,k,p)]=v
 save()
 }
 draw()
}
function markAll(){
 const k=screen
 ask(k==='fresh'?'تأكيد إتمام جميع خطوات الدرس والتكرار خارج العداد؟':'هل أتممت جميع الأوجه؟',()=>mark(k,a[k],true))
}
function change(p,v){
 if(screen==='fresh'){draw();ask(v?'هل أنجزت خطوات الوجه وتكراره خارج العداد؟':'إلغاء إنجاز الوجه مع إبقاء سجل التكرار؟',()=>mark(screen,[p],v))}
 else mark(screen,[p],v)
}
const reviewAdvice=['','أعد حفظ موضع التعثر ثم كرره 5 مرات.','كرر الآيات التي تعثرت فيها 3 مرات.','صحّح مواضع الخطأ فقط.','اكتفِ بالمراجعة المعتادة مرة واحدة.']
function reviewHistory(p){
 const dated=Object.entries(state.assessments||{}).filter(([k])=>k.endsWith('|'+p)&&valid(k.slice(0,10))).map(([k,v])=>({...v,date:day(k.slice(0,10))})).sort((x,y)=>y.date-x.date)
 const legacy=!dated.length&&(state.notes[p]||state.ratings[p]||state.weak[p])?{score:state.ratings[p]||0,note:state.notes[p],issue:state.weak[p]}:null
 return {previous:dated.find(v=>v.date>=a.cycle-6&&v.date<a.cycle)||dated.find(v=>v.date<d)||state.legacyReviews?.[p]||legacy,current:dated.find(v=>v.date===d)}
}
function reviewBlock(p){
 const {previous:v,current:c}=reviewHistory(p)
 const label=v?.date==null?'تقييم سابق':v.date>=a.cycle-6&&v.date<a.cycle?'الجولة السابقة':'آخر تقييم سابق'
 const advice=reviewAdvice[(c||v)?.score]
 const summary=x=>'<b>'+esc(strength[x.score])+'</b>'+(x.issue?' · '+esc(x.issue):'')+(x.note?'<div class="reviewNote">'+esc(x.note)+'</div>':'')
 return `<div class="reviewBox">
 ${v?'<small>'+label+(v.date!=null?' · <bdi>'+iso(v.date)+'</bdi>':'')+'</small>'+summary(v):'<small>لا يوجد تقييم سابق</small>'}
 ${c?'<small>تقييم '+(d===today()?'اليوم':iso(d))+'</small>'+summary(c):''}
 ${advice?'<div class="tip">اقتراح · '+advice+'</div>':''}
 </div><div class="quick" aria-label="تقييم الوجه ${p}">${strength.slice(1).map((t,i)=>`<button aria-pressed="${c?.score===i+1}" onclick="quickRate(${p},${i+1})">${t}</button>`).join('')}</div>
 <button class="editReview" onclick="editReview(${p})">تعديل التقييم والملاحظات ‹</button>`
}
function quickRate(p,score,issue,note){
 const next=structuredClone(state),{previous,current}=reviewHistory(p),val={score,issue:issue??(score===4?'':current?.issue??previous?.issue??''),note:note??current?.note??''}
 next.assessments??={}
 if(previous&&previous.date==null){next.legacyReviews??={};next.legacyReviews[p]=previous}
 next.assessments[iso(d)+'|'+p]=val
 if(!Object.keys(next.assessments).some(k=>k.endsWith('|'+p)&&k.slice(0,10)>iso(d))){
  next.notes[p]=val.note;next.weak[p]=val.issue;next.ratings[p]=score
 }
 if(save(next,true)){
  $('modal').close()
  const el=$('rev'+p),top=el.getBoundingClientRect().top
  el.innerHTML=reviewBlock(p)
  scrollBy(0,el.getBoundingClientRect().top-top)
  toast('حُفظ تقييم الوجه '+p)
 }
}
function editReview(p){
 const {previous,current}=reviewHistory(p),v=current||previous||{}
 const m=$('modal')
 m.innerHTML=`<h3>تقييم الوجه ${p}</h3><label class="line">قوة الحفظ<select id="rscore">${options(strength.map((t,i)=>[i,t]),v.score||0)}</select></label>
 <label class="line">الخطأ<select id="rissue">${options(['','نسيان','تردد','تشابه آيات','ضعف الوصل','خطأ في الضبط'].map(t=>[t,t||'لا يوجد']),v.issue)}</select></label>
 <label>ملاحظات التسميع<textarea id="rnote" rows="3" maxlength="4000">${esc(current?.note)}</textarea></label>
 <div class="actions">${btn('إلغاء',"$('modal').close()")}${btn('حفظ التقييم',"quickRate("+p+",+$('rscore').value,$('rissue').value,$('rnote').value)",'primary')}</div>`
 m.showModal()
}

function enableActual(){
 ask('اعتماد الربط بالإنجاز من اليوم؟ تبقى الأوجه التي دخلت المراجعة، ويُحسب الربط المسجل للبقية. العودة للنظام السابق تتطلب استعادة نسخة سابقة.',()=>{
 const s=structuredClone(state)
 s.actual={start:iso(today()),old:[...plan(s,today()).mature],pass:{}}
 if(save(s,true)){draw();toast('تم تفعيل الربط بالإنجاز')}
 })
}
function confirmStable(p){
 ask('هل سمّعت الجزء المطلوب من الوجه '+p+' غيبًا بعد الانقطاع ووجدته ثابتًا؟ إن احتاج تثبيتًا اختر إلغاء واستمر في ربطه.',()=>{
 const s=structuredClone(state)
 ;(s.actual.pass[p]??=[]).push(d)
 if(save(s,true))draw()
 })
}
function linkBadge(p){
 const x=a.progress?.get(p)
 if(!x)return ''
 return '<small>أيام الربط المنجزة · '+Math.min(30,x.days.length)+' من 30</small>'+(x.ready===d+1?'<strong>يدخل المراجعة غدًا</strong>':x.needs?btn('تقييم الثبات بعد الانقطاع','confirmStable('+p+')','full'):'')
}
function tasks(){return (screen==="r"?cycleCard():"")+(a[screen]?.length?link('المصحف','mushaf',a[screen].find(p=>!checked(screen,p))||a[screen][0],'full'):'')+(["r","l","w"].includes(screen)&&a[screen].length?voiceButton(screen):"")+baseTasks()+(screen==="l"?reviewJournal("l"):"")}function baseTasks(){if(screen==="r"&&a.r.length)return sessionReview();return oldTasks()}
function oldTasks(){
 const k=screen,ps=a[k],n=ps.filter(p=>checked(k,p)).length
 return (k==='fresh'?quota():'')+`<section><h3>${({fresh:'الحفظ',y:'5 مرات غيبًا لكل وجه',l:'مرة واحدة غيبًا',r:'مراجعة الجولة غيبًا',w:'من السبت إلى الجمعة · '+iso(a.week)})[k]}</h3>
 <p>${ranges(ps)}</p>${['fresh','l'].includes(k)?edges(ps,k):''}${k==='r'?'<small>التقييم اختياري ولا يغيّر الورد. سجّل الإنجاز بعلامة ✓ أو بإتمام الجميع.</small>':''}<small>${ps.length?'التفاصيل المطلوبة تحت كل وجه':k==='fresh'&&!a.q?'الحفظ الجديد متوقف':'لا توجد أوجه مطلوبة'}</small>
 ${ps.length?'<div class="actions"><strong>المنجز '+n+' من '+ps.length+'</strong>'+(n<ps.length?btn('إتمام الجميع','markAll()'):'✓')+'</div>':''}</section>`+
 ps.map(p=>`<section><label class="line"><input type="checkbox" ${checked(k,p)?'checked':''} onchange="change(${p},this.checked)"><strong>الوجه ${p}</strong></label>${['fresh','l','r'].includes(k)?(ps.length>1?'<details><summary>حدود الوجه</summary>'+edges([p],k)+'</details>':''):'<small>'+portionLabel(p,k)+'</small>'}${k==='l'?linkBadge(p):''}${k==='r'?'<div id="rev'+p+'">'+reviewBlock(p)+'</div>':''}<div class="actions">${['fresh','y'].includes(k)?btn('العدّاد','begin('+p+')','primary'):''}${link('المصحف','mushaf',p)}${link('غريب القرآن','ghareeb',p)}${link(k==='w'?'ملاحظات الشيخ':'سجل الوجه','page',p)}</div></section>`).join('')
}
function begin(p){go('practice',p)}
const practiceKind=()=>stack.at(-1)?.[0]==='y'?'y':'fresh'
function record(){
 const mode=practiceKind()==='y'?5:'lesson'
 return state.practice[iso(d)+'|'+mode+'|'+arg]??={steps:{},count:0}
}
function steps(){return practiceKind()==='y'?[]:[['listen','السماع 3 مرات مع النظر في المصحف'],['tafsir','قراءة التفسير الميسر أو المختصر'],['learn','حفظ الوجه وتثبيته'],['audio','التسجيل غيبًا 3 مرات متتالية'],['verify','مراجعة التسجيلات الثلاثة مع المصحف وإعادتها كلها عند الخطأ أو التردد']]}
function practice(){
 const r=record(),goal=practiceKind()==='y'?5:Infinity,p=arg,next=bounds[p],parts=lesson(p,practiceKind()),join=next&&next[0][0]===parts.at(-1)?.name
 return `<div class="box center faceTitle"><h2>سورة ${parts[0]?.name||bounds[p-1][0][0]}</h2><strong>الوجه ${p}</strong>${practiceKind()==='fresh'&&!focusMode?'<details><summary>بداية الوجه ونهايته</summary>'+edges([p],'fresh')+'</details>':'<small>'+portionLabel(p,practiceKind())+'</small>'}</div>
 <div class="center">${btn(focusMode?'إنهاء التركيز':'وضع التركيز','toggleFocus()')}</div>
 <button class="dial" aria-label="زيادة التكرار" onclick="countBy(1)" style="--turn:${goal===5?100*r.count/goal:100}%"><div><b>${r.count}</b>${goal===5?'من 5':'تكرار'}<small>${r.count===goal?'اكتمل التكرار':'اضغط للتكرار'}</small></div></button>
 <div class="center">${btn('↶ تراجع','countBy(-1)')}</div>
 <div class="extra"><section class="connect"><details><summary>وصل الوجه</summary>${join?'صل آخر الوجه بالسطر الأول أو أكثر بحسب المعنى من الوجه '+(p+1)+' بدءًا من '+next[0].join(' '):'انتهت السورة. لا يلزم الوصل.'}</details>${link('المصحف','mushaf',p,'full')}${link('غريب القرآن','ghareeb',p,'full')}</section>
 ${steps().length?'<section class="prep"><details><summary>قبل التكرار · '+steps().filter(([id])=>r.steps[id]).length+' من 5</summary>'+([0,1,2].some(i=>r.steps[i])?'<small>النسخة السابقة · '+['قراءة الغريب','السماع','التسميع'].filter((_,i)=>r.steps[i]).join('، ')+'</small>':'')+steps().map(([id,t])=>`<label class="line"><input type="checkbox" ${r.steps[id]?'checked':''} onchange="record().steps['${id}']=this.checked;save();updateSteps()">${t}</label>`).join('')+'</details></section>':''}</div>
 ${btn('حفظ ومتابعة','finish()','full primary')}<small class="center">يُحفظ تقدم العداد تلقائيًا</small>`
}
function updateSteps(){document.querySelector('.prep summary').textContent='قبل التكرار · '+steps().filter(([id])=>record().steps[id]).length+' من 5'}
function toggleFocus(){focusMode=!focusMode;draw();scrollTo(0,0)}
function countBy(delta){
 const r=record(),goal=practiceKind()==='y'?5:Infinity
 r.count=Math.min(goal,Math.max(0,r.count+delta));if(!save()){draw();return}
 const dial=document.querySelector('.dial');dial.querySelector('b').textContent=r.count;dial.style.setProperty('--turn',(goal===5?100*r.count/goal:100)+'%');dial.querySelector('small').textContent=r.count===goal?'اكتمل التكرار':'اضغط للتكرار'
 if(r.count===goal&&delta>0)navigator.vibrate?.(40)
}
function finish(){
 const k=practiceKind(),r=record()
 if((k==='y'&&r.count<5)||steps().some(([id])=>!r.steps[id])){
 focusMode=false;draw();const prep=document.querySelector('.prep details');if(prep&&steps().some(([id])=>!r.steps[id])){prep.open=true;prep.scrollIntoView({block:'center'})}toast('حُفظ التقدم. أكمل التكرار والخطوات لاعتماد الوجه');return}
 focusMode=false;mark(k,[arg],true);back()
}
function words(){
 const p=arg
 return `<section class="center"><div class="flex">${btn('السابق','movePage(arg-1)')}<input type="number" aria-label="رقم الوجه" min="1" max="604" value="${p}" onchange="movePage(+this.value)">${btn('التالي','movePage(arg+1)')}</div><h2>الوجه ${p}</h2>${span(p)}</section>
 <section><h3>السراج في بيان غريب القرآن</h3><small>د. محمد الخضيري</small></section>`+siraj[p-1].map(([s,n,t])=>`<section><strong>${s} · الآية ${n}</strong><div class="reading">${esc(t)}</div></section>`).join('')+link('سجل الوجه','page',p,'full')
}
function movePage(n){if(int(n,1,604))arg=n;draw();scrollTo(0,0)}
const fmt=n=>new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}).format(new Date(n*86400000))
function plans(){
 const tabs='<div class="tabs">'+[['week','7 أيام'],['cycle','الجولة'],['sim','محاكاة']].map(([k,t])=>`<button class="${tab===k?'on':''}" onclick="tab='${k}';draw()">${t}</button>`).join('')+'</div>'
 if(tab==='cycle')return tabs+(a.groups.length?cycleCard()+a.groups.map((g,i)=>`<section><div class="flex"><strong>${fmt(a.days[i].date)}</strong>${i===a.index?'اليوم':i<a.index?'أُنجز '+reviewDays(a,d,state.checks).days[i].done.length+' من '+g.length:g.length}</div>${ranges(g)}</section>`).join(''):'<section>تبدأ الجولة الأولى '+(isFinite(a.base)?iso(a.base):'عند دخول أول وجه للمراجعة')+'</section>')+link('العرض الأسبوعي','w',0,'full')
 const q=tab==='sim'?trial??state.quota:state.quota
 let future=forecast(state,d,q)
 return tabs+(tab==='sim'?`<section><h3>تجربة نصاب من الغد</h3><label class="line">الأوجه اليومية<select onchange="trial=+this.value;draw()">${options(seq(0,11).map(v=>[v,v]),q)}</select></label>نهاية المسار المتوقعة · ${!a.left?'مكتمل':q?durationLabel(d,remainingDays(state,d,q)):'متوقف'}<small>محاكاة فقط، لا تغيّر إعداداتك.</small></section>`:'')+
 '<section><strong>الأيام السبعة القادمة</strong><small>من واقع المنجز حتى '+iso(d)+'، بافتراض إتمام الربط والمراجعة اليوم والالتزام من الغد.</small></section>'+
 future.map(f=>`<section><div class="flex"><strong>${fmt(f.d)}</strong><small>المجموع ${f.fresh.length+f.y.length+f.l.length+f.r.length}</small></div><details><summary>الجديد ${f.fresh.length} · الأمس ${f.y.length} · الربط ${f.l.length} · المراجعة ${f.r.length}</summary>${['fresh','y','l','r'].map(k=>'<p>'+labels[k]+' · '+ranges(f[k])+'</p>').join('')}</details></section>`).join('')
}
function stats(){
 const values=seq(d-6,7).map(i=>state.logs[iso(i)]?.count||0)
 return `<section><h2>تقدم الحفظ · <bdi dir="ltr">${(a.total/604*100).toFixed(1)}%</bdi></h2><progress max="604" value="${a.total}" style="width:100%;accent-color:#158461"></progress><p>${a.total} من 604 وجهًا</p></section>
 <div class="grid">${[['المنجز',a.covered.length],['السابق المدرج',a.total-a.covered.length],['المتبقي من البداية',a.left],['المتوسط اليومي',a.avg.toFixed(2)],['متوسط أيام الإنجاز',(a.covered.length/(a.a.length||1)).toFixed(2)],['الختم وفق المتوسط',!a.left?'مكتمل':!state.quota?'متوقف':a.avg?durationLabel(d,Math.ceil(a.left/a.avg)):'غير محدد'],['الربط',a.l.length],['في المراجعة',a.old.length]].map(([t,v])=>'<div class="box"><small>'+t+'</small><strong dir="auto">'+v+'</strong></div>').join('')}</div>
 <section><h3>الأوجه المنجزة في آخر 7 أيام</h3><div class="chart">${values.map((v,i)=>`<div>${v}<i style="height:${Math.max(3,95*v/Math.max(1,...values))}px"></i>${fmt(d-6+i).split('،')[0]}</div>`).join('')}</div></section>
 ${link('خريطة المصحف','map',0,'full primary')}${link('مواضع الضعف','weak',0,'full')}${link('سجل الإنجاز','history',0,'full')}`
}
function historyView(){return reviewJournal()+reviewJournal("l")+pastHistory()}function pastHistory(){return Object.keys(state.logs).sort().reverse().map(k=>`<section><strong>${k} · حفظ</strong><p>${ranges(state.logs[k].pages)}</p>${btn('استعراض الورد',"d=day('"+k+"');go('wird')")}</section>`).join('')||'<section>لا يوجد إنجاز مسجل بعد</section>'}
const stages=['لم يبدأ','درس اليوم','الأمس','الربط','المراجعة','محفوظ سابق','فائت','محفوظ جزئي'],strength=['لم يُقيّم','ضعيف','يحتاج تثبيتًا','جيد','متقن']
function stage(p){
 if(a.pre.parts.has(p)&&!a.pre.full.has(p)&&!a.covered.includes(p))return 7
 if(a.days?.some(t=>t.pages?.includes(p)))return a.pre.full.has(p)?5:4
 if((a.miss.includes(p)||a.groups.slice(0,a.index).some(g=>g.includes(p)))&&!seq(a.cycle,d-a.cycle+1).some(n=>state.checks[ck(n,'r',p)]))return 6
 if(a.fresh.includes(p))return 1
 if(a.y.includes(p))return 2
 if(a.l.includes(p))return 3
 if(a.old.includes(p))return a.pre.full.has(p)?5:4
 return 0
}
function mapView(){
 return '<section>'+link('إضافة محفوظ سابق','prior',0,'full')+stages.map((t,i)=>'<span class="chip c'+i+'">'+t+'</span>').join('')+'<small>اختر الوجه لعرض سجله وغريب القرآن.</small></section><div class="map">'+seq(1,604).map(p=>`<button aria-label="الوجه ${p} ${stages[stage(p)]}" class="c${stage(p)}" onclick="go('page',${p})">${p}</button>`).join('')+'</div>'
}
function weakList(){return spotList(false)+reviewJournal('drill')+voiceStats()+sessionLog()+legacyWeak()}
function legacyWeak(){
 return '<section><h3>مراجعة إضافية</h3><small>لا تغيّر ورد تكرار</small>'+seq(1,604).filter(p=>state.weak[p]||[1,2].includes(state.ratings[p])).map(p=>`<button class="line" onclick="go('page',${p})">الوجه ${p} · ${esc(state.weak[p]||strength[state.ratings[p]])} ‹</button>`).join('')+'</section>'+link('اختر من الخريطة','map',0,'full')
}
function detail(){
 let p=arg,index=stage(p),log=a.a.find(l=>l.pages.includes(p)),events=Object.keys(state.checks).filter(k=>k.endsWith('|p'+p)&&state.checks[k]&&day(k.slice(0,10))<=d).sort().reverse()
 const base=Math.min(a.pre.base,a.first+32||Infinity)
 const enter=a.pre.times.get(p)??(log?base+6*Math.max(0,Math.ceil((log.d+27-base)/6)):Infinity)
 return `<section><span class="chip c${index}">${stages[index]}</span><h2>الوجه ${p}</h2>${span(p)}${priorInfo(p)}${link('المصحف','mushaf',p,'full')}${link('غريب القرآن','ghareeb',p,'full')}</section>
 <section><h3>تقييم التسميع</h3><label class="line">قوة الحفظ<select id="rating">${options(strength.map((t,i)=>[i,t]),state.ratings[p]||0)}</select></label>
 <label class="line">موضع الضعف<select id="weak">${options(['','نسيان','تردد','تشابه آيات','ضعف الوصل','خطأ في الضبط'].map(t=>[t,t||'لا يوجد']),state.weak[p])}</select></label>
 <label>ملاحظات الشيخ<textarea id="note" rows="3" maxlength="4000">${esc(state.notes[p])}</textarea></label>${btn('حفظ التقييم','rate()','primary full')}</section>
 <section><details><summary>تاريخ التقييمات</summary>${Object.entries(state.assessments||{}).filter(([k])=>k.endsWith('|'+p)).sort().reverse().map(([k,v])=>'<p>'+esc(k.split('|')[0])+' · '+esc(strength[v.score])+' · '+esc(v.issue)+'</p><small>'+esc(v.note)+'</small>').join('')||'لا توجد تقييمات مسجلة'}</details></section>
 <section><h3>التسلسل الزمني</h3>${log?'الإنجاز · '+iso(log.d)+'<br>بداية الربط · '+iso(log.d+2)+'<br>':''}${isFinite(enter)?'بداية المراجعة · '+iso(enter):''}<p>مرات المراجعة المسجلة · ${events.filter(k=>k.includes('|r|')).length}</p>${events.map(k=>'<div class="line">'+k.slice(0,10)+' · '+(labels[k.split('|')[1]]||'')+'</div>').join('')}</section>`
}
function rate(){
 const next=structuredClone(state)
 next.notes[arg]=$('note').value;next.weak[arg]=$('weak').value;next.ratings[arg]=+$('rating').value
 next.assessments??={};next.assessments[iso(d)+'|'+arg]={note:next.notes[arg],score:next.ratings[arg],issue:next.weak[arg]}
 if(save(next,true)){draw();toast('حُفظ التقييم')}
}
function settings(){
 return `<section><strong>المحفوظ السابق</strong><small>أضف سورة أو أوجهًا متفرقة إلى المراجعة دون إعادة حفظها.</small>${link('إضافة محفوظ سابق','prior',0,'full primary')}${link('إدارة المحفوظ السابق','manage',0,'full')}</section><section><h3>إعداد المسار</h3><label class="line">وجه البداية<input type="number" id="start" value="${state.start}" min="1" max="604"></label>
 <label class="line"><input id="prior" type="checkbox" >أضف كل ما قبل البداية كمحفوظ سابق</label>
 <small>ترك الخيار فارغًا يحافظ على المحفوظ المسجّل دون إضافة.</small><label class="line"><input id="ending" type="checkbox" ${state.ending?'checked':''}>تجميع الأوجه الأخيرة وفق الجدول الأصلي</label><small>للمسار المنتظم من الوجه 1 فقط، دون تجاوز 604.</small>
 <label class="line">المظهر<select id="theme" onchange="state.theme=this.value;save();draw()">${options([['auto','تلقائي'],['light','فاتح'],['dark','داكن']],state.theme)}</select></label>
 ${btn('حفظ الإعدادات','configure()','primary full')}</section>${quota()}
 <section><h3>الربط بالإنجاز</h3><small>خيار إضافي على خطة تكرار. يبدأ الربط بعد تكرار الأمس، ويُحتسب مرة في اليوم لكل وجه. بعد 30 يوم ربط يدخل الوجه المراجعة في اليوم التالي. بعد انقطاع 7 أيام متتالية يلزم تأكيد الثبات. قد يزيد الورد عند استمرار الحفظ مع تفويت الربط.</small>
 ${state.actual?'<strong>مفعّل منذ '+state.actual.start+'</strong>':btn('تفعيل الربط بالإنجاز','enableActual()','full primary')}</section>
 ${offlineControls()}${voiceSettings()}<section><h3>بياناتي</h3><small>تبقى محليًا على هذا الجهاز. احتفظ بنسخة خارجية قبل حذف التطبيق أو بيانات المتصفح.</small>${btn('تصدير نسخة احتياطية','download()','full')}
 <label class="upload">استعادة من ملف<input type="file" accept=".json,application/json" hidden onchange="importData(this.files[0]);this.value=''"></label>
 ${btn('الرجوع إلى آخر نسخة محلية','rollback()','full')}</section>
 <section><details><summary>منهجية تكرار وحساب الورد</summary><p>توحيد المسار والعدّاد المفتوح تخصيص خارج المنهج الأصلي. تكرار الأمس 5 مرات. الربط مرة غيبًا والمراجعة كل 6 أيام وفق الجدول الزمني افتراضيًا. يبدأ الأسبوع السبت.</p><p>النصاب من 0 إلى 10 أوجه. التغيير والتوقف وتجميع الفائت والتقييم والعرض الأسبوعي والمحاكاة توسعات تنظيمية. عند التوقف يستمر احتساب الأيام، ويُقدَّم الفائت في الجولة التالية دون مضاعفة.</p><p>التحقق من التسجيل والتفسير يدوي. التقييم يحدده المستخدم.</p></details>
 <small>نصوص الآيات بالرسم العثماني · <a href="https://quran.com/">Quran.com</a> · خط أميري قرآن<br>السراج في بيان غريب القرآن · د. محمد الخضيري<br>المصدر <a href="https://quranpedia.net">الموسوعة القرآنية quranpedia.net</a> · 2026-08-10</small><small id="net">الإصدار 18.8.0 · ${navigator.onLine?'متصل':'دون اتصال'}</small></section>`
}
function download(){
 const blob=new Blob([locked?raw:JSON.stringify(state)],{type:'application/json'}),anchor=document.createElement('a')
 anchor.href=URL.createObjectURL(blob);anchor.download='ward-backup-'+iso(today())+'.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(anchor.href),30000)
}
function restore(text){
 try{
 const next=migrate(JSON.parse(text),today())
 ask('استبدال السجل ببيانات '+Object.keys(next.logs).length+' يومًا؟ ستُحفظ نسخة محلية للرجوع.',()=>{if(save(next,true)){d=today();go('home');toast('تمت الاستعادة')}})
 }catch{toast('النسخة غير صالحة. لم تتغير بياناتك')}
}
async function importData(file){if(file)try{restore(await file.text())}catch{toast('تعذرت قراءة الملف')}}
function rollback(){let b=localStorage.getItem(backup)||localStorage.getItem(key+'-original');if(b)restore(b);else toast('لا توجد نسخة سابقة')}
let last=today()
function midnight(){let now=today();if(now!==last&&d===last){if(voice?.list&&voice.tap&&!voice.items)pauseVoice();d=now;if(screen!=='mushaf')go('home');toast('بدأ يوم جديد')}last=now}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&focusMode)toggleFocus()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)midnight()})
setInterval(midnight,30000)
function sessionReview(){
 const ps=a.r,n=ps.filter(p=>checked('r',p)).length
 return `<section class="session"><small>مراجعة الجولة غيبًا · ${iso(d)}</small><h3>الأوجه ${ranges(ps)}</h3>
 ${edges(ps,'r')}
 <progress value="${n}" max="${ps.length}"></progress><strong>المنجز ${n} من ${ps.length}</strong>
 ${n<ps.length?btn('أتممت الورد كاملًا','markAll()','full primary')+btn('توقفت عند وجه','stopPage()','full'):state.noVoice===false?nextButton():''}
 </section><section><strong>تقييم الورد</strong><small>اختياري · تبقى مواضع الضعف مستقلة</small>
 <div class="quick">${strength.slice(1).map((s,i)=>`<button aria-pressed="${state.overall?.[iso(d)]===i+1}" onclick="setOverall(${i+1})">${s}</button>`).join('')}</div></section>
 ${reviewJournal()}${spotList(true)}
 <section><details><summary>تفاصيل الأوجه والغريب والملاحظات</summary>${oldTasks().split('</section>').slice(1).join('</section>')}</details></section>`
}
function setOverall(v){
 const s=structuredClone(state);s.overall??={};s.overall[iso(d)]=v;delete s.autoId
 if(save(s,true)){draw();toast('حُفظ التقييم العام')}
}
function stopPage(){
 const m=$('modal')
 m.innerHTML=`<h3>آخر وجه أتممته</h3><select id="until">${options(a.r.map(p=>[p,p+' · '+portionLabel(p,'r')]),a.r.find(p=>!checked('r',p)))}</select><small>سيُسجّل ما سبق هذا الوجه معه ضمن ورد اليوم.</small><div class="actions">${btn('إلغاء',"$('modal').close()")}${btn('تسجيل',"$('modal').close();mark('r',a.r.slice(0,$('until').selectedIndex+1),true)",'primary')}</div>`;m.showModal()
}
function matches(z,p){
 return z.i===-1?p>=z.l&&p<=z.h:lesson(p,'r').some(x=>x.i===z.i&&x.from<=z.h&&(x.to==='آخرها'||x.to>=z.l))
}
function spotList(session){
 let active='',past=''
 for(const [j,z] of (state.spots||[]).entries()){
 const hist=z.log.filter(h=>!session||h.date<=iso(d)),last=hist.at(-1)
 if(!last||session&&(last.score>2||!a.r.some(p=>matches(z,p))))continue
 const title=z.i===-1?(z.l===z.h?'الوجه ':'الأوجه ')+z.l+(z.l===z.h?'':' – '+z.h):names[z.i]+(z.l===1&&z.h===lengths[z.i]?' كاملة':' '+z.l+' – '+z.h)
 let row=`<div class="spot"><div class="line"><strong>${title}${last.score<=2&&z.streak?' · '+Number(z.streak)+' من 3':''}</strong>${btn(strength[last.score]+' ‹','spotEditor('+j+')')}</div>${last.score<=2&&state.noVoice===false?btn('تسميع هذا الموضع','weakStart('+j+')','full'):''}<details><summary>سجل التقييم · ${hist.length}</summary>${voiceLog(j,hist)}${hist.filter(h=>!h.voice).map(h=>'<small>'+h.date+' · '+strength[h.score]+'</small>').join('')}</details></div>`
 if(last.score<=2)active+=row;else past+=row
 }
 return `<section id="spotsHere"><h3>مواضع تحتاج إلى تثبيت</h3><small>تظهر مع وردها دون زيادة النصاب</small>${active}${btn('＋ تحديد مواضع الضعف','spotEditor()','full')}${past?'<details><summary>مواضع تحسنت</summary>'+past+'</details>':''}</section>`
}
function spotEditor(j=-1){
 const m=$('modal'),z=state.spots?.[j],p=a.r[0]||1
 m.innerHTML=`<h3>${z?'إعادة تقييم الموضع':'تحديد موضع الضعف'}</h3>
 ${z?'':`<select id="kind" onchange="spotFields()"><option>بالآيات</option><option>بالأوجه</option><option>سورة كاملة</option></select>
 <select id="chapter" onchange="spotFields()">${options(names.map((n,i)=>[i,n]),screen==='r'?lesson(p,'r')[0].i:0)}</select>
 <div class="actions" id="limits"><label>من<input type="number" inputmode="numeric" id="low"></label><label>إلى<input type="number" inputmode="numeric" id="high"></label></div>`}
 <label>التقييم<select id="severity">${options(strength.slice(1,z?5:3).map((s,i)=>[i+1,s]),z?.log.at(-1).score||2)}</select></label><small id="warning"></small>
 <div class="actions">${btn('إلغاء',"$('modal').close()")}${btn('حفظ','commitSpot('+j+')','primary')}</div>`
 if(!z)spotFields();m.showModal()
}
function spotFields(){
 const k=$('kind').selectedIndex,i=+$('chapter').value
 $('chapter').hidden=k===1;$('limits').style.display=k===2?'none':'flex'
 $('low').value=$('high').value=screen==='r'?(k===1?a.r[0]:a.r.flatMap(p=>lesson(p,'r')).find(x=>x.i===i)?.from||1):1
}
function commitSpot(j){
 const s=structuredClone(state);s.spots??=[]
 let z=s.spots[j]
 if(!z){
 const k=$('kind').selectedIndex,i=k===1?-1:+$('chapter').value,max=i<0?604:lengths[i],l=k===2?1:+$('low').value,h=k===2?max:+$('high').value
 if(!int(l,1,max)||!int(h,l,max))return $('warning').textContent='اختر نطاقًا مرتبًا من 1 إلى '+max
 z=s.spots.find(x=>x.i===i&&x.l===l&&x.h===h)
 if(!z){z={i,l,h,log:[]};s.spots.push(z)}
 if(screen==='r'&&!a.r.some(p=>matches(z,p)))return $('warning').textContent='الموضع خارج وردك. أضفه من تقدمي ← مواضع الضعف.'
 }
 z.streak=0;delete z.round;delete z.cover;z.log.push({date:iso(d),score:+$('severity').value});z.log.sort((x,y)=>x.date.localeCompare(y.date))
 if(save(s,true)){$('modal').close();draw();toast('تم حفظ الموضع')}
}

if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>toast('تعذر تجهيز العمل دون اتصال'))
function reviewDays(p,dayIndex,checks){
 const reviewed=new Set(),pool=new Set([...p.old,...p.miss])
 const days=p.groups.map((group,i)=>{
  const {date,pages}=p.days[i]
  const done=pages||group.filter(page=>date<=dayIndex&&checks[ck(date,'r',page)])
  if(date<=dayIndex)for(const page of pool)if(pages?pages.includes(page):checks[ck(date,'r',page)])reviewed.add(page)
  const status=date>dayIndex?'next':!group.length?'empty':done.length===group.length?'ok':date===dayIndex?'now':'late'
  return {date,group,done,status}
 })
 return {days,total:pool.size,done:reviewed.size,index:p.index+1,number:1+(p.round-p.base)/6}
}
// Rank only pages currently assigned by plan(). Never advance the review cursor here.
function nearestLink(){
 const pages=new Set(a.l)
 if(a.progress){
  const candidates=a.l.map(p=>[p,a.progress.get(p)]).filter(([,x])=>x&&!x.needs)
  candidates.sort(([,x],[,y])=>x.ready-y.ready||y.days.length-x.days.length||x.first-y.first)
  return candidates[0]?.[0]
 }
 // In calendar mode the earliest memorized page is eligible first, with ties possible.
 return a.a.flatMap(entry=>entry.pages).find(p=>pages.has(p))
}
function linkingCard(){
 const total=a.l.length,done=a.l.filter(p=>checked('l',p)).length
 const nearest=nearestLink()
 return `<button class="roundBox linkSummary" onclick="go('l')">
 <span class="roundHead"><strong>الربط اليومي</strong><b>${total===1?'وجه واحد':total===2?'وجهان':total+' '+(total>=3&&total<=10?'أوجه':'وجهًا')}</b></span>
 ${total?`<span class="linkMeter"><span style="width:${100*done/total}%"></span></span>
 <span class="roundFoot"><span>المنجز اليوم <b>${done}</b> من <b>${total}</b></span><span>المتبقي <b>${total-done}</b></span></span>
 <span class="linkNext">${nearest?'<span>أقرب وجه للانتقال إلى المراجعة</span><b>الوجه '+nearest+' ‹</b>':'تقييم الثبات مطلوب قبل الانتقال ‹'}</span>`:'<small>لا توجد أوجه للربط اليوم</small>'}
 </button>`
}
function cycleCard(){
 if(!a.groups.length)return '<section class="roundBox">تبدأ دورة المراجعة '+(Number.isFinite(a.base)?fmt(a.base):'عند دخول أول وجه للمراجعة')+'</section>'
 const c=reviewDays(a,d,state.checks)
 const head=screen==='home'?`<button class="roundHead reviewHeading" onclick="tab='cycle';go('plan')">`:'<div class="roundHead">'
 const dateText=n=>new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn',{day:'numeric',month:'long',timeZone:'UTC'}).format(n*86400000)
 const titles={ok:'مكتمل',late:'غير مكتمل',empty:'بلا ورد',next:'متوقع',now:'قيد الإنجاز'}
 return `<section class="roundBox" aria-label="دورة المراجعة">
 ${head}<strong>دورة المراجعة ${c.number}</strong><b>اليوم ${c.index} من 6</b>${screen==='home'?'</button>':'</div>'}
 <div class="roundDates">${dateText(a.cycle)} – ${dateText(a.days[5].date)}</div>
 <div class="roundDays">${c.days.map(({date,status},i)=>`<button class="rd-${status}" ${i===a.index?'aria-current="step"':''} aria-label="اليوم ${i+1}، ${titles[status]}" onclick="cycleDay(${i})"><span>${i+1}${status==='ok'?' ✓':status==='late'?' !':''}</span></button>`).join('')}</div>
 <div class="roundFoot"><span>راجعت <b>${c.done}</b> من ${c.total} وجهًا</span><span>المتبقي <b>${c.total-c.done}</b></span></div></section>`
}
function cycleDay(i){
 const {date,group,done,status}=reviewDays(a,d,state.checks).days[i],m=$('modal')
 const pending=group.filter(n=>!done.includes(n)),future=date>d
 m.innerHTML=`<h3>اليوم ${i+1} من 6</h3><small>${fmt(date)}</small>
 <p>${future?'الورد المتوقع':status==='empty'?'لا مراجعة مقررة':status==='late'?'غير مكتمل':status==='ok'?'مكتمل':'ورد المراجعة'}${group.length?' · '+group.length+' أوجه':''}</p>
 ${group.length?'<strong>الأوجه '+ranges(group)+'</strong>':''}
 ${future?'<small>قد يتغيّر بحسب الإنجاز.</small>':group.length?'<p>المنجز '+done.length+' من '+group.length+'</p>'+(done.length?'<small>تمت مراجعة الأوجه '+ranges(done)+'</small>':'')+(pending.length?'<small>غير المنجز في هذا اليوم '+ranges(pending)+'</small>':''):''}
 ${group.length?'<details><summary>بداية الورد ونهايته</summary>'+edges(group,'r')+'</details>':''}
 ${i===a.index&&screen!=='r'&&group.length?btn('فتح المراجعة',"$('modal').close();go('r')",'primary full'):''}
 ${btn('إغلاق',"$('modal').close()",'full')}`
 m.showModal();m.scrollTop=0
}

// Use calendar months (clamped at month end) and whole civil days.
function durationLabel(start,n){
 const date=new Date(start*86400000),end=start+n
 function after(months){
  const y=date.getUTCFullYear(),m=date.getUTCMonth()+months
  return Date.UTC(y,m,Math.min(date.getUTCDate(),new Date(Date.UTC(y,m+1,0)).getUTCDate()))/86400000
 }
 let months=Math.floor(n/30.4375)
 while(after(months)>end)months--
 while(after(months+1)<=end)months++
 const days=end-after(months)
 const parts=[[Math.floor(months/12),'سنة','سنتان','سنوات'],[months%12,'شهر','شهران','أشهر'],[Math.floor(days/7),'أسبوع','أسبوعان','أسابيع'],[days%7,'يوم','يومان','أيام']]
 const text=parts.filter(([i])=>i).map(([i,u,b,p])=>i===1?u:i===2?b:i+' '+(i<=10?p:u)).join(' و')
 return '<bdi>'+iso(end)+'</bdi><small>المدة بالأيام · '+n+(n>=7?'<br>'+text:'')+'</small>'
}
function remainingDays(s,date,q){
 if(!s.ending||s.start!==1||q>3||a.a.length&&a.a.at(-1).d!==date)return Math.ceil(a.left/q)
 // Simulate only the final grouping, using plan() itself for its eligibility.
 const sim={...s,quota:q,logs:{...s.logs}}
 let n=0,ptr=a.covered.length+1
 if(a.left!==605-ptr||!a.a.every((l,i)=>l.d===date-a.a.length+i+1&&l.pages.every((p,j)=>p===(i?a.a[i-1].pages.at(-1)+1:1)+j)))return Math.ceil(a.left/q)
 while(ptr<595&&ptr<=604){
  const pages=seq(ptr,q);sim.logs[iso(date+(++n))]={pages,count:q};ptr+=q
 }
 while(ptr<=604&&n<604){
  const f=plan(sim,date+(++n))
  if(!f.fresh.length)return Math.ceil(a.left/q)
  sim.logs[iso(date+n)]={pages:f.fresh,count:f.fresh.length};ptr+=f.fresh.length
 }
 return n
}
function freeStart(){
 if(state.noVoice===false)return openVoice('free')
 ask('تفعيل التسميع على الجهاز؟ يحتاج تجهيز المحرك أول مرة إلى نحو 49 ميجابايت.',()=>{if(save({...state,noVoice:false}))openVoice('free')})
}
const bookColors=['#bb852c','#228165','#5784cb','#b55667','#936bb7']
const ribbon='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="M5 22V4Q5 2 7 2H17Q19 2 19 4V22L12 17Z"/></svg>'
const pageName=p=>[...new Set(bounds[p-1].map(x=>x[0]))].join(' – ')
const bookBase='https://files.quran.app/hafs/madani/width_1024/'
const imageStore='ward-madani-1024-'+new URL('.',location.href).href
const bookImg=p=>bookBase+'page'+String(p).padStart(3,'0')+'.png'
let bookURL,bookLoad=0
function clearBookURL(){bookLoad++;if(bookURL)URL.revokeObjectURL(bookURL);bookURL=null}
function reader(){
 if(!int(arg,1,604))arg=state.bookPage||1
 const mark=state.bookmarks?.find(b=>b.page===arg)
 return `<div id="reader" class="${focusMode?'quiet':''}">
 <div class="bookTop"><button aria-label="رجوع" onclick="back()">›</button><button onclick="bookJump()">${pageName(arg)} ⌄</button>
 <button aria-label="فواصلي" style="color:${mark?bookColors[mark.color]:'#ecd6a2'}" onclick="bookMarks()">${ribbon}</button></div>
 <div id="paper" tabindex="0" role="button" aria-label="تبديل وضع التركيز"><img id="scan" alt="صفحة ${arg}" referrerpolicy="no-referrer" hidden><div id="plain" class="ayah"></div></div>
 <div class="pageMove"><button aria-label="الصفحة السابقة" onclick="turn(-1)" ${arg===1?'disabled':''}>›</button><button onclick="bookJump()">${arg} <small>من 604</small></button><button aria-label="الصفحة التالية" onclick="turn(1)" ${arg===604?'disabled':''}>‹</button></div>
 <div class="bookTools"><button onclick="bookMarks()">${ribbon} فواصلي</button><button onclick="editMark()">＋ إضافة فاصل</button></div></div>`
}
function turn(delta){
 if(!int(arg+delta,1,604))return
 arg+=delta;draw();scrollTo(0,0)
}
function toggleBook(){
 focusMode=!focusMode;document.body.classList.toggle('focus',focusMode)
 $('reader').classList.toggle('quiet',focusMode);scrollTo(0,0)
}
function plainPage(p){
 return portions[p].map(t=>{
  const n=t.to==='آخرها'?lengths[t.i]:t.to
  const b=t.from===1?'<strong>سورة '+t.name+'</strong>'+(t.i!==0&&t.i!==8?'<div>'+edgeText['1:1']+'</div>':''):''
  return b+seq(t.from,n-t.from+1).map(a=>edgeText[(t.i+1)+':'+a]+' ﴿'+a+'﴾').join(' ')
 }).join('<br>')
}
async function mountReader(){
 clearBookURL()
 const ticket=bookLoad,p=arg,img=$('scan'),paper=$('paper'),plain=$('plain')
 if(!locked&&state.bookPage!==p)save({...state,bookPage:p})
 let start,swiped=0
 paper.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null}
 paper.ontouchend=e=>{
  if(!start||e.touches.length)return
  const x=e.changedTouches[0].clientX-start.clientX,y=e.changedTouches[0].clientY-start.clientY
  if(Math.abs(x)>55&&Math.abs(x)>1.6*Math.abs(y)){swiped=Date.now();turn(Math.sign(x))}
  start=null
 }
 paper.onclick=()=>{if(Date.now()-swiped>400&&!getSelection()?.toString())toggleBook()}
 paper.onkeydown=e=>{if(e.key==='Enter')toggleBook();if(e.key==='ArrowLeft')turn(1);if(e.key==='ArrowRight')turn(-1)}
 plain.textContent='تحميل الصفحة…'
 function fallback(){
  if(ticket!==bookLoad)return
  plain.innerHTML='<small>عرض نصي · صورة الصفحة غير متاحة</small>'+plainPage(p);paper.classList.add('textPage')
 }
 img.onload=()=>{if(ticket===bookLoad){plain.hidden=true;img.hidden=false;paper.classList.remove('textPage')}}
 img.onerror=fallback
 try{
  const c=await caches.open(imageStore),r=await c.match('madani-'+p)
  if(r){
   const blob=await r.blob()
   if(ticket===bookLoad)img.src=bookURL=URL.createObjectURL(blob)
   return
  }
 }catch{}
 if(ticket!==bookLoad)return
 if(!navigator.onLine)return fallback()
 img.src=bookImg(p)
 setTimeout(()=>{if(img.hidden)fallback()},5500)
}
function bookDialog(html){
 const m=$('modal')
 m.innerHTML=html+btn('إغلاق',"$('modal').close()",'full')
 if(!m.open)m.showModal()
 m.scrollTop=0
}
function bookJump(){
 bookDialog(`<h3>انتقل إلى</h3><label>السورة<select class="full" onchange="if(this.value)jumpPage(+this.value)"><option value="">اختر السورة</option>${names.map((name,i)=>'<option value="'+portions.findIndex(t=>t?.some(x=>x.i===i))+'">'+(i+1)+' · '+name+'</option>').join('')}</select></label>
 <label class="line">رقم الصفحة<input id="jumpPage" type="number" inputmode="numeric" min="1" max="604" required value="${arg}"></label>
 ${btn('انتقال',"jumpPage(+$('jumpPage').value)",'primary full')}${btn('غريب القرآن',"$('modal').close();go('ghareeb',arg)",'full')}`)
}
function jumpPage(p){
 if(!int(p,1,604))return $('jumpPage')?.reportValidity()
 $('modal').close();arg=p;draw();scrollTo(0,0)
}
function bookMarks(){
 const marks=state.bookmarks||[]
 bookDialog('<h3>فواصلي الشخصية</h3>'+(marks.map((b,i)=>`<div class="markRow"><button onclick="jumpPage(${b.page})"><span style="color:${bookColors[b.color]}">${ribbon}</span><span>${esc(b.name)}<small>${pageName(b.page)} · ص ${b.page}</small></span></button><button aria-label="تعديل ${esc(b.name)}" onclick="editMark(${i})">•••</button></div>`).join('')||'<p>احفظ موضعك باسم تختاره، مثل تلاوة الفجر أو درس التفسير.</p>')+btn('＋ إضافة فاصل في الصفحة '+arg,'editMark()','full primary'))
}
function editMark(i=-1){
 const b=state.bookmarks?.[i]||{page:arg,name:'',color:(state.bookmarks?.length||0)%5}
 bookDialog(`<h3>${i<0?'إضافة فاصل':'تعديل الفاصل'}</h3><form id="bookForm">
 <label>اسم الفاصل<input class="full" id="bookName" maxlength="60" required value="${esc(b.name)}" placeholder="تلاوة الفجر"></label>
 <div class="picks">${bookColors.map((c,n)=>`<label style="color:${c}"><input type="radio" name="shade" aria-label="${['ذهبي','أخضر','أزرق','أحمر','بنفسجي'][n]}" value="${n}" ${n===b.color?'checked':''}>${ribbon}</label>`).join('')}</div>
 <label class="line">الصفحة<input id="markPage" type="number" min="1" max="604" inputmode="numeric" required value="${b.page}"></label>
 ${b.page!==arg?'<button class="btn full" type="button" onclick="document.getElementById(\'markPage\').value=arg">نقل إلى الصفحة الحالية · '+arg+'</button>':''}
 <button class="btn primary full">حفظ الفاصل</button></form>${i>=0?btn('حذف الفاصل','removeMark('+i+')','full'):''}`)
 $('bookForm').onsubmit=e=>{
  e.preventDefault()
  const name=$('bookName').value.trim(),page=+$('markPage').value,color=+new FormData(e.target).get('shade')
  if(!name)return $('bookName').focus()
  const bookmarks=[...(state.bookmarks||[])]
  bookmarks[i<0?bookmarks.length:i]={name,page,color}
  if(save({...state,bookmarks},true)){$('modal').close();draw();toast('حُفظ الفاصل')}
 }
}
function removeMark(i){
 ask('حذف فاصل «'+state.bookmarks[i].name+'»؟',()=>{
  const bookmarks=state.bookmarks.filter((_,j)=>j!==i)
  if(save({...state,bookmarks},true)){draw();bookMarks()}
 })
}

// An optional, uncompressed ZIP of original Madani scans. Only one page is read at a time.
function offlineControls(){
 return `<section><h3>المصحف دون اتصال</h3><small>النص متاح مع التطبيق. صور صفحات المدينة من Quran for Android تُطلب عند فتحها عبر الإنترنت. لتثبيت الصور كلها اختر ملف Madani-604.zip المضغوط كما هو.</small>
 <label class="upload">تثبيت صور المصحف<input hidden type="file" accept=".zip,application/zip" onchange="installScans(this.files[0]);this.value=''"></label>
 <small id="packStatus" role="status"></small>${btn('حالة الصور','packStatus()','full')}${btn('إزالة الصور من هذا الجهاز','removeScans()','full')}</section>`
}
let installing=false
async function packStatus(){
 try{
 const c=await caches.open(imageStore),n=(await c.keys()).length
 if($('packStatus'))$('packStatus').textContent='صور مثبّتة · '+n+' من 604'
 }catch{toast('تعذر فحص مساحة التخزين')}
}
function removeScans(){
 if(installing)return toast('التثبيت جارٍ')
 ask('إزالة صور المصحف فقط؟ تبقى الفواصل والنص.',async()=>{try{await caches.delete(imageStore);packStatus()}catch{toast('تعذرت إزالة الصور')}})
}
async function installScans(file){
 if(!file||installing)return
 const tell=s=>{if($('packStatus'))$('packStatus').textContent=s;else toast(s)}
 if(file.size!==scanSize)return tell('اختر ملف Madani-604.zip الأصلي دون فك الضغط')
 installing=true
 try{
 const c=await caches.open(imageStore)
 for(const [i,[offset,length,hash]] of scanIndex.entries()){
 const page=file.slice(offset,offset+length,'image/png')
 const sum=await crypto.subtle.digest('SHA-256',await page.arrayBuffer())
 if(Array.from(new Uint8Array(sum),b=>b.toString(16).padStart(2,'0')).join('')!==hash)throw Error('bad')
 await c.put('madani-'+(i+1),new Response(page,{headers:{'Content-Type':'image/png'}}))
 if(i%10===0&&$('packStatus'))tell('جارٍ تثبيت الصفحة '+(i+1)+' من 604')
 }
 tell('تم تثبيت صور الصفحات الـ604')
 }catch(e){tell(e.message==='bad'?'ملف غير مطابق. اختر الملف الأصلي.':'تعذر إكمال التثبيت. تحقق من المساحة المتاحة.')}
 finally{installing=false}
}
const scanSize=56679994,scanIndex=[[41,31248,"c27269b2e443399ef205e1f57b4e3a80aa7d740fcec30a7e27f3fc66b295b623"],[31330,34652,"66271e481bfaf56dca833e88bce09ac53081c86e7b8d72a5ba2315edcb5a02d6"],[66023,90880,"28283fe5816b7a8ace9fa24b21b6016d6681f48503693c7485c39fd04b229804"],[156944,92836,"a2784cc54c151ff119dd633ad5706751e5793d5b385c3b31069cc26a70a6a23c"],[249821,86111,"2d35f52b520e90647c4ce9f3cb3bb21b6d2f22d1853b46226f71f81982596f08"],[335973,95621,"7ed82bdb4c88c54373a870b1cbc695200897af59a667b1ee1345894579942764"],[431635,98544,"d65f60109c846c07f1c8bb43a064194ad22fbd5b232b256939e7b820475dfb85"],[530220,93360,"7924cf0e6178ee8191a68d7e51d51ac6126b6ac11e008499201dabdab7bf6d04"],[623621,82621,"bef812b46393ee5dc7fb3c5f00ca3dc1d3f64d2d580e19592763096e7c721aeb"],[706283,92680,"7ec63e74f674b1220d42cd64a132a3a8a0dbb22d0dcc243561947f9a5e53fe13"],[799004,92757,"bd6de5442796a089f03f2a3ed4b0abddb72c243dbcd1943c2badbe768d3849d2"],[891802,88030,"32eddb44c2667e5469467317eb9693b163ea6744987ed0f714945f9ce7016cc1"],[979873,89236,"ffe449eb6df879db3204a8e1c90de3f2ef2898faa05fd6bbb3532096773f6fb6"],[1069150,84215,"9be87f6156e9b58c494790123067b6381d496d42f5d5e97350f4a973d15d07dd"],[1153406,86871,"6e1114630e9f3824aa18f74973bec5f905fa7a4051c196ddc2e5e65b52df4dcb"],[1240318,84235,"42988608a3aa371777fa44ac052184319061fb793bbcf291a6f70b295226b40e"],[1324594,88325,"767891833e6590b93affe1e4cec83b773a9bdae503ac0129e825deec50cf4f9d"],[1412960,91746,"fb1b4423cd4310de1b7e5e0bfa8ce921223bf6421b2248528a5fbbc0e27abe85"],[1504747,94666,"b09c952c225bb592d27c6c72eb4881238f35103744c7392b6db5f3c35a90b242"],[1599454,90790,"1442a402a3657291dff0d75f18e458866e6431fcd5db7738350411ce297add70"],[1690285,88014,"32d1527850fd45e91870af5f629996d9ce1c6a23b4b590a6365235a24eff0d08"],[1778340,87801,"493192ed13b9e775ee073beb29377bc199392b756642174d5d20536a9293c9a1"],[1866182,90771,"926beadf399e794c60a7d4e54b746e8026d37796c2318af6e5886c3281b19164"],[1956994,95199,"b0519492ce3f57f73e41df097dd9d46d8c789d855abe30bf6d7e9ce7bc3bfc49"],[2052234,88126,"5dd48cba5838cf41083dccac71929ac78582142857599a88279c8cb3dd53d800"],[2140401,89067,"1464ca4d26b6080312a5712c55fceb1e2bac861b75bd70e35408ebb07d0d6920"],[2229509,93581,"20633f9fd7465bc41aa2fb327117b030e4e99838818a40e83afe1f81373c74e3"],[2323131,84179,"2c0647d73470a0273eb0615645b101bdc452526a059c3d8684bb59f300d2bd89"],[2407351,89278,"fd2e77cc6dbf894b10c0d98ea856d8ce968dcd0e376dde1ac90a0f116ed92745"],[2496670,97663,"7ad7a7ceb6dfe00a280c4a4a65970eabce5c591c35ae196a80be88cab651ff4d"],[2594374,81443,"4f9b65f2d179464326a979368901f3e8b87a1947c020aec514315602f7e47a5f"],[2675858,87976,"c543a39c02af9bb29827e02a4660361a4f3263928ba00913d04ff1b1e51ac77a"],[2763875,92139,"9007141cd54fb49820b12aa0546555bea964fa70ff59881a4bac62b3d64e607d"],[2856055,87859,"b4e2cbf182692135fd3d565bb61e6b423d35a9150d9aa42df56c04dbde527b8d"],[2943955,93851,"5c4bdd75cfb8b3b4ad40e12bb813ff007cbdc3ae93d00e178517c223f896d295"],[3037847,97108,"72aa12598416a8a9dc26e2a53035abcfd0f1e0bd2126bd52f391d5f16caee705"],[3134996,96376,"b71f29ce6f940067840d7d6e4c3f8c1e6c36bbf4ba51d956e4ed01f677ae0e70"],[3231413,90747,"ebd305e240b0bca5108cc487dd2f3f87a46751dde74c699423aeddac89353c3b"],[3322201,87600,"9c06276119293c6b146f1b6c1cca11410e4d51857821d29cd379f6ecb78698ee"],[3409842,83021,"06e7dfd57882953af5c877545baf3e984f77afd787337ac83336c5e0d908293a"],[3492904,81623,"1f57fdbc907910694b24e9183bd5b39d324a07ec716cbe84de2edc265f479973"],[3574568,91336,"7368c00066fd2f8320cd25c0278765c568592b3c326da1415bc527ca0f5317e7"],[3665945,86771,"a41dfb31d21666dcacb00d0c313eff8c7300c284dacc59b4fa1a3f92f8898606"],[3752757,89530,"2307720a7b8c2df87ec6d252040f77d6985b38ae42c0dae8c31fa912f5e2db0f"],[3842328,87595,"966185b58bb484a625400359367274b0c72c163429f4c5c8da7494b207eee8f5"],[3929964,81195,"9f74f1a66024464611b4cc7e2d916533123864017d1369b88c5eff7b45e7ff0a"],[4011200,91009,"6abe5158f3a5b7803e4504b347961d53a23f101a011291c1844a4cd40896a6e0"],[4102250,86911,"78686b7438d449bb9ee82952ee7cbbf8ff2f0ae59ecf2d464a5f6454d582130f"],[4189202,87348,"ec0ea8fe800c70af219aa876eddd0cc9a20ffe44219fc850def827314915ebb4"],[4276591,95685,"e28248155174c7e0bb6641085e0e8abaa22e107e0516878d6404d534a8788095"],[4372317,85325,"2bc74f3e468a3a5db238150e615ebf5e7c550b6ffa8102f9b69bc3c8e0787af4"],[4457683,84980,"5faf0341af0392f416a8a4eb30751d225b5b1a1b8a0f067994a41d2dbe952e82"],[4542704,88845,"0325bea0f896513069ccbf12e013bf482fd4050456efde12d267e6a116481ee2"],[4631590,92435,"56d3b6429a2cef7bd2ba989044e83a1c99b1895fb07d0e658cb9d801dce103e2"],[4724066,89707,"6cd79d67a53e0df7d291cd31cdebf4a4804540bc5e472b90797235ab78e2e1c8"],[4813814,89571,"918752278c8667f6b94c7e8166c72130f853d09af086e1b90f6c5673eb18d32e"],[4903426,89949,"62fbb00cd66ca26446e16e7ed317b5ec865f1cd1647fb6a9df98aa8f580b9949"],[4993416,92205,"232e644ab28796ccd3a97724db7b2e1250e89d8c9c6519bd9a80217e62a1b30e"],[5085662,92254,"b2d4f75d24194ef28fa407b75b10863f7fc415703acc2b943f03ae796af84f4c"],[5177957,86923,"e8a9ac7c1b6fcc88a4e5631f08b3f14384b1adff2d62dd2cca6c64b72b81ec23"],[5264921,89997,"d7ea7251e5ce14b1db2b33dd46c0e6bc989bf349438f5d08c84627132622aa76"],[5354959,94840,"c9a03c3af33b3fe506b524f73b0ad9059e7fca32faa12b237aa6b4eb28ae9127"],[5449840,95462,"2b54b58b6213f61deb1f6c065ea8df07971c43f6614bf26ab270cd9f66eeccea"],[5545343,90637,"d2a1d6f350d0d4c20c680e513337a1e5763fe4bc8bfb87185dfb47ad604159f7"],[5636021,93007,"89a9b2fe77cfe072b87a9ef14e9b05b762752f048917435a532c67094d3ee3b4"],[5729069,96946,"1ee2e146931c63b25828c83fc8d4a206e89a148091ce34814a124207c3799ad3"],[5826056,91679,"c471c065c73bf8f0778afb3cc434a09862736b89b8951101ace58c48eab692bd"],[5917776,90810,"1f9e8880fce1492498bef27b643f648ce100034fd47d3be9b57daedcb3407fb7"],[6008627,81443,"9cb61a0278e685985d753c19f66ea835b4302e6f8e71a7a165d9ed57c61c38de"],[6090111,94339,"4460d60f9803e1c3dbeafb43b20f352930d4c8ef9b6150dbd48547cf75c41b16"],[6184491,94424,"d7bf388eaeb69225f1a0f0d8ff1c311f0092f207674baa29a0f2b82d424da486"],[6278956,96170,"2d97fdae4327323fba219f3bc72d839d30bc960d9c6de73f9abda1fb3c77ae71"],[6375167,97673,"4e5ba0e8d5249ffd6d75f7c63052783365d875cca541ee2a50a8dd49fa82223c"],[6472881,88750,"28ae5cf5edd1ee7598a472adc9b7bad6000da746723f4966e74a535b79c1a404"],[6561672,92282,"944560f5c20fce4002b4012b81038ad041eb3948102574c1883d1641dcebc9c8"],[6653995,93995,"a0a5dde944857532c18e38fb0a455ee7b27b5232e2367fa5916ab6139bb64305"],[6748031,96982,"c6d8ff6283426790389e758bc7e0236f449383fd82c14970661f6c6a9addbf77"],[6845054,91730,"9ea15cef6c8ddd7d7b7dae9be97e34ef698faabaeef4b4d31bc7c477bd4f8851"],[6936825,79839,"175e831ad3290bf8d584235f92eef83c970350311a74e8e6907a46f23e955c69"],[7016705,86775,"174a0aa283d80ba5161490fbc0ab3f05ae4fac4525d8d817acc88a1c5f32d8f5"],[7103521,80410,"a1463f70a0ce5b5f66cdafa60b84420bfba557f58641100ebe30941047149731"],[7183972,84488,"280850b06b93c3d7165d559027e4c8366d4d978ba5497fe445eb59149c83bde3"],[7268501,84889,"231e6c4fb120bde07691ad8c57a156a4120da2632e3df0fcce452176e67a0c08"],[7353431,84642,"ed43d823d08cdabc217c82c7cbd39345f469171b0e7df1c3f5519325ef71bf42"],[7438114,91258,"ca92a2a0b33c042dec155b96012bd9cdd68a7b89babde4fe3c54a529023c8234"],[7529413,93955,"1ac2f1124890d01ab927bb75d95507a6ba5e4629d01bafc77d380bf2d6b4afed"],[7623409,96517,"af7cf8916fafae5c619e6f90c83973de735a8f40ac768a7e2475720afdd10775"],[7719967,85720,"72a67cd3b72cceb84a5c95e1df4a885f543738e9ec37e06cc7544d871e49480b"],[7805728,92376,"ac487f5dcd73827d64e583b55fed9b8ed9134377c291a7972a797e93799bdfca"],[7898145,97606,"913212f064e02c0ea76f5e123f40d26b314aa0e3f7af2bf98ed775c99a5607a4"],[7995792,93201,"21ed17d9773f6e920497457adfd5f3f75bc219a31c9f7555ca2155170008c083"],[8089034,95366,"5c58ad4de9331aa053f4bb911e684eb8a67100e9a47d89fb6eb231ae4251ce45"],[8184441,82480,"572d2e3159c5b9088bd7edd4d3b82146f386a54322efd9b226bdb96847bb0ff8"],[8266962,97504,"f144cdc28bd7f940a157ec4f261a6b149d681d7a07d828df5465884280ae2c6f"],[8364507,89621,"edf9de112464260dfc1045d26502a60dcbb0371e81ca5f61d3fdde999d514db9"],[8454169,87697,"8cdd7d9c0049691caf016dfaf1fae2e7ab3ba40964f75f0f922b34d160c81f58"],[8541907,86241,"20acabbecabc40936373b3f3dcbc450e60e2a8164ce4b4e7a8cc1a59136f1039"],[8628189,86348,"6c59418db3ba8483769e667b470cf53d5ccbdfa6131e1562a9c3edb61ceea2c2"],[8714578,89895,"debb29ba74338d226bb1611b3f24927975f3a55dcd8f0cd50bf280406c5b7785"],[8804514,95161,"c5e8363b5597f2172257e18e552464ca50b4f02630bac9f146d9efb7586975ab"],[8899716,93810,"c532056f796e0d10a48b2c1d30ef0d977b1991b73dc08ac9cbb93442dee36fba"],[8993567,93071,"2dde932aaf20657c4427afe41ed4352153288e161fae852ff6a167ac7e848e6c"],[9086679,97043,"fbf075607eb0f1d6f65276a2ba2e2bb546434141f93d9dbf09c147a91a8d8e0f"],[9183763,92786,"931d8443b23e2dc6c11b18319ff56fc494c5c3a7429612fe727ac97b9073508e"],[9276590,89314,"5e510452a10e6527ddaec5ba42c06ba52f4e6067de3c690026bf2db60ef78558"],[9365945,95697,"a200791013cafcc592d003bec760c734603c2ab0c6812ac20e46de81b3de440a"],[9461683,93830,"851454074c70c43601a853b383abac4536ad199cd7a04688ef4bc92f3a32b219"],[9555554,87138,"f3a7cce9b4fd200242f5d779522f93e85c44ac5e8cc19edcc8ca4462538974bb"],[9642733,82151,"1da5942e61dadf8425357bff93ec4d9b5de8e6a8a1e39631cc3b9e1f5ee3a423"],[9724925,77843,"b7f7883b1d3693b8a256111ee73e2c5ce2d05130f0953955ad4ee1f0c777bb35"],[9802809,92049,"0acbce8e87300c9c34db310cd87132be0b065c99ef3bf6381165dafac87ab2f9"],[9894899,90744,"365182dadf176461b096d80e04fede7b17a1be60dcd4aa473005f367eaa133e9"],[9985684,84428,"a090b32b9f74ab9e73518d42b1dbec8f58c1b9f94bf2f56c582972bf889d4eb9"],[10070153,88216,"47e1e01361422a724388d3d696496002a64cfec5db53d4393fe7b154abb43bf6"],[10158410,86760,"8e479abd7fb1075dc33313d4f41234222d485bcf64f502b5fae23e53a34ee22b"],[10245211,89168,"b70beacf0dfb48cc0db623bcb637027892381259804d838b72f28e7ee43aef0b"],[10334420,97410,"96c8d9758b0dfe3d9de46f427df463389f75c37a16a6152569ccaa83058af121"],[10431871,96583,"fb13dc208745f32e0af465d8df5a430efb576aad7fd25ff5a318d3e8f27f8e16"],[10528495,90815,"d75b58b225e0fdad07bfd0cf522b45e18742a4586adcd5f5931b18cce80064b1"],[10619351,84047,"4425fd0399cb7d2bd3e0ac35f8b7ec0b734db45d342ac668c93762aa75b3e120"],[10703439,82005,"b49fcebbea3d3bc9356650bde568f1886a4acb2bb379f9acb68db5cc3f5006c0"],[10785485,92306,"01529aaaee93c77bf960d88e1d0182ed6ae9ab437aa42acd707d6d168f55fbe9"],[10877832,94740,"e54429efaa25bc5d12965e36ff2552405c90a5f1e5f8d1e9caafb99e9f35b4ac"],[10972613,93333,"91e10f281106d9833b9984371aaa7005581a1b56891832768d4842044437573c"],[11065987,92824,"822347bf5dea8e277caa6d94b7cfcf35e9801d97d042fd05b7001b938ce7feac"],[11158852,87022,"8104e0bf00674f4ffbe65424114a5ab93ed97364148cd42fbfd5f59bd276ceb8"],[11245915,95522,"1a8a4155c20cc01ec28a2520e6edbdf62061a3c1ece8b65062b4fd716ae1aae2"],[11341478,93599,"f4b53d255af209f820c4c50cda54ebe94327fde1d56c900d4041a475e81ca874"],[11435118,88874,"f131de2b358aeedf80995c5d72a52d3afe2a3bc3793e560787d9fb998638c0b7"],[11524033,100540,"52b84321cd9f381a9dbc2ecf1b7198b7321e043e504db732f151985e7b7b375f"],[11624614,96679,"d1b576ab66756c2da2c37e505e5c35f89999b8f13ab31e0b3341b673e8379f97"],[11721334,94332,"592ea2e2b425044ffd7508b92009f12a62098427d3b9295a14354141b60e3d89"],[11815707,93457,"2c007408c0d9fa2db93ba317ec93b830b2cd1dd260e39f6e2df3da434f8be7a6"],[11909205,90341,"d6b1d337437e2cb35fc38e9561d4e12665ab64038337a506d767ef57e8f190d8"],[11999587,97005,"22464e9924620a6b4b107c8daf1fd22c895f153afbdba6c83cce8e7764005337"],[12096633,87042,"da35ca23bf2af426af54f78bd3c74cb139fea8295ed4e45abb82b9c971747912"],[12183716,91572,"90baacf892a5dc28c389d10e915a90989cb830a2fd692e3cff9eaad5156ca095"],[12275329,91777,"5a41a093f40c227c66c7ea1786b4e4b30d428cdb4f98c58ec8a9857dbf3bb397"],[12367147,94795,"10485d6719f4041ddc0e6fd3decf25c4cb454647ff26f178ad35c49193f858f4"],[12461983,94835,"b599461f330ba7d9d8e1c21f36880e2e8a4f329234209efc6d4b41a06ff99cc4"],[12556859,94812,"445fc306db2fab76663dff1ac7d84b999ced59fe5c6a83ce293b3302daf7d9b7"],[12651712,95174,"17863ff9f2ebbdb2bebacc203ef906666cd9b3e417ca83ed540b68cc04cfa138"],[12746927,91049,"a2600fbc2c8a29fd5de4ee7142b67b3e0de110b279cce6ce94af2c50bfa901c2"],[12838017,93048,"104e93dbcb9feab0908ddc462823f6e4d793c8ba5e9b4607e93ee86ed596dd61"],[12931106,79368,"a6ab4638871f2790eac93136269a2f63be3c0df6bd449d7893c7dfb8fa4c9ad1"],[13010515,86982,"090be9764e9d3586dc0d4f05fbb0a3fd7940eee7596c5e08ed1dab20931c2740"],[13097538,85822,"c64a9725d9d12bc931b85178719d9e6cfbc71315408fd53677d93f43592dba59"],[13183401,88200,"40fc5de51a44b2178f041d2287c8c3aabfd2d1b8985f442e59d15d4fc713a2d5"],[13271642,90522,"bf0d71a645eb8fd8eaa42964a7092627e84981667b760deb756b06d5b197c897"],[13362205,97178,"e48a2d9faefb2f2bad043d50ada9ab67eb95387df0c9b7ca388a722d9a898a30"],[13459424,95278,"33c84819b66b1b2673692cbc2c2340f91899b694a88f003093157f58123259d2"],[13554743,95049,"71547e4f60596cb867e923e380a0ba4c06dc9306264b83a5197837f99b238e24"],[13649833,94783,"097a06aae0fe403518b8ca5189d5b5388238990c04ca47905f99e3b6a0afe2ce"],[13744657,97733,"920fb98eafecc557366b6e0977fa38d5445c38c169238aba7a38e6e8b3948bd5"],[13842431,91377,"5a8f53b4b626cff99792ce7804b9b35de13cf64a780464d578c12cea341a68e0"],[13933849,93199,"4fe775ac25c6b43d90ceb15e82e1999ece3936e28b5a6d1efbaf1ac31f2e9cdc"],[14027089,90388,"ee611c3b40674d3afee637856e25460fa6d7d7679a5f0a943b2cd65c079470b7"],[14117518,95078,"cc62a226f2b528bf6fc759f6140f874db06325fc03bbb4a3454750dec0b81044"],[14212637,87829,"09fc619d37cf99e3932edd86f675b43e61a0d668bfa358c5f133e4e087fe4a56"],[14300507,87053,"b2209e2707c8e888798e41d44c8787b0f4d069e730e1c440aefdec58215aa458"],[14387601,85577,"66a8165ccdf69c1eeb09c72688ee4f14c16ec6b5ba2b31058e0e0c1dd33fb599"],[14473219,95936,"ef4980e4021728d677a96a765fddfd3b53c678f2c2124b948324312175d88a26"],[14569196,91070,"90145d7e4521a3f898ae3ccff15f2011e77f7bc12f3b78ac426ff010286ee11c"],[14660307,98125,"4d5161c3124aa292f6fba4a5e1f4882b5fdcb724e19e068650275ba976d42df4"],[14758473,93332,"7519270125543b7c90ce940edad71edd813f512166ff60676c0e6fef68d9d629"],[14851846,88902,"6900d76724cc1ede2ed074ed8ac4d047d5c72c03e6e37ae8bb2220137c90270d"],[14940789,88569,"ef3288d9dda05c50f6d946d5ab9952e7b386cfc8635aecf4115fc8e7e9bee24a"],[15029399,87364,"c1965a22a2bc5c0ba349411d16db52b77e99ecca14524dcbc70d189ee8064f39"],[15116804,92904,"3d56c4ffafb3d9f52b8b617bb7f019451822b82e6dab70e5903324c9f363c208"],[15209749,87383,"4cc45718008b11fb2007f27eb893c20e6953a4ed82be1f80affd452bcb05f768"],[15297173,82177,"b904a74dcbc3b732f31bad24e29ba188883a0cb85c149dd668d01f8b27384b7f"],[15379391,93547,"7828c0021333bca583f502f446ed1466a8a83386070c1d7793ddda7c5348af2c"],[15472979,95691,"604f6a6ae8bad1f8837e01634be31278ad8c9bd0d3d7c02165b78eda519f814a"],[15568711,99174,"77438e70f434caa299ef6231a31f3ea0f3a2148c62391605ec077098829926df"],[15667926,93296,"153276841d7018e20c55ad6e9f03dca7b984ba032e1e9c0988bc592fc67fd84f"],[15761263,95653,"8cb53f2414655da7651088c5589e7fea54f17db75c2a6b7521f9808455a236ab"],[15856957,95071,"e87cdd07470272dc4e85cf60315dbc71e05053acf7570acdc2f185993e78cdda"],[15952069,92396,"1ee9382cf4ca04a4db71c271a1737b55e9d81374761c5c5d1b363c5e2c089a0a"],[16044506,92627,"82b0615ea7e5ffa91335b220b3abfc7fbc243c04f41ad7927076e354b0d0dd13"],[16137174,92241,"b71f8c17873ef2cda1e95d4e46fe2903ab461c48cdf6855583f2b75c105472ff"],[16229456,86837,"764fe24891685633d7cc8b2b850d9b782aed826a3812c6941007591aa8a5cea3"],[16316334,88382,"4c69c711ab64462bd8a3264d9b19a999ccddb6f3062a2ab94740b5265f05eace"],[16404757,89551,"98ff267bec2580305a4d4c48888c6a5441804576fbb1429a9274de16193b9575"],[16494349,92922,"666695fc6d0742d63dd84c33201a30ac1224d866c711922834d57062a9bd124e"],[16587312,93258,"6dc8b04a70608f4a2afa10780c560a5695b3ac847984aa142d9ee3791b67e12c"],[16680611,95027,"3c2d2ec3ee80d6fe33a26eeb432f6af9c78ddc4005103753459331647ab2d56b"],[16775679,99140,"67cd7e070c8db99fa133b856f42f97e1bc9477fd39806d5f57703070666e0cdc"],[16874860,88630,"797038599ee1d7a8ac426d2440778baaa9d4e512ede9d6e64590c22663cd728e"],[16963531,93102,"71749ad8c43a2a344ae2b7df52c11e5231cf268fe524b7c8802b5d682f067903"],[17056674,88461,"432d311a5c307b294d561cb927e41d4ff79e43895ad6bb6f974a59f70c879ec8"],[17145176,84172,"8bb83b642a616ee2477b99d97fb1173516333951014d51e613c1b9b6005d52a9"],[17229389,87564,"ccccdfbe417ef0db8f5f80924a428eb13a86a9975c7e6e496d56d2a29a02bbf7"],[17316994,84620,"630da9e8d47847bf14ab67b810c99fa45ea0b89226df6fdf67e5b40525307a1d"],[17401655,90526,"bb36e1057b1f4183839f2e86b8c7a802b24708ac2c91c63ccffafbb720b78c93"],[17492222,86443,"6d526ceefc08864b81e92a5c7a1f111249d79bee9d874ce065d3a151e821f454"],[17578706,92703,"295302684dd242929926ffe6cdb9da530426ff7229805f27ad333b91db0b66de"],[17671450,87724,"cb1b1736171ef146440accffc33a5788d8df07662531b7019f0f49199ffd8090"],[17759215,88211,"710f889c8f62b43fd2217b799f85a4df4017a6dbc662d261ad480b217611fa4c"],[17847467,90823,"581399abbee363694a5c8f6cd5d6cbcff6eec30932f8329a66a0706c1a3c2015"],[17938331,96000,"5b8c1bc6da127fdc7ae1b62705cf39d2b8113b8e0127b5fc724f0b3299d2b957"],[18034372,91623,"a0581598493844cfb117481f00587020d72c97211338da8bcfe4487b6c9a1af8"],[18126036,89694,"d18c67100d32cf1143b498b7333184b087f4705f9bf6fade56698e3bc9a4fd92"],[18215771,93414,"071325489a5c18a8c005c94ce81fb4062ad7e7335e67e4a1830799e219eb37dd"],[18309226,88643,"64dbe19501a967ef38bb527db68a1b721e6cb8717c45b7f2888239059544d49d"],[18397910,83844,"aaf3e69893584632142a5a1ee82af1ffbdd373b3fb8fe785777ee432abade509"],[18481795,88845,"2ed078b2fecb0aa785e641faf458ca6906fbf049f26e0397c1e568f5726aeecd"],[18570681,90415,"f5f08a4cf535816c63c760895a38fff0ac02b341b58a1c6c9f35fa5a67339600"],[18661137,86127,"b059bee5208172a7ff550ad96f6740f0dc03250015f3fe7cf27b1dd3efc1f27b"],[18747305,90996,"a2b96908840ead6b9ecc66003e4d2cf548884bde1cb0921c4194081f2bb416ab"],[18838342,88212,"631efbe6d53144b59ac82e39151dc992dc7d7db44a4ce717b2ab80916a155bc9"],[18926595,92559,"e87cea5380da6832174454c2fcc030a369c2854412f15d62792a0493dc77f725"],[19019195,97528,"6cc0427fee6ff3337733e4003b9d1b0c59cc86b9108a14a8eee40b44262965f6"],[19116764,100944,"c4062052dd23e0a368eb9f21ed0848b5e976d25afe3e0cf21d228c3dd4177257"],[19217749,97853,"5d486312d394cec4e488c81f9673ffec365b96678b81942c27c143f04835207c"],[19315643,93143,"d22546a3757334ef259109253cf8eceae83e3615e1c8f88c60186f27c4089b64"],[19408827,87804,"654468e28524614f52a37d09dc425d976163fd83819e15098ac6bc7d7e0d9253"],[19496672,95361,"6c01f048d7ef260bbe84c2e14c60731929d20f583dc469b51771684354beae1c"],[19592074,94090,"04ffbaa101d30cc5a23ecbe1fa4730a709283b59e0c6a34181b795d6750fde72"],[19686205,90611,"b6bb586c7f39cf9a3005b8edb3e95a28c0d801e386353f3f387532615cd484e9"],[19776857,93617,"71b4623c933b933d060c003d325ae3fadb97471b532aa5e7e7be2fa7e2932c66"],[19870515,94615,"336d21bc9075a67dd8133fd623ad0b38d7e9f16177af95483a6ade63961ee73a"],[19965171,89599,"9cda51d5936e8e27d8417e9491e59c23b267598d949e99c7597a4689f3f10bef"],[20054811,92681,"a54717168527c45601a8f6e6ec4410b8b914447310fdf63cccc438d817e96585"],[20147533,94149,"afa902a312a658cbc690badfd96362b17d5c29d127e378f12ed5e631ab3088fb"],[20241723,95728,"e6635e26c5b4a318fa38ba922efe45638bc10db4ca7836f92b5ba89eb653696d"],[20337492,91347,"4440d83289c3b6dfe797870cb39343e5ebe6fb1edcf9335ad30b4b358e9680fc"],[20428880,91231,"d18f2a8122b8fb1bc7f975454e9aa36eb41ba2e41538ee1b3c9b56f3ebedff31"],[20520152,97934,"699d07d7c5a6da990dbdfcf2ea5ee1eed82ab7c41314197d452118b2e6004ed8"],[20618127,88583,"edd2a77a2adf9517641d5750be281c9b2cc00327f5868520269c5796096f5506"],[20706751,97115,"b1b72a81aa43b631b32b28343979b384c2dda8aaca72bc0be71f8050d5ee454e"],[20803907,87082,"58e1f5bccdf896b2ecca1c0812bd6b467b43ec8336b6b070e7eb3e6ed1009fa5"],[20891030,89318,"bc2cd04778feb20b4ca3a34cea6fe9ed32a39317ff77d59f75298a679395529b"],[20980389,95050,"324f013bbdfe28e31fe956c8176918b195a305f32bbcdb11c039e26681e633e5"],[21075480,92634,"1999eea79fe952056f4d99250f9ad8f06c71c06d488509cfc9842cad91ac0e64"],[21168155,94760,"9d458e02e998579a4bede74f8da7b4be511b667c820aedc7ec7aea667fe8fb9f"],[21262956,93271,"080696c0eef4f872631511c235f239f5e204d72c3bd04cac8d004cc187bad324"],[21356268,89881,"9c43eb2e30eaa992e89a55c07b228b0b98067e767c08e10e34660d34d8ab92e6"],[21446190,88400,"6738b931e102465509c154e1f1663368ef3e1a2091a207c47f594b94926ed046"],[21534631,96018,"2416d1023dc1bd3ca6aa6aedfd6a1da33c9ecd886feae5745f7610437fab7f08"],[21630690,88510,"7b2edff8738d6db440c894f2675604450ef335502f438d9677b1a606d6c7e9b5"],[21719241,95889,"864acc5c91afc6a5c4b1b9f84d83ca3e8752f837f586be3fceef42ed38a4e61d"],[21815171,96841,"892267cf09bfc4f00c5fa8b351a87ddffcce1ecf0447215eddb4c9b5d99cc074"],[21912053,90283,"a7697f9a6cca1746f313a9a4915bacc9c43c37e49a04ba2df7379488d4e45709"],[22002377,90193,"296586ed041410e2e75052a90d6845d4843c64a9ba209be49aae9ec694b1220e"],[22092611,89259,"91eb591a4b3edcd04fd981fb73e1ab1f1c0bc632ed1706d03ec67d2262d502fd"],[22181911,89945,"522ad60b938f177c0faa08bf4b59c9cd43b0b9f48ffe82cd81a19e21f65e3893"],[22271897,92089,"9e452ad44c96939fbb62dca795315f0d5f0dbbbff152ef4673fcfff2237c4924"],[22364027,92077,"7772648275e96a56645672e3357e3e26b1c3557a78de2c5f8b8bcee4d5f4fc1d"],[22456145,95805,"9b449e062fabc7cc08ee3677247a72a61edd31f052e0d067bbe06f6938e1fcc9"],[22551991,91317,"a585b28829c011ec11ef72f00a11010502cdaaa1044f8f3cc13f61f1bd2f3d50"],[22643349,96412,"cb86310a5da82890a83552ea13e8e1aac171ec563f47dbe28d4f7bb2dc096783"],[22739802,100807,"1009b1cf7654ce552daa0f8124bb9d949b8d140d115f969a525bc1cf88af0ad4"],[22840650,97014,"f68e5270b611dbdb5255795c9a38318d53b23e9ee311f71682fef919f51ca46e"],[22937705,96842,"91111100be70f696d40ba04eafc4d84f9d86b42a7dd6ba15ba2633cbfb2597bd"],[23034588,87413,"3b00ad78ecbdd74e36c8d67fe75e0388e0ae27a71cf420d88b5b2899960a1bdf"],[23122042,88897,"629f1d92228a0c7ca2b1beca71b035a6986b612a261b4f0c7eb955944260d9fc"],[23210980,89796,"004b5bb7d4c52ff2324431f4a4c7b2ddde8f2debeea06619da0a7104a73907fd"],[23300817,90244,"3dcd8c78e7a4df32eaf85d7612ed5bee7165e94ff6ac058af3bcc9e07fc2fe01"],[23391102,93261,"3b67515a84627f73da74bd80d2fe30f0599b7ac0c9c88595519d65b1f8ea3331"],[23484404,92314,"a666798a81fe9074b455b99e5a5ac87ddd40c6d6d40979ff336692b02fc9b257"],[23576759,92623,"a3b10b772de2ee495a150ee8ff6ab04a4c11ba4263d548f46b1f33e959a9d5c6"],[23669423,98646,"49c8ac5d0ff67b47daa761e550d4e0e6bed9fb7f7d008284d7824119f4ac27fb"],[23768110,96928,"c597e714781dd330cee276930dbdb379447e14671334f3c03a6607474e541e23"],[23865079,95562,"4c9a57cab568c1b1ec3d425da2db2307968b379881f7675bf23a1791e113003b"],[23960682,99253,"88c3618982f4875ae66ef0fc67a1cded74338ae12af8d5758e4941ef6702e23f"],[24059976,99481,"942a3f3bccec1f8446faea2d1d955db0b3c7a62ea38d95befa277e365db8533f"],[24159498,95456,"205fc1d683b0ababed3ef3cf8f105e4b316e4281eafae19ad0394492218f5afa"],[24254995,87927,"0e8cc998a13723dd3b1537447c362602c3f05e6d01da48c6b7ed123af0e37cd3"],[24342963,92837,"048a6694b2dbb4009b6e2a6342b47a66911d2bc4789ad99ff95b98932bcf9463"],[24435841,90096,"1da8a3527c43840c5c7666b9cd80e468b98cfe76ed4274e2aff5a3b1630f04e0"],[24525978,91654,"1c28e6d2886522c1ce24623868461c74b2786ca6860868c6e1fa90f8f5d41884"],[24617673,99955,"bf25e8b327674a55091d64ff249ead77eac33c2e1af65a2db102e175a1c7340e"],[24717669,96087,"e5ad7a4c0184a35e5479e30cf3a5975915b8e62b5675c1fd1d1ab716a78a05fb"],[24813797,95780,"aec4b25523737da85b899880e2a56a712f71f40419e4de3e049cbb64d5843854"],[24909618,90400,"2cd642edd62a1132ef1a1654e7047515a311c68770e25282dcb961609174ad3d"],[25000059,91926,"2aac5c572ca30053fc442671a73fcce2be288634cd9ab5f58220b862192dc487"],[25092026,88384,"5946af478a2e020453cbe2a37f0b88bc99eb8519001d3f60733b2034dae9504a"],[25180451,89601,"3a25305eba02fc5196b3fad84b4cf51986436f807d29728a5db5b1742831410d"],[25270093,85677,"4879adf2061cc5c6683f267468e137f0bfd2366d69f1aaf0974cb8ac21a23549"],[25355811,90994,"793eee0d967048191dd8e9f5023e926fca4ddc46ce0ec204ba29ad5b45964cc0"],[25446846,91280,"80c488be9e8e765fe5caeed0ac9f865516aa2997243f44bfc99b5a2c6329e4ec"],[25538167,90332,"7ad750df2c6b9902379a2a46ee612a562351369d54dfdd7516da84d5a6fdf8e2"],[25628540,96090,"b28db4fc665b2667ad66bfaf6317c588dfebd1b815e000af5e34cbd17af9a5a1"],[25724671,94067,"91f45e81e1c4767ec0d2c56e8526cea37e516f9ea11d8f9f31f92eb7dd82923c"],[25818779,99624,"6a9016c6adb73711772f211274166b8f7cb3add99a5102f46c77b60181bbf22f"],[25918444,99475,"fd7195d71c5f196ac3a1afc4fff3bc490fa4ee22e5768293325ec8c11f59d6ec"],[26017960,94929,"b02b2e5f290c9c5a37b45ad6bdb9bf32387dbf2f89a13cee11c532276fe844ea"],[26112930,90043,"38f4884ae11d93a83ea58f2b956f0806da1727a3a783c607c437838c506edf5e"],[26203014,90408,"7b55d9d7e80c87f0ab463961a8e746b62439ea3cf83c4b970ba96226cba9308d"],[26293463,92785,"b0ada85ab9e374546d572fa32b1d0d0ca60dee98deb73eca0e85f5a956a8b67b"],[26386289,91541,"b673574d32c6ef6d89d3cd484f36f829ef207261b74b3837fb77d2be8c3f375f"],[26477871,94321,"ecd910a811ec90d9fe0db88b3e0888eaf16ffe6b01a76ef1cc6ac2658c9e6641"],[26572233,100386,"6f874638df67c1d2738c0eb931319f5040ed656dde6ecf2ba465338ceb3d4ef3"],[26672660,91975,"92a748e034ccc75c92334f9f49087d820fbd5ed657b04d4e09607d3600ecb995"],[26764676,89223,"8cf87d3f1608920a964c2ef5a04d0e90f14d0ad2fd314ce55b1746a96c3e1e70"],[26853940,90911,"f3544f80897e9de30956fcc35c159714f54a0cb5b9cc426b3b8f82775657293b"],[26944892,93955,"985cbcda9331a3e127432414482edeb9394ac0f1449e13b16f6d13ebbdd299c9"],[27038888,96589,"5ef6e8b20db3c46e40fbaaa127c54a3ffe2ca51e5bb890e4845ab33c05354390"],[27135518,93054,"971e934afd6c36cef610c192461cd25c3868a19f9a9f848242aefe56506b0960"],[27228613,92122,"4cb6b1767993c10b314da4ed63c4803d28841dc95fe162a5c884175d4e455c9e"],[27320776,93474,"29ee4ce9bd674d3e19077bcc8eb179496cd40ee2cb3f4b2c086dd0cfb1f9bcca"],[27414291,93184,"b0490daed82e8c51005d0737bc065e032ea1158412b17819fdb04932750c986c"],[27507516,96728,"958eb7480a958e061d1daf259125d0c1e4662a764f853e7d6b41664255512e8b"],[27604285,97894,"1fc3493c4724f08458b4a08d7a01686412627d63e3c44b31675f657c8ab7f93f"],[27702220,86660,"db8a80fc88e13e1c3ff4bd71cb7da13a94136fcb6a26be20fb36122a0a882c63"],[27788921,89388,"68db9c386c88a993b3c7e281f27285cd1a3a4d8e8322359d1e46b290b40968d9"],[27878350,92837,"6a0c9249fad3574752bbc89cbf207d51f6ff8688477936af2d7848ad2c041cb7"],[27971228,94197,"24990cb926a67ebf1be5d31b8de1307dc2fdbc3074b3472e1ceaa3478bd79381"],[28065466,96961,"8c8369db19edd4e10ba6e79b70b6f8d6c26c8f6262639cd574ed999822e2284e"],[28162468,93865,"bf6de55e88623184b30bb0acbd03519e08e5a0d7eb262f4eda3090985eee2da5"],[28256374,96770,"a3972427cc9e8ce08f7f2aa880b12cc9d3ec4839c4b32c5dd9e2df0119f9880d"],[28353185,95378,"0813f7393aedd3b000b52f1d0442c248eab27642bf2a0ce8627031884746a4cd"],[28448604,96148,"8c8aff0c82ab6b14ceca271d7de14b1bb0419393e9facaa689adf407743c9294"],[28544793,98331,"064df415e496b38e098afdb4b857c7011525abeb21b371cdbd44964747f51076"],[28643165,94839,"ef58a83b473758537059590c5b950aaa11d63c2b8267bea1d473836f30d11b8c"],[28738045,95156,"cd56657d0c08bb0a3ca94e96fec76cd003dc45c4dade4c7ed1fbc4ab3eaea418"],[28833242,96290,"7eda82d784209b8e0ab6f2dcf326ed26c1a01a4f83831ea0ad7530b755c1bd59"],[28929573,93398,"ac9e977fca51a07da13601cda53cef48a01ea605571572890b63fa3d442d145a"],[29023012,98604,"3876cd0c80776c9879266cb3c63359e5918f82101faf22e2484a22f89f4e6672"],[29121657,95835,"c017e81031f5315b842384d190df7d7b7f0bd4b14843e05987554eff020dcfaa"],[29217533,99868,"465a72a859640a78a70cb024f41963b953bd972243bb33061eaa4f0f7cec1f6a"],[29317442,95296,"e258d0ddaca8f95a4cc1076c00990a37ef3f2362c5b6cba203a86ba4f1dfbf09"],[29412779,98928,"72f4f158fe3e0d0231c4e66b4456f0b5469fa222bbdc3bf4dc5ec700e4d92ee3"],[29511748,95601,"c603964505c0540d37d3e2714db06e9f3590ee8d3843267343ebf76d6e2d03f0"],[29607390,88825,"2ab3a481f32911e3e540c27ccdb7a9ebeaaace3b45cc3cdf6b751d526c8b560d"],[29696256,96725,"26ea2540b2eea819a5b4e98c949eb05db0a9b190da0cf617d3db94fd3eeae9c7"],[29793022,96540,"2f659234040e7a7f25ea4d7c941d2cef84d433e088a898893c7ed2482078cabf"],[29889603,92834,"ba0d8854af236bcbb6be305c0a1a0927d5424a6b1292169ee5098b09c92521da"],[29982478,86763,"82959dfa909f506f0d0322456dccb70479607e74ffc38fbb31fea799b34b60cf"],[30069282,88266,"b55428c0e3aa1e1b49c755095d7e53a1296eee36c45485393f402e22a429c238"],[30157589,95359,"ab0cc10b7490fdf05723fda35e9cd23ddc1ebebba2f7439bc19fc39f0bacdeee"],[30252989,86937,"40277de2f4632be66dbc87d16712f67c278ad1683f5c3f093de7c5d5765d6ff5"],[30339967,97915,"c57c1c49c83c4382f02009044ce96be9e6de595e0f14d8d9da4292cb93c0c490"],[30437923,94030,"eb06c5fdafa8004f99ad31040a7c3893b3a5113a06f6067a01aab289db9cbc47"],[30531994,90688,"651712a0a62718f46ce71991ec8f0daaa8c46e57af555ea1d4a2622ac7d99d09"],[30622723,100169,"96f600fc44b55e6b147f461f3ad5fa740445802213c9b020b42686ba4ca6957e"],[30722933,95147,"7c2fb76e80e69e6ea8d1b33573d52e4b545691c859cc5705d55bf8535565b464"],[30818121,98229,"eea0dc2ce160ce2f4fba6371f80b44bdbeafa74c87f8d442dbe3e01a15117301"],[30916391,92543,"b2dee6449cab8829fdabc15a6193ed9c7d6157a1ee4b01a81cfb36196cd249e2"],[31008975,94759,"a01e094c70404f1756b2b52c02a408928b62b55619b668975010acdcafae60d4"],[31103775,98141,"35c1a7991100722ea2abf216be695b8ac51e9d36ef703219c2965bf4a081ad3e"],[31201957,95391,"502e200c98e9118333085e92bb19cfedc6e5db7a0e107457ec37e674132ff6ee"],[31297389,99656,"81443697e667995b8aeb338c97edbaf066cfbab575de5cee25560e0394d3055f"],[31397086,101731,"735833671717beb63ab5482909d9536ec3875cbd35461ffa5898a65e20b105a9"],[31498858,102006,"70a49c643c33471a33b5da82727d036434722b8b661b312333a0671c2883e535"],[31600905,103732,"27e4f8e50b88edd999a61ff16086e01603cec66669c8a4fd259777c0a41ee635"],[31704678,98001,"fd8518460b607d38858fd1db3920f32a48f94a58c49761df66994028661de7b0"],[31802720,97437,"e0d9feee56766b78816005c61f908541e4a21b97109ddefccc73bb2b5ad5d498"],[31900198,104216,"fa3eb52ed4e306e746890b6fb45edb8f6e617a63a461a7c513c9117bfc58d47d"],[32004455,98296,"054048c72467196b068e11594f9bdfce7bddb261f33746b66e6e714f8654a5d4"],[32102792,101529,"7a7872684aad2828723bfea44b23f199ad4dadf65ecdf9756aca7523dbaf4518"],[32204362,98074,"0ed7529e462769aa670c66a8438b0ec2f7e41727ba94e0ceef2260e8808e9f7b"],[32302477,93897,"7cde927cf1bb86a853820e5c6d3e5556c97c0509a43d0c4580fb8fd3777933eb"],[32396415,98721,"958be8b3358183de70e1d644e01f614bcf36c9e1cb63747eccae5e9a9a57add8"],[32495177,98001,"e23807cbd9d5005b013ef2f76b010d171ca9ac5550d740ca195bc10e8b666bef"],[32593219,102657,"29c768598987d8f9ef5e0ae4344a5377f47a8bfa6bac0eab5ac0954789640eca"],[32695917,96642,"19a2471c9594440521df6318e9148f28b1aa1085300afe07108f01d1da18d992"],[32792600,83320,"7235b598e54e9c0a561eefe0d497421aa2771175889184950eb1df8d57399444"],[32875961,94655,"374b8f3cdf9b157f97c6f0049de4d89a9a8077ff78f6519f03368476eeb73558"],[32970657,92108,"24b69ae90f6855e7755a6f50aa3d7ab69f86eef9f7590f1c5de7c06e5b197245"],[33062806,89985,"d99d1b816153d5e21447afef14e8633405d2ff3e489f7a2cfc8ccd927cfec595"],[33152832,96828,"96bd8a9f61c1d922cb29f80f2dc266eba8a5542c824666da1be2f6080061cb42"],[33249701,92364,"7996f5d9188a462a852d2797c4a811fa5285310c9297a1422b0d7c69c210cb45"],[33342106,95951,"809880218d0c4606edad2a645c1a91983f357f6b7f8ed8fa1cc615fa8ddab790"],[33438098,93214,"81afa5d2ace0a2713003892ab730ca20777106064a9664fa7bc123b7b0ea4971"],[33531353,93184,"1d62913cfedc5c0736d33955999fd059b554d8b7ffcaac25a2d92855129cd356"],[33624578,95435,"d4b25a17299bdd26cf1f8b6c4c49dc5c97db61c859ad2c199856be0ba5413cbf"],[33720054,98513,"6bf449fe8f3e4a20ccc281e58a90eb3cdf057116babd556d32e26f4bc56214ef"],[33818608,103630,"fc1a08465073ffdca5ee9bf95cb89062ac2c2e965981e68f64119f1dd751218d"],[33922279,96409,"85f23fb46ed0e016f9b68a7ae19ce2c9f2e94747600d94e205378d3e7b7a9446"],[34018729,104249,"99f73fd4f0e9f16baa6369cef67904a02ab5e6dc12b12529da15f45edd96090d"],[34123019,103443,"c3ffea93881a98b567d2d8077bb1bf058a60cf1b58a678418538d6c8a0fce127"],[34226503,103334,"36dca764c6c9d4a012116dd9582b001f3d72b471e769e242b653e698dd45c11b"],[34329878,107323,"62500ffb9f6497303eee05e183e72d7bbe1bd2f60a98b3bce6f77c0b1b0607dd"],[34437242,103938,"4e40f36034d17a092c723166652b2a843fe08f468dcfa055652a423eba3e4276"],[34541221,103085,"3ed4e37e9756a3b42464c13c067b8a743d1b45b1cbb2803d4f4a5c404554fc82"],[34644347,95155,"2b215d19b68772286cc86ed933eef3a2183499fd7c7650964558b9b344feb9ec"],[34739543,92101,"f0d4c1d91e2bd7d77c70db06982b5e75a8d13edd77f8aebad384dbe4bfb751de"],[34831685,98037,"92691ba0006f2bbd0fddf8cb0dc5491e2607f3030793d08806a42cc9c48a789f"],[34929763,97973,"f9e53e7a4af23638b9202689594e33fb75b687dbfe07ce9ef7ff1c1f60c3d200"],[35027777,89950,"441c85e991822438c5b668d2d75940cb230cb5449c05d5e9ed2b5e1e16f0d234"],[35117768,90030,"074a35bcd37724d2a488b9c93c70ceb16d98efe435521b9c7dd19d439574a3e7"],[35207839,96637,"83f3eb47c77bd1b0206762d753c36dd205ecf64b795844b838a52280e4776259"],[35304517,97938,"423cd50955277101409662a4dcf2e153d3cb8dac8df9cf6cef397b17a96c6e70"],[35402496,93582,"a9cc6e212551f459b32083d26d46d237d3a24cc0300b53ee6abfaf192a5a45e1"],[35496119,88387,"85451c51f623085dcbd7a1e8c9b613819c83bacd8150c10fadd02d5226819711"],[35584547,94143,"5ed1685ada971c54987095fdc9605acf209692bea86a3246bbe439d882318f55"],[35678731,87974,"27b457cdcb31ad7ccf15ad522ec95ef7bc40b81b2cd8f5a02092bc04889463b7"],[35766746,89173,"51eca36f0c44103291a3a22a55d43f52f606efb0c67089d3a18037e9aa84ca4d"],[35855960,88094,"8645ead19c9a24cde63465c699f84ac8752e1fdfa358cfb7418edf5ff67b2e07"],[35944095,89293,"f4015fc43e32ec0c7729b3f6fd75cda59d65a0d78fd21253d9d43352d32e8a56"],[36033429,92417,"939b7042ad0369f1de0d3dac594915de439c8f825bcf3795eb07f81492abf980"],[36125887,94222,"9494c57a8294f227e5e55f3d8948eca2adb9f609d41065fafdd06902ba37ba50"],[36220150,89274,"11c1b47d474faeb18af9742fd9391397370d02f1f54e7a6ddc47d3fe6323bcb0"],[36309465,90842,"96a9fba92ec61a0eade08584cf575c4a98c278545db4460847e396bb8ba68038"],[36400348,94406,"6801071341413225fa766823466a63a022f7be2c7826b7d5211365be52c0d50e"],[36494795,91052,"8b60d9bd3494516a70258c3c01aa1354e172e2f31ba844acc61a39ec9cefab8b"],[36585888,89903,"bcd1ae9c9dd43daf99c51425988ff1f061c1813a41329c8118a211aec3508bf9"],[36675832,86827,"476738de728818f7307055c832da9e863e460e533c9739c55ad45b2fd89eeb69"],[36762700,84974,"b78feee6f367ea2805d12dda4ae8ae3bfb46ef2128810c1f0299227ee7773383"],[36847715,85544,"7a449b1cac9ff173232d84db7a32bee1c30763f03459e66d3d6a5a6acdd280f9"],[36933300,87686,"b6675616c0d964b9e95919c028471af770609430f24bdc601a46a8a55146429b"],[37021027,97201,"bd40863ed6d0567f6ce0d31f72880ffe597ba3cf20a0bdda26dcc4266fd6705c"],[37118269,93648,"555f37d757147dd0b6178aa3d6c8526d520ac353c2ee0ff5a5f3dd75a7e565fa"],[37211958,94122,"c1d27a60e94a0edf980e241014a51c162adf7b3f5033940fe0abaf849faa2e55"],[37306121,87647,"db5dea486394790560f4313b6f03590bf627db8306c723b0879e8e1c3aed9333"],[37393809,91597,"c5faf3beacedd414a4e955e065c9c63087dd7a2aad06c85ca579245378ebaccd"],[37485447,96582,"1ee60e57a360453e51d8fca0072525d5755020ceb1ac04e8434c0ea4064f83de"],[37582070,93904,"ae5b2aac024c2002e3288ca12148174b17657805514203a9d5e60b28ca03d1b6"],[37676015,92519,"37dc34553d294b74be7f34d094d52dafa397b3b639d38dadb0d4ca73b15a75d2"],[37768575,95378,"2d82bfb91daa53daeb3deec8304733f5f6eafdec825908bb62725f92a3639e66"],[37863994,94037,"080bae7b22915f56b4e2e6d5129814d017c0515ddb3328040886b9eca64f43a7"],[37958072,95648,"54a81a4cf90620de7c4793e76b6fa477beaa90eebfc5631719c47295a029b1d4"],[38053761,98786,"7fe1b06dbd70a2dedd39bf8b5ad547df3d6e5c63c463ae5510fc6e2e83960dca"],[38152588,92724,"4279beb80a4b565a559f5f5b137f141a040c705ae25d4aab9f7a7575c52b1164"],[38245353,93300,"8a28a610b7650684f032d886cc95ae7fe0f62a0d2ef8b4cbf1343f8158c67869"],[38338694,97185,"92523ffa6497e2393e13cf78e9e5314d58a5d454696a9c846e9e80c3c67f2f3e"],[38435920,90417,"3a39e45631b3cf1726225bd02fc734316fef45b6639e4dc9d0d0bdb658b105fe"],[38526378,99140,"15daa14841bfc0bde586310d88775e2c56202c582c8e6aa2b669fd571fd84b72"],[38625559,99465,"c7a21013bb5241ec257fff54a65dc15f7bc73ebc58a04a8f3583ebf7006accf7"],[38725065,94232,"bd5e301b9afbe2928b066de51fc28a42c9a9eae9fd6cb97c28bf6a9a01fce3aa"],[38819338,88892,"740a77c41c995f06e06a4f7b4924be978cfb1f4c465495f46bcd265b9e842674"],[38908271,99150,"3e3d168758cb1d9738f43ddc76f7131d898a818b8ea6ad80d74d28ac25424091"],[39007462,92364,"33fdf763d08c7183f9f851fa13b014037b66564c64cc97070d8ac9ed2991d45c"],[39099867,90788,"5c85f1dc20a7b3f908623e2562177e7da83492747f3ab2f31805dd7dbe062fbc"],[39190696,96399,"b8d68bf8b723cb70c00d15bfb869d0282fe1b03013d9e7440604f6ae730c3b36"],[39287136,99313,"025a87d61d0ebdbd8099d0312dcf887a3512b6c08516a97d1145e01a5e9f2392"],[39386490,94138,"cc25f4a5266945710aead184f9a304f3516cffee4f25eb76699fe52228b97c2b"],[39480669,94551,"6ea9719e8859687ad94bb7d1a5cea9156f0477ed3adf8774241e13bc2390749e"],[39575261,93902,"97838432e8e1ef658eebb8e5b5eed63172f0fb2c86167c8d9185e378ad916491"],[39669204,92673,"17de31badc6258bfead70dc39f072ba05e983460f7da4fe48c2a96ffa2d73a8c"],[39761918,96240,"b060f7b0b0ceed7bc69729139f8f03c007b7729202b53cee6e7d95b49428b6e2"],[39858199,99833,"374e220dbd1196394d23621b558465ba875e7eaaebfddc1bee5fdcbd3a5f22bc"],[39958073,97494,"056ae7094813a0fad5dc38370c6d63f7436d1521a4335b01a151500dfbdb595e"],[40055608,100645,"7d89f4c72f1efb942949903bcfb02e92dc0b9d4b8559fd71e19eab515e4ff9d5"],[40156294,93429,"bd1e793f700f3c42fd6e40994e25d3dc041faefa0dd6747ab993e6764892d6a4"],[40249764,96550,"74e3076c91d19aebebd3ddc85295ee5087a72c87ca9e180dd0fb35e48fae3e97"],[40346355,91740,"62f57863bc7a63dc5d88a723cbc5778f06126f0ae87b8f8b57f1c4c5828d6f99"],[40438136,96461,"6746db3724a3c1fefeff6fed50d5ba357ed628c917f292884d40318956c263f0"],[40534638,93854,"450370ab91554e7083643636c281ba55c37da604ed5e4f6c46730b9be24fa5f9"],[40628533,98183,"dda75cb680850156f630c0441c95a2dcfdf6e5855df8501dbe97ca558965bf37"],[40726757,95751,"41a127c68ab0743e409d0d6739b62ba386b8f7e013e67af374eae149d7493b84"],[40822549,97250,"99710eb0cf1311c2275c83f24fc52d742e824d4f35a007cea4ab1e23902dea44"],[40919840,96388,"0320e477d2edc6075297da2c1d79b917d61d07b5573668af141cb7202dc24532"],[41016269,98596,"69f3692ef449a750e7ee8384542abf4795ebfd923b159b2d97557d6c36298c20"],[41114906,98558,"0a2e31f99b24c7202db73ed943a24c57da6523dc521cdcc3c75bdd39b4d57572"],[41213505,104631,"7d47002ac86bebba19a6dfabfa2f647ffe1816be238c50edc4a571f16b56ae45"],[41318177,101128,"be8378604c3cdebc4167e4d56725f512753a93a5a0f17ed1da2b923aa1a76172"],[41419346,100740,"2b9ae9b4abd79b5c2c7bf6f33cc53385f2caf2c674599ed335935d31959a03c5"],[41520127,95664,"aaa8f8b35f7d334ebd99b54ea72f641cc70630692dfa3d48fcb16a7b9017d486"],[41615832,99827,"6779df701086f1b7f70491c2c80d1593a68879ee5e9f3b44db2b77a562bc0496"],[41715700,106913,"2ac3620ceefd3032be14106615a1b902ddd6fbbbb1d9ec8672a083e9d9ad6e2b"],[41822654,96466,"51fa4ac4d82e84793adfb8d55befb558b4d244ea289f01bfa215bc8466f5a7fa"],[41919161,97110,"a51f8ea818e8a2ca660db92d12c8818a4bb7275f15efd9c421c9b8c23dd2f584"],[42016312,100343,"cc1a5fb2b0000d1e905b7c9d43944be93b81442d8909a13979f52bbfb3aa4179"],[42116696,99012,"8e82206430645b77a0092ac29c717854ad491a3bdf85b9aedfe5cf63f59349ff"],[42215749,101965,"cf5a35231bffe470992a56f29a5a39f19f1a08d784b2278427d052a03160cb32"],[42317755,93966,"3658c8d5dbaae55f98ec558f01a58a07c6edc1c8a97895fd73792a905af5b703"],[42411762,94703,"066c8334c7d135c1a0ba54c579f940ded5f6c2321929a87b2b4c7382e5e7200e"],[42506506,99550,"f2c6301a9c74d66ad99258472fe5fc240c7b54fed6e4bb336849571875609636"],[42606097,95265,"0464f8d7e4307980064af8a002f98df5200a4dfe9409ec5ec83fd7327a52ca98"],[42701403,91288,"afff07e4b4e05cf96752e0a4ca8a26f1d2bdc7e29dfa75b1c047fd0c52fa2218"],[42792732,90502,"356d4add1cdf74588177fd434ef0cf7abb010e01f6487390434ab114a9a62d8e"],[42883275,93729,"951c2accc4ac850fc087271121a25ce09446be4775e1a13a4c946a9bfcf630e1"],[42977045,92159,"98349a5f494a8a8f1412f0db7490af1d0afe39b73c0326096cebe3be1f19fb20"],[43069245,91514,"3802d4eab51c9dd4370e3aa9c0f240828ad23f9f6860b025b287e1fb198c87bb"],[43160800,94511,"abe36f29a8669a7526724025c45351bbc9c289584e301225ea331d428612a36a"],[43255352,93216,"f40d4e720c00220ca5d9f9aa524a3635a34227c7a51800ddf1b8e192b765ae3f"],[43348609,93318,"da4d8369452feef0a8af33de3eec100edf2719b389f4794bc30186f82e3e506f"],[43441968,94100,"4237033481ac9f721c07f64b5deaf1ac30e4eb27827cfe3cc933c7e3ddcf3f43"],[43536109,88421,"bc0b8be976a2f7f70cf66d0a65c3123ad2e0ea22ab0ba08306aa757d83d304f9"],[43624571,90504,"9f8a35e1975f01dfc9dd8b97c1300dc8c64cef66771acbdd82f06fce91c290c2"],[43715116,87872,"634a019e5a49af01fe06ebe2b5dc0bbf3f49c82e35f025717aabb2cef9b6573c"],[43803029,88531,"33f8f35166aaccef48fb9a0cd94b6b2e57f1f9dbb44e0f2232d0c01b9684a0b3"],[43891601,94816,"a9f465b788b6a6e0a59ff191330262974d8daec6de3bbd15c37700d191a83f37"],[43986458,91341,"21c3e7d49b02382be5dd691b014cc20b7ca5d46c6d4a5bd3c2827eaf1acfc9f3"],[44077840,98825,"2b54faf6da2fa936b9902722269c77c672827142bee483b6c2f69716175418ed"],[44176706,96223,"4b921b722d18352b466ee1244d6349f48f11c7f3cd7bb027a50acd933015134f"],[44272970,97942,"dd1c8369ac57f9365de1a50c155e6bff4f6cb3fcefec5cbb58a6d684006b2704"],[44370953,93625,"b619dc94283be8b81453bae4f48cd3a9657fbc17f49d2adcc027ed09c6050683"],[44464619,94714,"5745967e3612243c39d3e5a23d807ec6e8b4a5272e111e518e36f5ab76c9217c"],[44559374,91469,"133a45d10a9aacb72103e2000396e78bc55341bde1b97f07654a8cf7229d811d"],[44650884,97378,"5d43f280f63d2da8039276a919b829810e02c9fd3a163708559068328dfb58b0"],[44748303,93232,"ec6918242eccfde896336ef869253f2aba7850a33ad5516b098bec4d06eb480f"],[44841576,88049,"c2735f271452b1fd05bc10d335c35da0150061ff67f69eda198d86150651870a"],[44929666,93959,"4988bd1ed82137ed3ed5aaf792bc32d4fe1a7a6ecddca16ade0bc58df251eb27"],[45023666,100530,"c930fb2132b4be2d2998587d6dddc0d54095c9835509ff8ef94d7bf12c0d6588"],[45124237,95640,"f107cd9d75d012859e432d3a157a02916427e3da7bdfcc41c61fce2beb95fa94"],[45219918,93323,"f9fc79f3e9a0c7be3b2505f90570897b82a3da0c1e2e540ab981072a64af7616"],[45313282,95803,"01fd8350deb41abe061520e96aab30590d89ecb431edbfe65c543d13231cedc7"],[45409126,97287,"377b78d3fee0ca0b45b41936d93b3159e77af63cf487fd48dad9fe669f409f28"],[45506454,97804,"ec9877599b539d1c7e2b51bafe82384b07d609092a2bfef02110ce97a527e2ea"],[45604299,93009,"bc679731d61e82d2a556154f66ef7976d24a7cf392e345399506ff437648f794"],[45697349,94323,"977e246c87ac4110c9873c737ceddfe3359d38d0cf3da88286c66d7522b6407d"],[45791713,97620,"02dd0c6159515884f93db2d067ee977c997474de31b6236640c1a9d6bef4f2f3"],[45889374,99395,"b25f6b3f48af40ef2100d86d35ab45853ba537c6b4a761fe9daac4ba9fadc852"],[45988810,100044,"fb02f928044131689eaafd9c102734a52a39c8d84219e0a880b7a870a79f8a04"],[46088895,94512,"4900018647c14a6ad2a50006e1d8b8aca6fca7a097235d32728bb638ac6ba25e"],[46183448,95179,"f4f7b10db78a60c6f914ba249b93a38249096efffd87e5ff262b317c517b5783"],[46278668,92794,"ffc1a45647237496c57373319d24d9d52e3e390f4175871b1679500d06547728"],[46371503,99070,"a1e6611098abb378bb95ba4fd79077326b7cda96488c002e1b121305a01f8f5f"],[46470614,94661,"df083f0582ce7a3100ad774a14322fbd73a68c189a83531a822d4d2fbfd1802e"],[46565316,96985,"12eba69a4d3cc8d8d148da16246068e26352874366210870ccd7dea8a7c3b125"],[46662342,98026,"862186e9a81504b619f2e5b9f85a6f550f2c0a55b640d6274142fd0c3fec5ec1"],[46760409,95571,"40e40622ded0f3057fe80b7c4e17787e355d63e73f37bb09e4fc3ce0dd8bb46f"],[46856021,98459,"c0067e4af0f8df9f8958917ef8fb9635b994adb117d4ac122601d017adc94339"],[46954521,99365,"e9c494323973359d6801be8db8a254c7912deeb8894200b01957d5260d964f2d"],[47053927,101256,"eeff511bab15de54c9eea8f481dcbc0a56ee877daf006731b787fecb5eb70dfe"],[47155224,93833,"59193981e4cb78354cfdc534bd059f744fcd5f7af5b6a20c0697097f58315a05"],[47249098,96731,"34e4c7798251b0b7ca5bdf84438f3eb59845e08d34d246c141a0f4bc2fb40dfd"],[47345870,92398,"4c044ef3d536465d3b1c333b0c292e94c09e3ec8f4f043f00425ac8f0f7a71d4"],[47438309,91187,"6af8550eab0482a82457c56451a7177554a43510608a4af447c096b36b45538d"],[47529537,94039,"e5524e5c6629f27c46ac92daeb8829ded1a69597e9e9bd8f72a9f8cc3e7e8819"],[47623617,90437,"90909f4910be03ad904e321e6bcf683b56d5793067e3a71eece974bdb45326ee"],[47714095,95558,"4b773f7332f63c2a305b7e1370f78ac86d2cb99bca59b0517e237f68437ae4b6"],[47809694,98322,"507a65715354be18cb5632dd8fa7eac6d1cb4c323c983a64e86514bdeea2abed"],[47908057,95481,"1d8e562bade586ba044735486caacbc8dd183a1ac9116d65283f09d283624304"],[48003579,97756,"cafe04af2d66bfcdbeece1c5f6430ed255654bf47a015a756a24ab97b4b05692"],[48101376,102162,"39ee2dea8cebbd34c587fcde8e5475437d99f25b86c9ba093bcf34c5bd99867c"],[48203579,93711,"934f31b19281e6dc0d7bed7f721e46748d9ec500c26d7bb3d485219d8e90ec04"],[48297331,102248,"5bb65efb4e10f700e8f0bbde00f03e915362d8881d6bd17b0179e03c93b221ff"],[48399620,102896,"642336f4bb0999d29d65800dec647cd1fddde486741658102439bc4fd9f8c3ca"],[48502557,98896,"a4f52f3ee983d788c54626f6abbdaf7fe57f41fd6b3eb2717270e00c413f50f2"],[48601494,97637,"467fd2abb1ae1390d567844704b4d678826e272af1ba5716cc55ed18dc136f54"],[48699172,103824,"bf65f6ba31c936820d50389305a9995b28ea4b8549565472101f7275afe1ba76"],[48803037,97165,"363bd4c6299688e54401c75a6636b1f9e1e95b6d44060722f5a02cc996dbd104"],[48900243,101139,"f4e86b1124dbcd86a494b9d4b0d976de031ad99c81e7c974b6924da6ed6665d6"],[49001423,100298,"af5dc0ccddd70cb907cda47aa68f8a96d242ded327c051d958d142f0206ca6fd"],[49101762,101838,"e82128674e1e0f9ee2f3bd3bd1621a1d5794fd8d70408ebd8abee8fc362b66a7"],[49203641,100617,"14a07437444fe62e53a1227cbc73db44058b1a835e5d6b7dd1ea8e71fc3dfde8"],[49304299,96562,"25843e3a5e05172af41aeabcaeeb80b99171a77497a181ae8bf582a69333f7b7"],[49400902,101802,"02a0ee392b43e66fd4c3147f487b866d2e3a390350b767875653df60e0b5bd3a"],[49502745,101793,"87e77fdff066688389a58de7f12ed04518fad016a8040bb93aa4a2b5f81ce58f"],[49604579,99544,"6e4ba53e40ab1ed33b11f763db4ac4ee0b40f4657f58e8fe3fd17ee16410e0a5"],[49704164,101936,"6c8506de639330564894ab147171901b240426b70fd9bac6f1283d8775476a8b"],[49806141,101392,"b3a66eb0f6184411a634462899052055f7b0a83ad9b9697aa6e789a1bfb39f2c"],[49907574,102492,"a95b954fd20afa9ee882a651083152098d5b8e16dd43902d3139eb9a04e99e94"],[50010107,96264,"51a387c470d141a10ebc37ec4af3e2fa9aaddeaf4dfa294ebc1e285eaa3b1fb4"],[50106412,95577,"3fd73a03ceaf59fad743bb62d982c80bd2fb3336b8aa900fb59ba8507c938e7b"],[50202030,93674,"16fbf6fc7ac15cb9a3c99a8f60d5f4bffc9e743901387803fb9145bda03d9cf9"],[50295745,89827,"671decf98fa3edfa31768e3c310306fab80f18163db1b782e52c8128875c1a60"],[50385613,94182,"750bb3c27b5e32d7c5aadf5b09761d4bb4183ff99a062e994c12ab6fc4e2a54b"],[50479836,94421,"1444e0fcbb36d3b7ac14b3844ca0fc81c09899d3adde23d749290cb8c0eed814"],[50574298,100776,"823c7f4bbb7c23b35a8be61f297dca3b8217bb26ee34487131383f95d53e7a44"],[50675115,90999,"238da9fd4dcfea44416b95d2abcbcc0d84f7ade597fd05cc17686c8b21e6aa0d"],[50766155,94094,"2f1dfb00fbfca99e05c417c99bcd9cd6282370c8c6d39560052e6c70239e685d"],[50860290,91760,"c8cb5c706b2edfeb37c5b9f95be531d95541566423bfbe1a10470e088caf4249"],[50952091,94599,"de2f6b45704d578dc6eea74686eec65a6d593962966347306003bc332597b4a0"],[51046731,93780,"0d3bf408eab302a391bdc71407ffe86c679def086b35b29e49e66e7edaab3e8f"],[51140552,100174,"ed1f5c4b282668ccc739c03d70ac5f12240ba4809a29946f399da387cf0c9e01"],[51240767,94050,"df704aa8dfdcf528bc908d7f76fa91540e4ebbce9788c011e9d39a1bb2e752a8"],[51334858,104972,"211b67ada1b5d98923b85b0d568c9c63acd83ae370f573258d7217bf20237054"],[51439871,96308,"e83ec8ca64b25fc15ec4ea1fbd143646194a761f2536890acaa1884ed90155fd"],[51536220,101241,"27058a5ce4ec5aee840366f31b2998d98654d6857508f5c06e9f696539a703c0"],[51637502,97924,"0ed648d164f8776592debfec742eabc60c52e3fe99629e16a288530d4072c5c4"],[51735467,98007,"e81aa63418068121fc17a971421f4eb853774edd6d1742534710b88d79361e1f"],[51833515,96112,"162b36096f842ba91a2b0170e37ffd3f20b81ba5b1b18bed45c7d6653e06ef6f"],[51929668,93121,"cb7e4375dd1208f9fd66b85f30ee961631da0b547c8c916d5298ab1131a9d63c"],[52022830,99680,"a876381d712d49cdf3b440e2ba77656b1c74742f4882f7f1ff35b036956e22dd"],[52122551,98090,"541a8f586a10e5f9c6c4fb3f72f1975a0420914a6ef7039a8404bacdb5540c01"],[52220682,86403,"d65355af5136ff995cc95eebb80900d155f99e032096dbad7916ebfbb74d1fdb"],[52307126,100159,"13e83ea292b889def42986c1d002cc99924626a8344fefb7d2b752b389137ad9"],[52407326,98339,"cae28313924e37796c6e8a9eb525a7e8f22640179259d8d1b3ae3e6756fe93a3"],[52505706,94947,"2015fe3d36b1c09cc697def2c59f06dfa3a8ea1f16f6aa957d76c1f44d72bc54"],[52600694,105142,"4031045ff8e5a809413e76318bf3fd590185ec4185f741c64b011091a7d4a9ea"],[52705877,99286,"1cac90f415bbee6b9220b74e7007cca2cd67928b5cb7375ba6d026a4fe7e2224"],[52805204,100239,"ad22566634a607c6fe9d076ee30521afa914057eb307d104d08e00bd73652256"],[52905484,102820,"40be1b9db728e45dca527efe1e7d953999906ea35488d14b786adaaff5283841"],[53008345,102367,"d1446b68d4ac701f51035c398929567ddc0fd37fb4e34b6aa91cad2de0f8612f"],[53110753,98007,"217284c3c27c1501f698822d51cb17807a9bf1ae0fb53883b17ce0873b444a21"],[53208801,100428,"6a51d2e5d49e4a2aede488444ad2ca8b38c8d9efaa2b0931bdf70639734fb92b"],[53309270,97462,"97d762d847d034f748c33516dfded07f56f50065f384d0906dc5ffb7a3e32732"],[53406773,98860,"ea9b8951ce3bee311dcfcc798a445fdc81402a0c39f6ce08bcf02e07b9917f0c"],[53505674,101165,"69341d1bfaca320362090c5d4e6c36d3dadb6cf819b7620eaf74d4c6fe5343d6"],[53606880,98439,"05567343242f9fcdf53567171f826becdf4d8d0b42d83a228d028a7c9d02e075"],[53705360,102393,"8e4aad5d000cecf743450611bd344e9b928507d816ad90a7ae2c56b408936ff0"],[53807794,101845,"ba844befdaa9cb839dc2e7c494404cbdcc0e62a4a8fa407f4b534f4127c466d6"],[53909680,102882,"665cd48e3844d512ce8cec776a7ec90ff02d826d8355f35690bd9358097ded15"],[54012603,101515,"9ad3d49e4e5bbb48d0a3ab0fa3540278c1604d4bcc91b759eea8358ee39de055"],[54114159,99237,"5fde46f57e45ea08dbf03706b3843e07593fcc633c6af7f98ea4f760842229da"],[54213437,104867,"40abdbc024de40649354f033bd86121097427cc9115a136db41afbf6af037c18"],[54318345,96516,"71404f8713846785272fc566f67c5e47dfba1a32cad23887b21609f754b84b14"],[54414902,99312,"acbac0119c952c02783fd134e9e4a59fa029e98b520bd25aee461803d9ca56f3"],[54514255,107917,"2ac16cac85805eb3cf03a3b2abfe1cdfd27fed4f042c9f8fb23c10597c52cb07"],[54622213,100428,"c873d8f5ace584af97e9da504494b2c6b65a8747a6232845214fc468fd89e6e6"],[54722682,102261,"a7655deba5e57171a2da5dd079beaf3174a6f3e636da3116ad87cc2152b6041f"],[54824984,98583,"b4d78f0d5e4dea3bfeaa09dae72031f69e8b2769087dc5ee2670f653cee45a90"],[54923608,103776,"10ed3be5f659001f436a67eac32b202cff2cc3569a5461470edf8908b7cbe303"],[55027425,101485,"5082742f986ae94310433bd000d01851ab0cc7678ed2b575c81899e52fad8525"],[55128951,102804,"bd6d255bbd2203a1ea7b69f90f701d2792e7fd9c0884027ce0f0f0718dbff0d6"],[55231796,98325,"6e25ff7550a3f509175ffdf555af63ef2a4ec3bf251b1dc61cc004804896f8a5"],[55330162,101957,"905eb10d632c254ade74d4aa341cecab2a47155a98148bae69e298b7a029130f"],[55432160,97737,"cac47462d098cb385462f25e7084cf98e0cfa6bf6113e2e494bda5c9dffd359a"],[55529938,104595,"6e1882cca1ddc144ecdbec8ef1677db9175ace1e4816a06e3cb12e964d8c234b"],[55634574,99222,"38556b225531f42f49ec061c33d3eeed5cf670254d6c0399d47ea02f141d57b3"],[55733837,101195,"86d332ac37bdb78b9326b2601053392141e1643e84654cc20c55cdd1b7ff7e33"],[55835073,136379,"97ee1c0e13880cb7370964c0638b1c7486926710aecca1fe1af78b7bc99769a0"],[55971493,131146,"c2af7275f1d7b663c8117f926ff492e0156b89a25c80b85395982eb6698a6d69"],[56102680,93483,"b2f103d503553ffbe714b8fae86781ed9f0d7c5fb568903f5fe4d7d778154e48"],[56196204,90496,"73f4f130faa14bdd2630f94641fcc65e3b6fbf7fa8d7131e3bd45330e00a28e4"],[56286741,96896,"417bb629a65299f166110e1659908e83285a981d99290f3c8951e390bea76203"],[56383678,87286,"6977434729dea21f60af3455aa2cb1336a2765c0568f5d6f6c2a7c2cf8512cc3"],[56471005,90465,"62fcf0ed40c0ffbfd57861f7e3a79f1b9851150b8d4fc3bda512fd2e53d10f97"],[56561511,84033,"50ceb742d59eaae2af000e3ab8fcb7d0ef4e4f89447f468d8abbbb4fccb95656"]]
draw()
