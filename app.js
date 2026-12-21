function home(){return `
<header><h1>ورد اليوم</h1><time></time></header>
<main><button class="progress"><svg class="gauge" width="86" height="86" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle id="arc" cx="50" cy="50" r="44" pathLength="100"/><text x="50" y="58" text-anchor="middle"></text></svg><div>تقدم الحفظ<span dir="ltr"></span></div></button>
${cycleCard()}<h2>مهام اليوم</h2><div id="list"></div><button class="start">ابدأ الورد</button><button class="words">${svgIcon('ghareeb')}غريب القرآن</button></main>`}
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
const labels={manage:'إدارة المحفوظ السابق',tilawa:'ورد التلاوة',prior:'إضافة محفوظ سابق',home:'الرئيسية',wird:'الورد اليومي',plan:'الخطة',statsScreen:'تقدمي',settingsScreen:'الإعدادات',ghareeb:'غريب القرآن',fresh:'الدرس الجديد',y:'تكرار الأمس',l:'الربط',r:'المراجعة',w:'العرض الأسبوعي',practice:'تكرار الحفظ',page:'سجل الوجه',weak:'مواضع الضعف',map:'خريطة المصحف',history:'سجل الإنجاز'}
const navs=['home','wird','plan','statsScreen','settingsScreen']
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
 if(k==='prior'||k==='manage')d=today();if(navs.includes(k)){stack=[];if(k==='home')d=today();trial=undefined}
 else stack.push([screen,arg,scrollY])
 screen=k;arg=p;focusMode=false;draw();scrollTo(0,0)
}
function back(){if(focusMode){toggleFocus();return}let [k,p,y]=stack.pop()||['home',0,0];screen=k;arg=p;draw();scrollTo(0,y)}
function setDay(n){if(!Number.isInteger(n)||n>today())return;d=n;draw()}
function dateBar(){return `<section class="flex">${btn('‹','setDay(d-1)')}<input aria-label="تاريخ الورد" type="date" max="${iso(today())}" value="${iso(d)}" onchange="setDay(day(this.value))">${btn('›','setDay(d+1)')}</section>`}
function draw(){
 a=plan(state,d);document.documentElement.dataset.theme=state.theme;document.body.classList.toggle('focus',focusMode)
 const active=['practice','fresh','l','r','w','y'].includes(screen)?'wird':navs.includes(screen)?screen:stack[0]?.[0]
 let title=screen==='practice'&&practiceKind()==='y'?'تكرار الأمس':screen==='practice'?(a.m===30?'تكرار الإتقان':'تكرار الحفظ'):labels[screen]
 let content=screen==='home'?home():`<header class="small"><button aria-label="رجوع" onclick="back()">›</button><h1>${title}</h1></header><main class="inner">${({manage:managePrior,tilawa:tilawa,prior:priorScreen,wird:daily,plan:plans,statsScreen:stats,settingsScreen:settings,practice,ghareeb:words,page:detail,weak:weakList,map:mapView,history:historyView}[screen]||tasks)()}</main>`
 root.innerHTML=content+'<nav>'+navs.map(k=>`<button class="${active===k?'active':''}" onclick="go('${k}')">${svgIcon(k)}${k==='wird'?'الورد':labels[k]}</button>`).join('')+'</nav>'
 if(locked)root.insertAdjacentHTML('afterbegin','<section>تعذرت قراءة بياناتك. لم نستبدلها. افتح الإعدادات لتصديرها واستعادتها.</section>')
 if(screen==='home')drawHome()
}
function drawHome(){
 const find=s=>root.querySelector(s),total=a.total
 find('time').textContent=['islamic-umalqura','gregory'].map((c,i)=>new Intl.DateTimeFormat('ar-SA-u-ca-'+c+'-nu-latn',{weekday:i?undefined:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date())).join(' | ')
 find('.progress').onclick=()=>go('statsScreen');find('.words').onclick=()=>go('ghareeb',1);find('.start').onclick=()=>go('wird')
 find('text').textContent=(total===604?100:Math.min(99,Math.round(total/604*100)))+'%'
 find('#arc').setAttribute('stroke-dasharray',total/604*100+' 100');find('#arc').style.opacity=total?1:0
 find('.progress span').textContent=total+' / 604'
 const read=readInfo(state.reading,today());const master=a.m===30,counts=[a.fresh,a.y,a.l,a.r].map(x=>x.length)
 ;[['fresh',master?'الإتقان':'الحفظ الجديد'],['y','تكرار الأمس'],['l','الربط'],['r','المراجعة'],['tilawa','التلاوة']].forEach(([key,label],i)=>{
 const b=document.createElement('button');b.className='row'
 const pic=[ '<path d="M5 2h9l5 5v15H5zM14 2v6h5M8 13h8M8 17h8"/>','<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l3 2"/>',taskIcons.l,icons.wird,icons.wird][i]
 b.innerHTML='<svg viewBox="0 0 24 24">'+pic+'</svg>'+label+'<b>'+(i===4?(read?read.left:'＋'):counts[i])+'</b><svg viewBox="0 0 16 16"><path d="M11 2L5 8l6 6"/></svg>'
 b.onclick=()=>{go(key)};find('#list').append(b)
 })
}
function quota(){
 return `<section><h3>نصاب ${d===today()?'اليوم':iso(d)}</h3><div class="actions"><select id="mode" aria-label="المسار">${options([[40,'حفظ · 40'],[30,'إتقان · 30']],a.m)}</select><select id="quota" aria-label="النصاب">${options(seq(0,11).map(n=>[n,n||'توقف']),a.q)}</select>${btn('تطبيق','applyQuota()','primary')}</div><small>الصفر يوقف الجديد فقط. ${d===today()?'يستمر الاختيار حتى تغييره.':'التعديل لهذا التاريخ فقط.'}</small></section>`
}
function applyQuota(){
 let q=+$('quota').value,m=+$('mode').value
 if(a.done.length&&m!==a.m)return toast('ألغِ إنجاز الدرس أولًا لتغيير المسار')
 state.targets[iso(d)]={q,m};if(d===today())Object.assign(state,{quota:q,mode:m})
 if(save(state,true))toast('حُفظ النصاب');draw()
}
const checked=(k,p)=>k==='fresh'?a.done.includes(p):!!state.checks[ck(k==='w'?a.week:d,k,p)]
function daily(){return dateBar()+voiceButton('free')+link('ورد التلاوة اليوم','tilawa',0,'full')+quota()+'<section>'+['fresh','y','l','r','w'].map(k=>`<button class="line" onclick="go('${k}')"><div><strong>${labels[k]}</strong><small>${ranges(a[k])}</small></div><b dir="ltr">${a[k].filter(p=>checked(k,p)).length} / ${a[k].length} ‹</b></button>`).join('')+'</section>'+link('مواضع الضعف','weak',0,'full')}
function mark(k,ps,v){
 if(k==='fresh'){
 if(v&&ps.some(p=>previous(state,today()).full.has(p)))return toast('هذا الوجه محفوظ سابقًا')
 let pages=v?[...new Set([...a.done,...ps])].sort((x,y)=>x-y):a.done.filter(p=>!ps.includes(p))
 const next=structuredClone(state);next.targets[iso(d)]={q:a.planned,m:a.m}
 next.logs[iso(d)]={count:pages.length,mode:a.m,pages}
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
function tasks(){return (screen==="r"?cycleCard():"")+(["r","l","w"].includes(screen)&&a[screen].length?voiceButton(screen):"")+baseTasks()+(screen==="l"?reviewJournal("l"):"")}function baseTasks(){if(screen==="r"&&a.r.length)return sessionReview();return oldTasks()}
function oldTasks(){
 const k=screen,ps=a[k],n=ps.filter(p=>checked(k,p)).length
 return (k==='fresh'?quota():'')+`<section><h3>${({fresh:a.m===40?'حفظ جديد · 40 مرة':'إتقان · 30 مرة',y:'5 مرات غيبًا لكل وجه',l:'مرة واحدة غيبًا',r:'مراجعة الجولة غيبًا',w:'من السبت إلى الجمعة · '+iso(a.week)})[k]}</h3>
 <p>${ranges(ps)}</p>${['fresh','l'].includes(k)?edges(ps,k):''}${k==='r'?'<small>التقييم اختياري ولا يغيّر الورد. سجّل الإنجاز بعلامة ✓ أو بإتمام الجميع.</small>':''}<small>${ps.length?'التفاصيل المطلوبة تحت كل وجه':k==='fresh'&&!a.q?'الحفظ الجديد متوقف':'لا توجد أوجه مطلوبة'}</small>
 ${ps.length?'<div class="actions"><strong>المنجز '+n+' من '+ps.length+'</strong>'+(n<ps.length?btn('إتمام الجميع','markAll()'):'✓')+'</div>':''}</section>`+
 ps.map(p=>`<section><label class="line"><input type="checkbox" ${checked(k,p)?'checked':''} onchange="change(${p},this.checked)"><strong>الوجه ${p}</strong></label>${['fresh','l','r'].includes(k)?(ps.length>1?'<details><summary>حدود الوجه</summary>'+edges([p],k)+'</details>':''):'<small>'+portionLabel(p,k)+'</small>'}${k==='l'?linkBadge(p):''}${k==='r'?'<div id="rev'+p+'">'+reviewBlock(p)+'</div>':''}<div class="actions">${['fresh','y'].includes(k)?btn('العدّاد','begin('+p+')','primary'):''}${link('غريب القرآن','ghareeb',p)}${link(k==='w'?'ملاحظات الشيخ':'سجل الوجه','page',p)}</div></section>`).join('')
}
function begin(p){go('practice',p)}
const practiceKind=()=>stack.at(-1)?.[0]==='y'?'y':'fresh'
function record(){
 const mode=practiceKind()==='y'?5:a.m
 return state.practice[iso(d)+'|'+mode+'|'+arg]??={steps:{},count:0}
}
function steps(){return practiceKind()==='y'?[]:[['listen',a.m===40?'السماع 3 مرات مع النظر في المصحف':'السماع مرة على الأقل'],['tafsir','قراءة التفسير الميسر أو المختصر'],['learn',a.m===40?'الحفظ الأولي':'إتقان الوجه'],['audio','التسجيل غيبًا 3 مرات متتالية'],['verify','مراجعة التسجيلات الثلاثة مع المصحف وإعادتها كلها عند الخطأ أو التردد']]}
function practice(){
 const r=record(),goal=practiceKind()==='y'?5:a.m,p=arg,next=bounds[p],parts=lesson(p,practiceKind()),join=next&&next[0][0]===parts.at(-1)?.name
 return `<div class="box center faceTitle"><h2>سورة ${parts[0]?.name||bounds[p-1][0][0]}</h2><strong>الوجه ${p}</strong>${practiceKind()==='fresh'&&!focusMode?'<details><summary>بداية الوجه ونهايته</summary>'+edges([p],'fresh')+'</details>':'<small>'+portionLabel(p,practiceKind())+'</small>'}</div>
 <div class="center">${btn(focusMode?'إنهاء التركيز':'وضع التركيز','toggleFocus()')}</div>
 <button class="dial" aria-label="زيادة التكرار" onclick="countBy(1)" style="--turn:${100*r.count/goal}%"><div><b>${r.count}</b>من ${goal}<small>${r.count===goal?'اكتمل التكرار':'اضغط للتكرار'}</small></div></button>
 <div class="center">${btn('↶ تراجع','countBy(-1)')}</div>
 <div class="extra"><section class="connect"><details><summary>وصل الوجه</summary>${join?'صل آخر الوجه بالسطر الأول أو أكثر بحسب المعنى من الوجه '+(p+1)+' بدءًا من '+next[0].join(' '):'انتهت السورة. لا يلزم الوصل.'}</details>${link('غريب القرآن','ghareeb',p,'full')}</section>
 ${steps().length?'<section class="prep"><details><summary>قبل التكرار · '+steps().filter(([id])=>r.steps[id]).length+' من 5</summary>'+([0,1,2].some(i=>r.steps[i])?'<small>النسخة السابقة · '+['قراءة الغريب','السماع','التسميع'].filter((_,i)=>r.steps[i]).join('، ')+'</small>':'')+steps().map(([id,t])=>`<label class="line"><input type="checkbox" ${r.steps[id]?'checked':''} onchange="record().steps['${id}']=this.checked;save();updateSteps()">${t}</label>`).join('')+'</details></section>':''}</div>
 ${btn('حفظ ومتابعة','finish()','full primary')}<small class="center">يُحفظ تقدم العداد تلقائيًا</small>`
}
function updateSteps(){document.querySelector('.prep summary').textContent='قبل التكرار · '+steps().filter(([id])=>record().steps[id]).length+' من 5'}
function toggleFocus(){focusMode=!focusMode;draw();scrollTo(0,0)}
function countBy(delta){
 const r=record(),goal=practiceKind()==='y'?5:a.m
 r.count=Math.min(goal,Math.max(0,r.count+delta));if(!save()){draw();return}
 const dial=document.querySelector('.dial');dial.querySelector('b').textContent=r.count;dial.style.setProperty('--turn',100*r.count/goal+'%');dial.querySelector('small').textContent=r.count===goal?'اكتمل التكرار':'اضغط للتكرار'
 if(r.count===goal&&delta>0)navigator.vibrate?.(40)
}
function finish(){
 const k=practiceKind(),r=record()
 if(r.count<(k==='y'?5:a.m)||steps().some(([id])=>!r.steps[id])){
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
 return tabs+(tab==='sim'?`<section><h3>تجربة نصاب من الغد</h3><label class="line">الأوجه اليومية<select onchange="trial=+this.value;draw()">${options(seq(0,11).map(v=>[v,v]),q)}</select></label>نهاية المسار المتوقعة · ${!a.left?'مكتمل':q?iso(d+Math.ceil(a.left/q)):'متوقف'}<small>محاكاة فقط، لا تغيّر إعداداتك.</small></section>`:'')+
 '<section><strong>الأيام السبعة القادمة</strong><small>من واقع المنجز حتى '+iso(d)+'، بافتراض إتمام الربط والمراجعة اليوم والالتزام من الغد.</small></section>'+
 future.map(f=>`<section><div class="flex"><strong>${fmt(f.d)}</strong><small>المجموع ${f.fresh.length+f.y.length+f.l.length+f.r.length}</small></div><details><summary>الجديد ${f.fresh.length} · الأمس ${f.y.length} · الربط ${f.l.length} · المراجعة ${f.r.length}</summary>${['fresh','y','l','r'].map(k=>'<p>'+labels[k]+' · '+ranges(f[k])+'</p>').join('')}</details></section>`).join('')
}
function stats(){
 const values=seq(d-6,7).map(i=>state.logs[iso(i)]?.count||0)
 return `<section><h2>تقدم الحفظ · <bdi dir="ltr">${(a.total/604*100).toFixed(1)}%</bdi></h2><progress max="604" value="${a.total}" style="width:100%;accent-color:#158461"></progress><p>${a.total} من 604 وجهًا</p></section>
 <div class="grid">${[['المنجز',a.covered.length],['السابق المدرج',a.total-a.covered.length],['المتبقي من البداية',a.left],['المتوسط اليومي',a.avg.toFixed(2)],['متوسط أيام الإنجاز',(a.covered.length/(a.a.length||1)).toFixed(2)],['الختم وفق المتوسط',!a.left?'مكتمل':!state.quota?'متوقف':a.avg?iso(d+Math.ceil(a.left/a.avg)):'غير محدد'],['الربط',a.l.length],['في المراجعة',a.old.length]].map(([t,v])=>'<div class="box"><small>'+t+'</small><strong dir="auto">'+v+'</strong></div>').join('')}</div>
 <section><h3>الأوجه المنجزة في آخر 7 أيام</h3><div class="chart">${values.map((v,i)=>`<div>${v}<i style="height:${Math.max(3,95*v/Math.max(1,...values))}px"></i>${fmt(d-6+i).split('،')[0]}</div>`).join('')}</div></section>
 ${link('خريطة المصحف','map',0,'full primary')}${link('مواضع الضعف','weak',0,'full')}${link('سجل الإنجاز','history',0,'full')}`
}
function historyView(){return reviewJournal()+reviewJournal("l")+pastHistory()}function pastHistory(){return Object.keys(state.logs).sort().reverse().map(k=>`<section><strong>${k} · ${state.logs[k].mode===40?'حفظ':'إتقان'}</strong><p>${ranges(state.logs[k].pages)}</p>${btn('استعراض الورد',"d=day('"+k+"');go('wird')")}</section>`).join('')||'<section>لا يوجد إنجاز مسجل بعد</section>'}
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
function weakList(){return sessionLog()+voiceStats()+spotList(false)+legacyWeak()}
function legacyWeak(){
 return '<section><h3>مراجعة إضافية</h3><small>لا تغيّر ورد تكرار</small>'+seq(1,604).filter(p=>state.weak[p]||[1,2].includes(state.ratings[p])).map(p=>`<button class="line" onclick="go('page',${p})">الوجه ${p} · ${esc(state.weak[p]||strength[state.ratings[p]])} ‹</button>`).join('')+'</section>'+link('اختر من الخريطة','map',0,'full')
}
function detail(){
 let p=arg,index=stage(p),log=a.a.find(l=>l.pages.includes(p)),events=Object.keys(state.checks).filter(k=>k.endsWith('|p'+p)&&state.checks[k]&&day(k.slice(0,10))<=d).sort().reverse()
 const base=Math.min(a.pre.base,a.first+32||Infinity)
 const enter=a.pre.times.get(p)??(log?base+6*Math.max(0,Math.ceil((log.d+27-base)/6)):Infinity)
 return `<section><span class="chip c${index}">${stages[index]}</span><h2>الوجه ${p}</h2>${span(p)}${priorInfo(p)}${link('غريب القرآن','ghareeb',p,'full')}</section>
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
 ${voiceSettings()}<section><h3>بياناتي</h3><small>تبقى محليًا على هذا الجهاز. احتفظ بنسخة خارجية قبل حذف التطبيق أو بيانات المتصفح.</small>${btn('تصدير نسخة احتياطية','download()','full')}
 <label class="upload">استعادة من ملف<input type="file" accept=".json,application/json" hidden onchange="importData(this.files[0]);this.value=''"></label>
 ${btn('الرجوع إلى آخر نسخة محلية','rollback()','full')}</section>
 <section><details><summary>منهجية تكرار وحساب الورد</summary><p>الحفظ 40 والإتقان 30 والأمس 5. الربط مرة غيبًا والمراجعة كل 6 أيام وفق الجدول الزمني افتراضيًا. يبدأ الأسبوع السبت.</p><p>خطط الحفظ هنا وجه أو وجهان، والإتقان 3 أو 4. التغيير والتوقف وتجميع الفائت والتقييم والعرض الأسبوعي والمحاكاة توسعات تنظيمية. عند التوقف يستمر احتساب الأيام، ويُقدَّم الفائت في الجولة التالية دون مضاعفة.</p><p>التحقق من التسجيل والتفسير يدوي. التقييم يحدده المستخدم.</p></details>
 <small>نصوص الآيات بالرسم العثماني · <a href="https://quran.com/">Quran.com</a> · خط أميري قرآن<br>السراج في بيان غريب القرآن · د. محمد الخضيري<br>المصدر <a href="https://quranpedia.net">الموسوعة القرآنية quranpedia.net</a> · 2026-08-10</small><small id="net">الإصدار 18.6.1 · ${navigator.onLine?'متصل':'دون اتصال'}</small></section>`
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
function midnight(){let now=today();if(now!==last&&d===last){d=now;go('home');toast('بدأ يوم جديد')}last=now}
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
 let row=`<div class="spot"><div class="line"><strong>${title}${last.score<=2&&z.streak?' · '+Number(z.streak)+' من 3':''}</strong>${btn(strength[last.score]+' ‹','spotEditor('+j+')')}</div><details><summary>سجل التقييم · ${hist.length}</summary>${voiceLog(j,hist)}${hist.filter(h=>!h.voice).map(h=>'<small>'+h.date+' · '+strength[h.score]+'</small>').join('')}</details></div>`
 if(last.score<=2)active+=row;else past+=row
 }
 return `<section><h3>مواضع تحتاج إلى تثبيت</h3><small>تظهر مع وردها دون زيادة النصاب</small>${active}${btn('＋ تحديد مواضع الضعف','spotEditor()','full')}${past?'<details><summary>مواضع تحسنت</summary>'+past+'</details>':''}</section>`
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
draw()
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>toast('تعذر تجهيز العمل دون اتصال'))
function tilawa(){
 const r=state.reading,x=readInfo(r,today())
 const setup=`<label class="line">النصاب اليومي بالأوجه<input id="rq" type="number" inputmode="numeric" min="0" max="604" value="${r?.q??5}"></label>
 ${r?'':'<label class="line">وجه البداية<input id="rs" type="number" inputmode="numeric" value="1"></label>'}
 <small>0 لإيقاف التلاوة مؤقتًا. يبدأ كل يوم من موضع توقفك، دون تراكم الفائت.</small>${btn(r?'حفظ النصاب':'بدء التلاوة','saveRead()','full primary')}`
 if(!r)return '<section><h3>ختمة التلاوة</h3><small>مستقلة عن خطة الحفظ والمراجعة</small>'+setup+'</section>'
 const end=x.pages.at(-1)
 return `<section class="session"><small>تلاوة اليوم · ${iso(today())}</small>
 <h3>${!r.q?'التلاوة متوقفة':!x.left?'أتممت ورد اليوم':x.next>end?'الأوجه '+x.next+' – 604 ثم 1 – '+end:'الأوجه '+x.next+' – '+end}</h3>
 ${x.left?span(x.next).split(' — ')[0]+' إلى '+span(end).split(' — ')[1]:''}
 <progress value="${Math.min(x.done,r.q)}" max="${r.q||1}"></progress>
 <strong>قرأت ${x.done} · المتبقي ${x.left}</strong>
 ${x.left?btn('أتممت الورد كاملًا','addRead('+x.left+')','full primary')+`<details><summary>توقفت عند وجه</summary><select id="lastRead">${options(x.pages.map((p,i)=>[i+1,p+' · '+span(p)]),1)}</select>${btn('تسجيل حتى هذا الوجه',"addRead(+$('lastRead').value)",'full')}</details>`:''}
 </section><section><strong>الوجه التالي · ${x.next}</strong><small>دورات مكتملة من الوجه ${r.start} · ${Math.floor(x.total/604)}</small><small>التقدم في الدورة · ${x.total%604} من 604</small>
 ${x.done?btn('تصحيح إنجاز اليوم','correctRead()','full'):''}</section>
 <section><details><summary>تعديل النصاب</summary>${setup}</details></section>
 <section><details><summary>سجل التلاوة</summary>${Object.entries(r.log).sort().reverse().map(([k,v])=>'<p>'+k+' · '+v+' أوجه</p>').join('')}</details></section>`
}
function saveRead(){
 const s=structuredClone(state),q=+$('rq').value,start=s.reading?.start??+$('rs').value
 if(!$('rq').value||!int(q,0,604)||!int(start,1,604))return toast('تحقق من النصاب ووجه البداية')
 s.reading??={start,log:{}};s.reading.q=q
 if(save(s,true))draw()
}
function addRead(n){
 const date=iso(today()),s=structuredClone(state),r=s.reading,x=readInfo(r,today())
 if(!int(n,-x.done,x.left))return
 ask('تسجيل إجمالي تلاوة اليوم '+(x.done+n)+' أوجه؟',()=>{
 if(date!==iso(today()))return draw()
 r.log[date]=x.done+n
 if(save(s,true)){draw();toast('حُفظ ورد التلاوة')}
 })
}
function correctRead(){
 const n=readInfo(state.reading,today()).done
 $('modal').innerHTML='<h3>عدد الأوجه التي أتممتها اليوم</h3><select id="correct">'+options(seq(0,n+1).map(i=>[i,i]),n)+'</select>'+btn('متابعة',"$('modal').close();addRead(+$('correct').value-"+n+")",'full primary')+btn('إلغاء',"$('modal').close()",'full')
 $('modal').showModal()
}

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
function cycleCard(){
 if(!a.groups.length)return screen==='home'?'':'<section>تبدأ دورة المراجعة '+(Number.isFinite(a.base)?fmt(a.base):'عند دخول أول وجه للمراجعة')+'</section>'
 const c=reviewDays(a,d,state.checks)
 const dateText=n=>new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn',{day:'numeric',month:'long',timeZone:'UTC'}).format(n*86400000)
 const titles={ok:'مكتمل',late:'غير مكتمل',empty:'بلا ورد',next:'متوقع',now:'قيد الإنجاز'}
 return `<section class="roundBox" aria-label="دورة المراجعة">
 <div class="roundHead"><strong>دورة المراجعة ${c.number}</strong><b>اليوم ${c.index} من 6</b></div>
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
