import {landmark} from './landmarks.js'

const needle = `<g transform="translate(113,16)" fill="#112b45">
 <path d="M-1 26L0 1L1 26H3L3.5 32H-3.5L-3 26Z"/><circle r="1.1" cy="2" fill="#ffb07e"/>
 <path d="M-19 36L-5 31H5L19 36L14 39H-14Z"/><path d="M-18 36H18L13 38H-13" fill="#325773"/>
 <path d="M-16 38H16L11 43H-11Z" fill="#ffc986"/>
 <path d="M-15 38H15M-12 38L-10 42M-7 38L-6 42M-2 38V42M3 38V42M8 38L7 42M13 38L11 42" stroke="#183149" fill="none" stroke-width="1.4"/>
 <path d="M-17 42H17L11 45H-11ZM-9 45H9L5 49H-5Z"/>
 <path d="M-8 45Q-1 65-6 94L-13 143H-8Q2 74-6 45M8 45Q1 65 6 94L13 143H8Q-2 74 6 45Z"/>
 <path d="M-2 48H2L3 144H-3ZM-8 89H8L7 92H-7Z"/>
 <path d="M0 49V138M-9 44H10" stroke="#527088" stroke-width="1"/>
</g>`
const rainier = `<path d="M174 116 201 98 214 96 236 84 244 83 249 78 260 75 271 68 276 68 284 61 290 53 298 51 306 52 312 56 319 65 325 69 335 79 342 80 360 95 377 100 400 111V155H174Z" fill="#6b8198"/>
<path fill="#ffcbb2" d="M219 95 236 84 244 83 249 78 260 75 271 68 276 68 284 61 290 53 298 51 306 52 312 56 319 65 325 69 335 79 343 81 355 92 333 82 319 73 316 73 311 66 307 66 315 79 302 67 303 62 296 58 299 66 294 65 286 74 291 62 282 69 279 69 273 76 265 79 274 73 260 78 251 82 243 87 236 87Z"/>
<path fill="#536d8b" d="M225 106 262 81 272 80 255 95 280 78 290 72 285 84 298 68 306 82 295 77 305 94 313 96 309 83 332 101 313 74 322 82 337 94 356 95 375 118H210Z"/>`
export function skyline(d){
 const seattle=d.city==='Seattle'
 const mountain=seattle||'CO UT CA NV NM AZ AK HI ID OR'.includes(d.state)
 let seed=(d.rank*999923)
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const n=m=>Math.floor(rnd()*m)
 const rect=(x,y,w,h,c,o=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" opacity="${o}"/>`
 function ridge(y,h,c){
  let line='M-10 180'
  for(let x=-10;x<=410;x+=5)line+=`L${x} ${Math.round(y+h*(Math.sin(x/39)+.6*Math.cos(x/16)))+n(4)}`
  return `<path d="${line}V180Z" fill="${c}"/>`
 }
 function blocks(layer,color,side){
  let s='',x=-5
  while(x<=402){
   let w=5+n(layer?13:8),peak=Math.exp(-(((x-(seattle?195:215))/71)**2))
   let h=layer===2?7+n(17):layer===1?13+n(18)+Math.round(peak*(28+n(42))):12+n(23)+Math.round(peak*n(31))
   if(seattle&&x>182&&x<198&&layer===1)h=98
   let y=148-h,k=1+n(w/2)
   if(rnd()>.42)s+=rect(x+1,y-2,w-3,3,color)
   if(rnd()>.77)s+=rect(x+k,y-6,1,7,color)
   s+=rect(x,y,w,h,color)+rect(x,y,k,h,side)
   if(layer===1){
    for(let j=2;j<w-1;j+=3) for(let i=y+4;i<145;i+=4)
     if(rnd()>.47)s+=rect(x+j,i,1.5,1.3,rnd()>.51?'#ffcc8e':'#82abbd',rnd()>.56?.78:.49)
   }
   x+=w+n(3)
  }
  return s
 }
 const sunX=seattle?75:52+n(60), sunY=seattle?79:61+n(25)
 let clouds='',reflections='',stars=''
 for(let i=0;i<30;i++){
  let x=n(420),y=n(82)
  clouds+=`<path d="M${x-38} ${y}q30 -1 40 -2l${n(65)} 2Z" fill="#ffdfc0" opacity=".${1+n(2)}"/>`
  stars+=`<circle r=".7" cx="${x}" cy="${n(50)}" fill="#ffeedd" opacity=".55"/>`
 }
 for(let j=0;j<190;j++)reflections+=rect(n(400),149+n(38),n(18)+1,1,rnd()>.7?'#f0bc91':'#6397a8',.36)
 let skylineLandmark=seattle?needle:`<g transform="translate(64 35) scale(1.16)">${landmark(d.city)}</g>`
 return `<svg class="art" viewBox="0 0 400 217" preserveAspectRatio="none" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
 <defs>
  <linearGradient id="sky" x1="0" x2="0.03" y1="0" y2="1">
   <stop stop-color="#173654"/><stop offset=".3" stop-color="#577d99"/><stop offset=".57" stop-color="#dd9c91"/><stop offset=".78" stop-color="#ffc289"/><stop offset="1" stop-color="#ffc68a"/>
  </linearGradient>
  <radialGradient id="sunset"><stop stop-color="#ffd396" stop-opacity=".83"/><stop offset="1" stop-color="#f7ad86" stop-opacity="0"/></radialGradient>
  <linearGradient id="sound" x2="0" y2="1"><stop stop-color="#365774"/><stop offset="1" stop-color="#111e2e"/></linearGradient>
 </defs>
 ${rect(0,0,400,152,'url(#sky)')}${stars}
 <ellipse cx="${sunX}" cy="${sunY}" rx="100" ry="76" fill="url(#sunset)"/>
 <circle cx="${sunX}" cy="${sunY}" r="16.5" fill="#ffe3ac"/>
 ${clouds}${ridge(106,mountain?15:4,'#7d7d92')}${seattle?rainier:''}
 ${ridge(110,mountain?8:4,'#496580')}${ridge(124,6,'#34526e')}
 ${blocks(0,'#294661','#375574')}${blocks(1,'#152e47','#264862')}${skylineLandmark}${blocks(2,'#10253f','#142d44')}
 ${rect(0,148,400,69,'url(#sound)')}${reflections}
 </svg>`
}
