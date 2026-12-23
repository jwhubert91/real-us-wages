import {conclusions,cityOutlook,benchmark,quadrantPlot} from './conclusions.js'
import {cities} from './cities.js'
import {icon} from './icons.js'
import {skyline} from './skyline.js'
import {createMap} from './map.js'
import {estimateTaxes,taxSources} from './taxes.js'
import {changeColor,changeScale,changePct,metrics,measures,distribution,ordered,censusURL,exportCSV} from './metrics.js'

const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
all('i[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))
const int=n=>Math.round(n).toLocaleString('en-US'),cash=n=>'$'+int(n)
const sign=n=>n>0?'+':n<0?'−':''
const percent=n=>n==null?'—':sign(+n.toFixed(1))+Math.abs(n).toFixed(1)+'%'
const amount=(v,k)=>v==null?'—':k==='ratio'?v.toFixed(1)+'×':k==='share'?v.toFixed(1)+'%':cash(v)
const laborLabel=d=>['Weak','Below average','Typical','Above average','Strong'][Math.min(4,Math.floor(Math.round(d.laborScore)/20))]
const laborRate=v=>v.toFixed(1)+'%'
const workLabel='Worked 35+ hours a week for 50+ weeks'
// Standardized share of the labor health rank that each measure carries, in percent.
const laborWeights={steadyShare:50,unemployment:50}
const workDefinition='workers aged 25–54 who usually worked at least 35 hours a week for 50 to 52 weeks in the past 12 months'
const info={
 workerNet:{short:'Post-tax full-time pay'},
 workerRatio:{short:'Price / full-time pay'},
 workerAffordability:{short:'Full-time affordability'},
 overall:{label:'Overall rank',short:'Overall rank'},
 affordabilityScore:{short:'Affordability rank'},
 steadyShare:{short:'Full-time share of workers · Ages 25–54'},
 anyWork:{short:'Worked in past 12 months · Ages 25–54'},
 fullTime:{short:workLabel+' · All ages 25–54'},
 laborScore:{label:'Labor health rank',short:'Labor health rank'},
 prime:{short:'Employed · Ages 25–54'},broad:{short:'Broad unemployment · estimated'},discouragedPer100:{short:'Discouraged per 100 · estimated'},
 unemployment:{short:'Unemployment'},longTerm:{short:'Long-term · estimated'},underemployment:{short:'Underemployment · estimated'},
 share:{label:'Income / price',short:'Income / price'},
 ratio:{label:'Price-to-income ratio',short:'Price-to-income',breaks:[7,9,11,15,20],icon:'ratio',ends:['Lower ratio','Higher ratio']},
 income:{label:'Median individual income',short:'Median income',breaks:[36000,41000,46000,55000],icon:'wallet',ends:['Higher income','Lower income']},
 price:{label:'Median home price',short:'Median home price',breaks:[250000,350000,500000,750000,1000000],icon:'house',ends:['Lower price','Higher price']}
}
const palette=['#37d59c','#4bcedb','#ffd16a','#ff985a','#ff667b']
// A sixth, deeper red marks the extremes: a price-to-income ratio of 20× or more, a median home price of
// $1 million or more, and the ten lowest labor health ranks. Dots and bars use it. It is too dark to read
// as text on these backgrounds, so text in that band keeps the last palette red.
const crimson='#dc143c',marks=[...palette,crimson],inks=[...palette,palette[4]],laborTail=10
const places=cities.map(d=>({
 ...d,full:d.city+', '+d.state,stateName:d.censusName.split(', ').pop(),
 period:d.end==='2026-09-30'?'July–September 2026':'September–November 2026',
 tax:estimateTaxes(d),pre:measures(d,false),post:measures(d,true)
}))
const ui={city:places.find(d=>d.city==='Seattle'),info,metric:'ratio',post:$('#tax-mode [aria-pressed=true]').dataset.tax==='post',time:'latest',rankChart:false,format,color,mark,rank,rankNumber,isScore,
 get overall(){return this.metric==='overall'},
 get snapshot(){return this.overall||this.labor},
 get labor(){return this.metric==='laborScore'},
 get change(){return !this.snapshot&&this.time==='change'},
 get periodLabel(){return this.change?'10-year change':''}
}
const usualPeriod=(()=>{
 const counts={}
 for(const d of places)counts[d.laborPeriod]=(counts[d.laborPeriod]||0)+1
 return Object.keys(counts).sort((a,b)=>counts[b]-counts[a])[0]
})()
const scoreKeys=['overall','laborScore','workerAffordability','affordabilityScore']
function isScore(k){return scoreKeys.includes(k)}
const stats=Object.fromEntries(scoreKeys.map(k=>[k,distribution(places,k)]))
// Convert the existing rounded percentile bands into rank ranges, best first.
const rankEnds=[80,60,40,20,0].map(min=>places.filter((_,i)=>Math.round(100*(1-i/(places.length-1)))>=min).length)
const rankBand=n=>rankEnds.findIndex(end=>n<=end)
const rankColor=n=>palette[rankBand(n)]
// The labor health legend splits the last band so the ten lowest ranks stand apart.
const laborEnds=[...rankEnds.slice(0,-1),places.length-laborTail,places.length]
function format(v,k=ui.metric){
 if(k==='workerRatio')return v.toFixed(2)+'×'
 if(isScore(k))return 'Score '+Math.round(v)+'/100'
 if(k==='steadyShare'||k==='fullTime'||k==='anyWork')return laborRate(100*v)
 if(k==='discouragedPer100')return v.toFixed(1)
 if(['broad','prime','unemployment','longTerm','underemployment'].includes(k))return laborRate(v)
 return ui.change?percent(v):amount(v,k)}
// Band 0 is the best and 4 the worst. Band 5 is the extreme band, which only some views have.
function band(d,k){
 if(isScore(k)){
  const n=stats[k].rankOf(d)
  return k==='laborScore'&&n>places.length-laborTail?5:rankBand(n)
 }
 const idx=info[k].breaks.filter(x=>+d[k].toFixed(1)>=x).length
 return k==='income'?4-idx:idx
}
function tone(d,k,tones){
 if(d[k]==null)return '#91a6bf'
 if(ui.change&&!isScore(k))return changeColor(k,d[k])
 return tones[band(d,k)]
}
// color() is safe for text. mark() is for dots and bars, where the extreme band shows as crimson.
function color(d,k=ui.metric){return tone(d,k,inks)}
function mark(d,k=ui.metric){return tone(d,k,marks)}
function updateMeasures(){
 info.ratio.label=ui.post?'Price / post-tax income':'Price-to-income ratio'
 info.ratio.short=ui.post?'Price / post-tax income':'Price-to-income'
 info.income.label=ui.post?'Estimated post-tax income':'Median individual income'
 info.income.short=ui.post?'Post-tax income':'Median income'
 info.share.short=ui.post?'Post-tax income / price':'Income / price'
 info.income.breaks=ui.post?[31000,36000,41000,48000]:[36000,41000,46000,55000]
 for(const d of places){
  d.values=ui.post?d.post:d.pre
  const values=ui.change?d.values.change:d.values.current
  for(const k of [...metrics,'share'])d[k]=values[k]
 }
 for(const k of [...metrics,'share'])stats[k]=distribution(places,k)
}
function rankNumber(d,k='ratio'){
 const n=stats[k].rankOf(d)
 return n==null?'—':'#'+n
}
function rank(d,k){
 const number=rankNumber(d,k)
 return number==='—'?number:'Rank '+number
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
 all('[data-time]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.time===(ui.overall?'overall':ui.labor?'labor':ui.time)))
 all('[data-metric]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.metric===ui.metric))
 all('[data-tax]').forEach(b=>b.disabled=ui.snapshot)
 $('#tax-mode').title=ui.overall?'Overall uses estimated post-tax earnings for full-time workers':ui.labor?'Labor health does not depend on income or taxes':''
 $('#legend .time-mode').hidden=ui.snapshot
 $('#conclusions .time-mode').hidden=ui.snapshot
 renderConclusions()
 legend();details();map.layout()
 renderRows()
 if(!list.hidden)suggest()
}
// The city panel above Conclusions can change height on narrow screens.
// Keep the section being read in place while all three views update.
function keepPosition(section,update){
 if(!section||section.id==='explore')return update()
 const top=section.getBoundingClientRect().top
 update()
 const shift=section.getBoundingClientRect().top-top
 if(shift)window.scrollBy({top:shift,behavior:'instant'})
}
for(const btn of all('[data-tax]'))btn.onclick=()=>keepPosition(sectionLinks.find(({link})=>link.hasAttribute('aria-current'))?.section,()=>{
 ui.post=btn.dataset.tax==='post'
 refresh()
})
for(const el of all('.time-mode')){
 const button=(time,label)=>`<button data-time="${time}" aria-pressed="false">${label}</button>`
 el.innerHTML=el.closest('#ranking')
  ?button('overall','Overall')+button('labor','Labor health')+button('latest','Income &amp; prices')+button('change','10-year change')
  :button('latest','Latest')+button('change','10-year change')
 el.onclick=e=>keepPosition(el.closest('section'),()=>{
  const btn=e.target.closest('button')
  if(!btn)return
  if(btn.dataset.time==='overall')return setMetric('overall')
  if(btn.dataset.time==='labor')return setMetric('laborScore')
  ui.time=btn.dataset.time
  ui.rankChart=false
  setMetric(ui.snapshot?previousMetric:ui.metric)
 })
}
function legend(){
 if(ui.snapshot){
  $('#legend-name').textContent=info[ui.metric].label+' · #1 is best'
  $('#scale').className='bins ranks'
  const ends=ui.labor?laborEnds:rankEnds
  $('#scale').innerHTML=ends.map((end,i)=>`<div><span class="dot" style="--color:${marks[i]}"></span>${i?ends[i-1]+1:1}–${end}</div>`).join('')
  $('#ratio-guide').hidden=false
  $('#ratio-guide').textContent=ui.overall?'Full-time affordability, discounted where labor health is below typical':'Based on unemployment and steady full-time work among active workers'
  return
 }
 const k=ui.metric,desc=info[k]
 let colors,ranges
 $('#legend-name').textContent=desc.label
 $('#ratio-guide').hidden=!ui.change&&k!=='ratio'
 if(ui.change){
  const [a,b,c]=changeScale.thresholds[k]
  const up=k==='income',bad=up?'↓':'↑'
  colors=[changeScale.better,changeScale.neutral,...changeScale.worse]
  ranges=[up?'Income up':k==='price'?'Price down':'Ratio down','0%',bad+'&lt;'+a+'%',bad+a+'–'+b+'%',bad+b+'–'+c+'%',bad+c+'%+']
  $('#ratio-guide').textContent=up?'Rising income helps buyers · Deeper red = bigger drop':k==='ratio'?'Falling ratio = more affordable · Rising ratio = less affordable':'Falling prices help buyers · Deeper red = bigger rise'
 }else{
  colors=k==='income'?[...palette].reverse():marks
  const v=desc.breaks.map(x=>k==='ratio'?x:cash(x))
  const suf=k==='ratio'?'×':''
  ranges=['&lt;'+v[0]+suf,...v.slice(1).map((x,i)=>v[i]+'–'+String(x).replace('$','')+suf),v.at(-1)+suf+'+']
  $('#ratio-guide').textContent='Lower ratio = more affordable relative to income'
 }
 $('#scale').className='bins '+k+(ui.change?' growth':'')
 $('#scale').innerHTML=ranges.map((r,i)=>`<div><span class="dot" style="--color:${colors[i]}"></span>${r}</div>`).join('')
}
// The legend's height differs by view. On wide screens the map is fitted above
// the tallest legend any view can show, so switching views never rescales it.
const legendRoom={key:'',height:0}
ui.legendRoom=()=>{
 const key=[$('#map-root').clientWidth,innerHeight,document.fonts.status].join()
 if(legendRoom.key!==key){
  const {metric,time}=ui,toggle=$('#legend .time-mode')
  let height=0
  for(const m of ['overall','laborScore','ratio','income','price'])for(const t of ['latest','change']){
   ui.metric=m;ui.time=t;toggle.hidden=ui.snapshot;legend()
   height=Math.max(height,$('#legend').offsetHeight)
  }
  ui.metric=metric;ui.time=time;toggle.hidden=ui.snapshot;legend()
  legendRoom.key=key;legendRoom.height=height
 }
 return legendRoom.height
}
const incomePeriod=(d,y=d.incomeYear)=>d.incomePeriod===5?(y-4)+'–'+y:String(y)
const link=(href,text)=>`<a target="_blank" rel="noopener" href="${href}">${text}</a>`
function secondary(d,k,full){
 const c=d.values.current
 if(k==='ratio')return full?'A year of '+(ui.post?'post-tax ':'')+'income covers '+amount(c.share,'share')+' of price':
  (ui.post?'Post-tax income':'Income')+' covers '+amount(c.share,'share')+' of price'
 if(k==='price')return link(d.link,d.period)
 return link(censusURL(d),'Census · '+incomePeriod(d))
}
function changeText(k,value,label=percent(value)){
 return `<span class="delta" style="color:${changeColor(k,value)}">${label}</span>`
}
function delta(d,k){
 return changeText(k,d.values.change[k])
}
function affordability(d){
 const n=d.values.change.ratio
 if(Math.abs(n)<.05)return 'About as affordable'
 return n<0?'More affordable':'Less affordable'
}
// The ratio view states the direction in plain words before the number.
function ratioTrend(d){
 const n=d.values.change.ratio
 if(Math.abs(n)<.05)return 'About as affordable as 10 years ago'
 return (n<0?'More':'Less')+' affordable than 10 years ago · Ratio '+percent(n)
}
function movement(d,k){
 const n=d.values.change[k]
 const name={income:ui.post?'Post-tax income':'Income',price:'Home price',ratio:'Price-to-income ratio'}[k]
 const direction=Math.abs(n)<.05?'nearly unchanged':(n<0?'down ':'up ')+Math.abs(n).toFixed(1)+'%'
 return name+' '+direction+' over the last 10 years'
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
  const segment=changeColor(k,changePct(previous,p[k]))
  if(previous!=null)lines+=`<path stroke="${segment}" d="M${x(i-1)} ${y(previous)}L${x(i)} ${y(p[k])}"/>`
  const year=k==='ratio'?p.priceYear+' price / '+p.incomeYear+' income':k==='income'?p.incomeYear:p.priceYear
  points+=`<circle fill="${segment}" cx="${x(i)}" cy="${y(p[k])}" r="${i===0||i===10?4.2:2.8}"><title>${year} · ${amount(p[k],k)}</title></circle>`
 })
 const label=p=>k==='income'?p.incomeYear:p.priceYear
 return `<button id="history" aria-label="View annual data for ${d.full}"><svg viewBox="0 0 300 72" preserveAspectRatio="none" aria-hidden="true">
  <path d="M5 8H295M5 36H295M5 64H295" stroke="#30435a" stroke-dasharray="3 4"/>
  <g stroke="currentColor" stroke-width="2.3" stroke-linecap="round">${lines}</g><g fill="currentColor">${points}</g>
 </svg><span class="ends"><span>${label(past)} · ${amount(past[k],k)}</span><span>${label(current)} · ${amount(current[k],k)}</span></span></button>`
}
function rankChart(d,k){
 const chart=stats[k].ranked
 const low=Math.min(0,...chart.map(d=>d[k])),high=Math.max(...chart.map(d=>d[k]))
 const graph=chart.map((x,i)=>`<button class="${x===d?'active':''}" data-i="${i}" tabindex="-1" aria-label="${x.full}, ${rank(x,k)}, ${format(x[k])}" style="--h:${3+92*(x[k]-low)/(high-low||1)}%;--color:${mark(x)}">${x===d?'<i></i>':''}</button>`).join('')
 const ends=ui.change?(k==='income'?['More growth','Less growth']:['Lower change','Higher change']):info[k].ends
 return `<div class="chart" role="group" aria-label="Cities ordered by ${info[k].label.toLowerCase()}">${graph}<div class="bubble" hidden></div></div>
 <div class="ends"><span>${ends[0]}</span><span>${ends[1]}</span></div>`
}
function panel(){
 const d=ui.city,k=ui.metric,chart=stats[k].ranked
 $('.distribution').innerHTML=`
  <div class="flex">
   <button id="trend-tab" aria-pressed="${!ui.rankChart}">10-year trend</button>
   <button id="rank-tab" aria-pressed="${ui.rankChart}">${rank(d,k)} of ${chart.length}</button>
  </div>
  ${ui.rankChart?rankChart(d,k):trendChart(d,k)}
  <button class="annual-link">View annual figures ${icon('right')}</button>`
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
  bubble.textContent=rank(c,k)+' · '+c.full+' · '+format(c[k]);bubble.style.color=ui.change?color(c):'';bubble.hidden=false
  const half=bubble.offsetWidth/2,w=$('.chart').clientWidth
  bubble.style.left=Math.min(w-half,Math.max(half,b.offsetLeft))+'px'
 }
 $('.chart').onpointerleave=()=>bubble.hidden=true
 $('.chart').onclick=e=>{if(e.target.closest('button'))choose(chart[+e.target.closest('button').dataset.i],true)}
}
function rankHeading(d){
 const k=ui.metric
 return `<div class="metric-name">${info[k].label}</div>
  <div class="big rank-heading" style="--color:${color(d)}">
   <strong>${rankNumber(d,k)}</strong><span>of ${places.length}</span>
  </div>`
}
function laborReadout(d){
 const estimate=(key,title,note,base=d.laborForce)=>`<div class="other"><div>${title}<small>${note}</small></div>
  <div class="numbers"><b>${format(d[key],key)}</b><small>≈ ${int(Math.round(d[key]*base/10000)*100)} people</small></div></div>`
 const factor=(key,title,weight,group,period)=>`<div class="other"><div>${title}<small>${group} · ${period}</small></div>
  <div class="numbers"><b>${format(d[key],key)}</b><small>${weight}% weight</small></div></div>`
 const context=(key,title,group,period)=>`<div class="other"><div>${title}<small>${group} · ${period}</small></div>
  <div class="numbers"><b>${format(d[key],key)}</b></div></div>`
 return `<div class="lead">
   ${rankHeading(d)}
   <div class="basis"><b style="color:${color(d)}">${laborLabel(d)}</b> · Based on unemployment and worker steadiness</div>
  </div>
  <div class="other-values">
   ${factor('steadyShare','Full-time all year among workers',laborWeights.steadyShare,'Workers aged 25–54',d.laborPeriod)}
   ${factor('unemployment','Unemployment',laborWeights.unemployment,'Civilian labor force, ages 16+',d.laborPeriod)}
  </div>
  <details class="supplement">
   <summary>Population context &amp; state estimates</summary>
   <p class="labor-note">These figures do not affect the labor health rank. Population-wide rates include stay-at-home caregivers, students and military families; state-based rates apply 2025 statewide shares to city counts.</p>
   <div class="other-values">
    ${context('fullTime',workLabel,'All residents aged 25–54',d.laborPeriod)}
    ${context('prime','Employed at the time of the survey','Civilians aged 25–54',d.primePeriod)}
    ${estimate('broad','Broad unemployment','Estimated · The BLS “U-6” rate',d.laborForce*(1+d.marginalPer100/100))}
    ${estimate('discouragedPer100','Discouraged workers','Estimated per 100 in the labor force')}
    ${estimate('longTerm','Long-term unemployment','Estimated · Out of work 27+ weeks')}
    ${estimate('underemployment','Underemployment','Estimated · Part time, wants full time')}
   </div>
  </details>
  <button class="assumptions labor-help">How we rate ${d.city} ${icon('right')}</button>`
}
function laborDialog(){
 const d=ui.city
 showDialog('Labor health · '+d.full,`<div class="prose"><p><b>Labor health rank ${rankNumber(d,'laborScore')} of ${places.length}</b> · ${laborLabel(d)}</p>
 <p>Among ${int(d.workedPastYear)} residents aged 25–54 who worked in the past year, ${int(d.fullTimeWorkers)} (${format(d.steadyShare,'steadyShare')}) usually worked 35+ hours per week for 50+ weeks (${link(workSource(d),'Census '+d.laborPeriod)}).</p>
 <p>The ${link('https://data.census.gov/table/ACSDT'+(d.laborPeriod==='2025'?'1Y2025':'5Y2024')+'.B23025?g=160XX00US'+d.geoid,'city survey')} for ${d.laborPeriod} estimates ${int(d.unemployed)} unemployed people (${laborRate(d.unemployment)}) in a civilian labor force of ${int(d.laborForce)}.</p>
 <p>For broader population context (not scored): ${format(d.fullTime,'fullTime')} of all ${int(d.workPopulation)} residents aged 25–54 worked full time all year, and ${int(d.primeEmployed)} of ${int(d.primePopulation)} civilians aged 25–54 (${laborRate(d.prime)}) were employed at survey time (${link('https://data.census.gov/table/ACSDT'+(d.primePeriod==='2025'?'1Y2025':'5Y2024')+'.'+d.primeTable+'?g=160XX00US'+d.geoid,'Census '+d.primePeriod)}).</p>
 ${$('#about').content.querySelector('.labor-method').innerHTML}
 <h3>How statewide shares apply to ${d.city}</h3>
 <p>We estimate that about ${int(Math.round(d.marginalPer100*d.laborForce/10000)*100)} residents of working age want a job and looked for one in the past year, but not in the last four weeks. About ${int(Math.round(d.discouragedPer100*d.laborForce/10000)*100)} of them are discouraged workers, who stopped looking because they saw poor prospects.</p>
 <p>In ${d.stateName}, about ${laborRate(d.durationShare*100)} of unemployed people were out of work for 27 weeks or more and ${laborRate(d.partTimeShare*100)} of employed people worked part time involuntarily. We use those shares to estimate both city figures.</p>
 </div>`)
}
const workSource=d=>'https://data.census.gov/table/ACSDT'+(d.laborPeriod==='2025'?'1Y2025':'5Y2024')+'.B23027?g=160XX00US'+d.geoid
function overallReadout(d){
 const n=places.length,labMid=((n-1)*d.laborScore+50)/n
 const penalty=labMid<50?Math.round((1-Math.sqrt(labMid/50))*100):0
 const laborNote=penalty?`${laborLabel(d)} · −${penalty}% labor discount`:`${laborLabel(d)} · No labor discount`
 const component=(key,label,note)=>`<button class="score-part ${key==='laborScore'?'labor-link':'affordability-link'}" data-part="${key}">
  <span>${label}<small>${note}</small></span>
  <span class="component-rank"><b style="color:${color(d,key)}">${rank(d,key)}</b><small>${format(d[key],key)}</small></span>${icon('right')}</button>`
 return `<div class="lead">
  ${rankHeading(d)}
  <div class="basis"><b>Score ${Math.round(d.overall)}/100</b> · Full-time affordability with weak-labor penalty</div>
 </div>
 <div class="other-values">
  ${component('workerAffordability','Full-time affordability',format(d.workerRatio,'workerRatio')+' full-time pay')}
  ${component('laborScore','Labor health',laborNote)}
 </div>
 <div class="other-values">
  <div class="other"><div>Median home price<small>${link(d.link,d.period)}</small></div><b class="numbers">${cash(d.price)}</b></div>
  <div class="other"><div>Post-tax full-time pay<small>35+ hours a week for 50+ weeks · ${d.laborPeriod}</small></div><b class="numbers">${cash(d.workerNet)}</b></div>
  <div class="other"><div>Unemployment · Worker steadiness<small>${d.laborPeriod} labor force &amp; 25–54 workers</small></div><b class="numbers">${laborRate(d.unemployment)} · ${format(d.steadyShare,'steadyShare')}</b></div>
 </div>
 <button class="assumptions overall-help">How we calculate overall rank ${icon('right')}</button>`
}
function overallDialog(){
 const d=ui.city,n=places.length
 const mid=score=>((n-1)*score+50)/n
 const labMid=mid(d.laborScore),affMid=mid(d.workerAffordability)
 const factor=Math.sqrt(Math.min(1,labMid/50))
 const formula=labMid>=50
  ?`Labor health (${labMid.toFixed(1)}) is at or above the 116-city median (50), so no downside discount applies:<br>Overall score ≈ ${d.overall.toFixed(1)} / 100`
  :`Labor health (${labMid.toFixed(1)}) is below the 116-city median (50), applying a smooth downside factor √(${labMid.toFixed(1)} ÷ 50) ≈ ${factor.toFixed(2)}:<br>${affMid.toFixed(1)} × ${factor.toFixed(2)} ≈ ${d.overall.toFixed(1)} / 100`
 showDialog('Overall rank · '+d.full,`<div class="prose">
  <p><b>Overall rank ${rankNumber(d,'overall')} of ${n}</b> · Score ${Math.round(d.overall)}/100</p>
  <p><b>Full-time affordability:</b> Rank ${rankNumber(d,'workerAffordability')} of ${n} (score ${d.workerAffordability.toFixed(1)}/100, mid-percentile ${affMid.toFixed(1)}). The ${d.laborPeriod} survey puts median full-time, year-round earnings at ${cash(d.workerGross)} (±${cash(d.workerMargin)}); estimated income taxes of ${cash(d.workerGross-d.workerNet)} leave ${cash(d.workerNet)}. At ${cash(d.price)}, a median home costs ${d.workerRatio.toFixed(2)}× that pay.</p>
  <p><b>Labor health:</b> Rank ${rankNumber(d,'laborScore')} of ${n} (score ${d.laborScore.toFixed(1)}/100, mid-percentile ${labMid.toFixed(1)}). In ${d.laborPeriod}, unemployment was ${laborRate(d.unemployment)} and ${format(d.steadyShare,'steadyShare')} of workers aged 25–54 worked full time all year.</p>
  <p><b>Overall score</b><br>${formula}</p>
  ${$('#about').content.querySelector('.overall-method').innerHTML}
  <p>${link('https://data.census.gov/table/ACSDT'+(d.laborPeriod==='2025'?'1Y2025':'5Y2024')+'.B24022?g=160XX00US'+d.geoid,'Worker earnings · '+d.laborPeriod)} · ${link(workSource(d),'Work history · '+d.laborPeriod)} · ${link(d.link,'Home sales · '+d.period)}</p></div>`)
}
function details(){
 const d=ui.city,k=ui.metric,meta=info[k],{current}=d.values
 const outlook=cityOutlook(ui,stats)
 renderCityConclusions(outlook)
 const median=stats[k].median
 const diff=ui.change||d[k]==null||!median?null:Math.round((d[k]/median-1)*100)
 const compareText=!diff?`${stats[k].ranked.length}-city median <b>${format(median)}</b>`:
  `<b>${Math.abs(diff)}% ${diff>0?'above':'below'}</b> the ${stats[k].ranked.length}-city median of <b>${format(median)}</b>`
 const smallValue=key=>ui.change?amount(current[key],key):delta(d,key)
 const ratioColor=changeColor('ratio',d.values.change.ratio)
 const verdict=text=>`<div class="outlook" style="color:${ratioColor}">${text}</div>`
 const historyLink=(text,tone)=>`<button class="change-link" style="color:${tone}">${text} ${icon('right')}</button>`
 // The headline already shows the change in the 10-year view, so only the verdict follows it.
 const trend=ui.snapshot?'':ui.change?verdict(affordability(d)+(k==='ratio'?' relative to income':' · Ratio '+percent(d.values.change.ratio))):
  k==='ratio'?historyLink(ratioTrend(d),ratioColor):
  historyLink(movement(d,k),changeColor(k,d.values.change[k]))+verdict(affordability(d)+' · Ratio '+percent(d.values.change.ratio))
 $('#detail').innerHTML=`
 <div class="scenery">${skyline(d)}
  <div class="place"><h2 aria-live="polite">${d.city}<span>, ${d.state}</span></h2>
   <div class="stepper"><button id="prev" title="Previous city by rank" class="icon-only" aria-label="Previous city by rank">${icon('left')}</button><button id="next" title="Next city by rank" class="icon-only" aria-label="Next city by rank">${icon('right')}</button></div>
  </div>
 </div>
 <div class="readout">
  ${ui.overall?overallReadout(d):ui.labor?laborReadout(d):`<div class="lead">
   <div class="metric-name">${meta.label}${ui.change?' · 10-year change':''}</div>
   <div class="big ${k!=='ratio'&&!ui.change?'money':''}" style="--color:${color(d)}"><strong>${format(d[k])}</strong>
   ${ui.change?'<span class="latest-value">Latest '+amount(current[k],k)+'</span>':''}</div>
   <div class="comparison">${compareText}</div>
   <div class="basis">${secondary(d,k,true)}</div>
   <div class="trend">${trend}</div>
   ${d.historyNote&&k!=='income'?'<button class="approx">Approximate price history · Why?</button>':''}
  </div>
  <div class="other-values">
   ${metrics.filter(key=>key!==k).map(key=>`
    <div class="other"><span class="tile">${icon(info[key].icon)}</span><div>${info[key].short}<small>${secondary(d,key)}</small></div>
    <div class="numbers"><b>${ui.change?delta(d,key):format(d[key],key)}</b><small title="${ui.change?'Latest':'10-year change'}">${smallValue(key)}</small></div></div>`).join('')}
   ${ui.post?`<button class="taxes"><span>Estimated income taxes</span><b>−${cash(d.tax.total)}</b>${icon('right')}</button>`:''}
  </div>
   <button class="labor-link">Labor health <b style="color:${color(d,'laborScore')}">${rank(d,'laborScore')} · ${laborLabel(d)}</b>${icon('right')}</button>
  <div class="distribution"></div>`}
  <button class="compare">${icon('compare')}Compare cities</button>
 </div>`
 $('#detail .lead').insertAdjacentHTML('beforeend',`<a class="outlook-link" href="#conclusions">Moving here? ${outlook.headline} ${icon('down')}</a>`)
 for(const b of all('#leaders button'))b.setAttribute('aria-pressed',+b.dataset.num===d.rank)
 $('#prev').onclick=()=>step(-1)
 $('#next').onclick=()=>step(1)
 $('.compare').onclick=compare
 if(ui.labor){$('.labor-help').onclick=laborDialog;return}
 if(ui.overall){
  $('.overall-help').onclick=overallDialog
  $('[data-part=workerAffordability]').onclick=()=>{
   previousPost=true
   ui.time='latest'
   setMetric('ratio')
  }
  $('[data-part=laborScore]').onclick=()=>setMetric('laborScore')
  return
 }
 $('.labor-link').onclick=()=>setMetric('laborScore')
 if($('.change-link'))$('.change-link').onclick=historyDialog
 if($('.approx'))$('.approx').onclick=historyDialog
 if(ui.post)$('.taxes').onclick=taxDialog
 panel()
}
function step(n){
 const chart=stats[ui.metric].ranked,idx=chart.indexOf(ui.city)
 choose(chart[(idx+n+chart.length)%chart.length],true)
 $(n>0?'#next':'#prev').focus({preventScroll:true})
}
let previousMetric='ratio',previousSort,previousPost
function setMetric(metric){
 const snapshot=metric==='laborScore'||metric==='overall'
 if(!ui.snapshot&&snapshot){
  previousMetric=ui.metric
  previousSort=[by,dir]
  previousPost=ui.post
 }
 if(snapshot){
  by=metric
  dir=-1
  ui.post=metric==='overall'||previousPost
 }else if(ui.snapshot){
  [by,dir]=previousSort
  ui.post=previousPost
 }
 ui.metric=metric
 $('#detail').scrollTop=0
 refresh()
}
for(const btn of all('#metrics button'))btn.onclick=()=>setMetric(btn.dataset.metric)
// Keep all three sections on the same metric, period, income basis and city.
const findingCity=$('#finding-city')
findingCity.innerHTML=ordered(places,'city',1).map(d=>`<option value="${d.rank}">${d.full}</option>`).join('')
findingCity.onchange=()=>keepPosition(findingCity,()=>choose(places[+findingCity.value-1],true))
$('#finding-metric').onchange=e=>keepPosition($('#conclusions'),()=>setMetric(e.target.value))
function renderQuadrant(){
 const host=$('#quadrant')
 host.hidden=!ui.overall
 if(!ui.overall)return
 host.innerHTML=quadrantPlot(ui,stats)
 const svg=host.querySelector('svg'),tip=host.querySelector('.quadrant-tip'),stage=host.querySelector('.quadrant-stage')
 const show=el=>{
  const d=places[+el.dataset.num-1]
  tip.innerHTML=`<strong>${d.full}</strong><div><span>Overall</span><b style="color:${color(d,'overall')}">#${d.overallRank} · ${Math.round(d.overall)}/100</b></div><div><span>Labor health</span><b style="color:${color(d,'laborScore')}">#${stats.laborScore.rankOf(d)} · ${Math.round(d.laborScore)}/100</b></div><div><span>Full-time affordability</span><b style="color:${color(d,'workerAffordability')}">#${stats.workerAffordability.rankOf(d)} · ${d.workerRatio.toFixed(2)}×</b></div>`
  tip.hidden=false
  const sr=stage.getBoundingClientRect(),cr=el.getBoundingClientRect()
  const cx=cr.left+cr.width/2-sr.left,cy=cr.top+cr.height/2-sr.top
  const half=tip.offsetWidth/2,h=tip.offsetHeight
  tip.style.left=Math.max(half+6,Math.min(sr.width-half-6,cx))+'px'
  tip.style.top=(cy>h+18?cy-h/2-14:cy+h/2+14)+'px'
 }
 const hide=()=>{tip.hidden=true}
 svg.onpointermove=e=>{const c=e.target.closest('circle[data-num]');if(c)show(c);else hide()}
 svg.onpointerleave=hide
 svg.onfocusin=e=>{const c=e.target.closest('circle[data-num]');if(c&&c.matches(':focus-visible'))show(c)}
 svg.onfocusout=hide
 svg.onclick=e=>{const c=e.target.closest('circle[data-num]');if(c)keepPosition(host,()=>choose(places[+c.dataset.num-1],true))}
 svg.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){const c=e.target.closest('circle[data-num]');if(c){e.preventDefault();keepPosition(host,()=>choose(places[+c.dataset.num-1],true))}}}
}
function renderCityConclusions(outlook){
 const d=ui.city
 const {advice,work,housing,laborRank,housingRank,total}=outlook
 findingCity.value=String(d.rank)
 $('#city-outlook').innerHTML=`
  <h3>Moving to ${d.full}${ui.change?' today':''}</h3>
  <p class="moving-advice">${advice}</p>
  <h4>Full-time work <span style="color:${color(d,'laborScore')}">Labor health rank #${laborRank} of ${total}</span></h4>
  <p>${work}</p>
  <h4>${ui.overall?'Buying a home on full-time pay':'Buying a home'} <span style="color:${rankColor(housingRank)}">${ui.overall?'Full-time affordability':'Affordability'} rank #${housingRank} of ${total}</span></h4>
  <p>${housing}</p>`
 $('#benchmark').innerHTML=benchmark(ui,stats)
 renderQuadrant()
}
function renderConclusions(){
 $('#finding-metric').value=ui.metric
 const basis=ui.post?'Estimated post-tax income':'Pre-tax income'
 const time=ui.change?'Change over the past 10 years':'Latest figures'
 $('#finding-scope').textContent=ui.overall?'Full-time affordability with a smooth weak-labor penalty':ui.labor?'Census surveys of active workers & job seekers · Latest figures':basis+' · '+time
 $('#all-findings').textContent='Across all '+places.length+' cities'
 $('#findings').innerHTML=conclusions(ui,stats).map(f=>`<article><h4>${f.title}</h4><p>${f.body}</p></article>`).join('')
 $('#finding-note').textContent=ui.overall?'Overall starts with full-time housing affordability and applies a smooth downside discount √(labor ÷ 50) only where labor health falls below the median. Labor health scores active workers and job seekers, not stay-at-home caregivers or military families. Close ranks can fall within survey margins of error.':ui.labor?`Employment figures are from ${usualPeriod} surveys, or 2020–2024 for a few smaller cities. Labor health scores active participants only and leaves out population-wide rates and state-based estimates.`:
  ui.change?'Dollar changes are not adjusted for inflation. Changes under 0.05% count as nearly unchanged. New Orleans uses approximate price history.':
  'Each city counts equally, whatever its size. Income is for one person, not a household. Counts use unrounded figures.'
}
$('.rankings-link .city-count').textContent=places.length+' '
const sectionLinks=all('#mast nav a').map(link=>({link,section:$(link.hash)}))
function updateSectionLink(){
 const threshold=$('#mast').getBoundingClientRect().bottom+Math.min(80,window.innerHeight*.1)
 const atEnd=window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-1
 const current=window.scrollY<=0?sectionLinks[0]:atEnd?sectionLinks.at(-1):
  sectionLinks.findLast(({section})=>section.getBoundingClientRect().top<=threshold)
 if(!current||current.link.hasAttribute('aria-current'))return
 for(const item of sectionLinks){
  if(item===current)item.link.setAttribute('aria-current','location')
  else item.link.removeAttribute('aria-current')
 }
}
window.addEventListener('scroll',updateSectionLink,{passive:true})
const sectionObserver=new ResizeObserver(updateSectionLink)
for(const {section} of sectionLinks)sectionObserver.observe(section)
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
 list.innerHTML=matches.length?matches.map((d,i)=>`<div class="result" role="option" id="option-${i}" data-i="${i}" aria-selected="${i===0}"><span class="dot" style="--color:${mark(d)}"></span><div>${d.city}<span>, ${d.state}</span></div><b>${ui.snapshot?rank(d,ui.metric):ui.change?delta(d,ui.metric):format(d[ui.metric])}</b></div>`).join(''):'<p>No matching cities.</p>'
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
let by='ratio',dir=1,showEstimates=false
$('#labor-columns').onclick=()=>{
 showEstimates=!showEstimates
 by='laborScore'
 dir=-1
 renderRows()
}
function renderRows(){
 const short={workerNet:'Post-tax pay',workerRatio:'Price / pay',workerAffordability:'Affordability',affordabilityScore:'Affordability rank',steadyShare:'Full-time / workers',anyWork:'Worked in past year',overall:'Overall rank',fullTime:'Full-time (all 25–54)',prime:'Employed 25–54',broad:'Broad',discouragedPer100:'Discouraged per 100',laborScore:'Labor rank',unemployment:'Jobless',longTerm:'Long-term',underemployment:'Underemployed',city:'City',population:'Population',income:ui.post?'Post-tax':'Income',price:'Price',ratio:'Ratio',share:'Share'}
 const columns=ui.overall?[['overall','Overall rank'],['city','City'],['workerAffordability','Full-time affordability'],['laborScore','Labor health rank'],['price','Home price'],['workerNet','Post-tax full-time pay'],['workerRatio','Price / full-time pay']]:ui.labor?
  [['laborScore','Labor health rank'],['city','City'],['steadyShare','Full-time share of workers'],['unemployment','Unemployment'],['fullTime',workLabel+' (all 25–54)'],['prime','Employed at survey (25–54)'],
   ...(showEstimates?[['broad','Estimated broad unemployment'],['discouragedPer100','Estimated discouraged per 100'],['longTerm','Estimated long-term unemployment'],['underemployment','Estimated underemployment']]:[])]:[['city','City'],['population','Population'],['income',info.income.short],['price','Home price'],['ratio',info.ratio.short],['share',info.share.short]]
 const basis=ui.post?'estimated post-tax':'pre-tax'
 $('.footnote span').hidden=ui.snapshot
 $('#ranking').classList.toggle('overall',ui.overall)
 $('#ranking').classList.toggle('labor',ui.labor)
 $('#ranking').classList.toggle('with-estimates',ui.labor&&showEstimates)
 $('#labor-columns').hidden=!ui.labor
 $('#labor-columns').setAttribute('aria-expanded',String(showEstimates))
 $('#labor-columns').textContent=(showEstimates?'Hide':'Show')+' supplementary estimates from state data'
 $('#rankings-title').textContent=ui.overall?'Where to work and buy a home':ui.labor?'Labor health rankings':'City rankings'
 $('#table-summary').textContent=ui.overall?
  `Rank #1 is best among ${places.length} cities. Overall starts with full-time housing affordability (median home price ÷ post-tax full-time worker earnings) and applies a smooth downside discount √(labor ÷ 50) only when labor health falls below the median.`:ui.labor?
  `Rank #1 is best among ${places.length} cities. The rank equally weights two standardized measures of active participants: the share of workers aged 25–54 working 35+ hours a week for 50+ weeks (${laborWeights.steadyShare}%) and low unemployment in the 16+ labor force (${laborWeights.unemployment}%). Population-wide shares appear for context and do not affect ranks. Figures are from ${usualPeriod} unless a cell shows another period.${showEstimates?' State-based estimates do not affect ranks.':''}`:ui.change?
  `Ten-year changes in ${basis} income, home price and the price-to-income ratio. Population is current. A falling ratio means homes became more affordable.`:
  `${places.length} cities across 50 states and DC. The price-to-income ratio divides the median home price by one person’s ${basis} annual income.`
 const indexColumn=ui.snapshot?'':'<th scope="col">'+(by==='city'?'Row':'Rank')+'</th>'
 $('#columns').innerHTML=indexColumn+columns.map(([k,title])=>{
  // Higher scores sort first when the displayed ranks go from 1 upwards.
  const ascending=isScore(k)?dir<0:dir>0
  return `<th class="col-${k}" scope="col" aria-sort="${by===k?(ascending?'ascending':'descending'):'none'}"><button data-sort="${k}" aria-label="Sort by ${title}"><span class="action-long">${title}</span><span class="action-short">${short[k]}</span>${icon(by===k?(ascending?'up':'down'):'sort')}</button></th>`
 }).join('')
 const subset=new Set(filtered($('#filter').value))
 const sorted=ordered(places,by,dir)
 const cell=(d,k)=>ui.change?delta(d,k):format(d[k],k)
 const rankCell=(d,k)=>`<td class="rank-cell"><b style="color:${color(d,k)}">${rankNumber(d,k)}</b><small>${format(d[k],k)}</small></td>`
 const period=p=>p===usualPeriod?'':`<small class="ratio-note">${p}</small>`
 $('#rows').innerHTML=sorted.map((d,i)=>subset.has(d)?`
 <tr data-num="${d.rank}">
  ${ui.snapshot?rankCell(d,ui.metric):`<td class="order-cell">${d[by]==null?'—':by==='city'?i+1:'#'+(i+1)}</td>`}
  <td><button class="row-city">${d.city}<span>, ${d.state}</span></button>${ui.labor?`<small class="ratio-note">${laborLabel(d)}</small>`:''}</td>
  ${ui.overall?`${rankCell(d,'workerAffordability')}${rankCell(d,'laborScore')}<td>${cash(d.price)}</td><td>${cash(d.workerNet)}${period(d.laborPeriod)}</td><td><b>${d.workerRatio.toFixed(2)}×</b></td>`:ui.labor?`
  <td>${format(d.steadyShare,'steadyShare')}${period(d.laborPeriod)}</td>
  <td>${laborRate(d.unemployment)}${period(d.laborPeriod)}</td>
  <td>${format(d.fullTime,'fullTime')}${period(d.laborPeriod)}</td>
  <td>${laborRate(d.prime)}${period(d.primePeriod)}</td>
  ${showEstimates?`<td class="estimate-start">${laborRate(d.broad)}</td>
  <td>${d.discouragedPer100.toFixed(1)}<small class="ratio-note">≈ ${int(Math.round(d.discouragedPer100*d.laborForce/10000)*100)} people</small></td>
  <td>${laborRate(d.longTerm)}</td><td>${laborRate(d.underemployment)}</td>`:''}`:`<td class="col-population">${int(d.population)}</td>
  <td>${cell(d,'income')}</td><td>${cell(d,'price')}${ui.change&&d.historyNote?'<sup title="Approximate historical price">*</sup>':''}</td>
  <td>${ui.change?delta(d,'ratio'):`<span class="table-ratio" style="--color:${color(d,'ratio')};--bar:${mark(d,'ratio')};--len:${Math.min(100,d.ratio/25*100).toFixed(2)}%">${format(d.ratio,'ratio')}</span>`}${ui.change?`<small class="ratio-note" style="color:${changeColor('ratio',d.values.change.ratio)}">${affordability(d)}</small>`:''}</td>
  <td class="col-share">${cell(d,'share')}</td>`}
 </tr>`:'').join('')||`<tr><td colspan="${columns.length+Number(!ui.snapshot)}" class="no-results">No matching cities.</td></tr>`
}
$('#columns').onclick=e=>{
 const btn=e.target.closest('button');if(!btn)return
 const col=btn.dataset.sort
 dir=by===col?-dir:['workerNet','income','population','share','overall','workerAffordability','affordabilityScore','laborScore','steadyShare','prime','fullTime','anyWork'].includes(col)?-1:1;by=col;renderRows()
 $('[data-sort="'+col+'"]').focus({preventScroll:true})
}
$('#filter').oninput=renderRows
$('#leaders-label').textContent='Top 3 of '+places.length+' cities'
$('#leaders').innerHTML=stats.overall.ranked.slice(0,3).map(d=>`<button data-num="${d.rank}" aria-pressed="false" aria-label="${d.full}, overall rank ${rankNumber(d,'overall')}"><b>${rankNumber(d,'overall')}</b><span>${d.city}<span class="state">, ${d.state}</span></span></button>`).join('')
$('#leaders').onclick=e=>{
 const btn=e.target.closest('[data-num]');if(!btn)return
 const d=places[btn.dataset.num-1]
 map.reset()
 $('#detail').scrollTop=0
 if(ui.overall)return choose(d,true)
 ui.city=d
 setMetric('overall')
}
$('#findings').onclick=$('#rows').onclick=e=>{
 const tr=e.target.closest('[data-num]');if(!tr?.dataset.num)return
 map.reset()
 choose(places[tr.dataset.num-1],true)
 $('#detail').scrollTop=0
 if(tr.matches('a[href="#explore"]'))return // Let the link navigate to the map.
 $('#explore').focus({preventScroll:true})
 $('#explore').scrollIntoView({block:'start'})
}
const dialog=$('#modal'),content=$('#dialog-content')
function showDialog(title,html){
 $('#modal-title').textContent=title;content.innerHTML=html
 dialog.showModal();dialog.scrollTop=0
}
function method(){if(ui.overall)return overallDialog();if(ui.labor)return laborDialog();showDialog('Methodology',$('#about').innerHTML)}
for(const button of all('.method'))button.onclick=method
$('#sources').onclick=()=>showDialog('Methodology',$('#about').innerHTML)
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
  return changeText(k,change[k],sign(v)+amount(Math.abs(v),k))
 }
 const years=p=>p.priceYear+' / '+p.incomeYear
 const note=d.incomePeriod===1?'The Census Bureau did not publish a standard one-year income estimate for 2020.':'Income uses overlapping five-year estimates. Compare periods at least five years apart.'
 const direction=change.ratio==null?'':Math.abs(change.ratio)<.05?'The price-to-income ratio was nearly unchanged.':`Homes became <b>${change.ratio>0?'less':'more'} affordable</b> relative to ${ui.post?'post-tax':'pre-tax'} income. The ratio ${change.ratio>0?'rose':'fell'} ${Math.abs(change.ratio).toFixed(1)}%.`
 showDialog('10-year trend',`<div class="history">
  <h2>${d.full}</h2><p class="takeaway" style="color:${changeColor('ratio',change.ratio)}">${direction}</p>
  <table aria-label="Changes over ten years"><thead><tr><th>Change</th><th>${ui.post?'Post-tax':'Income'}</th><th>Home price</th><th>Ratio</th></tr></thead>
  <tbody><tr><td>Total</td>${cols.map(k=>`<td>${diff(k)}</td>`).join('')}</tr>
  <tr><td>Percent</td>${cols.map(k=>`<td>${delta(d,k)}</td>`).join('')}</tr></tbody></table>
  <p class="credit">Years show sale year / income year. Figures are not adjusted for inflation. ${d.historyNote||''}${ui.post?' We use 2025 tax rules throughout.':''}</p>
  <table aria-label="Annual history"><thead><tr><th>Years</th><th>${ui.post?'Post-tax':'Income'}</th><th>Home price</th><th>Ratio</th></tr></thead>
  <tbody>${series.map(p=>`<tr><td>${years(p)}</td>${cols.map(k=>`<td>${amount(p[k],k)}</td>`).join('')}</tr>`).join('')}</tbody></table>
  <p class="credit">${note} A dash means no data for that year.</p>
  <p class="credit">${link(censusURL(d),'Census income')} · ${link(d.link,'Redfin prices')} · ${link(d.historySource,'Price history')}</p></div>`)
}
let secondCity=places[0]
function compare(){
 let first=ui.city,second=secondCity===first?places.find(d=>d!==first):secondCity
 const options=d=>ordered(places,'city',1).map(c=>`<option value="${c.rank}" ${c===d?'selected':''}>${c.full}</option>`).join('')
 showDialog('Compare cities',`<div class="pickers">${[first,second].map((d,i)=>`<div><select aria-label="City ${i+1}">${options(d)}</select>${icon('down')}</div>`).join('')}</div><div id="comparison"></div>`)
 function update(){
  const pickers=all('.pickers select')
  first=places[pickers[0].value-1];second=places[pickers[1].value-1]
  pickers.forEach((el,i)=>{for(let o of el.options)o.disabled=+o.value===(i?first:second).rank})
  secondCity=second
  const pair=[first,second]
  const value=d=>ui.snapshot?stats[ui.metric].rankOf(d):d.values.current.ratio
  const [low,high]=[...pair].sort((a,b)=>value(a)-value(b))
  const difference=value(high)-value(low)
  const pct=value(high)?100*difference/value(high):0
  const gap=pct<.5?'less than 1%':Math.round(pct)+'%'
  const category=ui.labor?' for labor health':' overall'
  const takeaway=ui.snapshot?(difference===0?'These cities are tied at #'+value(low)+category+'.':
   low.full+' ranks '+difference+(difference===1?' place':' places')+' ahead of '+high.full+category+'.'):
   'The price-to-income ratio is '+gap+' lower in '+low.full+' than in '+high.full+'.'
  const row=(label,render)=>`<div class="compare-row"><span>${label}</span><div>${pair.map(d=>`<strong>${render(d)}</strong>`).join('')}</div></div>`
  const dates=pair.map(d=>d.full+' · Income '+incomePeriod(d)+' · Sales '+d.period).join('<br>')
  const rankRow=k=>row(info[k].short+(k==='laborScore'?' · Active workers & job seekers':k==='overall'?' · Affordability & labor floor':k==='workerAffordability'?' · Post-tax full-time pay':' · Latest post-tax income'),d=>
   `<b class="compare-rank" style="color:${color(d,k)}">${rank(d,k)}</b>`)
  const comparisonKeys=ui.labor?['laborScore','overall','workerAffordability']:['overall','workerAffordability','laborScore']
  $('#comparison').innerHTML=comparisonKeys.map(rankRow).join('')+
   row('Median post-tax earnings · 35+ hours for 50+ weeks',d=>cash(d.workerNet))+
   row('Home price ÷ post-tax full-time pay',d=>d.workerRatio.toFixed(2)+'×')+
   row('Share of '+workDefinition,d=>format(d.steadyShare,'steadyShare')+' <small>'+d.laborPeriod+'</small>')+
   ['ratio','income','price'].map(k=>row(info[k].label+' · Latest and 10-year change',d=>`${amount(d.values.current[k],k)} <small>${delta(d,k)}</small>`)).join('')+
   row((ui.post?'Post-tax income':'Income')+' as a share of price',d=>amount(d.values.current.share,'share'))+
   (ui.post?row('Estimated income taxes',d=>cash(d.tax.total)):'')+
   (ui.change||!ui.post?row((ui.change?'Rank for 10-year ratio change':'Affordability rank')+' · '+(ui.post?'Post-tax':'Pre-tax')+' income',d=>rank(d)):'')+row('Population',d=>int(d.population))+
   row('Worked in the past 12 months · Ages 25–54',d=>format(d.anyWork,'anyWork')+' <small>'+d.laborPeriod+'</small>')+
   row('Employed at survey · Ages 25–54',d=>laborRate(d.prime)+' <small>'+d.primePeriod+'</small>')+
   row('Unemployment',d=>laborRate(d.unemployment)+' <small>'+d.laborPeriod+'</small>')+
   '<h3 class="credit">Estimates from state data · Not counted in labor health ranks</h3>'+
   row('Estimated broad unemployment (U-6)',d=>laborRate(d.broad))+
   row('Estimated discouraged workers',d=>'≈ '+int(Math.round(d.discouragedPer100*d.laborForce/10000)*100))+
   row('Estimated long-term unemployment',d=>laborRate(d.longTerm))+
   row('Estimated underemployment',d=>laborRate(d.underemployment))+
   '<p class="credit">Broad unemployment includes discouraged workers. These estimates apply 2025 statewide shares to each city. “Employed at survey” is a share of all civilians aged 25–54, including those not looking for work.</p>'+`
   <p class="takeaway">${takeaway}</p>
   <p class="credit">${dates}${ui.post?'<br>2025 income tax rules applied to all years.':''}</p><div class="jump">${pair.map(d=>`<button aria-label="View ${d.full} on map" class="outline" data-jump="${d.rank}">${icon('pin')}View on map</button>`).join('')}</div>`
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
ui.city=stats.overall.ranked[0]
setMetric('overall')
