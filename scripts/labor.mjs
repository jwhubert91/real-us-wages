import {estimateTaxes} from '../dist/taxes.js'
// ACS B23027, B23025 and B23001/C23001 city counts and 2025 BLS state estimates. See README for sources.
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
  const fullTime=fullTimeWorkers/workPopulation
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
 const laborPoints=assignPercentiles(cities,strength,'laborScore')
 const housingPoints=assignPercentiles(cities,d=>affordability.get(d),'affordabilityScore')
 // Multiply midrank points before scaling to keep equal products exactly tied.
 for(const d of cities)d.overall=cities.length===1?50:
  100*Math.sqrt(housingPoints.get(d)*laborPoints.get(d))/(cities.length-1)
 const overallOrder=[...cities].sort((a,b)=>b.overall-a.overall)
 overallOrder.forEach((city,i)=>{
  city.overallRank=i && overallOrder[i-1].overall===city.overall?overallOrder[i-1].overallRank:i+1
 })
}

// The best city scores 100, the worst scores 0, and ties share their midrank.
function assignPercentiles(cities,strength,key){
 const points=new Map()
 const sorted=[...cities].sort((a,b)=>strength(b)-strength(a))
 for(let start=0,end;start<sorted.length;start=end){
  end=start+1
  while(end<sorted.length && strength(sorted[start])===strength(sorted[end]))end++
  const mid=(start+end-1)/2
  const beaten=sorted.length-1-mid
  for(let i=start;i<end;i++){
   points.set(sorted[i],beaten)
   sorted[i][key]=sorted.length===1?50:100*beaten/(sorted.length-1)
  }
 }
 return points
}
