// Draws the two share images from the site's own data, map and fonts.
//   node scripts/social-card.mjs      (or: npm run card)
// dist/social-card.png              1200×630, the link preview that index.html points to
// launch/real-us-wages-twitter.png  3200×1800, for attaching to a post
// Run it again after the city data changes, then commit the new images.
// Needs Google Chrome (or set CHROME to another Chromium-based browser).
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {atlas} from '../dist/atlas.js'
import {cities} from '../dist/cities.js'
import {measures,recommendations} from '../dist/metrics.js'

const root=join(dirname(fileURLToPath(import.meta.url)),'..'),dist=join(root,'dist')
const W=1600
const site='jameshubert.xyz/real-us-wages'
// Each image is laid out 1600px wide and saved at its own pixel density.
// map: scale and offset of the atlas's coordinates. nudge: vertical shift for a city's label.
const variants=[
 // Link preview. Sites crop it to between 1.91:1 and 2:1, so nothing sits within 40px of the top or bottom.
 {out:join(dist,'social-card.png'),H:840,density:.75,map:{scale:.8,x:656,y:278},
  brand:42,h1:96,intro:250,list:350,stat:0,foot:44,row:{badge:76,name:40,note:27,gap:30},nudge:{Houston:21}},
 {out:join(root,'launch','real-us-wages-twitter.png'),H:900,density:2,map:{scale:.87,x:577.5,y:292.3},
  brand:46,h1:106,intro:262,list:356,stat:682,foot:34,row:{badge:62,name:34,note:22.5,gap:22},nudge:{Houston:23}}
]

// Same five rank bands and colors as the map legend on the site.
const palette=['#37d59c','#4bcedb','#ffd16a','#ff985a','#ff667b']
const n=cities.length
const ends=[80,60,40,20,0].map(min=>cities.filter((_,i)=>Math.round(100*(1-i/(n-1)))>=min).length)
const band=rank=>ends.findIndex(end=>rank<=end)
const rows=cities.map(d=>({...d,ratio:measures(d,true).current.ratio}))
const {picks,cutoff}=recommendations(rows)
const top=picks.slice(0,3)
const costly=rows.filter(d=>d.ratio>=10).length
const lead=d=>top.includes(d)
const land=atlas.us.map(d=>d.path).join('')
const font=readFileSync(join(dist,'fonts','dm-sans.woff2')).toString('base64')
const mark=readFileSync(join(dist,'mark.svg'),'utf8').replace('<svg ','<svg width="40" height="40" ')
const legend=ends.map((end,i)=>`<span><i style="background:${palette[i]}"></i>${i?ends[i-1]+1:1}–${end}</span>`).join('')
// A few familiar cities are named for contrast, with their rank.
// side: l, r, b = where the label sits relative to its dot.
const named=[['Seattle','l'],['San Francisco','l'],['Los Angeles','l'],['Denver','l'],['Houston','r'],['Atlanta','b'],['Miami','r'],['New York','r']]

function page(v){
 const {scale,x:tx,y:ty}=v.map,size=scale/.87,H=v.H
 const dots=rows.map(d=>({d,x:tx+scale*d.x,y:ty+scale*d.y,r:lead(d)?17:size*(6.2+6.3*Math.min(1,Math.pow(d.population/3200000,.54)))}))
 // Nudge crowded dots apart, as the site does.
 for(let pass=0;pass<18;pass++)for(let i=0;i<dots.length;i++)for(let j=i+1;j<dots.length;j++){
  const a=dots[i],b=dots[j],min=a.r+b.r+2.5,x=a.x-b.x,y=a.y-b.y,len=Math.hypot(x,y)
  if(len>=min)continue
  const shift=(min-len)/(len||1),mass=Math.max(.16,Math.min(.84,a.r**2/(a.r**2+b.r**2)))
  a.x+=(x||.01)*shift*(1-mass);a.y+=y*shift*(1-mass);b.x-=(x||.01)*shift*mass;b.y-=y*shift*mass
 }
 const labels=named.map(([name,side])=>{
  const p=dots.find(p=>p.d.city===name),gap=p.r+8
  const [x,y,shift]={l:[p.x-gap,p.y,'translate(-100%,-50%)'],r:[p.x+gap,p.y,'translate(0,-50%)'],b:[p.x,p.y+gap,'translate(-50%,0)']}[side]
  return `<div class="label" style="left:${x.toFixed(1)}px;top:${(y+(v.nudge[name]||0)).toFixed(1)}px;transform:${shift}">${name} <span>#${p.d.overallRank}</span></div>`
 }).join('')
 // The three leaders carry numbered badges that match the list on the left.
 const circles=[...dots].sort((a,b)=>b.d.overallRank-a.d.overallRank).map(p=>{
  const x=p.x.toFixed(1),y=p.y.toFixed(1)
  if(!lead(p.d))return `<circle cx="${x}" cy="${y}" r="${p.r.toFixed(1)}" fill="${palette[band(p.d.overallRank)]}" stroke="#0d1c30" stroke-width="1.6"/>`+
   (p.d.fullTime>=cutoff?`<circle cx="${x}" cy="${y}" r="${(p.r*.43).toFixed(1)}" fill="#081625"/>`:'')
  return `<circle cx="${x}" cy="${y}" r="${p.r+11}" fill="#63e4c2" fill-opacity=".2"/><circle cx="${x}" cy="${y}" r="${p.r}" fill="#63e4c2" stroke="#fff" stroke-width="3"/>`+
   `<text x="${x}" y="${y}" dy=".36em" text-anchor="middle" font-family="DM Sans" font-size="19" font-weight="740" fill="#0b2a26">${p.d.overallRank}</text>`
 }).join('')
 const r=v.row
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Real US Wages share image</title><style>
@font-face{font-family:DM Sans;src:url(data:font/woff2;base64,${font}) format("woff2");font-weight:100 1000}
*{box-sizing:border-box;margin:0}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{position:relative;background:#0a1422;color:#f4f8ff;font:400 24px/1.3 'DM Sans',sans-serif;-webkit-font-smoothing:antialiased}
svg.layer,.shade{position:absolute;inset:0}
.glow{position:absolute;inset:0;background:radial-gradient(ellipse 46% 60% at 66% 60%,#12283f 0%,#0d1c30 48%,#0a1422 100%)}
.shade{background:linear-gradient(180deg,#0a1422 0%,#0a1422 25%,#0a142200 36%),linear-gradient(90deg,#0a1422 0%,#0a1422 27%,#0a142200 40%)}
.brand{position:absolute;left:64px;top:${v.brand}px;display:flex;align-items:center;gap:13px;font-size:30px;font-weight:650;letter-spacing:-.02em}
.url{position:absolute;right:64px;top:${v.brand+4}px;font-size:28px;font-weight:560;color:#63e4c2;letter-spacing:-.005em}
h1{position:absolute;left:64px;top:${v.h1}px;width:1380px;font-size:67px;line-height:1.08;font-weight:690;letter-spacing:-.035em;text-wrap:balance}
.intro{position:absolute;left:64px;top:${v.intro}px;font-size:27px;color:#b6c6d9;white-space:nowrap}
.top{position:absolute;left:64px;top:${v.list}px;white-space:nowrap}
.top h2{font-size:20px;font-weight:650;letter-spacing:.09em;text-transform:uppercase;color:#8ea4bd;margin-bottom:18px}
.row{display:flex;align-items:center;gap:${Math.round(r.badge*.29)}px;margin-bottom:${r.gap}px}
.row b{flex:0 0 ${r.badge}px;height:${r.badge}px;border-radius:${Math.round(r.badge*.24)}px;display:grid;place-items:center;font-size:${Math.round(r.badge*.58)}px;font-weight:720;letter-spacing:-.03em;color:#0b2a26;background:#63e4c2}
.row strong{display:block;font-size:${r.name}px;line-height:1.08;font-weight:660;letter-spacing:-.025em}
.row small{display:block;font-size:${r.note}px;color:#a9bbd0;margin-top:3px}
.stat{position:absolute;left:64px;top:${v.stat}px;width:390px;padding-top:20px;border-top:1px solid #2b3d55;font-size:24.5px;line-height:1.3;color:#b6c6d9}
.stat b{color:#f4f8ff;font-weight:680}
.legend{position:absolute;right:64px;bottom:${v.foot}px;display:flex;align-items:center;gap:22px;font-size:22px;color:#c3d1e2}
.legend em{font-style:normal;font-weight:620;color:#f4f8ff}
.legend span{display:flex;align-items:center;gap:8px}
.legend i{width:16px;height:16px;border-radius:50%}
.legend small{font-size:22px;color:#8ea4bd}
.source{position:absolute;left:64px;bottom:${v.foot+4}px;font-size:19px;color:#7f95ae}
.label{position:absolute;white-space:nowrap;font-size:22px;font-weight:540;color:#dbe6f3;text-shadow:0 0 5px #0a1422,0 0 5px #0a1422,0 0 9px #0a1422,0 1px 2px #0a1422}
.label span{color:#9fb3ca;font-weight:480}
</style></head><body>
<div class="glow"></div>
<svg class="layer" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
 <defs>
  <linearGradient id="land" x1="0" x2=".28" y1="0" y2="1"><stop stop-color="#223b56"/><stop offset="1" stop-color="#1a3049"/></linearGradient>
  <pattern id="grit" width="3.5" height="3.5" patternUnits="userSpaceOnUse"><circle r=".64" cx="1.75" cy="1.75" fill="#99bde1" fill-opacity=".09"/></pattern>
  <clipPath id="neighbors"><path d="M-1200-1000H2400V1800H314V496L220 424H-1200Z"/></clipPath>
 </defs>
 <g transform="translate(${tx} ${ty}) scale(${scale})">
  <path clip-path="url(#neighbors)" d="${atlas.neighboring}" fill="#142538" stroke="#21374c" stroke-width=".85"/><path d="${atlas.lakes}" fill="#0d1c2e"/>
  <path d="${atlas.graticule}" fill="none" stroke="#6386a2" stroke-opacity=".09" stroke-width=".8"/>
  <path d="M35 436H211L298 503V577M210 478V577" stroke="#597896" stroke-opacity=".48" fill="none"/>
  <path d="${land}" fill="url(#land)"/><path d="${land}" fill="url(#grit)" stroke="#4c6883" stroke-width="1.1"/>
 </g>
</svg>
<div class="shade"></div>
<svg class="layer" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Map of ${n} US cities colored by overall rank">${circles}</svg>
${labels}
<div class="brand">${mark}Real US Wages</div>
<div class="url">${site}</div>
<h1>Where can an ordinary American find steady work and buy a home?</h1>
<p class="intro">${n} cities ranked · ${picks.length} meet or exceed the ${(100*cutoff).toFixed(2)}% median for working full time all year among residents aged 25–54.</p>
<div class="top"><h2>Top recommendations · Overall rank</h2>${top.map(d=>`<div class="row"><b>${d.overallRank}</b><div><strong>${d.city}, ${d.state}</strong><small>${d.adjustedRatio.toFixed(2)}× adjusted earnings</small></div></div>`).join('')}</div>
${v.stat?`<p class="stat">In <b>${costly} of the ${n} cities</b>, a home costs 10 or more years of one person’s post-tax income.</p>`:''}
<div class="legend"><em>Overall rank</em>${legend}<small>#1 is best</small></div>
<p class="source">Sources: Census Bureau, 2025 · Redfin sale prices, Sep–Nov 2026</p>
</body></html>`
}

const chrome=process.env.CHROME||['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/Applications/Chromium.app/Contents/MacOS/Chromium','/Applications/Brave Browser.app/Contents/MacOS/Brave Browser'].find(existsSync)
if(!chrome)throw new Error('No Chromium-based browser found. Set CHROME to its executable.')
const work=mkdtempSync(join(tmpdir(),'ruw-card-'))
try{
 for(const v of variants){
  const file=join(work,'card.html')
  writeFileSync(file,page(v))
  mkdirSync(dirname(v.out),{recursive:true})
  execFileSync(chrome,['--headless=new','--disable-gpu','--hide-scrollbars','--no-first-run','--force-device-scale-factor='+v.density,
   `--window-size=${W},${v.H}`,'--virtual-time-budget=4000',`--user-data-dir=${join(work,'profile')}`,`--screenshot=${v.out}`,pathToFileURL(file).href],{stdio:'pipe',timeout:60000})
  console.log('Wrote '+v.out)
 }
}finally{rmSync(work,{recursive:true,force:true})}
