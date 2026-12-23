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
  const steadyShare=fullTimeWorkers/workedPastYear
  affordability.set(city,-city.price/net)
  Object.assign(city,{workedPastYear,anyWork,workPopulation,fullTimeWorkers,fullTime,steadyShare})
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
 // Score labor health from labor-force participants only (avoiding penalties for
 // stay-at-home caregivers, students or military families): equal standardized weight
 // on low unemployment (16+ labor force) and full-time year-round share among 25–54 workers.
 const zSteady=standardize(cities,d=>d.steadyShare)
 const zEmployed=standardize(cities,d=>100-d.unemployment)
 const strength=d=>0.5*zSteady.get(d)+0.5*zEmployed.get(d)
 assignPercentiles(cities,strength,'laborScore')
 assignPercentiles(cities,d=>affordability.get(d),'affordabilityScore')
 assignPercentiles(cities,d=>-d.workerRatio,'workerAffordability')
 // Full-time housing affordability is primary; cities with below-median labor health
 // receive a smooth downside penalty (sqrt(lab / 50)) with no extra bonus above the median.
 const n=cities.length
 const mid=score=>n===1?50:((n-1)*score+50)/n
 for(const city of cities){
  city.overall=mid(city.workerAffordability)*Math.sqrt(Math.min(1,mid(city.laborScore)/50))
 }
 const overallOrder=[...cities].sort((a,b)=>b.overall-a.overall)
 overallOrder.forEach((city,i)=>{
  city.overallRank=i && overallOrder[i-1].overall===city.overall?overallOrder[i-1].overallRank:i+1
 })
}

function standardize(cities,fn){
 const vals=cities.map(fn)
 const mean=vals.reduce((a,b)=>a+b,0)/vals.length
 const sd=Math.sqrt(vals.reduce((a,b)=>a+(b-mean)**2,0)/vals.length)
 return new Map(cities.map((c,i)=>[c,sd?(vals[i]-mean)/sd:0]))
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
