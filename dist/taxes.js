// 2025 single resident, wage income only. See data/taxes/README.md for
// sources, local assumptions and limits. Schedules cover this site's medians.
const standard = 15750
const positive = n => Math.max(0, n)
const dollars = n => Math.round(positive(n) + 1e-9)

// Each pair is [lower bound in dollars, marginal rate in percent].
function graduated(taxable, brackets) {
  let tax = 0
  for (let i = 0; i < brackets.length; i++) {
    const [start, rate] = brackets[i]
    if (taxable <= start) break
    const end = brackets[i + 1]?.[0] ?? Infinity
    tax += (Math.min(taxable, end) - start) * rate / 100
  }
  return tax
}

const federalRates = [[0,10],[11925,12],[48475,22],[103350,24],[197300,32],[250525,35],[626350,37]]
const flat = (deduction, percent) => gross => (gross - deduction) * percent / 100
const schedule = (deduction, brackets, credit = 0) => gross => graduated(gross - deduction, brackets) - credit
const noWageTax = () => 0
const indianaBase = gross => gross - 1000
const marylandBase = gross => gross - 3350 - 3200
const newYorkBase = gross => gross - 8000

function connecticut(gross) {
  const exemption = positive(15000 - 1000 * Math.ceil(positive(gross - 30000) / 1000))
  const tax = graduated(gross - exemption, [[0,2],[10000,4.5],[50000,5.5]])
  // CT-1040 TCS, Table E. The two plateaus use AGI, not taxable income.
  const credit = gross <= 25000 ? Math.max(35, 75 - 5 * Math.ceil(positive(gross - 18800) / 500))
    : gross <= 31300 ? Math.max(15, 35 - 5 * Math.ceil((gross - 25000) / 500))
    : gross <= 60000 ? Math.max(10, 15 - Math.ceil((gross - 31300) / 500))
    : positive(10 - Math.ceil((gross - 60000) / 500))
  return tax * (1 - credit / 100)
}

function ohio(gross) {
  const exemption = gross <= 40000 ? 2400 : gross <= 80000 ? 2150 : 1900
  const taxable = gross - exemption
  if (taxable <= 26050) return 0
  return 342 + (taxable - 26050) * .0275 - (taxable < 30000 ? 20 : 0)
}

function wisconsin(gross) {
  // Single column of the 2025 standard deduction table, in $500 steps.
  const deduction = gross < 19500 ? 13560 : positive(13536 - 60 * Math.floor((gross - 19500) / 500))
  return graduated(gross - deduction - 700, [[0,3.5],[14680,4.4],[50480,5.3]])
}

const stateRules = {
  AK: noWageTax,
  AL: (gross, federal) => {
    const reduction = Math.min(500, 25 * Math.floor(positive(gross - 25500) / 500))
    return graduated(gross - federal - 1500 - (3000 - reduction), [[0,2],[500,4],[3000,5]])
  },
  AR: schedule(2470, [[5600,2],[11200,3],[16000,3.4],[26400,3.9]], 29),
  AZ: flat(standard, 2.5),
  CA: schedule(5706, [[0,1],[11079,2],[26264,4],[41452,6],[57542,8],[72724,9.3]], 153),
  CO: flat(standard, 4.4),
  CT: connecticut,
  DC: schedule(15000, [[0,4],[10000,6],[40000,6.5],[60000,8.5]]),
  DE: schedule(3250, [[2000,2.2],[5000,3.9],[10000,4.8],[20000,5.2],[25000,5.55],[60000,6.6]], 110),
  FL: noWageTax,
  GA: flat(12000, 5.19),
  HI: schedule(4400 + 1144, [[0,1.4],[9600,3.2],[14400,5.5],[19200,6.4],[24000,6.8],[36000,7.2],[48000,7.6]]),
  IA: schedule(standard, [[0,3.8]], 40),
  ID: schedule(standard, [[4812,5.3]], 155),
  IL: flat(2850, 4.95),
  IN: gross => indianaBase(gross) * .03,
  KS: schedule(3605 + 9160, [[0,5.2],[23000,5.58]]),
  KY: flat(3270, 4),
  LA: flat(12500, 3),
  MA: gross => (gross - 4400 - Math.min(2000, gross * .0765)) * .05,
  MD: gross => graduated(marylandBase(gross), [[0,2],[1000,3],[2000,4],[3000,4.75]]),
  ME: schedule(15000 + 5150, [[0,5.8],[26800,6.75],[63450,7.15]]),
  MI: flat(5800, 4.25),
  MN: schedule(14950, [[0,5.35],[32570,6.8]]),
  MO: (gross, federal) => {
    const share = gross <= 25000 ? .35 : gross <= 50000 ? .25 : .15
    const taxable = gross - standard - Math.min(5000, federal * share)
    return graduated(taxable, [[1313,2],[2626,2.5],[3939,3],[5252,3.5],[6565,4],[7878,4.5],[9191,4.7]])
  },
  MS: schedule(2300 + 6000, [[10000,4.4]]),
  MT: schedule(standard, [[0,4.7],[21100,5.9]]),
  NC: flat(12750, 4.25),
  ND: schedule(standard, [[48475,1.95]]),
  NE: schedule(8600, [[0,2.46],[4030,3.51],[24120,5.01],[38870,5.2]], 171),
  NH: noWageTax,
  NJ: schedule(1000, [[0,1.4],[20000,1.75],[35000,3.5],[40000,5.525],[75000,6.37]]),
  NM: gross => {
    const exemption = positive(2500 - .15 * positive(gross - 20000))
    return graduated(gross - standard - exemption, [[0,1.5],[5500,3.2],[16500,4.3],[33500,4.7],[66500,4.9]])
  },
  NV: noWageTax,
  NY: gross => graduated(newYorkBase(gross), [[0,4],[8500,4.5],[11700,5.25],[13900,5.5],[80650,6]]),
  OH: ohio,
  OK: schedule(6350 + 1000, [[0,.25],[1000,.75],[2500,1.75],[3750,2.75],[4900,3.75],[7200,4.75]]),
  OR: (gross, federal) => graduated(gross - 2835 - Math.min(8500, federal), [[0,4.75],[4400,6.75],[11100,8.75]]) - 256,
  PA: flat(0, 3.07),
  RI: schedule(10900 + 5100, [[0,3.75],[79000,4.75]]),
  SC: schedule(15000, [[3560,3],[17830,6]]),
  SD: noWageTax,
  TN: noWageTax,
  TX: noWageTax,
  UT: gross => gross * .045 - positive(standard * .06 - positive(gross - 18213) * .013),
  VA: schedule(8750 + 930, [[0,2],[3000,3],[5000,5],[17000,5.75]]),
  VT: schedule(7650 + 5300, [[0,3.35],[49400,6.6]]),
  WA: noWageTax,
  WI: wisconsin,
  WV: schedule(2000, [[0,2.22],[10000,2.96],[25000,3.33],[40000,4.44],[60000,4.82]]),
  WY: noWageTax
}

// Only levies on residents or workers. Do not apply employer-only taxes.
const localRules = {
  'CO Denver': gross => gross >= 500 * 12 ? 5.75 * 12 : 0,
  'DE Wilmington': flat(0, 1.25),
  'IN Fort Wayne': gross => indianaBase(gross) * .0159,
  'IN Indianapolis': gross => indianaBase(gross) * .0202,
  'KY Lexington': flat(0, 2.25 + .5),
  'KY Louisville': flat(0, 2.2),
  'MD Baltimore': gross => marylandBase(gross) * .032,
  'MI Detroit': flat(600, 2.4),
  'MO Kansas City': flat(0, 1),
  'MO St. Louis': flat(0, 1),
  'NY New York': gross => {
    const base = newYorkBase(gross)
    const cityTax = graduated(base, [[0,3.078],[12000,3.762],[25000,3.819],[50000,3.876]])
    const schoolCredit = 63 + (base <= 12000 ? base * .00171 : 21 + (base - 12000) * .00228)
    return cityTax - schoolCredit
  },
  'OH Cincinnati': flat(0, 1.8),
  'OH Cleveland': flat(0, 2.5),
  'OH Columbus': flat(0, 2.5),
  'OH Toledo': flat(0, 2.5),
  'OR Portland': gross => gross > 15650 ? 35 : 0,
  'PA Philadelphia': flat(0, (3.75 + 3.74) / 2),
  'PA Pittsburgh': gross => gross * .03 + (gross >= 12000 ? 52 : 0),
  'WV Charleston': gross => gross > 0 ? 3 * 52 : 0
}

// Pass an earlier gross median for a constant-policy comparison. No changes
// to the input record, so switching between modes never compounds deductions.
export function estimateTaxes(city, gross = city.income) {
  const rule = stateRules[city.state]
  if (!rule) throw new RangeError('No tax rule for ' + city.state)
  if (!Number.isFinite(gross) || gross < 0) throw new RangeError('Expected an annual income')
  const federal = dollars(graduated(gross - standard, federalRates))
  const state = dollars(rule(gross, federal))
  const local = dollars(localRules[city.state + ' ' + city.city]?.(gross) ?? 0)
  const total = federal + state + local
  return { federal, state, local, total, net: gross - total }
}

// Primary references for the per-city breakdown. Supplementary deductions
// and school-district sources are documented in data/taxes/README.md.
const stateSources = {
  "AL": "https://www.revenue.alabama.gov/wp-content/uploads/2026/01/25f40bk.pdf",
  "AZ": "https://azdor.gov/forms/individual-income-tax-highlights",
  "AR": "https://www.dfa.arkansas.gov/wp-content/uploads/2025_AR1000F_and_AR1000NR_Instructions.pdf",
  "CA": "https://www.ftb.ca.gov/forms/2025/2025-540-booklet.html",
  "CO": "https://tax.colorado.gov/individual-income-tax-FAQ",
  "CT": "https://portal.ct.gov/-/media/drs/forms/2025/income/ct-1040-tcs_1225.pdf",
  "DE": "https://revenue.delaware.gov/software-developer/tax-rate-changes/",
  "DC": "https://otr.cfo.dc.gov/publication/2025-d-40-booklet",
  "GA": "https://dor.georgia.gov/document/document/2025-it-511-individual-income-tax-booklet/download",
  "HI": "https://tax.hawaii.gov/FAQ/",
  "ID": "https://tax.idaho.gov/taxes/income-tax/individual-income/individual-income-tax-rate-schedule/",
  "IL": "https://tax.illinois.gov/forms/incometax/currentyear/individual/il-1040-instr/what-is-new.html",
  "IN": "https://www.in.gov/dor/tax-forms/individual/individual-prior-year/2025-individual-tax-forms",
  "IA": "https://revenue.iowa.gov/media/4401/download?inline=",
  "KS": "https://ksrevenue.gov/incomebook25.html",
  "KY": "https://revenue.ky.gov/Forms/Withholding%20Computer%20Formula.pdf",
  "LA": "https://revenue.louisiana.gov/tax-education-and-faqs/faqs/income-tax-reform/what-is-the-standard-deduction/",
  "ME": "https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/ind_tax_rate_sched_2025.pdf",
  "MD": "https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/2025/resident-booklet.pdf",
  "MA": "https://www.mass.gov/doc/2025-form-1-instructions/download",
  "MI": "https://www.michigan.gov/en/taxes/questions/iit/accordion/filing/what-are-the-current-tax-rate-and-exemption-amounts-1",
  "MN": "https://www.revenue.state.mn.us/sites/default/files/2025-01/w-4mnp_1.pdf",
  "MS": "https://www.dor.ms.gov/sites/default/files/tax-forms/individual/80100251%202.pdf",
  "MO": "https://dor.mo.gov/forms/MO-1040%20Instructions_2025.pdf",
  "MT": "https://revenue.mt.gov/taxes/tax-tables-and-deductions/2025",
  "NE": "https://revenue.nebraska.gov/sites/default/files/doc/research/chronology/4-607table1.pdf",
  "NJ": "https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf",
  "NM": "https://law.justia.com/codes/new-mexico/chapter-7/article-2/section-7-2-7/",
  "NY": "https://www.tax.ny.gov/forms/html-instructions/2025/it/it201i-2025.htm",
  "NC": "https://www.ncdor.gov/taxes-forms/individual-income-tax/tax-rate-schedules",
  "ND": "https://www.tax.nd.gov/sites/www/files/documents/forms/individual/2025-iit/2025-individual-income-tax-booklet.pdf",
  "OH": "https://tax.ohio.gov/individual/file-now/annual-tax-rates",
  "OK": "https://oklahoma.gov/content/dam/ok/en/tax/documents/forms/individuals/past-year/2025/511-Pkt-2025.pdf",
  "OR": "https://www.oregon.gov/dor/forms/formspubs/form-or-40-inst_101-040-1_2025.pdf",
  "PA": "https://www.pa.gov/agencies/revenue/resources/tax-rates",
  "RI": "https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-12/Tax%20Preparer%20Seminar%2012102025.pdf",
  "SC": "https://dor.sc.gov/sites/dor/files/SoftwareDeveloperForms/SCDOR-Software-Developer-Guide.pdf",
  "UT": "https://files.tax.utah.gov/tax/forms/current/tc-40-fullpacket.pdf",
  "VT": "https://tax.vermont.gov/sites/tax/files/documents/IN-111-2025.pdf",
  "VA": "https://www.tax.virginia.gov/news/new-virginia-tax-laws-july-1-2025",
  "WV": "https://tax.wv.gov/Documents/PIT/2025/it140.TaxRateSchedules.2025.pdf",
  "WI": "https://www.revenue.wi.gov/TaxForms2025/2025-Form1-Inst.pdf"
}
const localSources = {
  "CO Denver": "https://www.denvergov.org/files/assets/public/v/4/finance/documents/treasury/tax-guides/2026/taxguidetopic61_occupationalprivilegetaxes.pdf",
  "DE Wilmington": "https://www.wilmingtonde.gov/home/showpublisheddocument/12152/638572532123570000",
  "IN Fort Wayne": "https://www.in.gov/dor/files/2025-county-tax-rates-and-codes.pdf",
  "IN Indianapolis": "https://www.in.gov/dor/files/2025-county-tax-rates-and-codes.pdf",
  "KY Lexington": "https://www.lexingtonky.gov/working/business-licensing-taxes/occupational-license-fee-rates-current-forms",
  "KY Louisville": "https://louisvilleky.gov/sites/default/files/2024-12/w-1_instructions_2025.pdf",
  "MD Baltimore": "https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/2025/resident-booklet.pdf",
  "MI Detroit": "https://www.michigan.gov/taxes/-/media/Project/Websites/taxes/Forms/City-Withholding/TY2025/5469_ty2025.pdf",
  "MO Kansas City": "https://www.kcmo.gov/city-hall/departments/finance/earnings-tax",
  "MO St. Louis": "https://www.stlouis-mo.gov/government/departments/collector/earnings-tax/individual-earnings-tax-info.cfm",
  "NY New York": "https://www.tax.ny.gov/forms/html-instructions/2025/it/it201i-2025.htm",
  "OH Cincinnati": "https://www.cincinnati-oh.gov/finance/income-taxes/",
  "OH Cleveland": "https://www.clevelandohio.gov/sites/clevelandohio/files/finance-docs/documents/2025%20City%20of%20Cleveland%20Mayor%27s%20Estimate_FINAL.pdf",
  "OH Columbus": "https://municipalities.columbus.gov/TaxMuni.aspx?id=116",
  "OH Toledo": "https://toledo.oh.gov/pay-taxes/faq",
  "OR Portland": "https://www.portland.gov/revenue/documents/2025-arts-tax-return-fill-print/download",
  "PA Philadelphia": "https://www.phila.gov/services/business-self-employment/business-taxes/wage-tax-employers/",
  "PA Pittsburgh": "https://www.pittsburghpa.gov/City-Government/Finance-Budget/Taxes",
  "WV Charleston": "https://www.charlestonwv.gov/sites/default/files/documents/2026-03/New%20Business%20Handbook%2012.25.pdf"
}

export function taxSources(city) {
  return {
    state: stateSources[city.state],
    local: localSources[city.state + ' ' + city.city]
  }
}
