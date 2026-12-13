let picker='surah',selection=new Set(),surahId=17,lo=2,hi=16
const describe=parts=>parts.map(x=>x.name+' من '+x.from+' إلى '+x.to).join('، ')
function lesson(p,k){
 const ids=a.pre.parts.get(p)
 if(!ids||k==='r'&&a.mature.has(p))return portions[p]
 return portions[p].filter(x=>ids.includes(x.i)===(k==='r'))
}
function portionLabel(p,k){
 let list=lesson(p,k)
 return list.length===portions[p].length?span(p):'فقط · '+describe(list)
}
function priorInfo(p){
 const ids=a.pre.parts.get(p)
 return ids?'<small>محفوظ سابق · '+describe(portions[p].filter(x=>ids.includes(x.i)))+'</small>':''
}
function selectedPages(){
 if(picker==='surah')return seq(1,604).filter(p=>portions[p].some(x=>x.i===surahId))
 if(picker==='range')return int(lo,1,604)&&int(hi,lo,604)?seq(lo,hi-lo+1):[]
 return [...selection].sort((x,y)=>x-y)
}
function priorPreview(){
 const ps=selectedPages(),candidate=structuredClone(state)
 const added=include(candidate,ps,picker==='surah'?surahId:null,iso(today()))
 const after=previous(candidate,today())
 const shared=added.filter(p=>!after.full.has(p))
 const t=plan(candidate,today())
 return {candidate,added,html:!ps.length?'<small>اختر الأوجه من 1 إلى 604 بالترتيب.</small>':`<strong>${picker==='surah'?'سورة '+names[surahId]:'الأوجه المختارة'}</strong><p dir="auto">${ranges(ps)}</p><small>${added.length?'سيُضاف إلى المراجعة · '+ranges(added):'مسجّل بالكامل، لا توجد إضافة جديدة'}</small>
 ${shared.map(p=>'<div class="fragment"><b>الوجه '+p+'</b><small>للمراجعة · '+describe(portions[p].filter(x=>after.parts.get(p).includes(x.i)))+'</small><small>يبقى للحفظ · '+describe(portions[p].filter(x=>!after.parts.get(p).includes(x.i)))+'</small></div>').join('')}
 <div class="line">الأوجه المكتملة بعد الإضافة <strong dir="ltr">${t.total} / 604</strong></div>
 ${added.length?btn('إضافة إلى المراجعة','commitPrior()','primary full'):''}`}
}
function refreshPrior(){$('preview').innerHTML=priorPreview().html}
function pickPage(b,p){
 if(selection.has(p))selection.delete(p);else selection.add(p)
 b.setAttribute('aria-pressed',selection.has(p));refreshPrior()
}
function selectMode(mode){picker=mode;draw();scrollTo(0,0)}
function priorScreen(){
 const tabs=[['surah','سورة كاملة'],['range','نطاق أوجه'],['map','الخريطة']]
 const controls=picker==='surah'?`<label>اختر السورة<select id="sura" onchange="surahId=+this.value;refreshPrior()">${options(names.map((n,i)=>[i,(i+1)+' · '+n]),surahId)}</select></label>`:picker==='range'?`<div class="flex"><label>من <input type="number" min="1" max="604" value="${lo}" oninput="lo=+this.value;refreshPrior()"></label><label>إلى <input type="number" min="1" max="604" value="${hi}" oninput="hi=+this.value;refreshPrior()"></label></div>`:'<small>اضغط لتحديد الأوجه المتفرقة، ثم ارجع إلى المعاينة أعلى الخريطة.</small>'
 return `<div class="tabs">${tabs.map(([k,t])=>`<button class="${picker===k?'on':''}" onclick="selectMode('${k}')">${t}</button>`).join('')}</div><section>${controls}</section><section id="preview">${priorPreview().html}</section>
 ${picker==='map'?'<div class="map picker">'+seq(1,604).map(p=>`<button class="c${stage(p)}" aria-pressed="${selection.has(p)}" onclick="pickPage(this,${p})">${p}</button>`).join('')+'</div>'+btn('العودة للمعاينة','scrollTo(0,0)','toPreview'):''}
 <section><h3>المحفوظ السابق</h3><p>${ranges([...a.pre.parts.keys()])}</p><small>تدخل الأجزاء المحددة في المراجعة من اليوم. يُحتسب الوجه الكامل مرة واحدة، ويظل غير المحفوظ من الوجه المشترك ضمن الدرس.</small>
 ${[...a.pre.parts.keys()].filter(p=>!a.pre.full.has(p)).map(p=>'<div class="fragment">الوجه '+p+priorInfo(p)+'</div>').join('')}</section>`
}
function commitPrior(){
 const {added,candidate}=priorPreview()
 if(!added.length)return
 const t=plan(candidate,today()),count=t.total-a.total
 ask('إضافة '+(picker==='surah'?'سورة '+names[surahId]:added.length+' من الأوجه')+' إلى المراجعة؟ سيزيد عدد الأوجه المكتملة بمقدار '+count+' وتبقى سجلاتك السابقة.',()=>{
  if(save(candidate,true)){selection.clear();go('home');toast('أُضيف المحفوظ السابق')}
 })
}
function configure(){
 const start=+$('start').value,prior=$('prior').checked
 if(!int(start,1,604))return toast('اختر وجهًا من 1 إلى 604')
 const next=structuredClone(state);next.start=start;next.ending=$('ending').checked
 const added=prior?include(next,seq(1,start-1),null,iso(today())):[]
 const finish=()=>{if(save(next,true)){d=today();draw();toast('حُفظت الإعدادات')}}
 if(start===state.start&&!added.length)return finish()
 const t=plan(next,today())
 ask('البداية من الوجه '+start+'. '+(added.length?'ستضاف أوجه إلى المراجعة بعدد '+added.length+'. ':'لن تُعدّ الأوجه المتجاوزة محفوظة تلقائيًا. ')+'ستبقى جميع سجلاتك. '+(t.done.length>=t.q?'يطبّق التغيير على الدرس القادم.':'المتبقي اليوم · '+ranges(t.fresh.filter(p=>!t.done.includes(p)))),finish)
}
function managePrior(){
 const pages=Object.keys(state.known).map(Number),ids=new Set(Object.values(state.known).flatMap(v=>Object.keys(v).map(Number)))
 const list=names.map((n,i)=>[i,n]).filter(([i])=>ids.has(i))
 return `<section><h3>المحفوظ السابق</h3><small>عدد الأوجه التي تشمل محفوظًا سابقًا · ${pages.length}</small>
 ${pages.length?'<p>'+ranges(pages)+'</p>':''}
 ${state.removedPrior?btn('التراجع عن آخر حذف',"previewRemoval('undo')",'full primary'):''}
 ${link('إضافة محفوظ سابق','prior',0,'full')}</section>
 ${pages.length?`<section><h3>ما الذي تريد حذفه؟</h3>
 <label>طريقة التحديد<select class="full" id="delKind" onchange="switchRemove()"><option value="surah">سورة</option><option value="range">وجه أو مجموعة أوجه</option><option value="all">جميع المحفوظ السابق</option></select></label>
 <div id="surSel"><label>السورة<select class="full" id="delSur">${options(list,list[0][0])}</select></label><small>يُحذف الجزء المسجّل من السورة فقط، وتبقى السور المشتركة معها في الوجه.</small></div>
 <div id="rangeSel" hidden><label class="line">من الوجه<input type="number" inputmode="numeric" id="delFirst" value="${pages[0]}"></label><label class="line">إلى الوجه<input type="number" inputmode="numeric" id="delLast" placeholder="اختياري"></label><small>اترك الحقل الثاني فارغًا لحذف وجه واحد.</small></div>
 ${btn('معاينة الحذف',"previewRemoval($('delKind').value)",'full primary')}</section>`:''}
 <section><small>يبقى سجل الحفظ والتلاوة والتقييمات. قد يعود الوجه المحذوف إلى الحفظ الجديد بحسب نقطة البداية. يمكنك التراجع عن آخر حذف حتى تنفّذ حذفًا آخر.</small></section>`
}
function switchRemove(){
 $('surSel').hidden=$('delKind').value!=='surah'
 $('rangeSel').hidden=$('delKind').value!=='range'
}
function previewRemoval(kind){
 const l=kind==='range'?+$('delFirst').value:+$('delSur')?.value
 const result=priorChange(state,kind,l,+($('delLast')?.value||l))
 if(!result)return toast('اختر أوجهًا مرتبة من 1 إلى 604')
 const {next,pages}=result
 if(!pages.length)return toast('لا يوجد محفوظ سابق في هذا النطاق')
 const before=plan(state,today()),after=plan(next,today())
 const desc=kind==='undo'?'استعادة آخر حذف':kind==='all'?'حذف جميع المحفوظ السابق':kind==='surah'?'حذف المحفوظ السابق من سورة '+names[l]:'حذف المحفوظ السابق للنطاق المحدد'
 ask(desc+'؟ عدد الأوجه المتأثرة '+pages.length+' ('+ranges(pages)+'). ورد مراجعة اليوم من '+before.r.length+' إلى '+after.r.length+' وجهًا. لن يتغير سجل الحفظ أو التلاوة.',()=>{
 if(save(next,true)){draw();scrollTo(0,0);toast(kind==='undo'?'استُعيد المحفوظ السابق':'تم الحذف وتحديث الخطة')}
 })
}
