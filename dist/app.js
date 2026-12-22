import {cities} from './cities.js'
import {icon} from './icons.js'
import {skyline} from './skyline.js'
import {createMap} from './map.js'
import {estimateTaxes,taxSources} from './taxes.js'
import {metrics,measures,project,distribution,ordered,censusURL,exportCSV} from './metrics.js'

const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
all('i[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))
const int=n=>Math.round(n).toLocaleString('en-US'),cash=n=>'$'+int(n)
const sign=n=>n>0?'+':n<0?'−':''
const percent=n=>n==null?'—':sign(+n.toFixed(1))+Math.abs(n).toFixed(1)+'%'
const amount=(v,k)=>v==null?'—':k==='ratio'?v.toFixed(1)+'×':k==='share'?v.toFixed(1)+'%':cash(v)
const laborLabel=d=>['Weak','Below average','Typical','Above average','Strong'][Math.min(4,Math.floor(Math.round(d.laborScore)/20))]
const laborRate=v=>v.toFixed(1)+'%'
const info={
 laborScore:{label:'Labor health',short:'Labor health',breaks:[20,40,60,80]},
 unemployment:{short:'Unemployment'},longTerm:{short:'Long-term · estimated'},underemployment:{short:'Underemployment · estimated'},
 share:{label:'Income / price',short:'Income / price'},
 ratio:{label:'Price-to-income ratio',short:'Price-to-income',breaks:[7,9,11,15],growth:[0,10,20,35],icon:'ratio',ends:['Lower ratio','Higher ratio']},
 income:{label:'Median individual income',short:'Median income',breaks:[36000,41000,46000,55000],growth:[40,50,60,70],icon:'wallet',ends:['Higher income','Lower income']},
 price:{label:'Median home price',short:'Median home price',breaks:[250000,350000,500000,750000],growth:[50,75,100,125],icon:'house',ends:['Lower price','Higher price']}
}
const palette=['#37d59c','#4bcedb','#ffd16a','#ff985a','#ff667b']
const places=cities.map(d=>({
 ...d,full:d.city+', '+d.state,stateName:d.censusName.split(', ').pop(),
 period:d.end==='2026-09-30'?'July–September 2026':'September–November 2026',
 tax:estimateTaxes(d),pre:measures(d,false),post:measures(d,true)
}))
const ui={city:places.find(d=>d.city==='Seattle'),info,metric:'ratio',post:$('#tax-mode [aria-pressed=true]').dataset.tax==='post',time:'latest',rankChart:false,format,color,
 get labor(){return this.metric==='laborScore'},
 get change(){return !this.labor&& this.time==='change'},
 get projected(){return !this.labor&&this.time==='projection'},
 get periodLabel(){return this.projected?'10-year projection':this.change?'10-year change':''}
}
const stats={laborScore:distribution(places,'laborScore')}
function breaks(k){
 if(ui.change)return info[k].growth
 if(ui.projected&&k==='price')return [450000,650000,850000,1200000]
 if(ui.projected&&k==='income')return ui.post?[52000,57000,65000,75000]:[60000,70000,80000,90000]
 return info[k].breaks
}
function format(v,k=ui.metric){
 if(k==='laborScore')return Math.round(v)+'/100'
 if(['unemployment','longTerm','underemployment'].includes(k))return laborRate(v)
 return ui.change?percent(v):amount(v,k)}
function color(d,k=ui.metric){
 if(d[k]==null)return '#91a6bf'
 if(k==='laborScore')return palette[4-info[k].breaks.filter(x=>Math.round(d[k])>=x).length]
 const idx=breaks(k).filter(x=>+d[k].toFixed(1)>=x).length
 return palette[k==='income'?4-idx:idx]
}
function updateMeasures(){
 info.ratio.label=ui.post?'Price / post-tax income':'Price-to-income ratio'
 info.ratio.short=ui.post?'Price / net income':'Price-to-income'
 info.income.label=ui.post?'Estimated post-tax income':'Median individual income'
 info.income.short=ui.post?'Post-tax income':'Median income'
 info.share.short=ui.post?'Net income / price':'Income / price'
 info.income.breaks=ui.post?[31000,36000,41000,48000]:[36000,41000,46000,55000]
 for(const d of places){
  const history=ui.post?d.post:d.pre
  d.values=ui.projected?project(history):history
  const values=ui.change?d.values.change:d.values.current
  for(const k of [...metrics,'share'])d[k]=values[k]
 }
 for(const k of metrics)stats[k]=distribution(places,k)
}
function rank(d,k='ratio'){
 const i=stats[k].ranked.indexOf(d)
 return i===-1?'—':'#'+(i+1)
}
updateMeasures()
const map=createMap(places,ui,choose)
function choose(d,find=false){
 ui.city=d
 if(find)map.find(d)
 else map.layout()
 details()
}
function refresh(){
 updateMeasures()
 all('[data-tax]').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.tax==='post')===ui.post))
 all('[data-time]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.time===(ui.labor?'labor':ui.time)))
 all('[data-metric]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.metric===ui.metric))
 all('[data-tax]').forEach(b=>b.disabled=ui.labor)
 $('#legend .time-mode').hidden=ui.labor
 legend();details();map.layout()
 renderRows()
 if(!list.hidden)suggest()
}
for(const btn of all('[data-tax]'))btn.onclick=()=>{ui.post=btn.dataset.tax==='post';refresh()}
for(const el of all('.time-mode')){
 el.innerHTML='<button data-time="latest" aria-pressed="true">Latest</button><button data-time="change" aria-pressed="false">10-year change</button><button data-time="projection" aria-pressed="false">10-year projection</button>'
 if(el.closest('#ranking'))el.insertAdjacentHTML('beforeend','<button data-time="labor" aria-pressed="false">Labor health</button>')
 el.onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  if(btn.dataset.time==='labor')return setMetric('laborScore')
  ui.time=btn.dataset.time
  ui.rankChart=false
  setMetric(ui.labor?previousMetric:ui.metric)
 }
}
function legend(){
 if(ui.labor){
  $('#legend-name').textContent='Labor health · Higher is better'
  $('#scale').className='bins'
  $('#scale').innerHTML=['0–19','20–39','40–59','60–79','80–100'].map((r,i)=>`<div><span class="dot" style="--color:${palette[4-i]}"></span>${r}</div>`).join('')
  $('#ratio-guide').hidden=false
  $('#ratio-guide').textContent='Relative scores based on city data and statewide estimates'
  return
 }
 const k=ui.metric,desc=info[k],colors=k==='income'?[...palette].reverse():palette
 const v=breaks(k).map(x=>ui.change||k==='ratio'?x:cash(x))
 const suf=ui.change?'%':k==='ratio'?'×':''
 const ranges=['&lt;'+v[0]+suf,...v.slice(1).map((x,i)=>v[i]+'–'+String(x).replace('$','')+suf),v[3]+suf+'+']
 $('#legend-name').textContent=desc.label
 $('#ratio-guide').hidden=k!=='ratio'
 $('#ratio-guide').textContent=ui.change?'Falling ratio = more affordable · Rising ratio = less affordable':'Lower ratio = more affordable relative to income'
 $('#scale').className='bins '+k+(ui.change?' growth':'')
 $('#scale').innerHTML=ranges.map((r,i)=>`<div><span class="dot" style="--color:${colors[i]}"></span>${r}</div>`).join('')
}
const incomePeriod=(d,y=d.incomeYear)=>d.incomePeriod===5?(y-4)+'–'+y:String(y)
const link=(href,text)=>`<a target="_blank" rel="noopener" href="${href}">${text}</a>`
function secondary(d,k){
 const c=d.values.current
 if(k==='ratio')return (ui.post?'Net income':'Income')+' covers '+amount(c.share,'share')+' of price'
 if(ui.projected)return 'Projected for '+(k==='price'?c.priceYear:c.incomeYear)
 if(k==='price')return link(d.link,d.period)
 return link(censusURL(d),'Census · '+incomePeriod(d))
}
function delta(d,k){
 const value=d.values.change[k]
 const good=(k==='income'||k==='share')?value>0:value<0
 const style=value==null||Math.abs(value)<.05?'neutral':good?'better':'worse'
 return `<span class="delta ${style}">${percent(value)}</span>`
}
function affordability(d){
 const n=d.values.change.ratio
 if(Math.abs(n)<.05)return 'About as affordable'
 return n<0?'More affordable':'Less affordable'
}
function outlookStyle(d){
 const n=d.values.change.ratio
 return Math.abs(n)<.05?'neutral':n<0?'better':'worse'
}
function movement(d,k){
 const n=d.values.change[k]
 const name={income:ui.post?'Post-tax income':'Income',price:'Home price',ratio:'Price-to-income ratio'}[k]
 const direction=Math.abs(n)<.05?'nearly unchanged':(n<0?'down ':'up ')+Math.abs(n).toFixed(1)+'%'
 return name+' '+direction+' over the '+(ui.projected?'next':'last')+' 10 years'
}
function trendChart(d,k){
 const {series,past,current}=d.values
 const values=series.map(p=>p[k]).filter(v=>v!=null)
 const min=Math.min(...values),max=Math.max(...values)
 const x=i=>6+i*28.8,y=v=>65-58*(v-min)/(max-min||1)
 let lines='',points=''
 series.forEach((p,i)=>{
  if(p[k]==null)return
  const previous=series[i-1]?.[k]
  if(previous!=null)lines+=`<path d="M${x(i-1)} ${y(previous)}L${x(i)} ${y(p[k])}"/>`
  const year=k==='ratio'?p.priceYear+' price / '+p.incomeYear+' income':k==='income'?p.incomeYear:p.priceYear
  points+=`<circle cx="${x(i)}" cy="${y(p[k])}" r="${i===0||i===10?4.2:2.8}"><title>${year} · ${amount(p[k],k)}</title></circle>`
 })
 const label=p=>k==='income'?p.incomeYear:p.priceYear
 return `<button id="history" aria-label="View annual data for ${d.full}"><svg viewBox="0 0 300 72" preserveAspectRatio="none" aria-hidden="true">
  <path d="M5 8H295M5 36H295M5 64H295" stroke="#30435a" stroke-dasharray="3 4"/>
  <g stroke="currentColor" stroke-width="2.3" stroke-linecap="round" ${ui.projected?'stroke-dasharray="5 4"':''}>${lines}</g><g fill="currentColor">${points}</g>
 </svg><span class="ends"><span>${label(past)} · ${amount(past[k],k)}</span><span>${label(current)} · ${amount(current[k],k)}</span></span></button>`
}
function rankChart(d,k){
 const chart=stats[k].ranked
 const low=Math.min(0,...chart.map(d=>d[k])),high=Math.max(...chart.map(d=>d[k]))
 const graph=chart.map((x,i)=>`<button class="${x===d?'active':''}" data-i="${i}" tabindex="-1" aria-label="${x.full}, ${format(x[k])}" style="--h:${3+92*(x[k]-low)/(high-low||1)}%;--color:${color(x)}">${x===d?'<i></i>':''}</button>`).join('')
 const ends=ui.change?(k==='income'?['More growth','Less growth']:['Lower change','Higher change']):info[k].ends
 return `<div class="chart" role="group" aria-label="Cities ordered by ${info[k].label.toLowerCase()}">${graph}<div class="bubble" hidden></div></div>
 <div class="ends"><span>${ends[0]}</span><span>${ends[1]}</span></div>`
}
function panel(){
 const d=ui.city,k=ui.metric,chart=stats[k].ranked
 $('.distribution').innerHTML=`
  <div class="flex">
   <button id="trend-tab" aria-pressed="${!ui.rankChart}">${ui.projected?'10-year projection':'10-year trend'}</button>
   <button id="rank-tab" aria-pressed="${ui.rankChart}">Rank ${rank(d,k)} of ${chart.length}</button>
  </div>
  ${ui.rankChart?rankChart(d,k):trendChart(d,k)}
  <button class="annual-link">${ui.projected?'View projected figures':'View annual figures'} ${icon('right')}</button>`
 for(const b of all('.distribution .flex button'))b.onclick=()=>{
  ui.rankChart=b.id==='rank-tab';panel();$('#'+b.id).focus({preventScroll:true})
 }
 $('.annual-link').onclick=historyDialog
 if(!ui.rankChart){$('#history').onclick=historyDialog;return}
 const bubble=$('.bubble')
 $('.chart').onpointermove=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const i=+b.dataset.i,c=chart[i]
  bubble.textContent=(i+1)+'. '+c.full+' · '+format(c[k]);bubble.hidden=false
  const half=bubble.offsetWidth/2,w=$('.chart').clientWidth
  bubble.style.left=Math.min(w-half,Math.max(half,b.offsetLeft))+'px'
 }
 $('.chart').onpointerleave=()=>bubble.hidden=true
 $('.chart').onclick=e=>{if(e.target.closest('button'))choose(chart[+e.target.closest('button').dataset.i],true)}
}
function laborReadout(d){
 const line=(key,title,note)=>`<div class="other"><div>${title}<small>${note}</small></div>
  <div class="numbers"><b>${laborRate(d[key])}</b><small>≈ ${int(Math.round(d[key]*d.laborForce/10000)*100)} people</small></div></div>`
 return `<div class="lead">
   <div class="metric-name">Labor health · ${rank(d,'laborScore')} of ${places.length}</div>
   <div class="big money" style="--color:${color(d)}"><strong>${format(d.laborScore)}</strong></div>
   <div class="labor-label" style="color:${color(d)}">${laborLabel(d)} · Higher is better</div>
   <div class="basis">Share of the civilian labor force · ${d.laborPeriod}</div>
  </div>
  <div class="other-values">
   ${line('unemployment','Unemployment','City survey')}
   ${line('longTerm','Long-term unemployment','Estimated · 27 weeks or more')}
   ${line('underemployment','Underemployment','Estimated · Involuntary part-time work')}
  </div>
  <div class="labor-note">Estimates use 2025 statewide shares. Long-term unemployment is included in total unemployment and gets extra weight in the score.</div>
  <button class="assumptions labor-help">How we rate ${d.city} ${icon('right')}</button>`
}
function laborDialog(){
 const d=ui.city
 showDialog('Labor health · '+d.full,`<div class="prose"><p>${d.full} scores <b>${format(d.laborScore,'laborScore')}</b> (${laborLabel(d)}). The ${link('https://data.census.gov/table/ACSDT'+(d.laborPeriod==='2025'?'1Y2025':'5Y2024')+'.B23025?g=160XX00US'+d.geoid,'city survey')} for ${d.laborPeriod} estimates ${int(d.unemployed)} unemployed people in a civilian labor force of ${int(d.laborForce)}.</p>
 <p>In ${d.stateName}, about ${laborRate(d.durationShare*100)} of unemployed people were out of work for 27 weeks or more and ${laborRate(d.partTimeShare*100)} of employed people worked part time involuntarily. We use those shares to estimate both city figures.</p>
 ${$('#about').content.querySelector('.labor-method').innerHTML}</div>`)
}
function details(){
 const d=ui.city,k=ui.metric,meta=info[k],{current}=d.values
 const median=stats[k].median
 const diff=ui.change||d[k]==null||!median?null:Math.round((d[k]/median-1)*100)
 const compareText=!diff?`${stats[k].ranked.length}-city median <b>${format(median)}</b>`:
  `<b>${Math.abs(diff)}% ${diff>0?'above':'below'}</b> the ${stats[k].ranked.length}-city median of <b>${format(median)}</b>`
 const smallValue=key=>ui.change?amount(current[key],key):delta(d,key)
 $('#detail').innerHTML=`
 <div class="scenery">${skyline(d)}
  <div class="place"><h1 aria-live="polite">${d.city}<span>, ${d.state}</span></h1>
   <div class="stepper"><button id="prev" title="Previous city by rank" class="icon-only" aria-label="Previous city by rank">${icon('left')}</button><button id="next" title="Next city by rank" class="icon-only" aria-label="Next city by rank">${icon('right')}</button></div>
  </div>
 </div>
 <div class="readout">
  ${ui.labor?laborReadout(d):`<div class="lead">
   <div class="metric-name">${meta.label}${ui.projected?' · Projected':ui.change?' · 10-year change':''}</div>
   <div class="big ${k!=='ratio'&&!ui.change?'money':''}" style="--color:${color(d)}"><strong>${format(d[k])}</strong>
   ${ui.change?'<span class="latest-value">Latest '+amount(current[k],k)+'</span>':''}</div>
   <button class="change-link">${movement(d,k)} ${icon('right')}</button>
   <div class="outlook ${outlookStyle(d)}">${affordability(d)}${k==='ratio'?' relative to income':' · Ratio '+percent(d.values.change.ratio)}</div>
   <div class="basis">${secondary(d,k)}</div>
   <div class="comparison">${compareText}</div>
   ${d.historyNote&&k!=='income'?'<button class="approx">Approximate price history · Why?</button>':''}
  </div>
  <div class="other-values">
   ${metrics.filter(key=>key!==k).map(key=>`
    <div class="other"><span class="tile">${icon(info[key].icon)}</span><div>${info[key].short}<small>${secondary(d,key)}</small></div>
    <div class="numbers"><b>${format(d[key],key)}</b><small title="${ui.change?'Latest':'10-year change'}">${smallValue(key)}</small></div></div>`).join('')}
   ${ui.projected?`<button class="assumptions">How this projection works ${icon('right')}</button>`:ui.post?`<button class="taxes"><span>Estimated income taxes</span><b>−${cash(d.tax.total)}</b>${icon('right')}</button>`:''}
  </div>
   <button class="labor-link">Labor health <b style="color:${color(d,'laborScore')}">${laborLabel(d)} · ${format(d.laborScore,'laborScore')}</b>${icon('right')}</button>
  <div class="distribution"></div>`}
  <button class="compare">${icon('compare')}Compare cities</button>
 </div>`
 $('#prev').onclick=()=>step(-1)
 $('#next').onclick=()=>step(1)
 $('.compare').onclick=compare
 if(ui.labor){$('.labor-help').onclick=laborDialog;return}
 $('.labor-link').onclick=()=>setMetric('laborScore')
 $('.change-link').onclick=historyDialog
 if($('.approx'))$('.approx').onclick=historyDialog
 if(ui.projected)$('.assumptions').onclick=historyDialog
 else if(ui.post)$('.taxes').onclick=taxDialog
 panel()
}
function step(n){
 const chart=stats[ui.metric].ranked,idx=chart.indexOf(ui.city)
 choose(chart[(idx+n+chart.length)%chart.length],true)
 $(n>0?'#next':'#prev').focus({preventScroll:true})
}
let previousMetric='ratio',previousSort
function setMetric(metric){
 if(!ui.labor&&metric==='laborScore'){
  previousMetric=ui.metric
  previousSort=[by,dir]
  by='laborScore';dir=-1
 }else if(ui.labor&&metric!=='laborScore'){
  [by,dir]=previousSort
 }
 ui.metric=metric
 $('#detail').scrollTop=0
 refresh()
}
for(const btn of all('#metrics button'))btn.onclick=()=>setMetric(btn.dataset.metric)
$('.rankings-link span').textContent='View all '+places.length+' city rankings'
const atRankings=()=>$('#ranking').getBoundingClientRect().top<window.innerHeight/2

const input=$('#search'),list=$('#suggestions')
let active=-1,matches=[]
const clean=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'')
function filtered(str){
 const term=clean(str)
 return places.filter(d=>[d.full,d.city+' '+d.stateName,d.state,d.stateName].some(text=>clean(text).includes(term)))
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
 list.innerHTML=matches.length?matches.map((d,i)=>`<div class="result" role="option" id="option-${i}" data-i="${i}" aria-selected="${i===0}"><span class="dot" style="--color:${color(d)}"></span><div>${d.city}<span>, ${d.state}</span></div><b>${format(d[ui.metric])}</b></div>`).join(''):'<p>No matching cities.</p>'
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
  e.preventDefault();(atRankings()?$('#filter'):input).focus()
 }
})
let by='ratio',dir=1
function renderRows(){
 const short={laborScore:'Score',unemployment:'Jobless',longTerm:'Long-term',underemployment:'Underemployed',city:'City',population:'Population',income:ui.post?'Net':'Income',price:'Price',ratio:'Ratio',share:'Share'}
 const columns=ui.labor?[['city','City'],['laborScore','Labor health'],['unemployment','Unemployment'],['longTerm','Long-term unemployment'],['underemployment','Underemployment']]:[['city','City'],['population','Population'],['income',info.income.short],['price','Home price'],['ratio',info.ratio.short],['share',info.share.short]]
 const basis=ui.post?'estimated post-tax':'pre-tax'
 $('.footnote span').hidden=ui.labor
 $('#ranking').classList.toggle('labor',ui.labor)
 $('#rankings-title').textContent=ui.labor?'Labor health rankings':ui.projected?'Projected city rankings':'City rankings'
 $('#table-summary').textContent=ui.labor?
  'Higher scores are better. Rates are shares of the civilian labor force. Long-term unemployment (27+ weeks) and underemployment (involuntary part-time work) are modeled using 2025 statewide shares.':ui.projected?
  `Projected home prices in 2036 and ${basis} income in 2035 (2034 for three cities) if past growth continues. Population stays at its current value.`:ui.change?
  `Ten-year changes in ${basis} income, home price and the price-to-income ratio. Population is current. A falling ratio indicates improved affordability.`:
  `${places.length} cities across 50 states and DC. Each multiple compares a home price with one person’s ${basis} annual income.`
 $('#columns').innerHTML='<th scope="col">'+(by==='city'?'#':'Rank')+'</th>'+columns.map(([k,title])=>`<th class="col-${k}" scope="col" aria-sort="${by===k?(dir>0?'ascending':'descending'):'none'}"><button data-sort="${k}" aria-label="Sort by ${title}"><span class="action-long">${title}</span><span class="action-short">${short[k]}</span>${icon(by===k?(dir===1?'up':'down'):'sort')}</button></th>`).join('')
 const subset=new Set(filtered($('#filter').value))
 const sorted=ordered(places,by,dir)
 const cell=(d,k)=>ui.change?delta(d,k):format(d[k],k)
 $('#rows').innerHTML=sorted.map((d,i)=>subset.has(d)?`
 <tr data-num="${d.rank}">
  <td>${d[by]==null?'—':i+1}</td><td><button class="row-city">${d.city}<span>, ${d.state}</span></button></td>
  ${ui.labor?`<td><b style="color:${color(d)}">${format(d.laborScore)}</b><small class="ratio-note">${laborLabel(d)}</small></td>
  <td>${laborRate(d.unemployment)}<small class="ratio-note">${d.laborPeriod}</small></td><td>${laborRate(d.longTerm)}</td><td>${laborRate(d.underemployment)}</td>`:`<td class="col-population">${int(d.population)}</td>
  <td>${cell(d,'income')}</td><td>${cell(d,'price')}${ui.time!=='latest'&&d.historyNote?'<sup title="Approximate historical price">*</sup>':''}</td>
  <td>${ui.change?delta(d,'ratio'):`<span class="table-ratio" style="--color:${color(d,'ratio')};--len:${Math.min(100,d.ratio/25*100).toFixed(2)}%">${format(d.ratio,'ratio')}</span>`}${ui.time!=='latest'?`<small class="ratio-note ${outlookStyle(d)}">${affordability(d)}</small>`:''}</td>
  <td class="col-share">${cell(d,'share')}</td>`}
 </tr>`:'').join('')||'<tr><td colspan="7" class="no-results">No matching cities.</td></tr>'
}
$('#columns').onclick=e=>{
 const btn=e.target.closest('button');if(!btn)return
 const col=btn.dataset.sort
 dir=by===col?-dir:['income','population','share','laborScore'].includes(col)?-1:1;by=col;renderRows()
 $('[data-sort="'+col+'"]').focus({preventScroll:true})
}
$('#filter').oninput=renderRows
$('#rows').onclick=e=>{
 const tr=e.target.closest('tr');if(!tr?.dataset.num)return
 map.reset()
 choose(places[tr.dataset.num-1],true)
 $('#detail').scrollTop=0
 $('#explore').focus({preventScroll:true})
 $('#explore').scrollIntoView({block:'start'})
}
const dialog=$('#modal'),content=$('#dialog-content')
function showDialog(title,html){
 $('#modal-title').textContent=title;content.innerHTML=html
 dialog.showModal();dialog.scrollTop=0
}
function method(){if(ui.labor)return laborDialog();showDialog('Methodology',$('#about').innerHTML)}
for(const button of all('#sources,.method'))button.onclick=method
$('#sources').ariaLabel='Methodology'
$('#dismiss').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog){
 const r=dialog.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
}}
function taxDialog(){
 const d=ui.city,t=d.tax,c=d.post.current,refs=taxSources(d)
 const sources=[link(censusURL(d),'Census income'),link('https://www.irs.gov/filing/federal-income-tax-rates-and-brackets','Federal brackets')]
 if(refs.state)sources.push(link(refs.state,d.state+' taxes'))
 if(refs.local)sources.push(link(refs.local,'Local taxes'))
 const rows=[['Median income before tax',d.pre.current.income],['Federal income tax',-t.federal],[d.state==='DC'?'DC income tax':'State income tax',-t.state],['Local taxes and fees',-t.local],['Estimated post-tax income',t.net]]
 showDialog('Estimated income taxes',`<div class="prose"><h2>${d.full}</h2>
  <p>Single filer · No dependents · 2025 tax rules</p>
  <dl class="deductions">${rows.map(([name,v])=>`<div><dt>${name}</dt><dd>${v<0?'−':''}${cash(Math.abs(v))}</dd></div>`).join('')}</dl>
  <p>Estimated taxes total <b>${cash(t.total)}</b>, or ${(t.total/d.pre.current.income*100).toFixed(1)}% of gross income. That leaves <b>${cash(t.net)}</b>, enough to cover <b>${amount(c.share,'share')}</b> of the median home price.</p>
  <p class="credit">We treat the ${incomePeriod(d)} median as wages earned evenly throughout the year by a resident working in the city and taking the standard deduction. Social Security, Medicare, other payroll contributions and most special credits are excluded.</p>
  <p class="credit">${sources.join(' · ')}</p></div>`)
}
function historyDialog(){
 const d=ui.city,{series,past,current,change}=d.values
 const cols=['income','price','ratio']
 const diff=k=>{
  if(past[k]==null)return '—'
  const v=current[k]-past[k]
  return sign(v)+amount(Math.abs(v),k)
 }
 const years=p=>p.priceYear+' / '+p.incomeYear
 const note=d.incomePeriod===1?'The Census Bureau did not publish a standard one-year income estimate for 2020.':'Income uses overlapping five-year estimates. Compare periods at least five years apart.'
 const direction=ui.projected?
  `If past growth continues, homes would become <b>${affordability(d).toLowerCase()}</b> relative to income. ${movement(d,'ratio')}.`:
  change.ratio==null?'':Math.abs(change.ratio)<.05?'The price-to-income ratio was nearly unchanged.':`Homes became <b>${change.ratio>0?'less':'more'} affordable</b> relative to ${ui.post?'post-tax':'pre-tax'} income. The ratio ${change.ratio>0?'rose':'fell'} ${Math.abs(change.ratio).toFixed(1)}%.`
 showDialog(ui.projected?'10-year projection':'10-year trend',`<div class="history">
  <h2>${d.full}</h2><p class="takeaway">${direction}</p>
  ${ui.projected?`<p class="credit">We extend this city’s compound annual growth over the last decade. Home prices grow by ${percent((d.values.rates.price-1)*100)} per year and ${ui.post?'post-tax':'pre-tax'} income by ${percent((d.values.rates.income-1)*100)}. We then divide each projected price by projected income. This scenario assumes steady growth and includes inflation.</p>`:''}
  <table aria-label="Changes over ten years"><thead><tr><th>Change</th><th>${ui.post?'Post-tax':'Income'}</th><th>Home price</th><th>Ratio</th></tr></thead>
  <tbody><tr><td>Total</td>${cols.map(k=>`<td>${diff(k)}</td>`).join('')}</tr>
  <tr><td>Percent</td>${cols.map(k=>`<td>${delta(d,k)}</td>`).join('')}</tr></tbody></table>
  <p class="credit">Years show sale year / income year. Figures include inflation. ${d.historyNote||''}${ui.post?(ui.projected?' We extend estimated post-tax income growth directly. Future tax rules may differ.':' We use 2025 tax rules throughout.'):''}</p>
  <table aria-label="${ui.projected?'Annual projection':'Annual history'}"><thead><tr><th>Years</th><th>${ui.post?'Post-tax':'Income'}</th><th>Home price</th><th>Ratio</th></tr></thead>
  <tbody>${series.map(p=>`<tr><td>${years(p)}</td>${cols.map(k=>`<td>${amount(p[k],k)}</td>`).join('')}</tr>`).join('')}</tbody></table>
  <p class="credit">${ui.projected?'The first row shows the latest figures. All later rows are projections.':note+' Dashes indicate unavailable observations.'}</p>
  <p class="credit">${link(censusURL(d),'Census income')} · ${link(d.link,'Redfin prices')} · ${link(d.historySource,'Price history')}</p></div>`)
}
let secondCity=places[0]
function compare(){
 let first=ui.city,second=secondCity===first?places.find(d=>d!==first):secondCity
 const options=d=>ordered(places,'city',1).map(c=>`<option value="${c.rank}" ${c===d?'selected':''}>${c.full}</option>`).join('')
 showDialog(ui.projected?'Compare projections':'Compare cities',`<div class="pickers">${[first,second].map((d,i)=>`<div><select aria-label="City ${i+1}">${options(d)}</select>${icon('down')}</div>`).join('')}</div><div id="comparison"></div>`)
 function update(){
  const pickers=all('.pickers select')
  first=places[pickers[0].value-1];second=places[pickers[1].value-1]
  pickers.forEach((el,i)=>{for(let o of el.options)o.disabled=+o.value===(i?first:second).rank})
  secondCity=second
  const pair=[first,second]
  const [low,high]=[...pair].sort((a,b)=>a.values.current.ratio-b.values.current.ratio)
  const pct=(1-low.values.current.ratio/high.values.current.ratio)*100
  const gap=pct<.5?'less than 1%':Math.round(pct)+'%'
  const row=(label,render)=>`<div class="compare-row"><span>${label}</span><div>${pair.map(d=>`<strong>${render(d)}</strong>`).join('')}</div></div>`
  const dates=pair.map(d=>d.full+' · Income '+(ui.projected?d.values.current.incomeYear:incomePeriod(d))+' · Sales '+(ui.projected?d.values.current.priceYear:d.period)).join('<br>')
  $('#comparison').innerHTML=['ratio','income','price'].map(k=>row(info[k].label+(ui.projected?' · Next 10 years':' · Last 10 years'),d=>`${amount(d.values.current[k],k)} <small>${delta(d,k)}</small>`)).join('')+
   row((ui.post?'Post-tax income':'Income')+' as a share of price',d=>amount(d.values.current.share,'share'))+
   (ui.post&&!ui.projected?row('Estimated income taxes',d=>cash(d.tax.total)):'')+
   row(ui.change?'10-year ratio change rank':'Affordability rank',d=>rank(d))+row('Population',d=>int(d.population))+
   row('Labor health · Latest',d=>format(d.laborScore,'laborScore'))+
   row('Unemployment',d=>laborRate(d.unemployment)+' <small>'+d.laborPeriod+'</small>')+
   row('Estimated long-term unemployment',d=>laborRate(d.longTerm))+
   row('Estimated underemployment',d=>laborRate(d.underemployment))+
   '<p class="credit">Labor rates use the civilian labor force. Estimates use 2025 statewide shares for unemployment of 27 weeks or longer and involuntary part-time work.</p>'+`
   <p class="takeaway">The price-to-income ratio is ${gap} lower in ${low.full} than in ${high.full}.</p>
   <p class="credit">${dates}${ui.projected?'<br>Assumes each city’s historical growth continues.':ui.post?'<br>2025 income tax rules applied to all years.':''}</p><div class="jump">${pair.map(d=>`<button aria-label="View ${d.full} on map" class="outline" data-jump="${d.rank}">${icon('pin')}View on map</button>`).join('')}</div>`
  all('[data-jump]').forEach(el=>el.onclick=()=>{dialog.close();choose(places[+el.dataset.jump-1],true)})
 }
 all('.pickers select').forEach((el,i)=>{
  el.value=String((i?second:first).rank);el.onchange=update
 })
 update()
}
$('#download').ariaLabel='Download data as CSV'
$('#download').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([exportCSV(cities)],{type:'text/csv;charset=utf-8;'}));a.download='real-us-wages.csv'
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
legend();details();map.layout();renderRows()
