import {estimateTaxes} from './taxes.js'

export const metrics = ['income','price','ratio']
export const changePct = (past,now) => past>0 && now!=null ? (now/past-1)*100 : null
export const censusURL = d => 'https://data.census.gov/table/ACSDT'+d.incomePeriod+'Y'+d.incomeYear+'.B06011?g=160XX00US'+d.geoid

// Match by years before the latest observation in each series. For example,
// the 2026/2025 snapshot and the 2016/2015 snapshot are ten years apart.
export function decade(d,postTax){
 const lastPriceYear=Number(d.end.slice(0,4))
 return Array.from({length:11},(_,i)=>{
  const incomeYear=d.incomeYear-10+i,priceYear=lastPriceYear-10+i
  const gross=d.incomeHistory[incomeYear]??null
  const price=i===10?d.price:(d.priceHistory[priceYear]??null)
  const income=gross===null?null:postTax?estimateTaxes(d,gross).net:gross
  const ratio=price && income ? price/income : null
  return {incomeYear,priceYear,gross,income,price,ratio,share:ratio===null?null:income/price*100}
 })
}

export function measures(d,postTax){
 const series=decade(d,postTax)
 const past=series[0],current=series[10]
 const change=Object.fromEntries([...metrics,'share'].map(k=>[k,changePct(past[k],current[k])]))
 return {current,past,series,change}
}

// Keep missing observations at the end of a table for either sort direction.
export function ordered(cities,key,direction){
 return [...cities].sort((a,b)=>{
  if(key==='city')return direction*a.full.localeCompare(b.full)
  if(a[key]==null || b[key]==null)return Number(a[key]==null)-Number(b[key]==null)
  return direction*(a[key]-b[key])
 })
}
export function distribution(cities,key){
 const ranked=ordered(cities,key,['income','laborScore','overall','affordabilityScore'].includes(key)?-1:1).filter(d=>d[key]!=null)
 const m=Math.floor(ranked.length/2)
 const median=ranked.length?(ranked[m][key]+ranked[Math.floor((ranked.length-1)/2)][key])/2:null
 // Compute ranks before filtering or rounding. Equal values share the first position.
 const positions=new Map()
 ranked.forEach((d,i)=>{if(!positions.has(d[key]))positions.set(d[key],i+1)})
 return {ranked,median,rankOf:d=>positions.get(d[key])}
}

// Always pass the complete city sample. Filtering must not move the cutoff or ranks.
export function recommendations(cities){
 const cutoff=distribution(cities,'fullTime').median
 const picks=cities.filter(d=>d.fullTime>=cutoff).sort((a,b)=>a.overallRank-b.overallRank)
 return {cutoff,picks}
}

export function exportCSV(cities){
 const {cutoff}=recommendations(cities)
 const rows=cities.map(d=>({d,tax:estimateTaxes(d),before:measures(d,false),after:measures(d,true)}))
 const ranks=which=>new Map([...rows].sort((a,b)=>a[which].current.ratio-b[which].current.ratio).map(({d},i)=>[d.geoid,i+1]))
 const preRank=ranks('before'),postRank=ranks('after')
 const labor=distribution(cities,'laborScore')
 const decimal=v=>v==null?'':v.toFixed(6)
 const years=Array.from({length:11},(_,i)=>10-i)
 const head=['City','State','Population rank in sample','Population July 2025','Census place','Census geographic identifier','American Community Survey end year','American Community Survey duration in years','Median individual income in US dollars','90% gross income margin of error in US dollars',
  'Estimated federal tax in US dollars 2025','Estimated state tax in US dollars 2025','Estimated local tax in US dollars 2025','Total income tax in US dollars','Estimated post-tax income in US dollars',
  'Median home sale price in US dollars including condos','Three months ending','Price / gross income','Price / post-tax income','Gross income / price %','Post-tax income / price %','Pre-tax ratio rank','Post-tax ratio rank',
  'Gross income 10-year change %','Post-tax income 10-year change % (2025 rules)','Home price 10-year change %','Price / gross income 10-year change %','Price / post-tax income 10-year change %',
  'Gross income / price 10-year change %','Post-tax income / price 10-year change %','American Community Survey source','Redfin source','Historical price source','Coverage notes',
  'City employment survey period','Civilian labor force','Unemployed','City unemployment %','Modeled long-term unemployment (27+ weeks) % of labor force','Modeled underemployment (involuntary part-time) % of labor force','State long-term share of unemployed 2025 %','State involuntary part-time share of employed 2025 %','Labor health rank','Relative labor health score out of 100',
  'Prime-age survey period','Census age table','Civilian population 25–54','Employed civilians 25–54','Prime-age employment %','Estimated discouraged workers per 100 labor force participants','Estimated discouraged workers (nearest 100)','Estimated marginally attached per 100 labor force participants','Modeled broad unemployment U-6 %',
  'Overall rank','Recommended destination','Full-time work share cutoff %','Overall score out of 100 (higher is better)','Post-tax affordability score out of 100','% of residents aged 25–54 who usually worked 35+ hours a week for 50+ weeks in the past 12 months','Residents ages 25–54','Residents aged 25–54 who usually worked 35+ hours a week for 50+ weeks in the past 12 months','Full-time survey period',
  'Residents aged 25–54 who worked in the past 12 months','% of residents aged 25–54 who worked in the past 12 months',
  'Worker earnings survey period','Median annual earnings for full-time year-round civilian workers 16+ (B24022)','Earnings margin of error','Estimated post-tax worker earnings','Employment-adjusted price-to-earnings ratio',
  ...years.flatMap(n=>['Income year','Gross income in US dollars','Post-tax income in US dollars (2025 rules)','Sale year','Home price in US dollars','Price / gross income','Price / post-tax income'].map(k=>k+' ('+(n===0?'latest':n===1?'1 year earlier':n+' years earlier')+')'))]
 const data=rows.map(({d,tax,before,after})=>[d.city,d.state,d.rank,d.population,d.censusName,d.geoid,d.incomeYear,d.incomePeriod,d.income,d.moe,
  tax.federal,tax.state,tax.local,tax.total,tax.net,d.price,d.end,decimal(before.current.ratio),decimal(after.current.ratio),decimal(before.current.share),decimal(after.current.share),preRank.get(d.geoid),postRank.get(d.geoid),
  ...[before.change.income,after.change.income,before.change.price,before.change.ratio,after.change.ratio,before.change.share,after.change.share].map(decimal),censusURL(d),d.link,d.historySource,d.historyNote,
  d.laborPeriod,d.laborForce,d.unemployed,...[d.unemployment,d.longTerm,d.underemployment,100*d.durationShare,100*d.partTimeShare].map(decimal),labor.rankOf(d),decimal(d.laborScore),
  d.primePeriod,d.primeTable,d.primePopulation,d.primeEmployed,decimal(d.prime),decimal(d.discouragedPer100),Math.round(d.discouragedPer100*d.laborForce/10000)*100,decimal(d.marginalPer100),decimal(d.broad),
  d.overallRank,d.fullTime>=cutoff?'Yes':'No',decimal(100*cutoff),decimal(d.overall),decimal(d.affordabilityScore),decimal(100*d.fullTime),d.workPopulation,d.fullTimeWorkers,d.laborPeriod,
  d.workedPastYear,decimal(100*d.anyWork),
  d.laborPeriod,d.workerGross,d.workerMargin,d.workerNet,decimal(d.adjustedRatio),
  ...before.series.flatMap((p,i)=>[p.incomeYear,p.gross,after.series[i].income,p.priceYear,p.price,decimal(p.ratio),decimal(after.series[i].ratio)])])
 return '\uFEFF'+[head,...data].map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n')
}

// Changes are evaluated from the buyer's perspective. Levels use their own scale.
export const changeScale={
 neutral:'#aabbd0',better:'#54e3b0',
 worse:['#ffdc68','#ffa351','#ff786c','#ff4979'],
 thresholds:{ratio:[10,20,35],share:[10,20,35],income:[10,20,35],price:[50,75,100]}
}
export function changeColor(key,value){
 if(!Number.isFinite(value))return changeScale.neutral
 const displayed=+value.toFixed(1)
 if(displayed===0)return changeScale.neutral
 const adverse=(key==='income'||key==='share')?-displayed:displayed
 if(adverse<0)return changeScale.better
 return changeScale.worse[changeScale.thresholds[key].filter(t=>adverse>=t).length]
}
