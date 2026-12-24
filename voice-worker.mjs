import {init} from './listen19.mjs'
let list,model,session,range,point,seen=false,chain=Promise.resolve()
const pending=new Map()
let pad=0,epoch=0,anchor,candidate,stable=false,context=[],confirmed=new Map()
const ayah=a=>model.words.get(range.surah+'-'+a)||[]
const within=w=>w&&w.surah===range.surah&&w.ayah>=range.fromAyah&&w.ayah<=range.toAyah
function format(e){
 const {ayah:a,word:w}=e.location
 return {a:a-pad,w,kind:e.errorClass,text:ayah(a)[w-1]||''}
}
function uncertain(){
 stable=false
 postMessage({type:'search'})
}
function position(e){
 const top=e.observed?.[0],w=top?.word
 if(e.state!=='locked'||!w||w.surah!==1||w.ayah<1||w.ayah>range.toAyah||!Number.isFinite(top.confidence)){
  candidate=null;return uncertain()
 }
 const a=w.ayah,n=ayah(a).length,delta=a-anchor
 // A distant landing needs four consecutive high-confidence words. No credit for gaps.
 if((delta<0&&top.confidence<0.55)||(delta>1&&(top.confidence<0.85||n<4))||w.word<1||w.word>n){candidate=null;return uncertain()}
 if(!stable||a!==point?.ayah){
  if(!candidate||candidate.a!==a||w.word<candidate.last||(delta>1&&w.word>candidate.last+1))candidate={a,last:w.word,count:1}
  else if(w.word>candidate.last){candidate.count++;candidate.last=w.word}
  const need=delta>1?4:delta< -1||top.confidence<0.1?3:2
  if((candidate.count<Math.min(n,need)&&!(delta===1&&n<=3&&w.word===n&&top.confidence>=0.55))||(n===1&&top.confidence<0.82))return uncertain()
 }
 stable=true;candidate=null;point=w;anchor=a
 // First-word alerts may arrive before a verse lock. Wait for the matching location.
 for(const [id,x] of pending){
  if(x.a===a-pad){confirmed.set(id,x);postMessage({type:'flag',id,state:'confirmed',item:x});pending.delete(id)}
  else if(Math.abs(x.a-(a-pad))>1)pending.delete(id)
 }
 if(a<=pad)return postMessage({type:'context',verse:context[a-1]})
 seen=true
 postMessage({type:'place',a:a-pad,w:w.word,final:a===range.toAyah&&w.word===n})
}
function prefixMismatch(e){
 if(e.errorClass!=='wrong_word'||e.state!=='uncertain'||!(e.confidence>=.65))return false
 const compact=x=>typeof x==='string'?x.replace(/[aiuAUI| ]/g,''):''
 const a=compact(e.expected),b=compact(e.observed)
 return a.length>=3&&a.slice(1)===b.slice(1)&&['وف','فو'].includes(a[0]+b[0])
}
function event(e){
 if(!list){
  if(e.type==='position'){
   const w=e.observed[0]?.word
   if(e.state==='locked'&&within(w)){seen=true;point=w;postMessage({type:'place',a:w.ayah,w:w.word})}
  }else if(e.type==='checker'&&within(e.location))postMessage({type:'flag',id:e.id,state:e.state,item:format(e)})
  return
 }
 if(e.type==='position')return position(e)
 if(e.type!=='checker'||!e.location)return
 const id=epoch+'-'+e.id
 const prefix=prefixMismatch(e)
 if(e.state!=='confirmed'&&!prefix){
  pending.delete(id)
  if(confirmed.delete(id))postMessage({type:'flag',id,state:e.state})
  return
 }
 if(e.location.ayah<=pad||e.location.ayah>range.toAyah)return
 const item=format(e)
 if(prefix)item.kind='prefix'
 if(!stable||!point||point.ayah!==e.location.ayah){
  if(stable&&point&&point.ayah===e.location.ayah+1&&point.word<=3&&item.w>=ayah(e.location.ayah).length-1){
   confirmed.set(id,item);postMessage({type:'flag',id,state:'confirmed',item})
  }else if(Math.abs(e.location.ayah-anchor)<=1)pending.set(id,item)
  return
 }
 confirmed.set(id,item);postMessage({type:'flag',id,state:e.state,item})
}
async function receive(m){
 if(m.type==='load'){
  list=m.list;context=list?m.context||[]:[];pad=context.length
  model=await init(list?[...context,...list]:list)
  postMessage({type:'ready'})
 }else if(m.type==='start'||m.type==='seek'){
  if(session){session.dispose();epoch++}
  pending.clear();stable=false;candidate=null;point=null
  anchor=pad+(m.at??1)
  range=list?{surah:1,fromAyah:anchor,toAyah:list.length+pad}:m.range
  session=model.engine.startMemorization(range)
  session.subscribe(event)
  if(m.type==='seek')postMessage({type:'sought',at:m.at})
 }else if(m.type==='pcm'){
  await session.pushAudio(m.pcm,m.rate)
  postMessage({type:'ack',seconds:m.pcm.length/m.rate})
 }else if(m.type==='hint'){
  let a=point?.ayah??range.fromAyah,i=point?.word??0
  if(i>=ayah(a).length){a++;i=0}
  const word=a<=range.toAyah?ayah(a)[i]:null
  postMessage({type:'hint',word:word||'نهاية المقطع',item:word&&a>pad?{a:a-pad,w:i+1,text:word,kind:'hint'}:null})
 }else if(m.type==='end'){
  await session.end()
  postMessage({type:'done',seen,items:list?[...confirmed.values()]:session.mistakes().filter(e=>within(e.location)&&e.state==='confirmed').map(format)})
  session.dispose()
 }
}
onmessage=e=>{chain=chain.then(()=>receive(e.data)).catch(err=>postMessage({type:'error',why:String(err)}))}
