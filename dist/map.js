import {atlas} from './atlas.js'
const $=s=>document.querySelector(s)
const clip=(a,l,h)=>Math.max(l,Math.min(h,a))
const locationStyle=(x,y)=>'left:'+x.toFixed(2)+'px;top:'+y.toFixed(2)+'px;'
const visible={
 'Seattle':'l','Portland':'l','San Francisco':'l','Los Angeles':'l','New York':'r','Boston':'r','Philadelphia':'r',
 'Chicago':'r','Denver':'l','Dallas':'l','Houston':'r','Phoenix':'r','Miami':'r','Atlanta':'b','Minneapolis':'t','Detroit':'t','Washington':'r',
 'Las Vegas':'r','San Diego':'l','San Antonio':'l','Kansas City':'r','Charlotte':'b','Nashville':'t','Anchorage':'b','Honolulu':'b','Oklahoma City':'l','New Orleans':'b','Memphis':'l','Boise':'r','Salt Lake City':'r','Des Moines':'b','Sioux Falls':'l','Fargo':'r','Billings':'r','Little Rock':'r','Jackson':'b','Charleston':'r','St. Louis':'b','El Paso':'b','Columbus':'t','Jacksonville':'r'
}
const mapText=[['Canada',650,50],['Mexico',390,557],['Pacific Ocean',56,168,true],['Atlantic Ocean',990,400,true],['Gulf of Mexico',721,561,true]]
const shifts={OR:[12,0],AZ:[0,-23],CA:[6,14],NV:[-7,-5],TX:[-26,-8],FL:[26,37],HI:[0,5],IL:[-3,5],NY:[0,-5],WA:[10,9],MI:[16,10],ID:[8,7],AK:[-11,-12],AL:[0,2],CO:[-9,-6],KS:[15,0],NE:[-16,0],IN:[-3,13],LA:[-12,6],NC:[0,2]}
const canvas=document.createElement('canvas').getContext('2d')
const textWidth=(name,font)=>{canvas.font=font+'px "DM Sans"';return canvas.measureText(name).width}
function baseMap(){
 const path=atlas.us.map(d=>d.path).join('')
 $('#geo').innerHTML=`<defs><clipPath id="neighbors"><path d="M-1200-1000H2400V1800H314V496L220 424H-1200Z"/></clipPath></defs>
 <path clip-path="url(#neighbors)" d="${atlas.neighboring}" fill="#152639" stroke="#21374c" stroke-width=".85"/><path d="${atlas.lakes}" fill="#0d1c2e"/>
 <path d="${atlas.graticule}" fill="none" stroke="#6386a2" stroke-opacity=".095" stroke-width="0.8"/>
 <path d="M35 436H211L298 503V577M210 478V577" stroke="#597896" stroke-opacity=".48" stroke-width="1" fill="none"/>
 <path d="${path}" fill="url(#land)"/><path d="${path}" fill="url(#grit)" stroke="#48637c" stroke-width="1.1"/>`
}
export function createMap(cities,ui,select){
 const surface=$('#surface'),root=$('#map-root'),labels=$('#labels'),tip=$('#tooltip')
 let scale=1,zoom=1,dx=0,dy=0,tx,ty,w,h,centerX,centerY,positions=[],renderFrame=0,dragged=false,mouse=null
 const pointers=new Map()
 const mobile=()=>matchMedia('(max-width:820px)').matches
 const points=cities.map((d,i)=>{
  let el=document.createElement('button')
  el.className='point'
  el.dataset.index=i
  el.addEventListener('click',e=>{if(dragged&&e.detail>0)return;hideTip();select(d)})
  el.onpointerenter=e=>{if(!pointers.size&&e.pointerType!=='touch')showTip(i)}
  el.onpointerleave=hideTip
  el.onfocus=()=>{if(el.matches(':focus-visible'))showTip(i)}
  el.onblur=hideTip
  $('#markers').appendChild(el)
  return el
 })
 baseMap()
 const mapValue=(d,k=ui.metric)=>ui.isScore(k)?ui.rankNumber(d,k):ui.format(d[k],k)
 function showTip(i){
  const d=cities[i],p=positions[i]
  if(!p||d===ui.city)return
  const keys=ui.overall?['overall','price','workerNet','fullTime','adjustedRatio']:ui.labor?['laborScore','fullTime','anyWork','prime','unemployment']:['income','price','ratio','share']
  tip.innerHTML=`<strong>${d.full}${ui.periodLabel?' · '+ui.periodLabel:''}</strong>`+keys.map(k=>`<div><span>${ui.info[k].short}</span><b style="color:${ui.isScore(k)||k===ui.metric||ui.change?ui.color(d,k):'white'}">${mapValue(d,k)}</b></div>`).join('')
  if(ui.overall&&d.recommended)tip.innerHTML+='<span class="rec-tag">Recommended destination</span>'
  tip.hidden=false
  const a=tip.offsetWidth/2,b=tip.offsetHeight/2
  tip.style.left=clip(p.x,a+7,w-a-7)+'px'
  tip.style.top=(p.y>2*b+98?p.y-b-21:p.y+b+21)+'px'
 }
 function hideTip(){tip.hidden=true}
 function frame(){if(!renderFrame)renderFrame=requestAnimationFrame(()=>{renderFrame=0;layout()})}
 function layout(){
  if(!root.clientWidth)return
  w=root.clientWidth;h=root.clientHeight
  const mob=mobile(),ms=mob?Math.min(w/430,1):Math.min(w/925,1.12)
  const top=mob?105:Math.max(68,$('#toolbar').offsetHeight+12)+parseFloat(getComputedStyle($('#toolbar')).top)
  // The space kept for the legend must not depend on the current view, or the map
  // would rescale on every switch. Narrow screens place the legend under the map.
  const bot=mob?h-$('#legend').offsetTop+4:ui.legendRoom()+30
  const H=h-top-bot
  centerX=w/2+(mob?0:7);centerY=top+H/2
  scale=Math.min(w/(mob?1015:1080),H/592)*zoom
  tx=centerX-550*scale+dx;ty=centerY-310*scale+dy
  $('#geo').setAttribute('transform',`translate(${tx} ${ty}) scale(${scale})`)
  const baseR=mob?3.4:4.75
  positions=cities.map(d=>{
   const ax=tx+scale*d.x,ay=ty+scale*d.y
   const r=Math.max(3.1,ms*(baseR+(Math.min(1,Math.pow(d.population/3200000,.54))*(mob?2.6:4.7)))+Math.min(1.25,(zoom-1)*.22))
   return {ax,ay,x:ax,y:ay,r,hit:d===ui.city?5:0}
  })
  // Resolve crowded neighborhoods in screen pixels. Map anchors stay fixed across zooms.
  for(let pass=0;pass<18;pass++){
   for(let i=0;i<positions.length;i++){
    const a=positions[i]
    for(let j=i+1;j<positions.length;j++){
     const b=positions[j],min=a.r+b.r+(mob?1.6:2.5)+a.hit+b.hit
     const x=a.x-b.x,y=a.y-b.y
     if(Math.abs(x)>=min||Math.abs(y)>=min)continue
     let len=Math.hypot(x,y)
     if(len>=min)continue
     const shift=(min-len)/(len||1),mass=clip(a.r**2/(a.r**2+b.r**2),.16,.84)
     a.x+=(x||.01)*shift*(1-mass);a.y+=y*shift*(1-mass);b.x-=(x||.01)*shift*mass;b.y-=y*shift*mass
    }
   }
  }
  const occupied=[]
  const collide=(x1,y1,x2,y2)=>occupied.some(([l,t,r,b])=>x1<r&&x2>l&&y1<b&&y2>t)
  const markup=[]
  for(const el of [$('#toolbar'),$('#legend'),$('.map-controls')]){
   const b=el.getBoundingClientRect(),a=root.getBoundingClientRect()
   occupied.push([b.x-a.x-3,b.y-a.y-3,b.right-a.x+3,b.bottom-a.y+3])
  }
  for(let i=0;i<points.length;i++){
   const p=positions[i],el=points[i],d=cities[i],r=p.r+2+p.hit
   let hit=mob?32:26
   for(let j=0;j<positions.length;j++){
    if(i===j)continue
    const q=positions[j]
    if(Math.abs(q.x-p.x)<hit&&Math.abs(q.y-p.y)<hit)hit=Math.min(hit,Math.hypot(q.x-p.x,q.y-p.y)-q.r+p.r)
   }
   el.style.cssText=locationStyle(p.x,p.y)+'--hit:'+hit+'px;--size:'+p.r*2+'px;--color:'+ui.mark(d)+';'
   el.setAttribute('aria-pressed',d===ui.city)
   el.classList.toggle('recommended',ui.overall&&d.recommended)
   el.setAttribute('aria-label',d.full+', '+ui.info[ui.metric].label+(ui.periodLabel?' '+ui.periodLabel:'')+' '+mapValue(d)+(ui.snapshot?' of '+cities.length:'')+(ui.overall&&d.recommended?', recommended destination':''))
   el.hidden=p.x<0||p.y<0||p.x>w||p.y>h
   if(!el.hidden)occupied.push([p.x-r,p.y-r,p.x+r,p.y+r])
  }
  const ix=name=>cities.findIndex(d=>d.city===name)
  const priority=Object.keys(visible).map(ix)
  let order=[cities.indexOf(ui.city),...priority.slice(0,mob&&zoom<1.4?12:w<940&&zoom<1.4?23:priority.length)]
  if(zoom>1.4)order.push(...cities.map((_,i)=>i))
  for(const i of new Set(order)){
   if(i<0||points[i].hidden)continue
   const d=cities[i],sel=d===ui.city,pt=positions[i],label=['Washington','Charleston','Portland'].includes(d.city)?d.full:d.city
   const size=mob?12:13
   const value=sel?(ui.snapshot?ui.rank(d,ui.metric):mapValue(d)):''
   const bw=sel?(textWidth(label+' '+value,14)+40)/2:(textWidth(label,size)+7)/2
   const bh=sel?18:9, gap=pt.r+(sel?15:5)
   let target=null
   const side=sel&&d.city==='Seattle'?'r':visible[d.city]||'r'
   for(const dir of new Set([side,'r','l','t','b','rt','lt','rb','lb'])){
    const mult=dir.length>1?.76:1
    const x=pt.x+(dir.includes('r')?1:dir.includes('l')?-1:0)*(bw+gap*mult)
    const y=pt.y+(dir.includes('b')?1:dir.includes('t')?-1:0)*(bh+gap*mult)
    if(x-bw<5||x+bw>w-5||y-bh<4||y+bh>h-4)continue
    if(!collide(x-bw,y-bh,x+bw,y+bh)){target={x,y};break}
   }
   if(!target&&(!mob||sel)&&(sel||i<30)){
    for(let offset=10;offset<=54&&!target;offset+=11){
     for(const dir of [side,'r','l','t','b']){
      let x=pt.x+(dir==='r'?1:dir==='l'?-1:0)*(bw+gap+offset)
      let y=pt.y+(dir==='b'?1:dir==='t'?-1:0)*(bh+gap+offset)
      if(x-bw<5||x+bw>w-5||y-bh<4||y+bh>h-4)continue
      if(!collide(x-bw,y-bh,x+bw,y+bh)&&(sel||i<30&&offset<=24)){target={x,y};break}
     }
    }
   }
   if(!target||(!sel&&['Philadelphia','San Diego'].includes(d.city)&&Math.abs(target.y-pt.y)>30))continue
   const {x,y}=target;occupied.push([x-bw-5,y-bh-1,x+bw+5,y+bh+1])
   markup.push(`<span class="city-label${sel?' selected':''}" style="${locationStyle(x,y)}">${label}${sel?`<b style="color:${ui.color(d)}">${value}</b>`:''}</span>`)
  }
  function caption(text,ax,ay,kind){
   const x=tx+ax*scale,y=ty+ay*scale
   const width=textWidth(text,12)*.7+4
   if(x-width<3||x+width>w-5||y<15||y>h-15||collide(x-width,y-9,x+width,y+9))return
   occupied.push([x-width,y-9,x+width,y+9])
   markup.push(`<span class="map-label ${kind}" style="${locationStyle(x,y)}">${text}</span>`)
  }
  if(!mob||zoom>=1.7){
   for(let s of atlas.us){
    if(zoom<1.6&&['RI','CT','MA','VT','NH','DC','DE','MD','NJ'].includes(s.code))continue
    let [sx,sy]=shifts[s.code]||[0,0]
    caption(s.code,s.x+sx,s.y+sy,'')
   }
   for(let [text,x,y,water] of mapText)caption(text,x,y,water?'ocean':'geo')
  }
  labels.innerHTML=markup.join('')
  surface.style.touchAction=zoom>1?'none':'pan-y'
  $('#z-in').disabled=zoom>=12;$('#z-out').disabled=zoom<=1
 }
 function limit(){
  dx=clip(dx,-w*.54*(zoom-.68),w*.54*(zoom-.68));dy=clip(dy,-h*.52*(zoom-.68),h*.52*(zoom-.68))
 }
 function magnify(factor,x=centerX,y=centerY){
  const next=clip(zoom*factor,1,12),mult=next/zoom
  dx=(x-centerX)*(1-mult)+dx*mult;dy=(y-centerY)*(1-mult)+dy*mult;zoom=next
  if(zoom===1)dx=dy=0
  limit();hideTip();frame()
 }
 function reset(){dx=dy=0;zoom=1;hideTip();frame()}
 function find(d){
  hideTip()
  if(zoom>1.02||dx||dy){dx=(550-d.x)*scale;dy=(310-d.y)*scale;limit()}
  layout()
 }
 $('#z-in').onclick=()=>magnify(1.55)
 $('#z-out').onclick=()=>magnify(1/1.55)
 $('#z-reset').onclick=reset
 surface.onkeydown=e=>{
  if(e.key==='+'||e.key==='=')magnify(1.55)
  else if(e.key==='-')magnify(1/1.55)
  else if(e.key==='Home')reset()
  else if(e.key.startsWith('Arrow')){
   dx+=e.key==='ArrowLeft'?55:e.key==='ArrowRight'?-55:0
   dy+=e.key==='ArrowUp'?55:e.key==='ArrowDown'?-55:0
   limit();frame()
  }else return
  e.preventDefault()
 }
 surface.addEventListener('wheel',e=>{
  // Ordinary scrolling must reach the rankings even over the map.
  if(!e.ctrlKey&&!e.metaKey)return
  e.preventDefault()
  const b=surface.getBoundingClientRect()
  magnify(Math.exp(-clip(e.deltaY,-100,100)*(e.ctrlKey ? .012 : .003)),e.clientX-b.left,e.clientY-b.top)
 },{passive:false})
 surface.ondblclick=e=>{if(e.target.tagName==='BUTTON')return;const b=surface.getBoundingClientRect();magnify(1.8,e.clientX-b.x,e.clientY-b.y)}
 surface.onpointerdown=e=>{
  if(e.button!==0)return
  dragged=false;mouse={x:e.clientX,y:e.clientY}
  hideTip();pointers.set(e.pointerId,mouse)
  if(!e.target.closest('button'))surface.setPointerCapture(e.pointerId)
 }
 surface.onpointermove=e=>{
  if(!pointers.has(e.pointerId))return
  const p=pointers.get(e.pointerId),q={x:e.clientX,y:e.clientY}
  if(pointers.size===1&&!dragged&&Math.hypot(mouse.x-q.x,mouse.y-q.y)<5)return
  dragged=true
  if(!surface.hasPointerCapture(e.pointerId))surface.setPointerCapture(e.pointerId)
  if(pointers.size===2){
   const other=[...pointers.values()].find(v=>v!==p),b=surface.getBoundingClientRect()
   magnify(Math.hypot(other.x-q.x,other.y-q.y)/Math.max(1,Math.hypot(other.x-p.x,other.y-p.y)),(q.x+other.x)/2-b.x,(q.y+other.y)/2-b.y)
  }else{dx+=q.x-p.x;dy+=q.y-p.y;limit();frame()}
  pointers.set(e.pointerId,q)
 }
 const end=e=>{pointers.delete(e.pointerId)}
 window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end)
 new ResizeObserver(frame).observe(root)
 document.fonts.ready.then(frame)
 return {layout,find,reset}
}
