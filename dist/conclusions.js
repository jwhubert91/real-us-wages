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
// Every card and paragraph must make sense on its own, so the Census
// full-time, year-round measure is spelled out wherever it appears.
const steadyWork='worked full time all year (at least 35 hours a week for 50 or more weeks)'
const change=(key,n,signed=true)=>{
 const value=+n.toFixed(1)
 const label=(!signed||value===0?'':value<0?'−':'+')+rate(Math.abs(value))
 return `<strong style="color:${changeColor(key,n)}">${label}</strong>`
}

function overallFindings(rows){
 const both=rows.filter(d=>d.workerAffordability>=75&&d.laborScore>=75)
 const improving=both.filter(d=>d.post.change.ratio<-.05)
 const leader=rows[0]
 const laborRank=rows.filter(d=>d.laborScore>leader.laborScore).length+1
 const affRank=rows.filter(d=>d.workerAffordability>leader.workerAffordability).length+1
 const cheapest=[...rows].sort((a,b)=>a.workerRatio-b.workerRatio)[0]
 const cheapestLaborRank=rows.filter(d=>d.laborScore>cheapest.laborScore).length+1
 const trend=!improving.length?' None of them became more affordable over the past decade.'
  :improving.length===1
  ?` Of these, only ${city(improving[0])} became more affordable over the past decade. Its price-to-income ratio fell by ${change('ratio',improving[0].post.change.ratio,false)}.`
  :` Of these, ${count(improving.length)} became more affordable over the past decade.`
 return [
  finding(`${count(both.length)} rank${both.length===1?'s':''} in the top quarter for both steady work and full-time affordability`,
   both.length?(both.length>6?'The highest-ranked are ':both.length===1?'It is ':'They are ')+list(both.slice(0,6))+'.'+trend:'No city ranks in the top quarter on both measures.'),
  finding('What puts '+leader.city+' first overall?',
   `${city(leader)} combines a #${affRank} full-time affordability rank (${leader.workerRatio.toFixed(2)}× post-tax full-time pay of ${dollars(leader.workerNet)} on a ${dollars(leader.price)} home) with above-median labor health (#${laborRank}, ${rate(leader.unemployment)} unemployment and ${rate(100*leader.steadyShare)} of workers aged 25–54 working full time all year), so no downside discount applies. By contrast, ${city(cheapest)} has the lowest full-time multiple (${cheapest.workerRatio.toFixed(2)}×), but ranks ${cheapestLaborRank===rows.length?'last among '+rows.length+' cities':'#'+cheapestLaborRank+' of '+rows.length} in labor health, dropping it to #${cheapest.overallRank} overall.`)
 ]
}

function laborFindings(rows){
 const leader=rows[0]
 const low=rows.filter(d=>d.unemployment<5)
 const gap=low.filter(d=>d.steadyShare<0.75)
 const example=distribution(gap,'steadyShare').ranked[0]
 return [
  finding(`${leader.city} ranks first for labor health`,
   `In ${city(leader)}, unemployment was ${rate(leader.unemployment)} and ${rate(leader.steadyShare*100)} of workers aged 25–54 ${steadyWork}. The median across all ${rows.length} cities was ${rate(distribution(rows,'steadyShare').median*100)}.`),
  finding('Low unemployment can still hide part-year work',
   `In ${gap.length} of the ${low.length} cities with unemployment below 5%, fewer than three in four workers aged 25–54 ${steadyWork}.`+
   (example?` In ${city(example)}, only ${rate(example.steadyShare*100)} did.`:'')+
   ' Looking at active workers avoids penalizing stay-at-home caregivers or military families while still catching seasonal and part-time churn.')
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
    `The median across all ${rows.length} cities is ${stats.ratio.median.toFixed(1)} years of one person’s ${basis} income, shown as ${ratio(stats.ratio.median)}. The range runs from ${ratio(lead.ratio)} in ${city(lead)} to ${ratio(rows.at(-1).ratio)} in ${city(rows.at(-1))}.`),
   finding('Where a strong job market meets lower prices',
    `Among the ${strong.length} cities in the top quarter for labor health, ${city(best)} has the lowest price-to-income ratio. Its median home costs ${dollars(best.price)}, or ${ratio(best.ratio)} one person’s annual ${basis} income there.`)
  ]
 }
 if(k==='income'){
  const top=rows.slice(0,10)
  const high=top.filter(d=>d.ratio>=10)
  const balanced=rows.filter(d=>d.income>stats.income.median&&d.price<stats.price.median)
  const best=distribution(balanced,'ratio').ranked[0]
  return [
   finding('High incomes can still leave homes out of reach',
    `In ${high.length} of the 10 cities with the highest ${basis} incomes, a median home costs at least 10 times that income. ${city(lead)} has the highest median income at ${dollars(lead.income)}, and a median home there costs ${ratio(lead.ratio)} that amount.`),
   finding(`${count(balanced.length)} pair${balanced.length===1?'s':''} higher incomes with lower prices`,
    `Their median ${basis} income is above ${dollars(stats.income.median)} and their median home price is below ${dollars(stats.price.median)}, the midpoints for all ${rows.length} cities. Among them, ${city(best)} has the lowest price-to-income ratio at ${ratio(best.ratio)}.`)
  ]
 }
 const budget=rows.filter(d=>d.price<250000)
 const strong=budget.filter(d=>d.laborScore>=75)
 const high=rows.filter(d=>d.price>stats.price.median&&d.ratio<stats.ratio.median)
 const example=high.at(-1)
 return [
  finding(`${count(budget.length)} have median home prices under $250,000`,
   strong.length?`Of those, ${list(strong)} also rank${strong.length===1?'s':''} in the top quarter for labor health. `+(strong.length===1?`Its median home price is ${dollars(strong[0].price)}.`:`Their median home prices start at ${dollars(strong[0].price)}.`):'None of them ranks in the top quarter for labor health.'),
  finding('Higher prices can be offset by higher pay',
   `In ${count(high.length)}, the median home price is above the ${dollars(stats.price.median)} midpoint for all cities, yet a home costs fewer years of local income than the ${ratio(stats.ratio.median)} median. In ${city(example)}, a ${dollars(example.price)} home costs ${ratio(example.ratio)} one person’s annual ${basis} income.`)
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
  const medianNow=distribution(rows.map(current),'ratio').median
  return [
   finding(`Homes became less affordable in ${count(worse)}`,
    `In those cities, home prices rose faster than ${basis} income over the past 10 years. The price-to-income ratio fell in ${count(better)}${flat?' and barely changed in '+(flat===1?'one other city':count(flat)):''}. ${city(lead)} improved most (${change('ratio',lead.ratio)}) because ${basis} income (${change('income',lead.income)}) grew faster than home prices (${change('price',lead.price)}).`),
   finding('The biggest setback started from a low base',
    `${city(last)} had the largest 10-year rise in its price-to-income ratio (${change('ratio',last.ratio)}), from ${ratio(last.values.past.ratio)} to ${ratio(current(last).ratio)}. ${current(last).ratio<medianNow?'That is still below':'That is now above'} the latest ${ratio(medianNow)} median for all cities.`)
  ]
 }
 if(k==='income'){
  const gains=rows.filter(d=>d.income>=50)
  const lost=gains.filter(d=>+d.ratio.toFixed(1)>0)
  const winner=rows.find(d=>+d.ratio.toFixed(1)<0)
  return [
   finding('Even a 50% income gain often fell short',
    `Of the ${count(gains.length)} where ${basis} income grew at least 50% over 10 years, homes still became less affordable in ${lost.length}. ${city(lead)} had the fastest income growth (${change('income',lead.income)}), but home prices there rose faster (${change('price',lead.price)}).`),
   finding('Where income gains stretched further',
    `${city(winner)} had the fastest income growth among cities where homes became more affordable. Its ${basis} income grew by ${change('income',winner.income,false)} and its price-to-income ratio fell from ${ratio(winner.values.past.ratio)} to ${ratio(current(winner).ratio)}.`)
  ]
 }
 const doubled=rows.filter(d=>d.price>=100)
 const behind=doubled.filter(d=>+d.ratio.toFixed(1)>0)
 return [
  finding(`Home prices at least doubled in ${count(doubled.length)}`,
   `Over the past 10 years, ${basis} income grew more slowly than prices in ${behind.length===doubled.length?'all of them':behind.length+' of them'}. ${city(last)} saw the largest price increase (${change('price',last.price)}), from ${dollars(last.values.past.price)} to ${dollars(current(last).price)}.`),
  finding('Slow price growth can help buyers catch up',
   `${city(lead)} saw the smallest 10-year price increase (${change('price',lead.price)}). With ${basis} income up ${change('income',lead.income,false)}, its price-to-income ratio fell by ${change('ratio',lead.ratio,false)}.`)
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
  ['Check both costs and pay','Steady work is harder to find here than in most cities we rank, and homes are expensive relative to local pay. Get a full-time offer first, then check what that salary would buy before you commit to a move.'],
  ['Line up a job first','The job market is the bigger concern here. Home prices relative to pay are about average for the cities we rank, so a firm full-time offer is the thing to secure before you move.'],
  ['Line up a job first','Try to secure a full-time offer before moving. The job market is weaker than in most cities we rank, but with steady pay a home costs less relative to income than in most of them.']
 ],
 [
  ['Check housing costs first','The job market is about average for the cities we rank. Homes are expensive relative to local pay, so compare any job offer with the price of homes you would actually consider.'],
  ['Compare offers and home prices','The job market and home prices relative to pay are both about average for the cities we rank. The hours and pay of a specific job offer will matter more than small differences in rank.'],
  ['Housing is the draw','Local pay goes further toward a home here than in most cities we rank. The job market is about average, so check whether openings in your field offer steady, full-time hours.']
 ],
 [
  ['Housing is the harder part','The job market is stronger than in most cities we rank, but homes are expensive relative to local pay. Compare the salary on a full-time offer with home prices in the neighborhoods you’re considering.'],
  ['Work is the stronger draw','The job market is stronger than in most cities we rank. Home prices relative to pay are about average, so check how far a full-time salary would go in the neighborhoods you’re considering.'],
  ['Jobs and housing look favorable','This city is worth a closer look if you want steady work and a home of your own. Its job market is stronger, and its homes cost less relative to income, than in most cities we rank.']
 ]
]
const band=score=>Math.round(score)<40?0:Math.round(score)<60?1:2

export function cityOutlook(ui,stats){
 const d=ui.city,rows=stats[ui.metric].ranked
 // Use current levels even when the active chart shows historical changes.
 // Overall and labor health have no adjustable income basis.
 const overall=ui.metric==='overall'
 const post=ui.post||overall||ui.metric==='laborScore'
 const latest=p=>post?p.post.current:p.pre.current
 const home=latest(d)
 const homes=distribution(rows.map(latest),'ratio')
 const workerAff=stats.workerAffordability||distribution(rows,'workerAffordability')
 const housingRank=overall?workerAff.rankOf(d):homes.rankOf(home)
 const laborRank=stats.laborScore.rankOf(d)
 const tied=homes.ranked.filter(p=>p.ratio===home.ratio).length-1
 const housingScore=overall?d.workerAffordability:post?d.affordabilityScore:100*(rows.length-housingRank-tied/2)/(rows.length-1)
 const [headline,advice]=outlooks[band(d.laborScore)][band(housingScore)]
 const steadyMedian=distribution(rows,'steadyShare').median
 const ftMedian=distribution(rows,'workerRatio').median
 const basis=post?'estimated median post-tax':'median pre-tax'
 const work=`In the ${d.laborPeriod} Census survey, unemployment was <b>${rate(d.unemployment)}</b> and <b>${rate(100*d.steadyShare)}</b> of workers aged 25–54 ${steadyWork}. The median across all ${rows.length} cities was ${rate(100*steadyMedian)}.`
 const housing=overall
  ?`The median home sells for <b>${dollars(d.price)}</b>. That’s <b>${d.workerRatio.toFixed(2)}×</b> the estimated median post-tax full-time pay of ${dollars(d.workerNet)} a year for one worker. The median across all ${rows.length} cities is ${ftMedian.toFixed(2)}×.`
  :`The median home sells for <b>${dollars(home.price)}</b>. That’s <b>${ratio(home.ratio)}</b> the ${basis} income of ${dollars(home.income)} a year for one person. The median across all ${rows.length} cities is ${ratio(homes.median)}.`
 const n=rows.length,labMid=n===1?50:((n-1)*d.laborScore+50)/n
 const penalty=labMid<50?Math.round((1-Math.sqrt(labMid/50))*100):0
 const overallNote=overall
  ?(penalty
   ?`Overall rank #${d.overallRank} (score ${Math.round(d.overall)}/100) starts from ${d.city}’s #${housingRank} full-time affordability rank and applies a ${penalty}% downside discount for below-median labor health (#${laborRank}). `
   :`Overall rank #${d.overallRank} (score ${Math.round(d.overall)}/100) reflects ${d.city}’s #${housingRank} full-time affordability rank with no downside discount for labor health (#${laborRank}, at or above median). `)
  :''
 return {headline,advice:overallNote+advice,work,housing,laborRank,housingRank,housingScore,total:rows.length}
}

// 2D quadrant view of the two Overall pillars (Labor health vs. Full-time affordability).
export function quadrantPlot(ui,stats){
 const rows=stats.overall.ranked,selected=ui.city
 const L=56,R=22,T=22,B=48,W=680-L-R,H=390-T-B
 const sx=v=>L+v/100*W,sy=v=>T+(1-v/100)*H
 // Iso-score contours for overall = aff * sqrt(min(1, lab / 50)):
 // curved upward below median labor (50), flat horizontal above 50.
 const curve=c=>{
  const pts=[]
  const start=50*(c/100)*(c/100)
  for(let i=0;i<=32;i++){
   const x=start+(50-start)*i/32,y=c*Math.sqrt(50/x)
   pts.push((i?'L':'M')+sx(x).toFixed(1)+' '+sy(y).toFixed(1))
  }
  pts.push('L'+sx(100).toFixed(1)+' '+sy(c).toFixed(1))
  return pts.join('')
 }
 const contours=[25,50,75].map(c=>`<path class="q-curve" d="${curve(c)}"/><text class="q-curve-label" x="${(sx(100)-4).toFixed(1)}" y="${(sy(c)-4).toFixed(1)}" text-anchor="end">${c}</text>`).join('')
 const ticks=[0,25,50,75,100].map(v=>
  `<text class="q-tick" x="${sx(v).toFixed(1)}" y="${T+H+18}" text-anchor="middle">${v}</text>`+
  `<text class="q-tick" x="${L-10}" y="${(sy(v)+4).toFixed(1)}" text-anchor="end">${v}</text>`
 ).join('')
 const cheapest=[...rows].sort((a,b)=>a.workerRatio-b.workerRatio)[0]
 const bestLabor=[...rows].sort((a,b)=>b.laborScore-a.laborScore)[0]
 const lowest=rows.at(-1)
 const landmarks=[selected,rows[0],bestLabor,cheapest,lowest].filter((d,i,a)=>d&&a.indexOf(d)===i)
 const placed=[]
 const labels=landmarks.map(d=>{
  const cx=sx(d.laborScore),cy=sy(d.workerAffordability),isSel=d===selected
  if(!isSel&&placed.some(([px,py])=>Math.abs(px-cx)<74&&Math.abs(py-cy)<22))return ''
  placed.push([cx,cy])
  const right=cx>L+W-120
  const tx=cx+(right?-11:11),ty=cy+(cy<T+26?14:-9)
  return `<text class="q-city${isSel?' selected':''}" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="${right?'end':'start'}">${d.city}${isSel?' · #'+d.overallRank:''}</text>`
 }).join('')
 const orderedDots=[...rows.filter(d=>d!==selected),selected]
 const dots=orderedDots.map(d=>{
  const cx=sx(d.laborScore).toFixed(1),cy=sy(d.workerAffordability).toFixed(1),isSel=d===selected
  const tone=ui.mark(d,'overall')
  const halo=isSel?`<circle class="q-halo" cx="${cx}" cy="${cy}" r="11" fill="${tone}"/>`:''
  return `${halo}<circle class="q-dot${isSel?' selected':''}" data-num="${d.rank}" tabindex="0" role="button" aria-label="${d.full}, overall rank #${d.overallRank}, labor health ${Math.round(d.laborScore)}, full-time affordability ${Math.round(d.workerAffordability)}" cx="${cx}" cy="${cy}" r="${isSel?6.5:4.5}" fill="${tone}"/>`
 }).join('')
 return `<div class="quadrant-card">
  <div class="quadrant-head">
   <div>
    <h3>Steady work vs. full-time affordability</h3>
    <p>Each dot is one of the ${rows.length} cities, colored by overall rank. Contours trace equal overall scores—flat above median labor health, curving up where weaker job markets apply a smooth discount.</p>
   </div>
  </div>
  <div class="quadrant-stage">
   <svg viewBox="0 0 680 390" role="img" aria-label="Scatter plot of labor health score versus full-time affordability score for all ${rows.length} cities">
    <rect x="${L}" y="${T}" width="${W}" height="${H}" rx="6" class="q-bg"/>
    <rect x="${sx(60).toFixed(1)}" y="${T}" width="${(sx(100)-sx(60)).toFixed(1)}" height="${(sy(60)-T).toFixed(1)}" class="q-sweet"/>
    <line x1="${sx(50).toFixed(1)}" y1="${T}" x2="${sx(50).toFixed(1)}" y2="${T+H}" class="q-mid"/>
    <line x1="${L}" y1="${sy(50).toFixed(1)}" x2="${L+W}" y2="${sy(50).toFixed(1)}" class="q-mid"/>
    ${contours}
    <text class="q-corner sweet" x="${(sx(80)).toFixed(1)}" y="${T+16}" text-anchor="middle">Strong jobs · Affordable</text>
    <text class="q-corner" x="${(sx(25)).toFixed(1)}" y="${T+16}" text-anchor="middle">Weaker jobs · Affordable</text>
    <text class="q-corner" x="${(sx(75)).toFixed(1)}" y="${T+H-10}" text-anchor="middle">Strong jobs · Pricier</text>
    <text class="q-corner" x="${(sx(25)).toFixed(1)}" y="${T+H-10}" text-anchor="middle">Weaker jobs · Pricier</text>
    ${ticks}
    <text class="q-axis" x="${L+W/2}" y="382" text-anchor="middle">Labor health score →</text>
    <text class="q-axis" x="15" y="${T+H/2}" text-anchor="middle" transform="rotate(-90 15 ${T+H/2})">Full-time affordability score →</text>
    ${dots}
    ${labels}
   </svg>
   <div class="quadrant-tip" hidden></div>
  </div>
 </div>`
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
  const fill=!ui.change&&selected?ui.mark(d):color
  const left=Math.min(zero,scale(value))
  return `<div class="measure-row"><div>${label}<b style="color:${color}">${ui.format(value,k)}</b></div>
   <div class="measure-track" aria-hidden="true" style="--zero:${zero}%"><span style="background:${fill};left:${left}%;width:${Math.abs(scale(value)-zero)}%"></span></div></div>`
 }
 let note
 if(k==='overall'){
  const diff=d.post.change
  const movement=k=>(diff[k]>0?'rose':'fell')+' by '+change(k,diff[k],false)
  const trend=+diff.ratio.toFixed(1)===0?'barely changed':movement('ratio')+', making homes '+(diff.ratio>0?'less':'more')+' affordable'
  note=`For context, the historical series uses individual income across work schedules. Over the past decade, home prices ${movement('price')} and post-tax income ${movement('income')}. The price-to-income ratio ${trend}.`+
   (d.historyNote?' Historical prices are approximate.':'')
 }else if(k==='laborScore'){
  note=`Unemployment was ${rate(d.unemployment)} among people aged 16 and older who were working or looking for work. The median across all ${stats[k].ranked.length} cities was ${rate(distribution(stats[k].ranked,'unemployment').median)}.`
 }else{
  const {past,current,change:diff}=d.values
  if(ui.change){
   const direction=Math.abs(diff.ratio)<.05?'about as affordable':diff.ratio<0?'more affordable':'less affordable'
   note=`The price-to-income ratio went from ${ratio(past.ratio)} to ${ratio(current.ratio)} (${change('ratio',diff.ratio)}). Homes ended the decade ${direction} relative to income.`
  }else{
   note=`One year of median ${ui.post?'post-tax':'pre-tax'} income covers ${rate(current.share)} of the median home price here. The median across all ${stats[k].ranked.length} cities is ${rate(stats.share.median)}.`
  }
 }
 const label=ui.info[k].short+(ui.periodLabel?' · '+ui.periodLabel:'')
 const heading=k==='overall'||k==='laborScore'
  ?`<h4 class="benchmark-rank">${label} <span><b style="color:${ui.color(d)}">#${stats[k].rankOf(d)}</b> of ${stats[k].ranked.length}</span></h4>`
  :`<h4>${label}</h4>`
 return `${heading}${bar(d.full,d[k],true)}${bar('Median of '+stats[k].ranked.length+' cities',median,false)}<p>${note}</p>`
}
