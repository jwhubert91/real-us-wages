import assert from 'node:assert/strict'
import { serve } from './serve.mjs'
import { cities } from '../dist/cities.js'
import { atlas } from '../dist/atlas.js'
import { skyline } from '../dist/skyline.js'
import { changePct, distribution, exportCSV, measures, ordered, project } from '../dist/metrics.js'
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
  assert.equal(project(net).current.price,project(gross).current.price)
  assert.ok(project(net).current.income<project(gross).current.income)
  for(const m of [net,gross]){
    const projected=project(m)
    assert.equal(projected.series.length,11)
    assert.deepEqual(projected.past,m.current)
    assert.equal(projected.current.priceYear,2036)
    assert.equal(projected.current.incomeYear,c.incomeYear+10)
    for(const [i,p] of projected.series.entries()){
      for(const k of ['income','price']){
        const expected=m.current[k]*(m.current[k]/m.past[k])**(i/10)
        assert.ok(Math.abs(p[k]-expected)<.500001)
      }
      assert.equal(p.ratio,p.price/p.income)
      assert.equal(p.share,p.income/p.price*100)
    }
    assert.equal(Math.sign(projected.change.ratio),Math.sign(m.change.ratio))
    assert.equal(m.series.length,11)
    assert.equal(m.current.priceYear-m.past.priceYear,10)
    assert.equal(m.current.incomeYear-m.past.incomeYear,10)
    assert.ok(m.past.price>0 && m.past.income>0)
    for(const k of ['income','price','ratio','share']){
      assert.equal(m.change[k],(m.current[k]/m.past[k]-1)*100)
    }
    for(const p of m.series){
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
assert.deepEqual(ordered(sample,'price',-1).map(c=>c.price),[11,7,3,1,null])
const csv=exportCSV(cities)
assert.equal(csv.split('\n').length,cities.length+1)
assert.match(csv,/Projected price \/ post-tax income/)
assert.doesNotMatch(csv,/NaN|undefined|Infinity/)
assert.match(csv,/Estimated post-tax income/)
for (const file of ['/', '/index.html','/mark.svg','/style.css','/app.js','/metrics.js','/taxes.js','/cities.js','/icons.js','/map.js','/skyline.js','/landmarks.js','/atlas.js','/fonts/dm-sans.woff2','/fonts/inter.woff2','/../package.json','/data/homes/prices.json']) {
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

const laborInputs=JSON.parse(await readFile(join(base,'../data/labor/inputs.json')))
assert.equal(Object.keys(laborInputs.states).length,51)
assert.equal(Object.keys(laborInputs.cities).length,cities.length)
const laborOrder=distribution(cities,'laborScore').ranked
const burden=d=>d.unemployment+d.longTerm+d.underemployment
const closeEnough=(a,b)=>assert.ok(Math.abs(a-b)<1e-9)
for(const [i,d] of laborOrder.entries()){
 const c=laborInputs.cities[d.geoid],s=laborInputs.states[d.state]
 assert.equal(d.laborPeriod,['5010675','5414600'].includes(d.geoid)?'2020–2024':'2025')
 assert.equal(c.employed+c.unemployed,c.laborForce)
 closeEnough(d.unemployment,100*c.unemployed/c.laborForce)
 closeEnough(d.longTerm,d.unemployment*s.longTermThousands/s.unemployedThousands)
 closeEnough(d.underemployment,(100-d.unemployment)*(s.u6-s.u5)/(100-s.u5))
 assert.ok(d.longTerm>=0 && d.longTerm<=d.unemployment && d.underemployment>=0)
 if(i)assert.ok(burden(laborOrder[i-1])<=burden(d))
 const points=cities.reduce((sum,p)=>sum+(p===d?0:burden(p)>burden(d)?1:burden(p)===burden(d)?0.5:0),0)
 closeEnough(d.laborScore,100*points/(cities.length-1))
}
assert.match(csv,/Modeled long-term unemployment/)
assert.match(csv,/Modeled underemployment/)
console.log('Verified labor inputs, estimates and relative scores for all cities.')
