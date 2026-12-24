const voiceFiles=['tap19.js','voice-part1.bin','voice-part2.bin','ref-v3.json','ort-wasm-simd-threaded.wasm','ort-wasm-simd-threaded.mjs']
const voiceCache='ward-voice1821-'+new URL('.',location.href).href
const faultLabels={hint:'تلقين',prefix:'تحقّق من أول حرف في',added_word:'زيادة قرب',wrong_word:'استبدال',omitted_word:'ترك',skipped_passage:'تجاوز مقطع عند'}
let voice=null
function voiceSettings(){
 return `<section><h3>التسميع الذكي</h3><small>Tilawa V2 Lite · تحميل اختياري نحو 49 ميجابايت. يُعالج الصوت على الجهاز دون حفظه. للربط والمراجعة والعرض الأسبوعي والتسميع الحر. لا يشمل تقييم التجويد. تُؤرشف مواضع الضعف بعد 3 جولات مراجعة متتالية تؤكد صحتها دون تلقين.</small>
 ${btn(state.noVoice!==false?'تفعيل التسميع':'تعطيل التسميع','switchVoice()','full')}
 ${btn('حذف ملفات التسميع المحمّلة','deleteVoice()','full')}</section>`
}
function switchVoice(){if(save({...state,noVoice:state.noVoice===false}))draw()}
function deleteVoice(){
 ask('حذف ملفات المحرك من ذاكرة التطبيق؟ ستبقى التقييمات وسجل الأخطاء.',async()=>{
 try{await caches.delete(voiceCache);toast('حُذفت النسخة المحلية للمحرك')}catch{toast('تعذر الوصول إلى الذاكرة') }
 })
}
function voiceButton(k){
 if(state.noVoice!==false)return ''
 const t=currentDraft(k)
 if(t){
 const rs=JSON.parse(t.sig)[1]
 const extra=k==='r'&&JSON.stringify(reviewRanges(a))!==JSON.stringify(rs)
 return '<section><strong>'+(extra?'الورد الإضافي':'آخر موضع')+' · '+voiceTitle({list:verseList(rs)})+'</strong><small>'+verseOption(t.surah,t.at)+'</small>'+btn('متابعة التسميع · '+names[t.surah-1]+' '+t.at,"continueVoice('"+k+"')",'full voiceBtn')+btn('تحديد بداية أخرى',"openVoice('"+k+"')",'full')+'</section>'
 }
 return btn(k==='free'?'التسميع الحر':'التسميع الذكي · '+labels[k],"openVoice('"+k+"')",'full voiceBtn')
}
function voiceStats(){
 const hits=(state.spots||[]).flatMap(z=>z.log.filter(h=>h.voice).map(h=>[z,h]))
 if(!hits.length)return ''
 const counts=new Map()
 for(const [z,h] of hits){const label=names[z.i]+' '+z.l;counts.set(label,(counts.get(label)||0)+1)}
 return '<section><strong>تنبيهات التسميع المعتمدة · '+hits.length+'</strong><small>أكثر الآيات تكرارًا في السجل</small>'+[...counts].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([t,n])=>'<div class="line">'+t+'<b>'+n+'</b></div>').join('')+'</section>'
}
function voiceLog(j,hist){
 return hist.map((h,i)=>h.voice?'<div class="line"><small>'+h.date+' · '+esc(faultLabels[h.voice.kind])+' '+esc(h.voice.text)+' · الكلمة '+h.voice.w+'</small>'+btn('حذف','dropVoice('+j+','+i+')')+'</div>':'').join('')
}
function dropVoice(j,i){
 ask('حذف هذا التنبيه فقط من سجل التقييم؟',()=>{
 const s=structuredClone(state),z=s.spots[j];if(!z.log[i]?.voice)return
 z.log.splice(i,1);if(!z.log.length)s.spots.splice(j,1)
 if(save(s,true))draw()
 })
}
function openVoice(k,custom=null,old=state.resume?.[k]){
 if(state.noVoice!==false||!['free','w','r','l','drill'].includes(k))return
 if(!custom&&old&&currentDraft(k))custom=JSON.parse(old.sig)[1]
 const m=$('modal')
 const ranges=custom||(k==='free'?[]:a[k].flatMap(p=>lesson(p,k).map(x=>({surah:x.i+1,fromAyah:x.from,toAyah:x.to==='آخرها'?lengths[x.i]:x.to,p}))))
 const v=voice={day:d,k,ranges,flags:new Map(),hints:0}
 const multi=['r','l','drill'].includes(k)

 if(multi&&old?.sig===JSON.stringify([d,ranges])&&Array.isArray(old.errors)&&Array.isArray(old.cover))v.draft=old
 const idx=old?ranges.findIndex(t=>t.surah===old.surah&&t.fromAyah<=old.at&&t.toAyah>=old.at):-1
 if(old&&(!old.sig||v.draft)&&(idx>=0||k==='free')&&int(old.surah,1,114)&&int(old.at,1,lengths[old.surah-1])&&int(old.toAyah,old.at,lengths[old.surah-1]))v.resume=old
 m.classList.add('voicePanel')
 m.oncancel=e=>{e.preventDefault();exitVoice()}
 m.onclose=()=>{if(m.open)return;if(voice===v)releaseVoice();m.classList.remove('voicePanel');m.oncancel=m.onclose=null}
 m.showModal()
 m.innerHTML=`<h3>التسميع ${k==='free'?'الحر':'· '+labels[k]}</h3>
 ${k==='free'?`<label>السورة<select id="vS" onchange="$('vL').value=1;$('vH').value=lengths[+this.value]">${options(names.map((n,i)=>[i,n]),0)}</select></label>
 <div class="actions"><label>من الآية<input id="vL" type="number" inputmode="numeric" value="1"></label><label>إلى الآية<input id="vH" type="number" inputmode="numeric" value="7"></label></div>`:`<label>اختر نطاق التسميع<select id="vPart" onchange="chooseStart(this.value)">${multi?'<option value="-1">'+(k==='r'?'المراجعة كاملة':k==='drill'?'تثبيت الموضع':'الربط كاملًا')+' · '+new Set(ranges.map(r=>r.p)).size+' أوجه</option><option value="-2">من آية محددة حتى نهاية الورد</option>':''}<optgroup label="مقطع واحد">${options(ranges.map((x,i)=>[i,'وجه '+x.p+' · '+names[x.surah-1]+' '+x.fromAyah+' – '+x.toAyah]),multi?-1:0)}</optgroup></select></label><label id="fromBlock" hidden style="display:none">البداية<select id="fromVerse"></select></label>` }
 ${v.resume?btn('متابعة التسميع من '+names[old.surah-1]+' · الآية '+old.at,'resumeVoice(this)','full voiceBtn'):''}
 ${multi?'<small>عند الإنهاء تُحفظ التنبيهات تلقائيًا، ويُقدّر الأداء عند تتبّع جميع الآيات. تُحفظ المواضع تلقائيًا ويمكن استبعاد التنبيهات غير الصحيحة.</small>':''}
 <small>يعمل على جهازك. لا يُحفظ الصوت. يُسجّل إنجاز المراجعة الكاملة عند تتبّع جميع آياتها وبلوغ آخر كلمة. قد يخطئ المحرك في تحديد الكلمات.</small>
 <p id="vStatus" role="status">يحتاج التجهيز الأول إلى نحو 49 ميجابايت.</p>
 ${btn('تجهيز التسميع','prepareVoice(this)','full primary')}${btn('إغلاق','exitVoice()','full')}`
}
function chooseStart(value){
 const el=$('fromBlock');el.hidden=value!='-2';el.style.display=el.hidden?'none':'block'
 if(!el.hidden)$('fromVerse').innerHTML=options(verseList(voice.ranges).map(([s,n],i)=>[i,verseOption(s,n)]),0)
}
function verseList(rs){return rs.flatMap(r=>seq(r.fromAyah,r.toAyah-r.fromAyah+1).map(n=>[r.surah,n,r.p]))}
function resumeVoice(b){
 const v=voice,t=v.resume
 if(v.k==='free'){$('vS').value=t.surah-1;$('vL').value=t.at;$('vH').value=t.toAyah}
 else $('vPart').value=v.ranges.findIndex(x=>x.surah===t.surah&&x.fromAyah<=t.at&&x.toAyah>=t.at)
 v.from=t.at;prepareVoice(b)
}
function releaseVoice(){
 const v=voice;if(!v)return
 voice=null;v.abort?.abort();v.worker?.terminate();cutAudio(v);clearTimeout(v.timer)
}
function exitVoice(){
 if(voice?.list&&voice.tap&&!voice.items)checkpoint(voice)
 const refresh=voice?.id;releaseVoice();$('modal').close();if(refresh)draw()}
function cutAudio(v){
 v.stream?.getTracks().forEach(t=>t.stop())
 v.ctx?.close().catch(()=>{});v.ctx=null
}
function failedVoice(v,msg){
 if(v!==voice)return
 if(v.list&&v.tap&&!v.items)checkpoint(v)
 releaseVoice()
 $('modal').innerHTML='<h3>توقّف التسميع</h3><p>'+msg+'</p>'+btn('إغلاق','exitVoice()','full')
}
async function prepareVoice(b){
 const v=voice
 if(['r','l','drill'].includes(v.k)){
 const mode=+$('vPart').value
 v.whole=mode===-1
 v.parts=mode<0||v.from?v.ranges.slice():[v.ranges[mode]]
 if(mode===-2||v.from){
 const [s,n]=v.from?[v.resume.surah,v.from]:verseList(v.parts)[+$('fromVerse').value]
 v.parts=v.parts.slice(v.parts.findIndex(t=>t.surah===s&&t.fromAyah<=n&&t.toAyah>=n))
 v.parts[0]={...v.parts[0],fromAyah:n};v.whole=false
 }
 v.list=verseList(v.parts);v.covered=new Set();v.offset=0;v.prev=[]
 if(v.from&&v.draft){
 v.parts=v.parts.slice(0,v.draft.end-v.ranges.findIndex(x=>x.surah===v.resume.surah&&x.fromAyah<=v.from&&x.toAyah>=v.from));
 v.list=verseList(v.parts)
 const t=v.draft
 const parts=v.ranges.slice(t.start,t.end)
 parts[0]={...parts[0],fromAyah:t.first}
 const all=verseList(parts)
 if(JSON.stringify(all.slice(t.offset))===JSON.stringify(v.list)){
 v.id=t.id;v.original=parts;v.offset=t.offset;v.covered=new Set(t.cover);v.prev=structuredClone(t.errors);v.hints=t.hints;v.whole=t.whole
 }
 }
 v.id??=Date.now();v.original??=v.parts;v.total=verseList(v.original).length
 }
 const range=v.parts?.[0]??(v.k==='free'?{surah:+$('vS').value+1,fromAyah:+$('vL').value,toAyah:+$('vH').value}:v.ranges[+$('vPart').value])
 if(!range||!int(range.fromAyah,1,lengths[range.surah-1])||!int(range.toAyah,range.fromAyah,lengths[range.surah-1]))return $('vStatus').textContent='تحقق من حدود الآيات وترتيبها'
 v.range={...range,fromAyah:v.from??range.fromAyah};b.disabled=true
 if(v.list&&v.whole&&v.k==='r'&&JSON.stringify(reviewRanges(a))!==JSON.stringify(v.ranges))checkpoint(v)
 $('modal').querySelectorAll('button:not(:last-child)').forEach(el=>el.disabled=true)
 $('modal').querySelectorAll('input,select').forEach(x=>x.disabled=true)
 v.abort=new AbortController()
 try{
 const c=await caches.open(voiceCache)
 for(const [i,file] of voiceFiles.entries()){
 if(v!==voice)return
 $('vStatus').textContent='تجهيز الملفات · '+(i+1)+' من '+voiceFiles.length
 if(!await c.match(file)){
 const r=await fetch(file,{signal:v.abort.signal,cache:'no-store'})
 if(!r.ok)throw Error(file)
 try{await c.put(file,r)}catch(err){if(err.name!=='QuotaExceededError')throw err;v.onlineOnly=true;break}
 }
 }
 if(v!==voice)return
 $('vStatus').textContent='تشغيل المحرك…'
 v.worker=new Worker('./voice-worker.mjs',{type:'module'})
 v.worker.onerror=()=>failedVoice(v,'تعذّر تشغيل المحرك. تحقق من ملفات الإصدار ودعم المتصفح.')
 v.worker.onmessage=e=>voiceEvent(v,e.data)
 v.context=[]
 if(v.list){
 let [s,n]=v.list[0]
 while(v.context.length<7&&(s>1||n>1)){
 if(--n===0)n=lengths[--s-1]
 v.context.unshift([s,n])
 }
 }
 v.worker.postMessage({type:'load',list:v.list,context:v.context})
 }catch(err){failedVoice(v,'تعذّر تجهيز التسميع. '+esc(err.message))}
}
function voiceTitle(v){
 if(v.list){const [s,n]=v.list[0],[t,l]=v.list.at(-1);return names[s-1]+' '+n+' — '+names[t-1]+' '+l}
 const x=v.range;return names[x.surah-1]+' · '+x.fromAyah+' – '+x.toAyah}
function voiceEvent(v,m){
 if(v!==voice)return
 if(m.type==='error')return failedVoice(v,'تعذرت معالجة الصوت. احذف ملفات التسميع من الإعدادات وأعد تجهيزها.')
 if(m.type==='sought'){
 v.seeking=false;v.reached=false;if(m.at>0){v.last=m.at;checkpoint(v)}
 $('vPlace').textContent='ابدأ من '+verseName(v,m.at)
 $('vFlag').textContent='بانتظار التحقق من القراءة'
 return
 }
 if(v.seeking&&m.type!=='ack')return
 if(m.type==='search'||m.type==='context'){
 v.uncertain=true;v.reached=false
 $('vPlace').textContent=m.verse?names[m.verse[0]-1]+' · الآية '+m.verse[1]+' · قبل بداية التسميع':'جارٍ تحديد موضع القراءة…'
 $('vFlag').textContent='التقييم معلّق مؤقتًا'
 $('vHint').textContent=''
 return
 }
 if(m.type==='ready'){
 $('modal').innerHTML='<h3>'+voiceTitle(v)+'</h3><small>'+(v.onlineOnly?'مساحة التخزين غير كافية. يلزم الاتصال لتحميل الملفات غير المخزنة. ':'')+'المحرك جاهز. اسمح بالميكروفون عند الطلب وابدأ القراءة بعد ظهور إشارة الاستماع.</small>'+btn('بدء التسميع','recordVoice(this)','full primary')+btn('إغلاق','exitVoice()','full')
 }else if(m.type==='place'){
 if(v.list){
 const [s,n,p]=v.list[m.a-1]
 if(v.uncertain||m.a!==v.last)$('vFlag').textContent=''
 v.uncertain=false
 if(m.final&&m.a===v.list.length)v.reached=true
 if(v.last!==m.a||!v.covered.has(v.offset+m.a)){v.last=m.a;v.covered.add(v.offset+m.a);checkpoint(v)}
 $('vPlace').textContent=names[s-1]+' · الآية '+n+' · الوجه '+p
 $('vHint').textContent=''
 if(!v.picking&&m.final&&['r','l','drill'].includes(v.k)&&v.covered.size===v.total&&!v.stopping){stopVoice()}
 return
 }
 if(m.a!==v.last){v.last=m.a;save({...state,resume:{...state.resume,[v.k]:{...v.range,at:m.a}}})}
 $('vPlace').textContent='الآية '+m.a+' · الكلمة '+m.w
 $('vHint').textContent=''
 }else if(m.type==='hint'){
 $('vHint').textContent=m.word
 if(!m.item)return
 const x=m.item
 if(v.list&&!v.list[x.a-1])return
 v.hints++
 if(v.list){
 const [s,a,p]=v.list[x.a-1]
 const hit=v.prev.find(y=>y.kind==='hint'&&y.a===a&&y.s===s&&y.w===x.w)
 if(hit)hit.times=(hit.times||1)+1
 else v.prev.push({...x,s,a,p,times:1})
 checkpoint(v)
 }else (v.hintItems??=[]).push(x)
 }
 else if(m.type==='flag'){
 if(m.state==='confirmed')v.flags.set(m.id,m.item)
 else v.flags.delete(m.id)
 if(v.list)checkpoint(v)
 const x=[...v.flags.values()].at(-1)
 $('vFlag').textContent=x?'راجع '+(v.list?names[v.list[x.a-1][0]-1]+' '+v.list[x.a-1][1]:x.a)+' · '+(faultLabels[x.kind]||'تنبيه')+' '+x.text:''
 }else if(m.type==='ack')v.queue-=m.seconds
 else if(m.type==='done')voiceReport(v,m)
}
async function recordVoice(b){
 const v=voice;b.disabled=true
 try{
 const ctx=v.ctx=new AudioContext()
 const promise=navigator.mediaDevices.getUserMedia({audio:true})
 ctx.resume().catch(()=>{})
 const stream=await promise
 if(voice!==v){stream.getTracks().forEach(t=>t.stop());return}
 v.stream=stream
 await ctx.audioWorklet.addModule('./tap19.js')
 if(voice!==v)return
 const tap=v.tap=new AudioWorkletNode(ctx,'ward-tap')
 v.queue=0
 v.worker.postMessage({type:'start',range:v.range})
 tap.port.onmessage=({data:pcm})=>{
 if(voice!==v||v.ended)return
 if(pcm===null){finishStream(v);return}
 if(!pcm.length||v.seeking||v.picking)return
 v.queue+=pcm.length/ctx.sampleRate
 if(v.queue>15)return failedVoice(v,'تعذرت المتابعة المباشرة بسبب بطء المعالجة. لم يُسجّل إنجاز.')
 v.worker.postMessage({type:'pcm',pcm,rate:ctx.sampleRate},[pcm.buffer])
 }
 const mute=ctx.createGain();mute.gain.value=0
 ctx.createMediaStreamSource(stream).connect(tap).connect(mute).connect(ctx.destination)
 $('modal').innerHTML=`<h3>${voiceTitle(v)}</h3><div class="voiceLive"><strong>● جارٍ الاستماع</strong><p id="vPlace">ابدأ القراءة غيبًا</p><b id="vHint"></b><p role="status" id="vFlag"></p></div>
 ${btn('لقّنّي الكلمة التالية',"voice.worker.postMessage({type:'hint'})",'full')}
 ${v.list?btn('تصحيح موضع القراءة','pickPosition()','full')+'<div id="positionBox" hidden></div>':''}
 ${v.list?btn('إيقاف مؤقت وحفظ الموضع','pauseVoice()','full'):''}
 ${btn('إنهاء ومراجعة التنبيهات','stopVoice()','full primary')}${btn('إغلاق','exitVoice()','full')}`
 const track=stream.getAudioTracks()[0]
 track.onended=()=>{if(voice===v&&!v.stopping)v.list?pauseVoice():stopVoice()}
 if(v.list){checkpoint(v);track.onmute=track.onended;ctx.onstatechange=()=>{if(ctx.state==='interrupted')track.onended()}}
 }catch{failedVoice(v,'تعذّر فتح الميكروفون. تحقق من إذن الموقع ودعم المتصفح للصوت.')}
}
function verseName(v,i){
 const [s,n]=i>0?v.list[i-1]:v.context[v.context.length+i-1]
 return verseOption(s,n)+(i<1?' (قبل البداية)':'')
}
function pickPosition(){
 const v=voice
 if(v.stopping||v.seeking)return
 v.picking=true
 const el=$('positionBox')
 el.hidden=false;el.innerHTML='<label>أوقف القراءة واختر موضعك<select id="voiceAt">'+options(seq(1-v.context.length,v.context.length+v.list.length).map(i=>[i,verseName(v,i)]),v.last||1)+'</select></label><small>الاختيار لا يسجّل إنجازًا. انتظر إشارة البدء.</small>'+btn('اعتماد الموضع','seekPosition()','full primary')+btn('رجوع', "voice.picking=false;$('positionBox').hidden=true",'full')
 el.scrollIntoView({block:'nearest'})
}
function seekPosition(){
 const v=voice,at=+$('voiceAt').value
 if(v.stopping||v.seeking||!Number.isInteger(at)||at<1-v.context.length||at>v.list.length)return
 v.seeking=true;v.picking=false;v.uncertain=true
 $('positionBox').hidden=true;$('vPlace').textContent='جارٍ ضبط الموضع…'
 $('vHint').textContent='';$('vFlag').textContent=''
 v.worker.postMessage({type:'seek',at})
}
function stopVoice(){
 const v=voice;if(!v?.tap||v.stopping||v.seeking)return
 v.stopping=true;v.tap.port.postMessage('flush')
 v.stream.getTracks().forEach(t=>t.stop())
 v.timer=setTimeout(()=>finishStream(v),350)
 $('vPlace').textContent='مراجعة التنبيهات…'
}
function finishStream(v){
 if(voice!==v||v.ended)return
 v.ended=true;cutAudio(v);v.worker.postMessage({type:'end'})
}
function combined(v,items){
 const out=v.prev.slice()
 for(const x of items){
 if(!v.list[x.a-1]||!Object.hasOwn(faultLabels,x.kind))continue
 const [s,a,p]=v.list[x.a-1]
 if(!out.some(y=>y.s===s&&y.a===a&&y.w===x.w&&y.kind===x.kind))out.push({...x,s,a,p})
 }
 return out
}
function checkpoint(v){
 const all=verseList(v.original),first=v.original[0]
 let offset=v.offset+(v.last||1)-1
 if(v.reached)for(let i=0;i<offset;i++)if(!v.covered.has(i+1)){offset=i;break}
 const [surah,at]=all[offset]
 const start=v.ranges.findIndex(x=>x.p===first.p&&x.surah===first.surah&&x.fromAyah<=first.fromAyah&&x.toAyah>=first.fromAyah)
 const t={id:v.id,surah,at,toAyah:lengths[surah-1],sig:JSON.stringify([v.day,v.ranges]),start,end:start+v.original.length,first:first.fromAyah,whole:v.whole,offset,cover:[...v.covered],errors:combined(v,v.flags.values()),hints:v.hints}
 const s={...state,resume:{...state.resume,[v.k]:t},voices:[...(state.voices||[])]}
 if(v.tap||v.covered.size||t.errors.length||v.hints){
 const prev=s.voices.find(x=>x.id===v.id)
 const row={date:prev?.date||iso(v.day),id:v.id,k:v.k,score:prev?.score||0,title:voiceTitle({list:verseList(v.original)}),alerts:t.errors,errors:faultCount(t.errors),hints:v.hints,tracked:v.covered.size,total:v.total,draft:t,partial:true,note:prev?.note||''}
 s.voices=s.voices.filter(x=>x.id!==v.id);s.voices.push(row)
 if(JSON.stringify(prev?.alerts)!==JSON.stringify(row.alerts)){
 s.spots=structuredClone(state.spots||[])
 syncSpots(s,row)
 }
 }
 return save(s)
}
function pauseVoice(){
 const v=voice
 if(!v?.list||!v.tap||v.stopping||v.items)return
 const ok=checkpoint(v);if(ok)draw()
 releaseVoice()
 $('modal').innerHTML='<h3>توقف التسميع مؤقتًا</h3>'+(ok?'<p>استأنف من الآية المعروضة عند المتابعة. حُفظت التنبيهات المؤكدة دون الصوت.</p>'+btn('متابعة التسميع',"continueVoice('"+v.k+"')",'full primary'):'<p>تعذّر حفظ آخر موضع.</p>')+btn('إغلاق','exitVoice()','full')
}
function continueVoice(k){
 exitVoice()
 if(state.noVoice!==false||!currentDraft(k))return
 openVoice(k)
 if(voice?.draft)resumeVoice($('modal').querySelector('button'))
}
addEventListener('pagehide',()=>{if(voice)exitVoice()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&voice?.ctx&&!voice.items){if(voice.tap)voice.list?pauseVoice():stopVoice();else exitVoice()}})
function voiceReport(v,m){
 v.worker.terminate();clearTimeout(v.timer)
 v.items=[...m.items,...(v.hintItems||[])].filter(x=>Object.hasOwn(faultLabels,x.kind))
 if(v.list){
 v.items=combined(v,v.items)
 if(!v.reached||v.covered.size!==v.total){
 v.prev=v.items;v.flags.clear();v.saved=checkpoint(v);draw()
 }
 v.parts=v.original;v.list=verseList(v.parts)
 v.full=!!v.reached&&v.covered.size===v.list.length
 m.seen=m.seen||v.covered.size>0
 if(v.full)autoReview(v)
 }
 $('modal').innerHTML=`${v.credited?'<h3>أتممت المراجعة، هل تريد الاستمرار؟</h3><small>حُفظ التقرير والتقييم. المتابعة تبدأ وردًا مستقلًا.</small>'+nextButton()+btn('عرض التقرير',"$('report186').scrollIntoView()",'full'):''}<h3 id="report186">${v.list&&!v.full?'تقرير غير مكتمل':'تقييم التسميع'}</h3><strong>${voiceTitle(v)}</strong>
 ${v.list?'<small>تم تتبّع '+v.covered.size+' من '+v.list.length+' آية · '+(v.saved?'حُفظ التقرير تلقائيًا':'لم يُحفظ التقرير')+'</small>':''}
 <small>التنبيهات ${faultCount(v.items)}${v.items.some(x=>x.kind==='prefix')?' · توجد حروف للمراجعة لا تؤثر في التقييم':''} · طلبات التلقين ${v.hints}</small>
 ${v.items.length?'<p>أزل العلامة عن أي تنبيه غير صحيح. تُحفظ المواضع المحددة في سجل الضعف.</p>':m.seen?'<p>لم يرصد المحرك تنبيهات مؤكدة. راجع أداءك قبل التقييم.</p>':'<p>لم يتعرّف المحرك على القراءة. حاول مجددًا.</p>'}
 ${v.items.map((x,i)=>`<label class="line"><input type="checkbox" checked id="fault${i}"><span>${x.s?names[x.s-1]+' · ':''}آية ${x.a} · كلمة ${x.w}<br>${faultLabels[x.kind]} <b>${esc(x.text)}</b></span></label>`).join('')}
 ${m.seen||v.items.length?`<label>تقييمك للجلسة<select id="vScore">${options(strength.map((t,i)=>[i,t]),v.autoScore||0)}</select></label>
 ${m.seen&&(v.list?v.full:v.last===v.range.toAyah)?'<label class="line"><input id="vComplete" type="checkbox">أتممت المقطع كاملًا وراجعت صحة التنبيهات</label>':''}
 <details><summary>مقارنة المتشابهات</summary><label>اكتب كلمتين أو أكثر مما قرأته<input id="heard" autocomplete="off"></label>${btn('بحث في المصحف','compareText()','full')}<div id="matches"></div></details>
 <small>${v.credited?'تم تسجيل إنجاز المراجعة.':'لم يُسجّل إنجاز تلقائي.'} يُحسب التقدير الآلي عند تتبّع جميع الآيات من عدد التنبيهات وطلبات التلقين.</small>${btn(v.list?'اعتماد التعديلات ومواضع الضعف':'اعتماد التقييم','acceptVoice()','full primary')}`:''}
 ${btn(v.saved?'إغلاق':'إغلاق دون حفظ','exitVoice()','full')}`
 $('modal').scrollTop=0
}
function acceptVoice(){
 const v=voice,items=v.items.filter((x,i)=>$('fault'+i).checked),score=+$('vScore').value
 const s=structuredClone(state),date=iso(today()),id=v.id||Date.now()
 s.voices??=[];s.spots??=[]
 const complete=!!$('vComplete')?.checked
 const existing=s.voices.find(r=>r.id===id)
 const hints=Math.max(0,v.hints-v.items.filter((x,i)=>x.kind==='hint'&&!$('fault'+i).checked).reduce((n,x)=>n+(x.times||1),0))
 if(complete&&s.resume&&!v.list)delete s.resume[v.k]
 if(v.list){
 if(v.k==="r"&&d===today())for(const range of v.parts)trackRounds(s,{range,hints:items.some(x=>x.kind==='hint'&&x.s===range.surah&&x.p===range.p)},items.filter(x=>x.kind!=='prefix'&&x.s===range.surah&&x.p===range.p),complete,score,a.round,date)
 s.voices=s.voices.filter(r=>r.id!==id)
 if(v.credited&&(!s.overall?.[date]||s.autoId===id)){s.overall??={};s.overall[date]=score;delete s.autoId}
 }
 if(existing?.draft){existing.draft.errors=items;existing.draft.hints=hints;if(s.resume?.[v.k]?.id===id)Object.assign(s.resume[v.k],{errors:items,hints})}
 s.voices.push({...existing,auto:false,date,id,score,alerts:v.list?items:undefined,errors:faultCount(items),hints,title:voiceTitle(v),k:v.k})
 if(v.list)syncSpots(s,s.voices.at(-1))
 else for(const item of items){
 const i=(item.s||v.range.surah)-1
 let z=s.spots.find(z=>z.i===i&&z.l===item.a&&z.h===item.a)
 if(!z){z={i,l:item.a,h:item.a,log:[]};s.spots.push(z)}
 z.streak=0;z.round=null;z.cover=[];z.log.push({date,score:2,voice:{...item,id}})
 }
 if(save(s,true)){exitVoice();draw();toast('حُفظ التقييم · التنبيهات المعتمدة '+items.length)}
}
function sessionLog(){
 if(!state.voices?.length)return ''
 return '<section><details><summary>تقييمات التسميع · '+state.voices.length+'</summary>'+state.voices.map((r,i)=>'<div class="line"><div><strong>'+esc(r.title)+'</strong><small>'+r.date+' · '+esc(labels[r.k]||'حر')+' · التلقين '+r.hints+(r.errors==null?'':' · أخطاء '+Number(r.errors))+'</small></div><select aria-label="تقييم الجلسة" onchange="changeVoiceScore('+i+',+this.value)">'+options(strength.map((t,j)=>[j,t]),r.score)+'</select></div>').reverse().join('')+'</details></section>'
}
function changeVoiceScore(i,score){
 const s=structuredClone(state);s.voices[i].score=score;s.voices[i].auto=false;if(s.autoId===s.voices[i].id){s.overall[s.voices[i].date]=score;delete s.autoId}
 if(save(s,true)){draw();toast('حُفظ التقييم')}
}
function trackRounds(s,v,items,complete,score,cycle,date){
 const x=v.range
 for(const z of s.spots){
 if(z.log.at(-1).score>2)continue
 const page=z.i===-1
 if(page?(x.p<z.l||x.p>z.h):(x.surah!==z.i+1||x.fromAyah>z.h||x.toAyah<z.l))continue
 if(z.round!==cycle){
 z.streak=z.round===cycle-6&&z.passed?z.streak:0
 Object.assign(z,{round:cycle,cover:[],passed:false,failed:false})
 }
 if(items.some(t=>page||t.a>=z.l&&t.a<=z.h)||v.hints||score===1||score===2){
 Object.assign(z,{streak:0,failed:true,passed:false});continue
 }
 if(!complete||score<3||z.failed||z.passed)continue
 const keys=(i,l,h)=>seq(l,h-l+1).map(n=>i+'-'+n)
 const need=page?seq(z.l,z.h-z.l+1).flatMap(p=>portions[p].flatMap(t=>keys(t.i,t.from,t.to==='آخرها'?lengths[t.i]:t.to))):keys(z.i,z.l,z.h)
 const got=new Set([...z.cover,...keys(x.surah-1,x.fromAyah,x.toAyah)])
 z.cover=need.filter(n=>got.has(n))
 if(need.length&&z.cover.length===need.length){
 z.passed=true;z.streak++;z.cover=[]
 if(z.streak>=3)z.log.push({date,score:4,auto:true})
 }
 }
}
const plainWord=t=>t.normalize('NFKD').replace(/[\p{M}ـ۞۩]/gu,'').replace(/ٱ/g,'ا').replace(/ى/g,'ي')
async function compareText(){
 const target=$('matches'),q=plainWord($('heard').value).trim().split(/\s+/),v=voice
 if(q.length<2)return target.textContent='اكتب كلمتين على الأقل'
 try{
 const ref=(await (await (await caches.open(voiceCache)).match('ref-v3.json')).json()).ayahs
 const match=t=>plainWord(t.w.join(' ')).includes(q.join(' '))
 const src=ref.filter(t=>(v.parts||[v.range]).some(r=>t.s===r.surah&&t.a>=r.fromAyah&&t.a<=r.toAyah))
 const hits=ref.filter(t=>match(t)&&!src.includes(t)).slice(0,5)
 const near=t=>t.w.filter(w=>q.includes(plainWord(w))).length
 const best=src.sort((a,b)=>near(b)-near(a))[0]
 const row=(t,other)=>'<strong>'+names[t.s-1]+' · '+t.a+'</strong><p class="ayah">'+t.w.map(w=>other.w.some(u=>plainWord(u)===plainWord(w))?esc(w):'<mark>'+esc(w)+'</mark>').join(' ')+'</p>'
 target.innerHTML=hits.length?'أقرب آية في المقطع ومطابقات العبارة خارجه. التظليل للكلمات غير المشتركة.'+hits.map(t=>'<hr>'+row(best,t)+row(t,best)).join(''):'لم تظهر مطابقة خارج المقطع. جرّب عبارة أقصر.'
 }catch{target.textContent='تعذرت قراءة مرجع المقارنة'}
}

function estimateScore(count){return count===0?4:count===1?3:count<=3?2:1}
function autoReview(v){
 const s=structuredClone(state),date=iso(today()),id=v.id
 const count=faultCount(v.items)+v.hints
 const score=v.autoScore=v.full?estimateScore(count):0
 s.voices??=[]
 const prior=s.voices.find(r=>r.id===id)
 s.voices=s.voices.filter(r=>r.id!==id)
 if(s.resume?.[v.k]?.id===id)delete s.resume[v.k]
 const scheduled=v.k==='r'&&v.whole&&v.day===today()&&d===v.day&&v.full
 if(scheduled){
 const same=q=>JSON.stringify(q)===JSON.stringify(v.original)
 if(same(reviewRanges(a)))v.credit=a.r
 else if(a.r.every(p=>checked('r',p))){
 const next=advanceCopy(s)
 if(next&&same(next.ranges)){Object.assign(s,next.s);v.credit=next.p.r}
 }
 if(v.credit)for(const p of v.credit)s.checks[ck(d,'r',p)]=true
 }
 s.voices.push({date,id,k:v.k,score,title:voiceTitle(v),partial:false,note:prior?.note||'',alerts:v.items,errors:faultCount(v.items),hints:v.hints,auto:true,tracked:v.covered.size,total:v.list.length})
 syncSpots(s,s.voices.at(-1))
 if(v.credit&&d===today()&&(!s.overall?.[date]||s.voices.some(r=>r.date===date&&r.id===s.autoId))){
 s.overall??={};s.overall[date]=score;s.autoId=id
 }
 v.saved=save(s,true);if(v.saved){draw();if(v.credit){v.credited=true;try{navigator.vibrate?.(45)}catch{}}}
}
function reviewJournal(k='r'){
 const rows=(state.voices||[]).map((r,j)=>({r,j})).filter(({r})=>r.k===k&&Array.isArray(r.alerts))
 if(!rows.length)return ''
 return '<section><details id="journal-'+k+'"><summary>سجل تسميع '+labels[k]+' · '+rows.length+'</summary>'+rows.reverse().map(({r,j})=>
 '<hr><strong>'+esc(r.title)+'</strong><small>'+r.date+' · '+(r.partial?'غير مكتمل · قابل للاستئناف':r.partial===false?'مكتمل':r.auto?'تقدير آلي':'تقرير سابق')+' · تنبيهات '+r.alerts.length+' · تلقين '+r.hints+'</small>'+
 (r.draft?btn('متابعة التسميع','resumeRow('+j+')','full voiceBtn'):'')+
 '<label>ملاحظاتي<textarea style="width:100%;font:inherit;color:inherit;background:transparent" oninput="reportNote('+j+',this.value)">'+esc(r.note)+'</textarea></label>'+
 (r.total?'<small>تتبّع '+Number(r.tracked)+' من '+Number(r.total)+' آية</small>':'')+
 '<select aria-label="تقييم التسميع" onchange="changeVoiceScore('+j+',+this.value)">'+options(strength.map((t,i)=>[i,t]),r.score)+'</select>'+
 r.alerts.map((x,i)=>'<div class="line"><span>'+esc(names[x.s-1])+' '+Number(x.a)+' · الوجه '+Number(x.p)+'<br>'+esc(faultLabels[x.kind])+' '+esc(x.text)+' · الكلمة '+Number(x.w)+(x.times>1?' × '+Number(x.times):'')+'</span>'+btn('استبعاد','excludeAlert('+j+','+i+')')+'</div>').join('')
 ).join('')+'</details></section>'
}
function excludeAlert(j,i){
 const s=structuredClone(state),r=s.voices[j],x=r.alerts.splice(i,1)[0]
 r.errors=faultCount(r.alerts);if(x.kind==='hint')r.hints=Math.max(0,r.hints-(x.times||1))
 if(r.draft){r.draft.errors=r.alerts;r.draft.hints=r.hints;if(s.resume?.[r.k]?.id===r.id)Object.assign(s.resume[r.k],{errors:r.alerts,hints:r.hints})}
 if(r.auto&&!r.partial&&r.total===r.tracked){
 r.score=estimateScore(r.errors+r.hints)
 if(s.autoId===r.id)s.overall[r.date]=r.score
 }
 for(const z of s.spots||[])if(z.i===x.s-1&&z.l===x.a)z.log=z.log.filter(h=>!(h.voice?.id===r.id&&h.voice.w===x.w&&h.voice.kind===x.kind))
 s.spots=(s.spots||[]).filter(z=>z.log.length)
 if(save(s,true)){
 const box=$('journal-'+r.k),y=scrollY
 if(box){box.parentElement.outerHTML=reviewJournal(r.k);$('journal-'+r.k).open=true
 if($('spotsHere'))$('spotsHere').outerHTML=spotList(screen==='r')
 scrollTo(0,y)}
 else draw()
 }
}

function reportNote(j,value){
 const s=structuredClone(state);s.voices[j].note=value;save(s)
}
function reviewRanges(p){
 const original=a
 try{
 a=p
 return p.r.flatMap(page=>lesson(page,'r').map(x=>({surah:x.i+1,fromAyah:x.from,toAyah:x.to==='آخرها'?lengths[x.i]:x.to,p:page})))
 }finally{a=original}
}
function advanceCopy(source){
 if(d!==today()||!a.r.length||!a.r.every(p=>source.checks[ck(d,'r',p)]))return
 const s=structuredClone(source)
 s.extra??={};(s.extra[iso(d)]??=[]).push(a.r.slice())
 for(const p of a.r)delete s.checks[ck(d,'r',p)]
 const p=plan(s,d)
 if(p.r.length)return {p,s,ranges:reviewRanges(p)}
}
function nextButton(){
 const next=advanceCopy(state)
 if(currentDraft('r'))return ''
 return next?btn('متابعة الورد التالي · '+ranges(next.p.r),'nextReview()','full primary'):''
}
function nextReview(){
 if(currentDraft('r'))return continueVoice('r')
 const next=advanceCopy(state);if(!next)return
 if(voice?.credited&&$('vScore')&&(voice.items.some((x,i)=>!$('fault'+i).checked)||+$('vScore').value!==voice.autoScore||$('vComplete')?.checked)){
 const id=voice.id
 acceptVoice()
 if(voice?.id===id)return
 }
 exitVoice();openVoice('r',next.ranges,null)
 if(voice)prepareVoice($('modal').querySelector('button'))
}
function resumeRow(j){
 const row=state.voices[j]
 if(state.noVoice!==false)return toast('فعّل التسميع من الإعدادات')
 try{
 const t=structuredClone(row.draft),rs=JSON.parse(t.sig)[1]
 if(!Array.isArray(rs)||!rs.length||!rs.every(x=>int(x.p,1,604)&&int(x.surah,1,114)&&int(x.fromAyah,1,lengths[x.surah-1])&&int(x.toAyah,x.fromAyah,lengths[x.surah-1])))throw Error()
 t.sig=JSON.stringify([d,rs]);t.id=row.id
 openVoice(row.k,rs,t)
 if(voice?.draft)resumeVoice($('modal').querySelector('button'))
 }catch{toast('تعذرت قراءة موضع التوقف')}
}

function verseOption(s,n){
 const words=edgeText[s+':'+n].split(' ')
 return names[s-1]+' '+n+' · '+words.slice(0,4).join(' ')+(words.length>4?'…':'')
}
function currentDraft(k){
 if(!['r','l','drill'].includes(k))return null
 const t=state.resume?.[k]
 if(!t?.sig||!int(t.surah,1,114)||!int(t.at,1,lengths[t.surah-1]))return null
 try{
 const [date,rs]=JSON.parse(t.sig)
 if(date!==d||!Array.isArray(rs)||!rs.length)return null
 if(k==='drill')return t
 const current=k==='r'?reviewRanges(a):a.l.flatMap(p=>lesson(p,k).map(x=>({surah:x.i+1,fromAyah:x.from,toAyah:x.to==='آخرها'?lengths[x.i]:x.to,p})))
 if(JSON.stringify(current)===JSON.stringify(rs))return t
 if(k==='r'&&JSON.stringify(advanceCopy(state)?.ranges)===JSON.stringify(rs))return t
 }catch{}
 return null
}
function faultCount(items){return items.filter(x=>x.kind!=='hint'&&x.kind!=='prefix').length}
function syncSpots(s,row){
 s.spots??=[]
 for(const z of s.spots){
  z.log=z.log.filter(h=>h.voice?.id!==row.id||row.alerts.some(x=>x.s===z.i+1&&x.a===z.l&&x.w===h.voice.w&&x.kind===h.voice.kind))
 }
 s.spots=s.spots.filter(z=>z.log.length)
 for(const x of row.alerts){
  if(x.kind==='prefix'||!int(x.s,1,114)||!int(x.a,1,lengths[x.s-1])||!int(x.w,1,1000))continue
  let z=s.spots.find(z=>z.i===x.s-1&&z.l===x.a&&z.h===x.a)
  if(!z){z={i:x.s-1,l:x.a,h:x.a,log:[]};s.spots.push(z)}
  const h=z.log.find(h=>h.voice?.id===row.id&&h.voice.w===x.w&&h.voice.kind===x.kind)
  if(h){h.voice.times=x.times||1;continue}
  Object.assign(z,{streak:0,round:null,cover:[]})
  z.log.push({date:row.date,score:2,voice:{...x,id:row.id}})
  z.log.sort((a,b)=>a.date.localeCompare(b.date))
 }
}
function weakStart(j){
 const z=state.spots[j],rs=[]
 for(let p=1;p<=604;p++)for(const x of portions[p]){
  const page=z.i===-1
  if(page?(p<z.l||p>z.h):x.i!==z.i)continue
  const end=x.to==='آخرها'?lengths[x.i]:x.to
  const fromAyah=page?x.from:Math.max(x.from,z.l),toAyah=page?end:Math.min(end,z.h)
  if(fromAyah<=toAyah)rs.push({surah:x.i+1,fromAyah,toAyah,p})
 }
 if(rs.length){
 const old=state.resume?.drill
 openVoice('drill',rs,old?.sig===JSON.stringify([d,rs])?old:null)
 }
}
