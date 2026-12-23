import assert from 'node:assert/strict'
import { serve } from './serve.mjs'
import { cities } from '../dist/cities.js'
import { conclusions, cityOutlook, benchmark, quadrantPlot } from '../dist/conclusions.js'
import { atlas } from '../dist/atlas.js'
import { skyline } from '../dist/skyline.js'
import { changeColor, changeScale, changePct, distribution, exportCSV, measures, ordered } from '../dist/metrics.js'
import { estimateTaxes } from '../dist/taxes.js'
import './test-taxes.mjs'
import { readFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const base = dirname(fileURLToPath(import.meta.url))
const incomes = JSON.parse(await readFile(join(base,'../data/income/income.json')))
const prices = JSON.parse(await readFile(join(base,'../data/homes/prices.json')))
assert.equal(cities.length,116)
assert.equal(new Set(cities.map(c=>c.geoid)).size,cities.length)
assert.equal(atlas.us.length,51)
assert.deepEqual(new Set(cities.map(c=>c.state)),new Set(atlas.us.map(s=>s.code)))
assert.equal(new Set(cities.slice(0,100).map(c=>c.state)).size,35)
assert.deepEqual(Object.fromEntries(cities.slice(100).map(c=>[c.state,c.city])),{
  AR:'Little Rock',CT:'Bridgeport',DE:'Wilmington',IA:'Des Moines',ME:'Portland',
  MS:'Jackson',MT:'Billings',NH:'Manchester',ND:'Fargo',RI:'Providence',SC:'Charleston',
  SD:'Sioux Falls',UT:'Salt Lake City',VT:'Burlington',WV:'Charleston',WY:'Cheyenne'
})

cities.forEach((c,i)=>{
  assert.equal(c.rank,i+1)
  assert.equal(c.income,incomes[i].income)
  assert.equal(c.city,prices[i].city)
  assert.equal(c.state,prices[i].state)
  assert.equal(c.price,prices[i].medianSalePrice)
  assert.deepEqual(c.incomeHistory,incomes[i].incomeHistory)
  assert.deepEqual(c.priceHistory,prices[i].history)
  assert.equal(c.priceHistory[2026],c.price)
  assert.equal(Object.keys(c.priceHistory).length,11)
  assert.equal(c.historySource,prices[i].historySource)
  assert.ok(c.historySource.startsWith('https://'))
  assert.equal(c.incomeYear,c.incomePeriod===1?2025:2024)
  assert.equal(Object.keys(c.incomeHistory).length,c.incomePeriod===1?10:11)
  assert.ok(c.price>0 && c.income>0 && Number.isFinite(c.x) && Number.isFinite(c.y))
  assert.ok(c.x>0 && c.x<1100 && c.y>0 && c.y<600)
  assert.ok(skyline(c).includes('<svg'))
  const gross=measures(c,false),net=measures(c,true)
  assert.equal(gross.current.income,c.income)
  assert.equal(gross.past.income,c.pastIncome)
  assert.equal(net.current.income,estimateTaxes(c).net)
  assert.equal(net.past.income,estimateTaxes(c,c.pastIncome).net)
  assert.equal(net.current.price,c.price)
  assert.equal(net.change.price,gross.change.price)
  assert.ok(net.current.ratio>gross.current.ratio)
  assert.ok(net.current.share<gross.current.share)
  for(const m of [net,gross]){
    assert.equal(m.series.length,11)
    assert.equal(m.current.priceYear-m.past.priceYear,10)
    assert.equal(m.current.incomeYear-m.past.incomeYear,10)
    assert.ok(m.past.price>0 && m.past.income>0)
    for(const k of ['income','price','ratio','share']){
      assert.equal(m.change[k],(m.current[k]/m.past[k]-1)*100)
    }
    for(const [step,p] of m.series.entries()){
      assert.equal(p.priceYear,2016+step)
      assert.equal(p.incomeYear,c.incomeYear-10+step)
      assert.ok(p.price>0)
      if(p.incomeYear===2020 && c.incomePeriod===1){
        assert.equal(p.income,null)
      }else assert.ok(p.income>0)
      if(p.price==null || p.income==null){
        assert.equal(p.ratio,null)
        assert.equal(p.share,null)
      }else{
        assert.equal(p.ratio,p.price/p.income)
        assert.ok(Math.abs(p.share-100*p.income/p.price)<1e-10)
      }
    }
  }
})
assert.equal(changePct(null,10),null)
assert.equal(changePct(10,null),null)
assert.equal(changePct(100,75),-25)
assert.equal(changePct(50,100),100)
const sample=[3,7,null,11,1].map(price=>({price}))
assert.equal(distribution(sample,'price').median,5)
assert.equal(distribution(sample.slice(1),'price').median,7)
const tied=[99,71.4,71.4,71.3,0].map(overall=>({overall}))
assert.deepEqual(tied.map(distribution(tied,'overall').rankOf),[1,2,2,4,5])
assert.deepEqual(ordered(sample,'price',-1).map(c=>c.price),[11,7,3,1,null])
const csv=exportCSV(cities)
assert.equal(csv.split('\n').length,cities.length+1)
assert.doesNotMatch(csv,/NaN|undefined|Infinity/)
assert.match(csv,/Estimated post-tax income/)
const [headers,...records]=csv.split('\n').map(line=>line.trim().slice(1,-1).split('","'))
assert.equal(new Set(headers).size,headers.length)
assert.doesNotMatch(headers.join('\n'),/projected|projection|forecast|scenario|years? ahead/i)
records.forEach((data,i)=>{
  assert.equal(headers.length,data.length)
  const city=cities[i],gross=measures(city,false),net=measures(city,true)
  const field=name=>data[headers.indexOf(name)]
  assert.equal(field('City'),city.city)
  assert.equal(field('State'),city.state)
  assert.equal(+field('Overall rank'),city.overallRank)
  assert.equal(+field('Estimated post-tax worker earnings'),city.workerNet)
  assert.equal(field('Home price / post-tax full-time worker earnings'),city.workerRatio.toFixed(6))
  assert.equal(field('Full-time affordability score out of 100'),city.workerAffordability.toFixed(6))
  assert.equal(field('Overall score out of 100 (higher is better)'),city.overall.toFixed(6))
  assert.equal(field('% of residents aged 25–54 who usually worked 35+ hours a week for 50+ weeks in the past 12 months'),(100*city.fullTime).toFixed(6))
  assert.equal(field('% of workers aged 25–54 who usually worked 35+ hours a week for 50+ weeks in the past 12 months'),(100*city.steadyShare).toFixed(6))
  assert.equal(+field('Median individual income in US dollars'),gross.current.income)
  assert.equal(+field('Estimated post-tax income in US dollars'),net.current.income)
  assert.equal(+field('Median home sale price in US dollars including condos'),city.price)
  assert.equal(field('Gross income 10-year change %'),gross.change.income.toFixed(6))
  assert.equal(field('Post-tax income 10-year change % (2025 rules)'),net.change.income.toFixed(6))
  assert.equal(field('Home price 10-year change %'),gross.change.price.toFixed(6))
  for(const [label,history] of [['gross',gross],['post-tax',net]]){
    assert.equal(field('Price / '+label+' income'),history.current.ratio.toFixed(6))
    assert.equal(field('Price / '+label+' income 10-year change %'),history.change.ratio.toFixed(6))
  }
  // Verify annual observations, including missing survey cells, across the entire decade.
  for(const [step,p] of gross.series.entries()){
    const years=10-step
    const suffix=' ('+(years===0?'latest':years===1?'1 year earlier':years+' years earlier')+')'
    assert.equal(+field('Income year'+suffix),p.incomeYear)
    assert.equal(+field('Sale year'+suffix),p.priceYear)
    assert.equal(+field('Home price in US dollars'+suffix),p.price)
    assert.equal(field('Gross income in US dollars'+suffix),String(p.income??''))
    assert.equal(field('Post-tax income in US dollars (2025 rules)'+suffix),String(net.series[step].income??''))
    assert.equal(field('Price / gross income'+suffix),p.ratio?.toFixed(6)??'')
    assert.equal(field('Price / post-tax income'+suffix),net.series[step].ratio?.toFixed(6)??'')
  }
})
for (const file of ['/', '/index.html','/mark.svg','/social-card.png','/style.css','/app.js','/metrics.js','/conclusions.js','/taxes.js','/cities.js','/icons.js','/map.js','/skyline.js','/landmarks.js','/atlas.js','/fonts/dm-sans.woff2','/fonts/inter.woff2','/../package.json','/data/homes/prices.json']) {
  const bad = file.includes('..') || file.includes('/data/')
  for(const method of ['HEAD','GET','POST']){
    const res = {writeHead(code,headers){this.code=code;this.headers=headers;return this},end(data){this.body=data}}
    await serve({url:file,method},res)
    assert.equal(res.code,method==='POST'?405:bad?404:200)
    if (res.code===200 && method==='GET') {
      const expected=await readFile(join(base,'../dist',file==='/'?'index.html':file.slice(1)))
      assert.deepEqual(res.body,expected)
    } else assert.equal(res.body,undefined)
  }
}
console.log('Verified '+cities.length+' cities, 51 map regions, decade comparisons, CSV, illustrations and local HTTP responses.')

// The link preview: the page must point at the address the workflow publishes the image to, and state its real size.
{
  const page=await readFile(join(base,'../dist/index.html'),'utf8')
  const meta=name=>page.match(new RegExp('<meta (?:property|name)="'+name+'" content="([^"]*)">'))?.[1]
  assert.equal(meta('twitter:card'),'summary_large_image')
  assert.equal(meta('og:url'),'https://jameshubert.xyz/real-us-wages')
  assert.equal(meta('og:description'),meta('description'))
  const image=new URL(meta('og:image'))
  assert.equal(image.origin,'https://jameshubert.xyz')
  const workflow=await readFile(join(base,'../.github/workflows/publish.yml'),'utf8')
  assert.ok(workflow.includes('cp ../dist/social-card.png public'+image.pathname+'\n'))
  const png=await readFile(join(base,'../dist/social-card.png'))
  assert.equal(png.subarray(1,4).toString('latin1'),'PNG')
  assert.equal(png.readUInt32BE(16),+meta('og:image:width'))
  assert.equal(png.readUInt32BE(20),+meta('og:image:height'))
  assert.ok(png.length<5e6)
  console.log('Verified the link preview tags and image.')
}

const laborInputs=JSON.parse(await readFile(join(base,'../data/labor/inputs.json')))
assert.equal(Object.keys(laborInputs.states).length,51)
assert.equal(Object.keys(laborInputs.cities).length,cities.length)
const laborOrder=distribution(cities,'laborScore').ranked
const zMap=fn=>{
 const vals=cities.map(fn)
 const mean=vals.reduce((a,b)=>a+b,0)/vals.length
 const sd=Math.sqrt(vals.reduce((a,b)=>a+(b-mean)**2,0)/vals.length)
 return new Map(cities.map((c,i)=>[c.geoid,sd?(vals[i]-mean)/sd:0]))
}
const zSteady=zMap(d=>{const c=laborInputs.cities[d.geoid];return c.fullTimeWorkers/c.workedPastYear})
const zEmp=zMap(d=>{const c=laborInputs.cities[d.geoid];return 100*(1-c.unemployed/c.laborForce)})
const laborStrength=d=>0.5*zSteady.get(d.geoid)+0.5*zEmp.get(d.geoid)
const closeEnough=(a,b)=>assert.ok(Math.abs(a-b)<1e-9)
for(const [i,d] of laborOrder.entries()){
 const c=laborInputs.cities[d.geoid],s=laborInputs.states[d.state]
 assert.equal(d.laborPeriod,['5010675','5414600'].includes(d.geoid)?'2020–2024':'2025')
 assert.equal(c.employed+c.unemployed,c.laborForce)
 assert.equal(d.workedPastYear,c.workedPastYear)
 closeEnough(d.anyWork,c.workedPastYear/c.workPopulation)
 closeEnough(d.steadyShare,c.fullTimeWorkers/c.workedPastYear)
 assert.ok(d.fullTime<=d.anyWork && d.anyWork<=1 && d.steadyShare>0 && d.steadyShare<=1)
 closeEnough(d.unemployment,100*c.unemployed/c.laborForce)
 closeEnough(d.longTerm,d.unemployment*s.longTermThousands/s.unemployedThousands)
 closeEnough(d.underemployment,(100-d.unemployment)*(s.u6-s.u5)/(100-s.u5))
 assert.ok(d.longTerm>=0 && d.longTerm<=d.unemployment && d.underemployment>=0)
 closeEnough(d.prime,100*c.primeEmployed/c.primePopulation)
 assert.ok(d.prime>0 && d.prime<100 && d.broad>=d.unemployment && d.broad<=100)
 assert.ok(d.marginalPer100>=d.discouragedPer100 && d.discouragedPer100>=0)
 closeEnough(100*(s.u3+d.discouragedPer100)/(100+d.discouragedPer100),s.u4)
 closeEnough(100*(s.u3+d.marginalPer100)/(100+d.marginalPer100),s.u5)
 closeEnough(100*(d.unemployment+d.underemployment+d.marginalPer100)/(100+d.marginalPer100),d.broad)
 if(i)assert.ok(laborStrength(laborOrder[i-1])>=laborStrength(d))
 const points=cities.reduce((sum,p)=>sum+(p===d?0:laborStrength(p)<laborStrength(d)?1:laborStrength(p)===laborStrength(d)?0.5:0),0)
 closeEnough(d.laborScore,100*points/(cities.length-1))
}
assert.match(csv,/Modeled long-term unemployment/)
assert.match(csv,/Modeled underemployment/)
console.log('Verified labor inputs, estimates and relative scores for all cities.')

for(const k of ['ratio','income','price','share']){
 const adverse=['income','share'].includes(k)?-1:1
 assert.equal(changeColor(k,-adverse*1.6),changeScale.better)
 for(const value of [null,0,.04,-.04])assert.equal(changeColor(k,value),changeScale.neutral)
 const cuts=k==='price'?[50,75,100]:[10,20,35]
 for(const [i,limit] of cuts.entries()){
  assert.equal(changeColor(k,adverse*(limit-.1)),changeScale.worse[i])
  assert.equal(changeColor(k,adverse*limit),changeScale.worse[i+1])
 }
}
assert.equal(new Set(changeScale.worse).size,4)
assert.match(csv,/Estimated discouraged workers/)
assert.match(csv,/Prime-age employment/)
assert.match(csv,/Modeled broad unemployment/)
console.log('Verified all four severity bands, improvements and neutral changes.')

const netRatios=cities.map(d=>d.price/estimateTaxes(d).net)
const workerRatios=cities.map(d=>d.price/d.workerNet)
const midPct=score=>((cities.length-1)*score+50)/cities.length
const overallOrder=distribution(cities,'overall').ranked
assert.equal(overallOrder.length,cities.length)
for(const [i,d] of overallOrder.entries()){
 const {workPopulation,fullTimeWorkers}=laborInputs.cities[d.geoid]
 assert.ok(fullTimeWorkers>0 && fullTimeWorkers<=workPopulation)
 closeEnough(d.fullTime,fullTimeWorkers/workPopulation)
 const ratio=d.price/estimateTaxes(d).net
 const beat=netRatios.filter(v=>v>ratio).length
 const ties=netRatios.filter(v=>v===ratio).length-1
 closeEnough(d.affordabilityScore,100*(beat+ties/2)/(cities.length-1))
 const raw=laborInputs.cities[d.geoid]
 assert.equal(d.workerNet,estimateTaxes(d,raw.workerGross).net)
 closeEnough(d.workerRatio,d.price/d.workerNet)
 const wBeat=workerRatios.filter(v=>v>d.workerRatio).length
 const wTies=workerRatios.filter(v=>v===d.workerRatio).length-1
 closeEnough(d.workerAffordability,100*(wBeat+wTies/2)/(cities.length-1))
 closeEnough(d.overall,midPct(d.workerAffordability)*Math.sqrt(Math.min(1,midPct(d.laborScore)/50)))
 assert.equal(d.overallRank,1+cities.filter(c=>c.overall>d.overall).length)
 assert.ok(d.overall>0 && d.overall<100)
 assert.equal(d.overallRank,overallOrder.findIndex(x=>x.overall===d.overall)+1)
 if(i)assert.ok(overallOrder[i-1].overall>=d.overall)
}
assert.match(csv,/Overall rank/)
assert.match(csv,/Full-time affordability rank/)
assert.match(csv,/Labor health rank/)
assert.match(csv,/35\+ hours a week for 50\+ weeks/)
console.log('Verified overall scores, full-time affordability and ranks for all cities.')

const {addLabor}=await import('./labor.mjs')
const alternative=structuredClone(laborInputs)
alternative.states.LA={...alternative.states.CA}
const rerated=cities.map(d=>({...d}))
addLabor(rerated,alternative)
assert.notEqual(rerated.find(d=>d.city==='New Orleans').broad,cities.find(d=>d.city==='New Orleans').broad)
assert.deepEqual(rerated.map(d=>d.laborScore),cities.map(d=>d.laborScore))
console.log('Verified that changing state estimates leaves all labor scores unchanged.')

assert.deepEqual(rerated.map(d=>d.overall),cities.map(d=>d.overall))
assert.match(csv,/Post-tax affordability score/)
assert.ok(overallOrder.at(-1).overall>0)

const tieSample=Array.from({length:3},()=>structuredClone(cities[0]))
tieSample[2].price*=2
addLabor(tieSample,laborInputs)
assert.deepEqual(tieSample.map(d=>d.overallRank),[1,1,3])
closeEnough(tieSample[0].overall,200/3)
closeEnough(tieSample[1].overall,tieSample[0].overall)
closeEnough(tieSample[2].overall,50/3)
// Changing population outside the workforce must not affect labor health.
const moreStayAtHome=structuredClone(laborInputs)
moreStayAtHome.cities[cities[0].geoid].workPopulation*=2
const demogRerated=cities.map(d=>({...d}))
addLabor(demogRerated,moreStayAtHome)
assert.deepEqual(demogRerated.map(d=>d.laborScore),cities.map(d=>d.laborScore))
// Verify asymmetric affordability-first + downside-penalty behavior.
const detroit=cities.find(d=>d.city==='Detroit')
const sanAntonio=cities.find(d=>d.city==='San Antonio')
const seattle=cities.find(d=>d.city==='Seattle')
assert.ok(sanAntonio.overallRank<seattle.overallRank)
assert.ok(detroit.overallRank>100)
for(const [name,gross,rank] of [['Wilmington',75395,1],['Pittsburgh',63821,2],['St. Louis',62118,3],['San Antonio',49443,40],['Seattle',103060,86],['Detroit',46600,101]]){
 const d=cities.find(d=>d.city===name)
 assert.equal(d.workerGross,gross)
 assert.equal(d.overallRank,rank)
}

// Check all active views, including the threshold counts on each tax basis.
for(const post of [true,false])for(const change of [false,true]){
 const rows=cities.map(d=>{
  const net=measures(d,true),pre=measures(d,false)
  const values=post?net:pre
  return {...d,full:d.city+', '+d.state,post:net,pre,values,...(change?values.change:values.current)}
 })
 const keys=['income','price','ratio']
 if(post&&!change)keys.push('overall','laborScore')
 const stats=Object.fromEntries([...new Set([...keys,'share','laborScore','workerAffordability'])].map(k=>[k,distribution(rows,k)]))
 for(const metric of keys){
  const state={metric,change,post}
  const findings=conclusions(state,stats)
  assert.equal(findings.length,2)
  const html=findings.map(f=>f.title+' '+f.body).join(' ')
  assert.doesNotMatch(html,/NaN|undefined|Infinity/)
  assert.match(html,/class="finding-city"/)
  for(const [,id,name] of html.matchAll(/data-num="(\d+)" aria-label="View (.*?) on map"/g)){
   assert.equal(rows[id-1].full,name)
  }
  if(metric==='overall'){
   assert.match(html,/5 cities rank in the top quarter/)
   assert.match(html,/Wilmington.*first overall/)
   assert.match(html,/Detroit.*last among 116 cities/)
   assert.ok(html.includes(overallOrder[0].workerRatio.toFixed(2)+'×'))
   const q=quadrantPlot({...state,city:rows[0],mark:()=>'#37d59c'},stats)
   assert.doesNotMatch(q,/NaN|undefined|Infinity/)
   assert.equal((q.match(/class="q-dot/g)||[]).length,cities.length)
  }
  if(metric==='laborScore')assert.match(html,/83\.1%.*12 of the 50 cities/)
  if(metric==='ratio'){
   const expected=rows.filter(d=>change?d.ratio>=0.05:d.ratio>=10).length
   assert.ok(findings[0].title.endsWith(expected+' cities'))
  }else if(metric==='price')assert.match(findings[0].title,change?/31 cities/:/19 cities/)
  else if(metric==='income')assert.match(html,change?/Miami.*Jersey City/:(post?/8 of the 10/:/5 of the 10/))
  for(const city of rows){
   const chart=benchmark({...state,city,info:{[metric]:{short:metric}},format:String,color:()=>'green',mark:()=>'green'},stats)
   assert.doesNotMatch(chart,/NaN|undefined|Infinity|width:-/)
   assert.ok(chart.includes(city.full)&&chart.includes('>'+stats[metric].median+'</b>'))
   if(metric==='overall'||metric==='laborScore'){
    const position=metric==='overall'?city.overallRank:1+rows.filter(c=>c.laborScore>city.laborScore).length
    assert.ok(chart.includes('#'+position+'</b> of '+cities.length))
   }
   const outlook=cityOutlook({...state,city},stats)
   const current=post?city.post.current:city.pre.current
   assert.equal(outlook.laborRank,1+cities.filter(c=>c.laborScore>city.laborScore).length)
   const expectedHousingRank=metric==='overall'
    ?1+rows.filter(c=>c.workerAffordability>city.workerAffordability).length
    :1+rows.filter(c=>(post?c.post:c.pre).current.ratio<current.ratio).length
   assert.equal(outlook.housingRank,expectedHousingRank)
   assert.ok(outlook.work.includes((100*city.steadyShare).toFixed(1)+'%'))
   if(metric==='overall'){
    assert.ok(outlook.housing.includes(city.workerRatio.toFixed(2)+'×'))
    assert.ok(outlook.housing.includes('$'+city.workerNet.toLocaleString('en-US')))
    assert.ok(outlook.advice.includes('score '+Math.round(city.overall)+'/100'))
   }else{
    assert.ok(outlook.housing.includes(current.ratio.toFixed(1)+'×'))
    assert.ok(outlook.housing.includes('$'+current.income.toLocaleString('en-US')))
   }
   assert.ok(outlook.headline&&outlook.advice)
   if(city.city==='San Antonio'){
    assert.equal(outlook.laborRank,87)
    assert.equal(outlook.housingRank,metric==='overall'?25:post?24:29)
    assert.match(outlook.advice,/full-time offer before moving/)
    assert.match(outlook.work,/6\.1%.*75\.0%.*75\.9%/)
    assert.match(outlook.housing,/\$252,467/)
    if(metric==='overall')assert.match(chart,/3\.0%.*less affordable/)
   }
   if(metric==='overall'&&city.city==='Seattle')assert.match(outlook.headline,/Check housing costs first/)
   if(metric==='overall'&&city.city==='Fargo')assert.match(outlook.headline,/Jobs and housing look favorable/)
   if(metric==='overall'&&city.city==='Wilmington')assert.match(outlook.headline,/Jobs and housing look favorable/)
   if(metric==='overall'&&city.city==='Detroit')assert.match(outlook.headline,/Line up a job first/)
  }
 }
}
console.log('Verified conclusions, city outlooks, links and median comparisons for all views.')
