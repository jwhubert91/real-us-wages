import {addLabor} from './labor.mjs'
import fs from 'node:fs'
import {geoPath,geoAlbers,geoConicEqualArea,geoArea,geoGraticule} from 'd3-geo'
const read=file=>JSON.parse(fs.readFileSync(new URL(file,import.meta.url)))
const states=read('states.json'), places=read('../data/income/income.json'), prices=read('../data/homes/prices.json')
let usa=geoAlbers().scale(1250).translate([550,309])
let ak=geoConicEqualArea().rotate([154,0]).center([-2,62]).parallels([55,65]).scale(310).translate([136,506])
let hi=geoConicEqualArea().rotate([157,0]).center([-1,20]).parallels([8,18]).scale(700).translate([246,543])
let project=s=>s==='AK'?ak:s==='HI'?hi:usa
const codes="AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ")
const zip=n=>+n.toFixed(2)
const us=states.features.slice(0,51).map((d,i)=>{
 let code=codes[i],g=d.geometry,projector=project(code)
 let rings=g.type==='Polygon'?[g.coordinates]:g.coordinates
 for(let r of rings) if(geoArea({type:'Polygon',coordinates:r})>6)r[0].reverse()
 if (code==='HI')g.coordinates=rings.filter(r=>r[0].some(([x,y])=>x>-161&&x<-153&&y>18&&y<23))
 let path=geoPath(projector).digits(1)
 let [x,y]=path.centroid(d).map(zip)
 if(['AK','HI'].includes(code))console.log(code,path.bounds(d))
 return {code,name:d.properties.name,x,y,path:path(d)}
})
const world=usa.copy?usa.copy():geoAlbers().scale(1250).translate([550,309])
world.clipExtent([[-1200,-1000],[2400,1800]])
let path=geoPath(world).digits(1)
let neighboring=read('near.json').map(f=>path(f)).join('')
let graticule=path(geoGraticule().extent([[-168,-30],[-15,81]]).step([5,5])())
let lakes=[[[ -92.1,46.8],[-90.6,47.7],[-89.6,48],[-88.9,48.5],[-88.45,48.44],[-88.3,49],[-86.7,48.7],[-85.9,47.95],[-84.95,47.9],[-84.6,46.6],[-85,46.43],[-86.3,46.68],[-87.5,46.6],[-88.1,47.5],[-89,47],[-90,46.8],[-92.1,46.8]],[[-84.8,46],[-84.2,46.2],[-82.8,46.13],[-81.75,45.94],[-80.4,46.03],[-79.95,45],[-80.8,44.52],[-81.72,45.25],[-81.7,44.52],[-82.47,43.02],[-83.9,43.85],[-83.3,45.1],[-84.8,46]],[[-83.34,41.8],[-83.15,42.1],[-82.5,41.97],[-81.26,42.66],[-80.05,42.55],[-79,42.85],[-78.84,42.8],[-80.3,42.07],[-82.5,41.48],[-83.34,41.8]],[[-79.72,43.3],[-79.37,43.65],[-78.1,43.95],[-76.27,44.15],[-76,43.8],[-76.7,43.35],[-78.5,43.33],[-79.72,43.3]]].map(r=>path({type:'Polygon',coordinates:[r]})).join('')
if(lakes.includes('-1200'))throw Error('check lake projection')
const byPlace=new Map(prices.map(p=>[p.city+', '+p.state,p]))
if(byPlace.size!==places.length||prices.length!==places.length)throw new Error('Mismatched price and income rosters')
let cities=places.map(d=>{
 const price=byPlace.get(d.city+', '+d.state)
 if(!price||d.rank!==price.rank)throw new Error('Check the price for '+d.city+', '+d.state)
 let [x,y]=project(d.state)([d.lon,d.lat]).map(zip)
 return {...d,x,y,price:price.medianSalePrice,end:price.periodEnd,link:price.source,
   priceHistory:price.history,historySource:price.historySource,
   historyNote:price.historyNote}
})
addLabor(cities,read('../data/labor/inputs.json'))
let dir=new URL('../dist/',import.meta.url)
fs.writeFileSync(new URL('atlas.js',dir),'export const atlas='+JSON.stringify({us,neighboring,graticule,lakes})+';\n')
fs.writeFileSync(new URL('cities.js',dir),'export const cities='+JSON.stringify(cities,null,1)+';\n')
console.log('Updated the map for ' + cities.length + ' cities.')
