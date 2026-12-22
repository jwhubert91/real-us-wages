import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { estimateTaxes, taxSources } from '../dist/taxes.js'

const income = JSON.parse(await readFile(new URL('../data/income/income.json', import.meta.url)))
const estimate = (state, city, gross) => estimateTaxes({state, city, income: gross})

// Single filer federal deduction and bracket boundaries. The final dollar
// amount is rounded once per jurisdiction, including at a half dollar.
assert.equal(estimate('WA', 'Seattle', 15750).federal, 0)
assert.equal(estimate('WA', 'Seattle', 15750 + 11925).federal, 1193)
assert.equal(estimate('TX', 'Austin', 15750 + 48475).federal, 5579)
assert.deepEqual(estimate('WA', 'Seattle', 73476),
  { federal: 7614, state: 0, local: 0, total: 7614, net: 65862 })

// A flat state tax, a graduated state tax with a personal credit, and DC.
assert.equal(estimate('AZ', 'Mesa', 50000).state, 856)
assert.equal(estimate('CA', 'Los Angeles', 50000).state, 1040)
assert.equal(estimate('DC', 'Washington', 50000).state, 1900)
assert.equal(estimate('ND', 'Fargo', 50000).state, 0)
assert.equal(estimate('OH', 'Toledo', 26050 + 2400).state, 0)
assert.equal(estimate('OH', 'Toledo', 26051 + 2400).state, 322)
assert.equal(estimate('CT', 'Bridgeport', 36206).state, 917)

// NYC includes two school tax credits. A different city in NY owes no
// local income tax. The state and federal results should stay identical.
const nyc = estimate('NY', 'New York', 43888)
assert.deepEqual(nyc, { federal: 3138, state: 1809, local: 1136, total: 6083, net: 37805 })
const buffalo = estimate('NY', 'Buffalo', 43888)
assert.equal(buffalo.local, 0)
assert.equal(buffalo.net, nyc.net + nyc.local)

// County and city taxes use different bases. Philadelphia changed rates in July.
assert.equal(estimate('MD', 'Baltimore', 50000).local, Math.round((50000 - 3350 - 3200) * .032))
assert.equal(estimate('IN', 'Fort Wayne', 41000).local, 636)
assert.equal(estimate('IN', 'Indianapolis', 41000).local, 808)
assert.equal(estimate('KY', 'Lexington', 40000).local, 1100)
assert.equal(estimate('PA', 'Philadelphia', 40000).local, 1498)
assert.equal(estimate('DE', 'Wilmington', 40000).local, 500)
assert.equal(estimate('OR', 'Portland', 40000).local, 35)
assert.equal(estimate('ME', 'Portland', 40000).local, 0)
assert.equal(estimate('WV', 'Charleston', 40000).local, 156)
assert.equal(estimate('SC', 'Charleston', 40000).local, 0)
assert.throws(() => estimate('XX', 'Missing', 40000), RangeError)
assert.throws(() => estimate('GA', 'Atlanta', null), RangeError)

assert.equal(new Set(income.map(c => c.state)).size, 51)
assert.equal(income.filter(c => estimateTaxes(c).local > 0).length, 19)
let checked = 0
for (const city of income) {
  const refs = taxSources(city)
  assert.equal(!!refs.local, estimateTaxes(city).local > 0)
  if (estimateTaxes(city).state > 0) assert.match(refs.state, /^https:\/\//)
  const original = city.income
  assert.deepEqual(estimateTaxes(city), estimateTaxes(city, original))
  for (const gross of Object.values(city.incomeHistory)) {
    const {federal, state, local, total, net} = estimateTaxes(city, gross)
    assert.ok([federal, state, local, total, net].every(x => Number.isInteger(x) && x >= 0))
    assert.equal(federal + state + local, total)
    assert.equal(net + total, gross)
    assert.ok(net > 0 && net < gross)
    checked++
  }
  assert.equal(city.income, original)
}
console.log('Verified 2025 tax estimates for all states and DC across ' + checked + ' income observations.')
