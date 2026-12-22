import {cities} from './cities.js'
import {icon} from './icons.js'
import {skyline} from './skyline.js'
import {createMap} from './map.js'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
all('i[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))
const cash=n=>'$'+n.toLocaleString('en-US'), int=n=>n.toLocaleString('en-US')
const info={
 ratio:{label:'Price-to-income ratio',short:'Price-to-income',breaks:[7,9,11,15],icon:'ratio',rank:'Affordability rank',ends:['Lower ratio','Higher ratio']},
 income:{label:'Median individual income',short:'Median income',breaks:[36000,41000,46000,55000],icon:'wallet',rank:'Income rank',ends:['Higher income','Lower income']},
 price:{label:'Median home price',short:'Median home price',breaks:[250000,350000,500000,750000],icon:'house',rank:'Home price rank',ends:['Lower price','Higher price']}
}
const palette=['#37d59c','#4bcedb','#ffd16a','#ff985a','#ff667b']
const keys=Object.keys(info)
for(let d of cities){
 d.ratio=d.price/d.income
 d.stateName=d.censusName.split(', ').pop()
 d.period=d.end==='2026-09-30'?'Jul–Sep 2026':'Sep–Nov 2026'
 d.full=d.city+', '+d.state
}
const ranked={},midpoint={}
for(let k of keys){
 ranked[k]=[...cities].sort((a,b)=>(a[k]-b[k])*(k==='income'?-1:1))
 midpoint[k]=(ranked[k][49][k]+ranked[k][50][k])/2
}
const rank=(d,k='ratio')=>ranked[k].indexOf(d)+1
let city=cities.find(d=>d.city==='Seattle')
const ui={city,info,metric:'ratio',format:(v,k=ui.metric)=>k==='ratio'?v.toFixed(1)+'×':cash(v),
 color:(d,k=ui.metric)=>{const i=info[k].breaks.filter(x=>(k==='ratio'?+d.ratio.toFixed(1):d[k])>=x).length;return palette[k==='income'?4-i:i]}}
const {format,color}=ui
const censusURL=d=>'https://data.census.gov/table/ACSDT1Y2025.B06011?g=160XX00US'+d.geoid
const map=createMap(cities,ui,choose)
function choose(d,find=false){
 ui.city=d
 if(find)map.find(d)
 else map.layout()
 details()
}
function legend(){
 const k=ui.metric,desc=info[k],v=desc.breaks.map(x=>k==='ratio'?x:'$'+x/1000+'k'),colors=k==='income'?[...palette].reverse():palette
 const suf=k==='ratio'?'×':''
 const ranges=['&lt;'+v[0]+suf,...v.slice(1).map((x,i)=>v[i]+'–'+String(x).replace('$','')+suf),v[3]+suf+'+']
 $('#legend').innerHTML=`<div class="legend-title">${desc.label}<button aria-label="About these values" class="method">${icon('info')}</button><span>100 largest US cities</span></div>
 <div class="bins ${k}">${ranges.map((r,i)=>`<div><span class="dot" style="--color:${colors[i]}"></span>${r}</div>`).join('')}</div>`
 $('#legend .method').onclick=method
}
function details(){
 const d=ui.city,k=ui.metric,meta=info[k],value=d[k]
 const diff=(value/midpoint[k]-1)*100,change=Math.round(Math.abs(diff))
 const date=key=>key==='income'?'Individual · 2025':key==='price'?d.period:'Home price ÷ income'
 const sourceLine=key=>key==='ratio'?date(key):`<a target="_blank" rel="noopener" title="Open ${key==='price'?'Redfin':'Census'} data for ${d.city}" href="${key==='price'?d.link:censusURL(d)}">${date(key)}</a>`
 const compareText=(change===0?'About equal to':`<b>${change}% ${diff>0?'above':'below'}</b>`)+' the 100-city median of <b>'+format(midpoint[k])+'</b>'
 const chart=ranked[k],hi=Math.max(...chart.map(d=>d[k]))
 const graph=chart.map((x,i)=>`<button class="${x===d?'active':''}" data-i="${i}" tabindex="-1" aria-label="${x.full}, ${format(x[k])}" style="--h:${(x[k]/hi)*95}%;--color:${color(x)}">${x===d?'<i></i>':''}</button>`).join('')
 $('#detail').innerHTML=`
 <div class="scenery">${skyline(d)}
  <div class="place"><h1 aria-live="polite">${d.city}<span>, ${d.state}</span></h1>
   <div class="stepper"><button id="prev" title="Previous city by rank" class="icon-only" aria-label="Previous city by rank">${icon('left')}</button><button id="next" title="Next city by rank" class="icon-only" aria-label="Next city by rank">${icon('right')}</button></div>
  </div>
 </div>
 <div class="readout">
  <div class="lead">
   <div class="metric-name">${meta.label}${k==='ratio'?'':' · '+(k==='price'?d.period:'2025')}</div>
   <div class="big ${k==='ratio'?'':'money'}" style="--color:${color(d)}"><strong>${format(value)}</strong></div>
   <div class="comparison">${compareText}</div>
  </div>
  <div class="other-values">
   ${['income','price','ratio'].filter(key=>key!==k).map(key=>`
    <div class="other"><span class="tile">${icon(info[key].icon)}</span><div>${info[key].short}<small>${sourceLine(key)}</small></div><b>${format(d[key],key)}</b></div>`).join('')}
  </div>
  <div class="distribution">
   <div class="flex">${meta.rank} <span><b>#${rank(d,k)}</b> of 100</span></div>
   <div class="chart" role="group" aria-label="Cities ordered by ${meta.label.toLowerCase()}">${graph}<div class="bubble" hidden></div></div>
   <div class="ends"><span>${meta.ends[0]}</span><span>${meta.ends[1]}</span></div>
  </div>
  <button class="compare">${icon('compare')}Compare cities</button>
 </div>`
 $('#prev').onclick=()=>step(-1)
 $('#next').onclick=()=>step(1)
 const bubble=$('.bubble')
 $('.chart').onpointermove=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const i=+b.dataset.i,c=chart[i]
  bubble.textContent=(i+1)+'. '+c.city+' · '+format(c[k]);bubble.hidden=false
  const half=bubble.offsetWidth/2,w=$('.chart').clientWidth
  bubble.style.left=Math.min(w-half,Math.max(half,b.offsetLeft))+'px'
 }
 $('.chart').onpointerleave=()=>bubble.hidden=true
 $('.chart').onclick=e=>{if(e.target.closest('button'))choose(chart[+e.target.closest('button').dataset.i],true)}
 $('.compare').onclick=compare
}
function step(n){
 const k=ui.metric,idx=ranked[k].indexOf(ui.city)
 choose(ranked[k][(idx+n+100)%100],true)
 $(n>0?'#next':'#prev').focus({preventScroll:true})
}
for(const btn of all('#metrics button'))btn.onclick=()=>{
 ui.metric=btn.dataset.metric
 all('#metrics button').forEach(el=>el.setAttribute('aria-pressed',el===btn))
 legend();details();map.layout()
}
function view(table){
 $('#explore').hidden=table;$('#ranking').hidden=!table
 const first=table?'#show-table':'#show-map',second=table?'#show-map':'#show-table'
 $(first).setAttribute('aria-current','page');$(second).removeAttribute('aria-current')
 if(table){renderRows()}else{map.layout()}
 window.scrollTo(0,0)
}
$('#show-table').onclick=()=>view(true)
$('#show-map').onclick=()=>view(false)

const input=$('#search'),list=$('#suggestions')
let active=-1,matches=[]
const clean=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'')
function filtered(str){
 const term=clean(str)
 return cities.filter(d=>[d.full,d.city+' '+d.stateName,d.state,d.stateName].some(text=>clean(text).includes(term)))
}
function closeSearch(){
 list.hidden=true;input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant')
}
function suggest(){
 const term=clean(input.value)
 matches=filtered(input.value).sort((a,b)=>Number(clean(b.city).startsWith(term))-Number(clean(a.city).startsWith(term)))
 input.setAttribute('aria-expanded','true')
 list.hidden=false;active=0
 $('.erase').hidden=!input.value;$('kbd').hidden=!!input.value
 list.innerHTML=matches.length?matches.map((d,i)=>`<div class="result" role="option" id="option-${i}" data-i="${i}" aria-selected="${i===0}"><span class="dot" style="--color:${color(d)}"></span><div>${d.city}<span>, ${d.state}</span></div><b>${format(d[ui.metric])}</b></div>`).join(''):'<p>No match in the 100 largest US cities.</p>'
 list.scrollTop=0
 if(matches.length)input.setAttribute('aria-activedescendant','option-0')
 else input.removeAttribute('aria-activedescendant')
}
function pick(i){
 if(!matches[i])return
 choose(matches[i],true);input.value='';closeSearch();input.blur()
 $('.erase').hidden=true;$('kbd').hidden=false
}
input.oninput=suggest;input.onfocus=suggest;input.onclick=()=>{if(list.hidden)suggest()}
input.onkeydown=e=>{
 if(e.key==='Escape'){e.preventDefault();closeSearch();input.blur()}
 if(e.key==='Enter'&&!list.hidden){e.preventDefault();pick(active)}
 if(['ArrowDown','ArrowUp'].includes(e.key)&&matches.length){
  e.preventDefault()
  if(list.hidden)suggest()
  $('#option-'+active).setAttribute('aria-selected',false)
  active=(active+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length
  input.setAttribute('aria-activedescendant','option-'+active)
  const o=$('#option-'+active);o.setAttribute('aria-selected',true);o.scrollIntoView({block:'nearest'})
 }
}
list.onclick=e=>{const opt=e.target.closest('.result');if(opt)pick(+opt.dataset.i)}
$('.erase').onclick=()=>{input.value='';input.focus();suggest()}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#toolbar .searchbox'))closeSearch()})
document.addEventListener('focusin',e=>{if(!e.target.closest('#toolbar .searchbox'))closeSearch()})
document.addEventListener('keydown',e=>{
 if(e.key==='/'&&!$('#modal').open&&e.target.tagName!=='INPUT'&&!e.ctrlKey&&!e.metaKey){
  e.preventDefault();($('#explore').hidden?$('#filter'):input).focus()
 }
})
let by='ratio',dir=1
function renderRows(){
 const short={city:'City',population:'Pop.',income:'Income',price:'Price',ratio:'Ratio'}
 const columns=[['city','City'],['population','Population'],['income','Median income'],['price','Median home price'],['ratio','Price-to-income']]
 $('#columns').innerHTML='<th scope="col">'+(by==='city'?'#':'Rank')+'</th>'+columns.map(([k,title])=>`<th class="col-${k}" scope="col" aria-sort="${by===k?(dir>0?'ascending':'descending'):'none'}"><button data-sort="${k}" aria-label="Sort by ${title}"><span class="action-long">${title}</span><span class="action-short">${short[k]}</span>${icon(by===k?(dir===1?'up':'down'):'sort')}</button></th>`).join('')
 const filteredCities=filtered($('#filter').value)
 const sorted=[...cities].sort((a,b)=>dir*(by==='city'?a.city.localeCompare(b.city):a[by]-b[by]))
 $('#rows').innerHTML=sorted.map((d,i)=>filteredCities.includes(d)?`
 <tr data-num="${d.rank}">
  <td>${i+1}</td><td><button class="row-city">${d.city}<span>, ${d.state}</span></button></td><td class="col-population">${int(d.population)}</td>
  <td>${cash(d.income)}</td><td>${cash(d.price)}${d.city==='New Orleans'?'*':''}</td>
  <td><span class="table-ratio" style="--color:${color(d,'ratio')};--len:${(d.ratio/25*100).toFixed(2)}%">${format(d.ratio,'ratio')}</span></td>
 </tr>`:'').join('')||'<tr><td colspan="6" class="no-results">No matching cities.</td></tr>'
}
$('#columns').onclick=e=>{
 const btn=e.target.closest('button');if(!btn)return
 let col=btn.dataset.sort
 dir=by===col?-dir:['income','population'].includes(col)?-1:1;by=col;renderRows()
 $('[data-sort="'+col+'"]').focus({preventScroll:true})
}
$('#filter').oninput=renderRows
$('#rows').onclick=e=>{
 const tr=e.target.closest('tr');if(!tr?.dataset.num)return
 view(false);map.reset();choose(cities[tr.dataset.num-1],true)
}
const dialog=$('#modal'),content=$('#dialog-content')
function showDialog(title,html){
 $('#modal-title').textContent=title;content.innerHTML=html
 dialog.showModal();dialog.scrollTop=0
}
function method(){showDialog('Methodology',$('#about').innerHTML)}
$('#sources').onclick=method;$('#sources').ariaLabel='Methodology'
$('#dismiss').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog){
 const r=dialog.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
}}
let secondCity=cities[0]
function compare(){
 let first=ui.city,second=secondCity===first?cities.find(d=>d!==first):secondCity
 const options=d=>[...cities].sort((a,b)=>a.city.localeCompare(b.city)).map(c=>`<option value="${c.rank}" ${c===d?'selected':''}>${c.full}</option>`).join('')
 showDialog('Compare cities',`<div class="pickers">${[first,second].map((d,i)=>`<div><select aria-label="City ${i+1}">${options(d)}</select>${icon('down')}</div>`).join('')}</div><div id="comparison"></div>`)
 function update(){
  const pickers=all('.pickers select')
  first=cities[pickers[0].value-1]
  second=cities[pickers[1].value-1]
  pickers.forEach((el,i)=>{for(let o of el.options)o.disabled=+o.value===(i?first:second).rank})
  secondCity=second
  const dates=first.period===second.period?first.period:first.full+' · '+first.period+' / '+second.full+' · '+second.period
  const low=first.ratio<=second.ratio?first:second,high=first===low?second:first
  const pct=(1-low.ratio/high.ratio)*100
  const gap=pct<.5?'less than 1%':Math.round(pct)+'%'
  $('#comparison').innerHTML=[...keys,'rank','population'].map(k=>`<div class="compare-row"><span>${info[k]?.label||(k==='rank'?'Affordability rank':'Population')}</span>
   <div>${[first,second].map(d=>`<strong style="color:${k==='ratio'?color(d,'ratio'):'inherit'}">${k==='rank'?'#'+rank(d):k==='population'?int(d.population):format(d[k],k)}</strong>`).join('')}</div></div>`).join('')+`
   <p class="takeaway">The price-to-income ratio in ${low.city} is ${gap} lower than in ${high.city}.</p>
   <p class="credit">Individual income · 2025 ACS<br>Sale prices · ${dates}</p><div class="jump">${[first,second].map(d=>`<button aria-label="View ${d.city} on map" class="outline" data-jump="${d.rank}">${icon('pin')}View on map</button>`).join('')}</div>`
  all('[data-jump]').forEach(el=>el.onclick=()=>{dialog.close();choose(cities[+el.dataset.jump-1],true)})
 }
 all('.pickers select').forEach((el,i)=>{
  el.value=String((i?second:first).rank)
  el.onchange=update
 })
 update()
}
$('#download').ariaLabel='Download data as CSV'
$('#download').onclick=()=>{
 const head=['City','State','Population rank','Population July 2025','Median individual income USD ACS 2025','90% income margin of error USD','Median home sale price USD including condos','Three months ending','Home price / individual income','Ratio rank (lowest first)','Census place','ACS source','Redfin source']
 const data=cities.map(d=>[d.city,d.state,d.rank,d.population,d.income,d.moe,d.price,d.end,d.ratio.toFixed(6),rank(d),d.censusName,censusURL(d),d.link])
 const csv=[head,...data].map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8;'}));a.download='real-us-wages.csv'
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
legend();details();map.layout()

