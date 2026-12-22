import assert from 'node:assert/strict'
import { serve } from './serve.mjs'
import { cities } from '../dist/cities.js'
import { atlas } from '../dist/atlas.js'
import { skyline } from '../dist/skyline.js'
import { readFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const base = dirname(fileURLToPath(import.meta.url))
const incomes = JSON.parse(await readFile(join(base,'../data/income/income.json')))
const prices = JSON.parse(await readFile(join(base,'../data/homes/prices.json')))
assert.equal(cities.length,100)
assert.equal(new Set(cities.map(c=>c.geoid)).size,100)
assert.equal(atlas.us.length,51)
cities.forEach((c,i)=>{
  assert.equal(c.rank,i+1)
  assert.equal(c.income,incomes[i].income)
  assert.equal(c.city,prices[i].city)
  assert.equal(c.state,prices[i].state)
  assert.equal(c.price,prices[i].medianSalePrice)
  assert.ok(c.price>0 && c.income>0 && Number.isFinite(c.x) && Number.isFinite(c.y))
  assert.ok(skyline(c).includes('<svg'))
})
for (const file of ['/', '/index.html','/mark.svg','/style.css','/app.js','/cities.js','/icons.js','/map.js','/skyline.js','/landmarks.js','/atlas.js','/fonts/dm-sans.woff2','/fonts/inter.woff2','/../package.json','/data/homes/prices.json']) {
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
console.log('Verified 100 cities, 51 map regions, illustrations and local HTTP responses.')
