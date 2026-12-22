import {changeColor,distribution} from './metrics.js'

// The map and table already share the active values. Use the complete roster
// here, independent of the table's search filter, sort and supplementary columns.
const dollars=n=>'$'+Math.round(n).toLocaleString('en-US')
const ratio=n=>n.toFixed(1)+'×'
const rate=n=>n.toFixed(1)+'%'
const city=(d,label=d.full)=>`<a href="#explore" class="finding-city" data-num="${d.rank}" aria-label="View ${d.full} on map">${label}</a>`
const list=rows=>new Intl.ListFormat('en-US').format(rows.map(d=>city(d,rows.length>3?d.city:d.full)))
const count=n=>n+(n===1?' city':' cities')
const finding=(title,body)=>({title,body})
const change=(key,n,signed=true)=>{
 const value=+n.toFixed(1)
 const label=(!signed||value===0?'':value<0?'−':'+')+rate(Math.abs(value))
 return `<strong style="color:${changeColor(key,n)}">${label}</strong>`
}

function overallFindings(rows){
 const both=rows.filter(d=>d.affordabilityScore>=75&&d.laborScore>=75)
 const improving=both.filter(d=>d.post.change.ratio<-.05)
 const affordable=rows.filter(d=>d.affordabilityScore>=75)
 const weak=affordable.filter(d=>d.laborScore<25)
 const cheapest=distribution(rows,'ratio').ranked[0]
 const laborRank=rows.filter(d=>d.laborScore>cheapest.laborScore).length+1
 const trend=improving.length===1
  ?` Only ${city(improving[0])} became more affordable over the past decade. Its price-to-income ratio fell by ${change('ratio',improving[0].post.change.ratio,false)}.`
  :` In this group, ${count(improving.length)} became more affordable over the past decade.`
 return [
  finding(`${count(both.length)} rank in the top quarter for both labor health and affordability`,
   both.length?'The group includes '+list(both.slice(0,6))+'.'+trend:'No city scores at least 75 on both measures.'),
  finding('Low prices can come with a weaker job market',
   `Of the ${affordable.length} most affordable cities, ${weak.length} rank in the bottom quarter for labor health. ${city(cheapest)} has the lowest price-to-income ratio (${ratio(cheapest.ratio)}), yet ranks ${laborRank===rows.length?'last':laborRank+' of '+rows.length} for labor health.`)
 ]
}

function laborFindings(rows){
 const leader=rows[0]
 const low=rows.filter(d=>d.unemployment<5)
 const gap=low.filter(d=>d.fullTime<2/3)
 const example=distribution(gap,'fullTime').ranked[0]
 return [
  finding(`${leader.city} leads on labor health`,
   `In ${city(leader)}, ${rate(leader.fullTime*100)} of residents aged 25–54 usually worked at least 35 hours a week for 50 or more weeks. The median across cities was ${rate(distribution(rows,'fullTime').median*100)}.`),
  finding('Low unemployment can hide gaps in steady work',
   `${gap.length} of the ${low.length} cities with unemployment below 5% had fewer than two in three residents aged 25–54 working that schedule.`+
   (example?` In ${city(example)}, the share was ${rate(example.fullTime*100)}.`:''))
 ]
}

function latestFindings(rows,k,basis,stats){
 const lead=rows[0]
 if(k==='ratio'){
  const expensive=rows.filter(d=>d.ratio>=10)
  const strong=rows.filter(d=>d.laborScore>=75)
  const best=strong[0]
  return [
   finding(`A home costs at least 10 years of income in ${count(expensive.length)}`,
    `Across all cities, the median is ${ratio(stats.ratio.median)} one person’s annual ${basis} income. The range runs from ${ratio(lead.ratio)} in ${city(lead)} to ${ratio(rows.at(-1).ratio)} in ${city(rows.at(-1))}.`),
   finding('Where a strong job market meets lower prices',
    `Among the ${strong.length} cities in the top quarter for labor health, ${city(best)} has the lowest ratio. A median home costs ${dollars(best.price)}, or ${ratio(best.ratio)} the local ${basis} income.`)
  ]
 }
 if(k==='income'){
  const top=rows.slice(0,10)
  const high=top.filter(d=>d.ratio>=10)
  const balanced=rows.filter(d=>d.income>stats.income.median&&d.price<stats.price.median)
  const best=distribution(balanced,'ratio').ranked[0]
  return [
   finding('High incomes can still leave homes out of reach',
    `In ${high.length} of the 10 cities with the highest ${basis} incomes, a median home costs at least ten times that income. ${city(lead)} has the highest median income at ${dollars(lead.income)} and a ratio of ${ratio(lead.ratio)}.`),
   finding(`${count(balanced.length)} pair higher incomes with lower prices`,
    `They have incomes above ${dollars(stats.income.median)} and home prices below ${dollars(stats.price.median)}, the two sample medians. ${city(best)} has the lowest ratio in that group at ${ratio(best.ratio)}.`)
  ]
 }
 const budget=rows.filter(d=>d.price<250000)
 const strong=budget.filter(d=>d.laborScore>=75)
 const high=rows.filter(d=>d.price>stats.price.median&&d.ratio<stats.ratio.median)
 const example=high.at(-1)
 return [
  finding(`${count(budget.length)} have median home prices under $250,000`,
   strong.length?`Of those, ${list(strong)} also rank in the top quarter for labor health. Their median home prices start at ${dollars(strong[0].price)}.`:'None of these cities rank in the top quarter for labor health.'),
  finding('Higher prices can be offset by higher pay',
   `In ${count(high.length)}, homes cost more than the ${dollars(stats.price.median)} median but are more affordable relative to local income. In ${city(example)}, a ${dollars(example.price)} home costs ${ratio(example.ratio)} annual ${basis} income, below the ${ratio(stats.ratio.median)} median.`)
 ]
}

function changeFindings(rows,k,basis){
 const lead=rows[0],last=rows.at(-1)
 const current=d=>d.values.current
 if(k==='ratio'){
  // Match the one-decimal changes and neutral labels in the table.
  const worse=rows.filter(d=>+d.ratio.toFixed(1)>0).length
  const better=rows.filter(d=>+d.ratio.toFixed(1)<0).length
  const flat=rows.length-worse-better
  return [
   finding(`Homes became less affordable in ${count(worse)}`,
    `The price-to-income ratio fell in ${count(better)}${flat?' and barely changed in '+(flat===1?'one other city':count(flat)):''}. ${city(lead)} improved most (${change('ratio',lead.ratio)}) because ${basis} income (${change('income',lead.income)}) outpaced home prices (${change('price',lead.price)}).`),
   finding('The biggest setback started from a low base',
    `${city(last)} had the largest ratio increase (${change('ratio',last.ratio)}), from ${ratio(last.values.past.ratio)} to ${ratio(current(last).ratio)}. The latest ratio is still below the ${ratio(distribution(rows.map(current),'ratio').median)} median.`)
  ]
 }
 if(k==='income'){
  const gains=rows.filter(d=>d.income>=50)
  const lost=gains.filter(d=>+d.ratio.toFixed(1)>0)
  const winner=rows.find(d=>+d.ratio.toFixed(1)<0)
  return [
   finding('Even a 50% income gain often fell short',
    `Of ${count(gains.length)} where ${basis} income grew at least 50%, ${lost.length} became less affordable. ${city(lead)} led income growth (${change('income',lead.income)}), but home prices rose faster (${change('price',lead.price)}).`),
   finding('Where income gains stretched further',
    `${city(winner)} had the fastest income growth among cities that became more affordable. Income grew by ${change('income',winner.income,false)} and the price-to-income ratio fell from ${ratio(winner.values.past.ratio)} to ${ratio(current(winner).ratio)}.`)
  ]
 }
 const doubled=rows.filter(d=>d.price>=100)
 const behind=doubled.filter(d=>+d.ratio.toFixed(1)>0)
 return [
  finding(`Home prices at least doubled in ${count(doubled.length)}`,
   `${basis==='post-tax'?'Post-tax':'Pre-tax'} income growth lagged in ${behind.length===doubled.length?'all of them':behind.length+' of them'}. ${city(last)} saw the largest price increase (${change('price',last.price)}), from ${dollars(last.values.past.price)} to ${dollars(current(last).price)}.`),
  finding('Slow price growth can help buyers catch up',
   `${city(lead)} saw the smallest price increase (${change('price',lead.price)}). With ${basis} income up ${change('income',lead.income,false)}, its price-to-income ratio fell by ${change('ratio',lead.ratio,false)}.`)
 ]
}

export function conclusions(ui,stats){
 const k=ui.metric
 const rows=stats[k].ranked
 const basis=ui.post?'post-tax':'pre-tax'
 if(k==='overall')return overallFindings(rows)
 if(k==='laborScore')return laborFindings(rows)
 if(ui.change)return changeFindings(rows,k,basis)
 return latestFindings(rows,k,basis,stats)
}

// Rows run from weaker to stronger labor markets, columns from less to more
// affordable homes. The cutoffs match the app's five rating bands, with
// the two bands at either end grouped together.
const outlooks=[
 [
  ['Check both costs and pay','Steady employment and home prices both pose challenges here. Seek a full-time offer and check what it would buy before committing to a move.'],
  ['Line up a job first','The local job market is the bigger concern. Housing costs are closer to the middle of the group, so a reliable full-time offer would make the move easier to assess.'],
  ['Line up a job first','Try to secure a full-time offer before moving. The local labor market is relatively weak, but once you have steady pay, housing costs less relative to income than in most cities compared.']
 ],
 [
  ['Check housing costs first','The job market is near the middle of the group. Home prices are high relative to local pay, so compare any offer with the cost of homes you would actually consider.'],
  ['Compare offers and home prices','Both measures are near the middle of the group. The hours and pay a local employer can offer you may matter more than small differences in city ranks.'],
  ['Housing is the draw','Local pay goes further toward a home than in most of the cities compared. Employment conditions are more typical, so check whether openings in your field offer steady hours.']
 ],
 [
  ['Housing is the harder part','The job market compares favorably, but homes are expensive relative to local pay. Compare the salary on a full-time offer with home prices in the neighborhoods you’re considering.'],
  ['Work is the stronger draw','Employment conditions compare favorably. Housing is closer to the middle of the group, so check how far the pay from a full-time offer would go in your chosen neighborhood.'],
  ['Jobs and housing look favorable','This city is worth a closer look if you want steady work and a home. It has a stronger labor market and lower home prices relative to income than most of the cities compared.']
 ]
]
const band=score=>Math.round(score)<40?0:Math.round(score)<60?1:2

export function cityOutlook(ui,stats){
 const d=ui.city,rows=stats[ui.metric].ranked
 // Use current levels even when the active chart shows historical changes.
 // Overall and labor health have no adjustable income basis.
 const post=ui.post||ui.metric==='overall'||ui.metric==='laborScore'
 const latest=p=>post?p.post.current:p.pre.current
 const home=latest(d)
 const homes=distribution(rows.map(latest),'ratio')
 const housingRank=homes.rankOf(home)
 const laborRank=stats.laborScore.rankOf(d)
 const tied=homes.ranked.filter(p=>p.ratio===home.ratio).length-1
 const housingScore=post?d.affordabilityScore:100*(rows.length-housingRank-tied/2)/(rows.length-1)
 const [headline,advice]=outlooks[band(d.laborScore)][band(housingScore)]
 const workMedian=distribution(rows,'fullTime').median
 const basis=post?'estimated median post-tax':'median pre-tax'
 const work=`In the ${d.laborPeriod} survey, <b>${rate(100*d.fullTime)}</b> of residents aged 25–54 usually worked at least 35 hours a week for 50 or more weeks. The median across cities was ${rate(100*workMedian)}.`
 const housing=`The latest median home price is <b>${dollars(home.price)}</b>. That’s <b>${ratio(home.ratio)}</b> the ${basis} income of ${dollars(home.income)} per person per year, compared with ${ratio(homes.median)} across cities.`
 return {headline,advice,work,housing,laborRank,housingRank,housingScore,total:rows.length}
}

// Context for the selected city. The two bars always start at the same zero,
// including when the local change and the median fall on opposite sides of it.
export function benchmark(ui,stats){
 const {city:d,metric:k}=ui
 const {median}=stats[k]
 const min=Math.min(0,d[k],median),max=k==='overall'||k==='laborScore'?100:Math.max(0,d[k],median)
 const scale=value=>100*(value-min)/(max-min||1)
 const zero=scale(0)
 const bar=(label,value,selected)=>{
  const color=ui.change?changeColor(k,value):selected?ui.color(d):'#93a8c0'
  const left=Math.min(zero,scale(value))
  return `<div class="measure-row"><div>${label}<b style="color:${color}">${ui.format(value,k)}</b></div>
   <div class="measure-track" aria-hidden="true" style="--zero:${zero}%"><span style="background:${color};left:${left}%;width:${Math.abs(scale(value)-zero)}%"></span></div></div>`
 }
 let note
 if(k==='overall'){
  const diff=d.post.change
  const movement=k=>(diff[k]>0?'rose':'fell')+' by '+change(k,diff[k],false)
  const trend=+diff.ratio.toFixed(1)===0?'barely changed':movement('ratio')+', making homes '+(diff.ratio>0?'less':'more')+' affordable'
  note=`Over the past decade, home prices ${movement('price')} and post-tax income ${movement('income')}. The price-to-income ratio ${trend}.`+
   (d.historyNote?' Historical prices are approximate.':'')
 }else if(k==='laborScore'){
  note=`Unemployment was ${rate(d.unemployment)} among people aged 16 and older in the labor force, compared with a median of ${rate(distribution(stats[k].ranked,'unemployment').median)} across cities.`
 }else{
  const {past,current,change:diff}=d.values
  if(ui.change){
   const direction=Math.abs(diff.ratio)<.05?'about as affordable':diff.ratio<0?'more affordable':'less affordable'
   note=`The price-to-income ratio went from ${ratio(past.ratio)} to ${ratio(current.ratio)} (${change('ratio',diff.ratio)}). Homes ended the decade ${direction} relative to income.`
  }else{
   note=`One year of median ${ui.post?'post-tax':'pre-tax'} income covers ${rate(current.share)} of a median home’s price here, compared with ${rate(stats.share.median)} across cities.`
  }
 }
 const label=ui.info[k].short+(ui.periodLabel?' · '+ui.periodLabel:'')
 const heading=k==='overall'||k==='laborScore'
  ?`<h3 class="benchmark-rank">${label} <span><b style="color:${ui.color(d)}">#${stats[k].rankOf(d)}</b> of ${stats[k].ranked.length}</span></h3>`
  :`<h3>${label}</h3>`
 return `${heading}${bar(d.full,d[k],true)}${bar('Median of '+stats[k].ranked.length+' cities',median,false)}<p>${note}</p>`
}
