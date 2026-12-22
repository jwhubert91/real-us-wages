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
 return summarize(decade(d,postTax))
}

function summarize(series){
 const past=series[0],current=series[10]
 const change=Object.fromEntries([...metrics,'share'].map(k=>[k,changePct(past[k],current[k])]))
 return {current,past,series,change}
}

// Extend each series by its own compound annual growth rate. The missing
// 2020 survey does not shorten the ten-year interval between endpoints.
export function project(history){
 const {past,current}=history
 const growth=k=>(current[k]/past[k])**(1/10)
 const rates={gross:growth('gross'),income:growth('income'),price:growth('price')}
 const series=Array.from({length:11},(_,i)=>{
  if(i===0)return current
  const extend=k=>Math.round(current[k]*rates[k]**i)
  const income=extend('income'),price=extend('price')
  return {incomeYear:current.incomeYear+i,priceYear:current.priceYear+i,
    gross:extend('gross'),income,price,ratio:price/income,share:income/price*100}
 })
 return {...summarize(series),rates}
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
 const ranked=ordered(cities,key,['income','laborScore'].includes(key)?-1:1).filter(d=>d[key]!=null)
 const m=Math.floor(ranked.length/2)
 const median=ranked.length?(ranked[m][key]+ranked[Math.floor((ranked.length-1)/2)][key])/2:null
 return {ranked,median}
}

export function exportCSV(cities){
 const rows=cities.map(d=>({d,tax:estimateTaxes(d),before:measures(d,false),after:measures(d,true)}))
 for(const row of rows){
  row.preProjection=project(row.before).current
  row.postProjection=project(row.after).current
 }
 const ranks=which=>new Map([...rows].sort((a,b)=>a[which].current.ratio-b[which].current.ratio).map(({d},i)=>[d.geoid,i+1]))
 const preRank=ranks('before'),postRank=ranks('after')
 const decimal=v=>v==null?'':v.toFixed(6)
 const years=Array.from({length:11},(_,i)=>10-i)
 const head=['City','State','Population rank in sample','Population July 2025','Census place','Census geographic identifier','American Community Survey end year','American Community Survey duration in years','Median individual income in US dollars','90% gross income margin of error in US dollars',
  'Estimated federal tax in US dollars 2025','Estimated state tax in US dollars 2025','Estimated local tax in US dollars 2025','Total income tax in US dollars','Estimated post-tax income in US dollars',
  'Median home sale price in US dollars including condos','Three months ending','Price / gross income','Price / post-tax income','Gross income / price %','Post-tax income / price %','Pre-tax ratio rank','Post-tax ratio rank',
  'Gross income 10-year change %','Post-tax income 10-year change % (2025 rules)','Home price 10-year change %','Price / gross income 10-year change %','Price / post-tax income 10-year change %',
  'Gross income / price 10-year change %','Post-tax income / price 10-year change %','American Community Survey source','Redfin source','Historical price source','Coverage notes',
  'Projected income year','Projected gross income in US dollars','Projected post-tax income in US dollars','Projected sale year','Projected home price in US dollars',
  'Projected price / gross income','Projected price / post-tax income','Projected gross income / price %','Projected post-tax income / price %',
  'City employment survey period','Civilian labor force','Unemployed','City unemployment %','Modeled long-term unemployment (27+ weeks) % of labor force','Modeled underemployment (involuntary part-time) % of labor force','State long-term share of unemployed 2025 %','State involuntary part-time share of employed 2025 %','Relative labor health score out of 100',
  ...years.flatMap(n=>['Income year','Gross income in US dollars','Post-tax income in US dollars (2025 rules)','Sale year','Home price in US dollars','Price / gross income','Price / post-tax income'].map(k=>k+' ('+(n===0?'latest':n===1?'1 year earlier':n+' years earlier')+')'))]
 const data=rows.map(({d,tax,before,after,preProjection:pre,postProjection:post})=>[d.city,d.state,d.rank,d.population,d.censusName,d.geoid,d.incomeYear,d.incomePeriod,d.income,d.moe,
  tax.federal,tax.state,tax.local,tax.total,tax.net,d.price,d.end,decimal(before.current.ratio),decimal(after.current.ratio),decimal(before.current.share),decimal(after.current.share),preRank.get(d.geoid),postRank.get(d.geoid),
  ...[before.change.income,after.change.income,before.change.price,before.change.ratio,after.change.ratio,before.change.share,after.change.share].map(decimal),censusURL(d),d.link,d.historySource,d.historyNote,
  pre.incomeYear,pre.income,post.income,pre.priceYear,pre.price,decimal(pre.ratio),decimal(post.ratio),decimal(pre.share),decimal(post.share),
  d.laborPeriod,d.laborForce,d.unemployed,...[d.unemployment,d.longTerm,d.underemployment,100*d.durationShare,100*d.partTimeShare].map(decimal),Math.round(d.laborScore),
  ...before.series.flatMap((p,i)=>[p.incomeYear,p.gross,after.series[i].income,p.priceYear,p.price,decimal(p.ratio),decimal(after.series[i].ratio)])])
 return '\uFEFF'+[head,...data].map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\n')
}
