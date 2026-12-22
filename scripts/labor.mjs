// ACS B23025 city counts and 2025 BLS state estimates. See README for sources.
export function addLabor(cities,inputs){
 for(const city of cities){
  const {laborForce,employed,unemployed,period}=inputs.cities[city.geoid]
  const {unemployedThousands,longTermThousands,u5,u6}=inputs.states[city.state]
  if(!(laborForce===employed+unemployed && employed>0 && unemployed>=0 &&
    unemployedThousands>0 && longTermThousands>=0 && longTermThousands<=unemployedThousands &&
    u5>=0 && u5<=u6 && u6<100))throw Error('Invalid labor inputs for '+city.city)
  const durationShare=longTermThousands/unemployedThousands
  // U-5 and U-6 share a denominator. Its complement after U-5 is employment.
  const partTimeShare=(u6-u5)/(100-u5)
  const unemployment=100*unemployed/laborForce
  const longTerm=unemployment*durationShare
  const underemployment=100*employed*partTimeShare/laborForce
  Object.assign(city,{laborPeriod:period,laborForce,unemployed,unemployment,longTerm,underemployment,
   durationShare,partTimeShare})
 }
 // Include a second weight for unemployment lasting at least 27 weeks.
 const burden=d=>d.unemployment+d.longTerm+d.underemployment
 const sorted=[...cities].sort((a,b)=>burden(a)-burden(b))
 for(let start=0,end;start<sorted.length;start=end){
  end=start+1
  while(end<sorted.length && burden(sorted[start])===burden(sorted[end]))end++
  const mid=(start+end-1)/2
  const score=sorted.length===1?50:100*(1-mid/(sorted.length-1))
  for(let i=start;i<end;i++)sorted[i].laborScore=score
 }
}
