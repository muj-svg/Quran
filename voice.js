const voiceFiles=['voice-worker.mjs','listen19.mjs','tap19.js','voice-part1.bin','voice-part2.bin','ref-v3.json','ort-wasm-simd-threaded.wasm','ort-wasm-simd-threaded.mjs']
const voiceCache='ward-voice1821-'+new URL('.',location.href).href
const faultLabels={added_word:'زيادة قرب',wrong_word:'استبدال',omitted_word:'ترك',skipped_passage:'تجاوز مقطع عند'}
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
 return state.noVoice!==false?'':btn(k==='free'?'التسميع الحر':'التسميع الذكي · '+labels[k],"openVoice('"+k+"')",'full voiceBtn')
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
function openVoice(k){
 if(state.noVoice!==false||!['free','w','r','l'].includes(k))return
 const m=$('modal')
 const ranges=k==='free'?[]:a[k].flatMap(p=>lesson(p,k).map(x=>({surah:x.i+1,fromAyah:x.from,toAyah:x.to==='آخرها'?lengths[x.i]:x.to,p})))
 const v=voice={k,ranges,flags:new Map(),hints:0}
 const old=state.resume?.[k]
 const idx=old?ranges.findIndex(t=>t.surah===old.surah&&t.fromAyah<=old.at&&t.toAyah>=old.at):-1
 if(old&&(idx>=0||k==='free')&&int(old.surah,1,114)&&int(old.at,1,lengths[old.surah-1])&&int(old.toAyah,old.at,lengths[old.surah-1]))v.resume=old
 m.classList.add('voicePanel')
 m.oncancel=e=>{e.preventDefault();exitVoice()}
 m.onclose=()=>{if(voice===v)releaseVoice();m.classList.remove('voicePanel');m.oncancel=m.onclose=null}
 m.showModal()
 m.innerHTML=`<h3>التسميع ${k==='free'?'الحر':'· '+labels[k]}</h3>
 ${k==='free'?`<label>السورة<select id="vS" onchange="$('vL').value=1;$('vH').value=lengths[+this.value]">${options(names.map((n,i)=>[i,n]),0)}</select></label>
 <div class="actions"><label>من الآية<input id="vL" type="number" inputmode="numeric" value="1"></label><label>إلى الآية<input id="vH" type="number" inputmode="numeric" value="7"></label></div>`:`<label>اختر مقطعًا من وردك<select id="vPart">${options(ranges.map((x,i)=>[i,'وجه '+x.p+' · '+names[x.surah-1]+' '+x.fromAyah+' – '+x.toAyah]),0)}</select></label>`}
 ${v.resume?btn('استئناف من '+names[old.surah-1]+' · الآية '+old.at,'resumeVoice(this)','full voiceBtn'):''}
 <small>يعمل على جهازك. لا يُحفظ الصوت ولا يتغيّر إنجاز الورد. قد يخطئ المحرك في تحديد الكلمات.</small>
 <p id="vStatus" role="status">يحتاج التجهيز الأول إلى نحو 49 ميجابايت.</p>
 ${btn('تجهيز التسميع','prepareVoice(this)','full primary')}${btn('إغلاق','exitVoice()','full')}`
}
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
function exitVoice(){releaseVoice();$('modal').close()}
function cutAudio(v){
 v.stream?.getTracks().forEach(t=>t.stop())
 v.ctx?.close().catch(()=>{});v.ctx=null
}
function failedVoice(v,msg){
 if(v!==voice)return
 releaseVoice()
 $('modal').innerHTML='<h3>توقّف التسميع</h3><p>'+msg+'</p>'+btn('إغلاق','exitVoice()','full')
}
async function prepareVoice(b){
 const v=voice
 const range=v.k==='free'?{surah:+$('vS').value+1,fromAyah:+$('vL').value,toAyah:+$('vH').value}:v.ranges[+$('vPart').value]
 if(!range||!int(range.fromAyah,1,lengths[range.surah-1])||!int(range.toAyah,range.fromAyah,lengths[range.surah-1]))return $('vStatus').textContent='تحقق من حدود الآيات وترتيبها'
 v.range={...range,fromAyah:v.from??range.fromAyah};b.disabled=true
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
 await c.put(file,r)
 }
 }
 if(v!==voice)return
 $('vStatus').textContent='تشغيل المحرك…'
 v.worker=new Worker('./voice-worker.mjs',{type:'module'})
 v.worker.onerror=()=>failedVoice(v,'تعذّر تشغيل المحرك. تحقق من ملفات الإصدار ودعم المتصفح.')
 v.worker.onmessage=e=>voiceEvent(v,e.data)
 v.worker.postMessage({type:'load'})
 }catch{failedVoice(v,'تعذر تجهيز ملفات التسميع. تحقق من الاتصال والمساحة واكتمال رفع الملفات.')}
}
function voiceTitle(v){const x=v.range;return names[x.surah-1]+' · '+x.fromAyah+' – '+x.toAyah}
function voiceEvent(v,m){
 if(v!==voice)return
 if(m.type==='error')return failedVoice(v,'تعذرت معالجة الصوت. احذف ملفات التسميع من الإعدادات وأعد تجهيزها.')
 if(m.type==='ready'){
 $('modal').innerHTML='<h3>'+voiceTitle(v)+'</h3><small>المحرك جاهز. اسمح بالميكروفون عند الطلب وابدأ القراءة بعد ظهور إشارة الاستماع.</small>'+btn('بدء التسميع','recordVoice(this)','full primary')+btn('إغلاق','exitVoice()','full')
 }else if(m.type==='place'){
 if(m.a!==v.last){v.last=m.a;save({...state,resume:{...state.resume,[v.k]:{...v.range,at:m.a}}})}
 $('vPlace').textContent='الآية '+m.a+' · الكلمة '+m.w
 $('vHint').textContent=''
 }else if(m.type==='hint')$('vHint').textContent=m.word
 else if(m.type==='flag'){
 if(m.state==='confirmed')v.flags.set(m.id,m.item)
 else v.flags.delete(m.id)
 const x=[...v.flags.values()].at(-1)
 $('vFlag').textContent=x?'راجع الآية '+x.a+' · '+(faultLabels[x.kind]||'تنبيه')+' '+x.text:''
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
 if(!pcm.length)return
 v.queue+=pcm.length/ctx.sampleRate
 if(v.queue>15)return failedVoice(v,'تعذرت المتابعة المباشرة بسبب بطء المعالجة. لم يُسجّل إنجاز.')
 v.worker.postMessage({type:'pcm',pcm,rate:ctx.sampleRate},[pcm.buffer])
 }
 const mute=ctx.createGain();mute.gain.value=0
 ctx.createMediaStreamSource(stream).connect(tap).connect(mute).connect(ctx.destination)
 $('modal').innerHTML=`<h3>${voiceTitle(v)}</h3><div class="voiceLive"><strong>● جارٍ الاستماع</strong><p id="vPlace">ابدأ القراءة غيبًا</p><b id="vHint"></b><p role="status" id="vFlag"></p></div>
 ${btn('لقّنّي الكلمة التالية',"voice.hints++;voice.worker.postMessage({type:'hint'})",'full')}
 ${btn('إنهاء ومراجعة التنبيهات','stopVoice()','full primary')}${btn('إلغاء الجلسة','exitVoice()','full')}`
 stream.getAudioTracks()[0].onended=()=>stopVoice()
 }catch{failedVoice(v,'تعذّر فتح الميكروفون. تحقق من إذن الموقع ودعم المتصفح للصوت.')}
}
function stopVoice(){
 const v=voice;if(!v?.tap||v.stopping)return
 v.stopping=true;v.tap.port.postMessage('flush')
 v.stream.getTracks().forEach(t=>t.stop())
 v.timer=setTimeout(()=>finishStream(v),350)
 $('vPlace').textContent='مراجعة التنبيهات…'
}
function finishStream(v){
 if(voice!==v||v.ended)return
 v.ended=true;cutAudio(v);v.worker.postMessage({type:'end'})
}
addEventListener('pagehide',()=>{if(voice)exitVoice()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&voice?.ctx){if(voice.tap)stopVoice();else exitVoice()}})
function voiceReport(v,m){
 v.worker.terminate();clearTimeout(v.timer)
 v.items=m.items.filter(x=>Object.hasOwn(faultLabels,x.kind))
 $('modal').innerHTML=`<h3>تقييم التسميع</h3><strong>${voiceTitle(v)}</strong>
 <small>التنبيهات ${v.items.length} · طلبات التلقين ${v.hints}</small>
 ${v.items.length?'<p>أزل العلامة عن أي تنبيه غير صحيح. تُضاف المواضع المحددة إلى سجل الضعف.</p>':m.seen?'<p>لم يرصد المحرك تنبيهات مؤكدة. راجع أداءك قبل التقييم.</p>':'<p>لم يتعرّف المحرك على القراءة. حاول مجددًا.</p>'}
 ${v.items.map((x,i)=>`<label class="line"><input type="checkbox" checked id="fault${i}"><span>آية ${x.a} · كلمة ${x.w}<br>${faultLabels[x.kind]} <b>${esc(x.text)}</b></span></label>`).join('')}
 ${m.seen||v.items.length?`<label>تقييمك للجلسة<select id="vScore">${options(strength.map((t,i)=>[i,t]),0)}</select></label>
 ${m.seen&&v.last===v.range.toAyah?'<label class="line"><input id="vComplete" type="checkbox">أتممت المقطع كاملًا وراجعت صحة التنبيهات</label>':''}
 <details><summary>مقارنة المتشابهات</summary><label>اكتب كلمتين أو أكثر مما قرأته<input id="heard" autocomplete="off"></label>${btn('بحث في المصحف','compareText()','full')}<div id="matches"></div></details>
 <small>يُحفظ تقييم الجلسة مستقلًا، ويبقى تسجيل إنجاز الورد يدويًا.</small>${btn('اعتماد التقييم','acceptVoice()','full primary')}`:''}
 ${btn('إغلاق دون حفظ','exitVoice()','full')}`
 $('modal').scrollTop=0
}
function acceptVoice(){
 const v=voice,items=v.items.filter((x,i)=>$('fault'+i).checked),score=+$('vScore').value
 const s=structuredClone(state),date=iso(today()),id=Date.now()
 s.voices??=[];s.spots??=[]
 const complete=!!$('vComplete')?.checked
 if(complete&&s.resume)delete s.resume[v.k]
 if(v.k==='r'&&d===today())trackRounds(s,v,items,complete,score,a.cycle,date)
 s.voices.push({date,id,score,errors:items.length,hints:v.hints,title:voiceTitle(v),k:v.k})
 for(const item of items){
 const i=v.range.surah-1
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
 const s=structuredClone(state);s.voices[i].score=score
 if(save(s,true))toast('حُفظ التقييم')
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
 const src=ref.filter(t=>t.s===v.range.surah&&t.a>=v.range.fromAyah&&t.a<=v.range.toAyah)
 const hits=ref.filter(t=>match(t)&&!src.includes(t)).slice(0,5)
 const near=t=>t.w.filter(w=>q.includes(plainWord(w))).length
 const best=src.sort((a,b)=>near(b)-near(a))[0]
 const row=(t,other)=>'<strong>'+names[t.s-1]+' · '+t.a+'</strong><p class="ayah">'+t.w.map(w=>other.w.some(u=>plainWord(u)===plainWord(w))?esc(w):'<mark>'+esc(w)+'</mark>').join(' ')+'</p>'
 target.innerHTML=hits.length?'أقرب آية في المقطع ومطابقات العبارة خارجه. التظليل للكلمات غير المشتركة.'+hits.map(t=>'<hr>'+row(best,t)+row(t,best)).join(''):'لم تظهر مطابقة خارج المقطع. جرّب عبارة أقصر.'
 }catch{target.textContent='تعذرت قراءة مرجع المقارنة'}
}
