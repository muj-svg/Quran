const lengths=[7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6]
'use strict'
const iso=d=>new Date(d*86400000).toISOString().slice(0,10), day=s=>Date.parse(s+'T00:00:00Z')/86400000
function today(){let n=new Date();return Math.floor((+n-n.getTimezoneOffset()*60000)/86400000)}
const seq=(a,n)=>Array.from({length:Math.max(0,n)},(_,i)=>a+i)
const obj=x=>x&&typeof x==='object'&&!Array.isArray(x), valid=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(day(s))&&iso(day(s))===s
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b
function migrate(x,now){
 if(x.bookPage!=null&&!int(x.bookPage,1,604))throw Error()
 if(x.bookmarks!=null&&(!Array.isArray(x.bookmarks)||x.bookmarks.some(b=>!obj(b)||!int(b.page,1,604)||typeof b.name!=='string'||!b.name.trim()||b.name.length>60||!int(b.color,0,4))))throw Error()
 if(x.extra!=null&&(!obj(x.extra)||Object.entries(x.extra).some(([k,v])=>!valid(k)||!Array.isArray(v)||v.some(ps=>!Array.isArray(ps)||ps.some(p=>!int(p,1,604))))))throw Error()
 if(x.voices!=null&&(!Array.isArray(x.voices)||x.voices.some(r=>!obj(r)||!valid(r.date)||!int(r.score,0,4)||!int(r.hints,0,1e7)||typeof r.title!=="string")))throw Error()
 if(x.spots?.some(z=>z.log.some(h=>h.voice&&(!int(h.voice.w,1,1000)||typeof h.voice.text!=="string"||typeof h.voice.kind!=="string"))))throw Error()
 if(x.reading!=null&&(!obj(x.reading)||!int(x.reading.start,1,604)||!int(x.reading.q,0,604)||!obj(x.reading.log)||Object.entries(x.reading.log).some(([k,v])=>!valid(k)||!int(v,0,604))))throw Error()
 if(x.actual&&(!valid(x.actual.start)||!Array.isArray(x.actual.old)||!x.actual.old.every(p=>int(p,1,604))||!obj(x.actual.pass)||Object.values(x.actual.pass).some(v=>!Array.isArray(v)||v.some(t=>!Number.isInteger(t)))))throw Error()
 if(x.overall!=null&&!obj(x.overall)||x.spots!=null&&(!Array.isArray(x.spots)||x.spots.some(z=>!int(z.i,-1,113)||!int(z.l,1,z.i<0?604:lengths[z.i])||!int(z.h,z.l,z.i<0?604:lengths[z.i])||!Array.isArray(z.log)||!z.log.length||z.log.some(h=>typeof h.date!=="string"||!valid(h.date)||!int(h.score,1,4)))))throw Error()
 if(!obj(x)||!obj(x.logs)||!obj(x.checks)||!int(x.start??1,1,604)||!int(x.quota??1,0,10)||x.mode!==undefined&&![30,40].includes(x.mode)||x.priorDate&&!valid(x.priorDate))throw Error()
 if(x.start===null||x.quota===null||x.mode===null||x.prior!=null&&typeof x.prior!=='boolean')throw Error()
 for(let v of Object.values(x.assessments||{}))if(!obj(v)||!int(v.score,0,4))throw Error()
 for(let k of ['assessments','practice','notes','ratings','weak','weekly','targets'])if(x[k]!=null&&!obj(x[k]))throw Error()
 for(let v of Object.values(x.practice||{}))if(!obj(v)||!obj(v.steps)||!int(v.count,0,Number.MAX_SAFE_INTEGER))throw Error()
 let pos=x.start||1,last
 for(let s of Object.keys(x.logs).sort()){
  let l=x.logs[s];if(!valid(s)||!obj(l)||!int(l.count,0,10)||l.mode!==undefined&&![30,40].includes(l.mode))throw Error()
  if(l.pages&&(!Array.isArray(l.pages)||l.pages.length!==l.count||l.pages.some(p=>!int(p,1,604))))throw Error()
  if(!l.pages){l.pages=seq(pos,Math.min(605-pos,l.count));l.count=l.pages.length}
  pos+=l.count;if(l.count)last=l
 }
 let pages=Object.values(x.logs).flatMap(l=>l.pages)
 if(new Set(pages).size!==pages.length)throw Error()
 for(let [s,t] of Object.entries(x.targets||{}))if(!valid(s)||!obj(t)||!int(t.q,0,10)||t.m!==undefined&&![30,40].includes(t.m))throw Error()
 // Convert legacy lesson identifiers once. Distinct attempts retain their own histories.
 const practice={}
 for(const [key,value] of Object.entries(x.practice||{})){
  const id=key.replace(/\|(30|40)\|/,'|lesson|')
  if(Object.hasOwn(practice,id)&&id!==key){
   const a=practice[id],b=value
   practice[id]={...a,count:Math.max(a.count,b.count),steps:{...a.steps,...Object.fromEntries(Object.entries(b.steps).filter(([,v])=>v))},attempts:[a,b]}
  }else if(key!=='__proto__')practice[id]=value
 }
 x.practice=practice
 delete x.mode
 for(const l of Object.values(x.logs))delete l.mode
 for(const t of Object.values(x.targets||{}))delete t.m
 let checks={}
 for(let [k,v] of Object.entries(x.checks)){
  let [s,t,p]=k.split('|')
  if(valid(s)&&['y','r','l','w'].includes(t)&&p)for(let a of p.replace(/^p/,'').split(','))checks[s+'|'+t+'|p'+a]=!!v
  else checks[k]=v
 }
 if(x.known!==undefined&&!obj(x.known))throw Error()
 x.known??={}
 if(x.removedPrior!=null&&!obj(x.removedPrior))throw Error()
 for(const records of [x.known,x.removedPrior||{}])for(const [p,v] of Object.entries(records)){
  if(!int(+p,1,604)||String(+p)!==p||!obj(v))throw Error()
  for(const [i,date] of Object.entries(v))if(!portions[p].some(t=>String(t.i)===i)||!valid(date))throw Error()
 }
 if(x.prior)include(x,seq(1,(x.start||1)-1),null,x.priorDate||iso(now))
 return {...{cache:{},start:1,prior:false,quota:last?.count||1,priorDate:iso(now),theme:'auto',practice:{},notes:{},ratings:{},weak:{},weekly:{},targets:{}},...x,checks,prior:false,version:15}
}
function entries(s,d){return Object.keys(s.logs).sort().filter(k=>day(k)<=d&&s.logs[k].count).map(k=>({...s.logs[k],d:day(k)}))}
const ck=(d,t,p)=>iso(d)+'|'+t+'|p'+p
function linkProgress(s,past,d){
 const map=new Map(),rule=s.actual
 if(!rule||d<day(rule.start))return null
 for(const l of past)for(const p of l.pages)map.set(p,{first:l.d+2,days:[],ready:rule.old.includes(p)?day(rule.start):Infinity})
 for(const [key,v] of Object.entries(s.checks)){
  if(!v||!key.includes('|l|p'))continue
  const x=map.get(+key.slice(14)),n=day(key.slice(0,10))
  if(x&&n>=x.first&&n<=d)x.days.push(n)
 }
 for(const [p,x] of map){
  let last=x.first-1,gap=-Infinity
  x.days.sort((a,b)=>a-b)
  for(const [i,n] of x.days.entries()){
   if(n-last>7)gap=n
   last=n
   if(i>=29&&gap===-Infinity){x.ready=Math.min(x.ready,Math.max(day(rule.start),n+1));break}
   if(i>=29){
    const ok=(rule.pass[p]||[]).find(t=>t>=Math.max(gap,n)&&t<=d&&t<=n+6)
    if(ok!=null){x.ready=Math.min(x.ready,ok+1);break}
   }
  }
  x.needs=gap!==-Infinity&&x.days.length>=30&&x.ready===Infinity
 }
 return map
}
function review(s,a,d,pre){
 const progress=linkProgress(s,a,d)

 const base=Math.min(pre.base,a.length?a[0].d+32:Infinity)
 if(d<base)return {progress,base,groups:[],old:[],r:[],miss:[],mature:new Set()}
 // Additional recitations consume review slots, never calendar days of linking.
 const extras=Object.entries(s.extra||{}).filter(([k])=>day(k)>=base&&day(k)<=d)
 const cursor=d+extras.reduce((n,[,v])=>n+v.length,0),index=(cursor-base)%6
 const slots=[]
 for(let n=d;slots.length<12;n--){
  slots.unshift({date:n})
  const rows=s.extra?.[iso(n)]||[]
  for(let j=rows.length-1;j>=0&&slots.length<12;j--)slots.unshift({date:n,pages:rows[j]})
 }
 const days=slots.slice(-index-1).concat(seq(d+1,5-index).map(date=>({date})))
 const prior=slots.slice(-index-7,-index-1)
 const has=(slot,p)=>slot.pages?slot.pages.includes(p):!!s.checks[ck(slot.date,'r',p)]
 const cycle=days[0].date
 const aged=c=>progress?[...progress].filter(([p,x])=>x.ready<=c).map(([p])=>p):a.filter(l=>l.d<=c-27).flatMap(l=>l.pages)
 const mature=new Set(aged(progress?d:cycle))
 const collect=(c,end)=>[...new Set([...pre.times].filter(([p,t])=>t<=end).map(([p])=>p).concat(aged(progress?end:c)))].sort((a,b)=>a-b)
 const old=collect(cycle,d)
 const miss=cursor-index===base?[]:collect(prior[0].date,prior[5].date).filter(p=>!prior.some(slot=>has(slot,p)))
 let rest=[...new Set([...miss,...old])],groups=[]
 for(let i=0;i<6;i++){
  const available=rest.filter(p=>(progress?progress.get(p)?.ready<=days[i].date:mature.has(p))||pre.times.get(p)<=days[i].date)
  let g=available.slice(0,Math.ceil(available.length/(6-i)))
  groups.push(days[i].pages||g)
  const assigned=new Set(g)
  rest=i<index?rest.filter(p=>!has(days[i],p)):rest.filter(p=>!assigned.has(p))
 }
 return {progress,base,cycle,old,groups,days,index,round:cursor-index,r:groups[index],miss,mature}
}
function plan(s,d){
 const a=entries(s,d),past=a.filter(l=>l.d<d),pre=previous(s,d),rp=review(s,past,d,pre),old=rp.mature
 const date=iso(d),log=s.logs[date],done=log?.pages||[],target=s.targets[date]
 let q=target?.q??log?.count??s.quota
 const used=new Set(Object.values(s.logs).flatMap(l=>l.pages)),free=seq(s.start,605-s.start).filter(p=>!used.has(p)&&!pre.full.has(p))
 let planned=q
 if(s.ending&&s.start===1&&!target&&!log&&past.length&&past.every((l,i)=>l.d===d-past.length+i&&l.pages[0]===(i?past[i-1].pages.at(-1)+1:1))){
  const p=free[0]
  if(q===1&&[599,602].includes(p)&&past.slice(0,598).every(l=>l.count===q))planned=3
  if(q===2&&[595,598,601].includes(p)&&past.slice(0,297).every(l=>l.count===q))planned=p===601?4:3
  if(q===3&&p===601&&past.every(l=>l.count===3))planned=4
 }
 const fresh=[...done,...free.slice(0,Math.max(0,planned-done.length))]
 const first=a[0]?.d,covered=a.flatMap(l=>l.pages),completed=new Set([...covered,...pre.full]),left=seq(s.start,605-s.start).filter(p=>!completed.has(p)).length
 const week=d-(new Date(d*86400000).getUTCDay()+1)%7
 return {...rp,pre,d,q,planned,fresh,done,a,covered,left,week,first,avg:a.length?covered.length/(d-first+1):0,
 y:past.filter(l=>l.d===d-1).flatMap(l=>l.pages),l:past.filter(l=>l.d<=d-2).flatMap(l=>l.pages).filter(p=>!old.has(p)),
 w:a.filter(l=>l.d>=week).flatMap(l=>l.pages),total:completed.size}
}
function forecast(s,d,q){
 let sim={...s,logs:{...s.logs},checks:{...s.checks},quota:q},out=[]
 for(let i=d;i<=d+7;i++){
  let a=plan(sim,i)
  if(i>d){out.push(a);sim.logs[iso(i)]={pages:a.fresh,count:a.fresh.length}}
  if(s.actual)for(let p of a.l)sim.checks[ck(i,'l',p)]=true
  for(let p of a.r)sim.checks[ck(i,'r',p)]=true
 }
 return out
}

// Each portion is the intersection of one surah and one Madinah page.
const names=[...new Set(siraj.flat().map(x=>x[0]))]
const portions=[null,...bounds.map(([[n,b],[m,e]])=>{
 const first=names.indexOf(n),last=names.indexOf(m)
 return seq(first,last-first+1).map(i=>({i,name:names[i],from:i===first?b:1,to:i===last?e:'آخرها'}))
})]
function previous(s,d){
 const parts=new Map(),full=new Set(),times=new Map()
 for(const [p,dates] of Object.entries(s.known||{})){
  const page=+p,ids=portions[page].filter(x=>dates[x.i]&&day(dates[x.i])<=d).map(x=>x.i)
  if(ids.length){
   parts.set(page,ids);times.set(page,Math.min(...ids.map(i=>day(dates[i]))))
   if(ids.length===portions[page].length)full.add(page)
  }
 }
 return {parts,full,times,base:Math.min(...times.values())}
}
function include(s,ps,id,date){
 const used=new Set(Object.values(s.logs).flatMap(l=>l.pages))
 let added=[]
 for(const p of ps){
  if(used.has(p))continue
  for(const {i} of portions[p]){
   if(id!=null&&id!==i)continue
   s.known[p]??={}
   if(!s.known[p][i]){s.known[p][i]=date;added.push(p)}
  }
 }
 return [...new Set(added)]
}
function priorChange(s,kind,low,high){
 const next=structuredClone(s),undo=kind==='undo',delta={}
 const source=undo?s.removedPrior:s.known
 if(kind==='range'&&(!int(low,1,604)||!int(high,low,604)))return null
 if(!['range','surah','all','undo'].includes(kind))return null
 for(const [p,v] of Object.entries(source||{})){
  if(kind==='range'&&(+p<low||+p>high))continue
  for(const [i,date] of Object.entries(v)){
   if(kind==='surah'&&+i!==low)continue
   if(undo){
    next.known[p]??={}
    next.known[p][i]??=date
   }else{
    delete next.known[p][i]
    if(!Object.keys(next.known[p]).length)delete next.known[p]
   }
   delta[p]??={};delta[p][i]=date
  }
 }
 if(undo)delete next.removedPrior
 else next.removedPrior=delta
 return {next,delta,pages:Object.keys(delta).map(Number)}
}
