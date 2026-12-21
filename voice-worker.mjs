import {init} from './listen19.mjs'
let list,model,session,range,point,seen=false,chain=Promise.resolve()
const ayah=a=>model.words.get(range.surah+'-'+a)||[]
const within=w=>w&&w.surah===range.surah&&w.ayah>=range.fromAyah&&w.ayah<=range.toAyah
function format(e){
 const {ayah:a,word:w}=e.location
 return {a,w,kind:e.errorClass,text:ayah(a)[w-1]||''}
}
async function receive(m){
 if(m.type==='load'){
  list=m.list;model=await init(list)
  postMessage({type:'ready'})
 }else if(m.type==='start'){
  range=list?{surah:1,fromAyah:1,toAyah:list.length}:m.range
  session=model.engine.startMemorization(range)
  session.subscribe(e=>{
   if(e.type==='position'){
    const w=e.observed[0]?.word
    if(e.state==='locked'&&within(w)){
     seen=true;point=w
     postMessage({type:'place',a:w.ayah,w:w.word,final:w.ayah===range.toAyah&&w.word===ayah(w.ayah).length})
    }
   }else if(e.type==='checker'&&within(e.location))postMessage({type:'flag',id:e.id,state:e.state,item:format(e)})
  })
 }else if(m.type==='pcm'){
  await session.pushAudio(m.pcm,m.rate)
  postMessage({type:'ack',seconds:m.pcm.length/m.rate})
 }else if(m.type==='hint'){
  let a=point?.ayah??range.fromAyah,i=point?.word??0
  if(i>=ayah(a).length){a++;i=0}
  postMessage({type:'hint',word:a<=range.toAyah?ayah(a)[i]:'نهاية المقطع'})
 }else if(m.type==='end'){
  await session.end()
  postMessage({type:'done',seen,items:session.mistakes().filter(e=>within(e.location)&&e.state==='confirmed').map(format)})
  session.dispose()
 }
}
onmessage=e=>{chain=chain.then(()=>receive(e.data)).catch(err=>postMessage({type:'error',why:String(err)}))}
