import {estimateTaxes} from '../dist/taxes.js'
// ACS B23027, B23025, B23001/C23001 and B24022 city counts and 2025 BLS state estimates. See README for sources.
export function addLabor(cities,inputs){
 const affordability=new Map()
 for(const city of cities){
  const {laborForce,employed,unemployed,period,primeTable,primePeriod,primePopulation,primeEmployed}=inputs.cities[city.geoid]
  const {unemployedThousands,longTermThousands,u3,u4,u5,u6}=inputs.states[city.state]
  if(!(laborForce===employed+unemployed && employed>0 && unemployed>=0 &&
    unemployedThousands>0 && longTermThousands>=0 && longTermThousands<=unemployedThousands &&
    primePopulation>0 && primeEmployed>=0 && primeEmployed<=primePopulation &&
    u3>=0 && u3<=u4 && u4<=u5 && u5<=u6 && u6<100))throw Error('Invalid labor inputs for '+city.city)
  // B23027 uses all residents, unlike the civilian-only prime-age rate.
  const {workPopulation,fullTimeWorkers,workedPastYear}=inputs.cities[city.geoid]
  const net=estimateTaxes(city).net
  if(!(workPopulation>=workedPastYear && workedPastYear>=fullTimeWorkers && fullTimeWorkers>0 && net>0 && city.price>0))
   throw Error('Invalid overall score inputs for '+city.city)
  const {workerGross,workerMargin}=inputs.cities[city.geoid]
  if(!(workerGross>0 && workerMargin>=0))throw Error('Invalid worker inputs for '+city.city)
  const workerNet=estimateTaxes(city,workerGross).net
  const workerRatio=city.price/workerNet
  if(!Number.isFinite(workerRatio)||workerRatio<=0)throw Error('Invalid ratio for '+city.city)
  // B23027 counts all residents aged 25–54, including those outside the labor force.
  const fullTime=fullTimeWorkers/workPopulation
  Object.assign(city,{workerGross,workerMargin,workerNet,workerRatio})
  const anyWork=workedPastYear/workPopulation
  affordability.set(city,-city.price/net)
  Object.assign(city,{workedPastYear,anyWork,workPopulation,fullTimeWorkers,fullTime})
  const durationShare=longTermThousands/unemployedThousands
  // U-5 and U-6 share a denominator. Its complement after U-5 is employment.
  const partTimeShare=(u6-u5)/(100-u5)
  const unemployment=100*unemployed/laborForce
  const longTerm=unemployment*durationShare
  const underemployment=100*employed*partTimeShare/laborForce
  // Solve (U + X)/(L + X) for X/L using statewide U-3 and U-4 or U-5.
  const discouragedPer100=100*(u4-u3)/(100-u4)
  const marginalPer100=100*(u5-u3)/(100-u5)
  const broad=100*(unemployment+marginalPer100+underemployment)/(100+marginalPer100)
  const prime=100*primeEmployed/primePopulation
  Object.assign(city,{prime,primePeriod,primeTable,primePopulation,primeEmployed,
   discouragedPer100,marginalPer100,broad,laborPeriod:period,laborForce,unemployed,unemployment,longTerm,underemployment,
   durationShare,partTimeShare})
 }
 // Rank city survey rates only. Higher unemployment lowers the weighted total.
 const strength=d=>45*d.fullTime+25*d.anyWork+0.20*d.prime+0.10*(100-d.unemployment)
 assignPercentiles(cities,strength,'laborScore')
 assignPercentiles(cities,d=>affordability.get(d),'affordabilityScore')
 assignPercentiles(cities,d=>-d.workerRatio,'workerAffordability')
 // Combine labor health and full-time affordability using the geometric mean of mid-percentiles
 // so strength on one axis cannot hide weakness on the other and no city collapses to zero.
 const n=cities.length
 const mid=score=>n===1?50:((n-1)*score+50)/n
 for(const city of cities){
  city.overall=Math.sqrt(mid(city.laborScore)*mid(city.workerAffordability))
 }
 const overallOrder=[...cities].sort((a,b)=>b.overall-a.overall)
 overallOrder.forEach((city,i)=>{
  city.overallRank=i && overallOrder[i-1].overall===city.overall?overallOrder[i-1].overallRank:i+1
 })
}

// The best city scores 100, the worst scores 0, and ties share their midrank.
function assignPercentiles(cities,strength,key){
 const sorted=[...cities].sort((a,b)=>strength(b)-strength(a))
 for(let start=0,end;start<sorted.length;start=end){
  end=start+1
  while(end<sorted.length && strength(sorted[start])===strength(sorted[end]))end++
  const mid=(start+end-1)/2
  const beaten=sorted.length-1-mid
  for(let i=start;i<end;i++){
   sorted[i][key]=sorted.length===1?50:100*beaten/(sorted.length-1)
  }
 }
}
