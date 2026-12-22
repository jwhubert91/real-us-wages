# How the post-tax view works

This estimate answers one question. What would a single adult living and working in the city keep from the published median individual income after income and local employment taxes?

## Assumptions

- Treat the full Census median as wages, earned evenly over a full year by one resident under 65 who files independently, takes standard deductions and has no dependents. The ACS includes people with income other than wages. Applying one tax scenario to the gross median cannot establish a city's actual median after-tax income.
- Use 2025 rules for **all** observations. A ten-year comparison holds policy fixed and applies the same nominal thresholds to each year's income. It does not estimate taxes actually paid in prior years. This also applies to cities whose newest income survey ends in 2024.
- Calculate the tax on each slice of taxable income, subtract modeled credits, floor each jurisdiction at zero and round to the nearest dollar. Calculate federal tax first since AL, MO and OR allow deductions tied to federal tax. Subtract federal, state and local totals from gross income. DC tax appears under state. Home prices are unchanged.
- Omit employee FICA, unemployment, disability, paid leave and other payroll contributions, employer taxes, sales and property taxes, itemization, capital gains, retirement contributions, EITC and other household-specific programs, one-time rebates and prior-year surpluses. Included credits and wage-based deductions are listed below. Filing-table rounding can differ by a few dollars.
- The schedules in [taxes.js](../../dist/taxes.js) cover the incomes and locations in this dataset. Some high-income brackets, phaseouts and low-income exceptions outside this range are omitted. Review the affected schedules before adding another place or income range. Run `node scripts/test-taxes.mjs` to check every published observation.

## Federal and state sources

The 2025 single standard deduction is $15,750 under [IRS Publication 501, Table 6](https://www.irs.gov/publications/p501). The marginal brackets come from [IRS Revenue Procedure 2024-40, Section 2.01, Table 3](https://www.irs.gov/irb/2024-45_IRB). Table 13 in the [Tax Foundation's 2026 State Tax Competitiveness Index](https://taxfoundation.org/wp-content/uploads/2025/10/26_STCI_Book_10-31.pdf#page=102) provides a state-by-state cross-check as of July 2025. Final instructions take priority over midyear estimates. AK, FL, NH, NV, SD, TN, TX, WA and WY have no general tax on these wages.

| Jurisdiction | Main adjustments for this scenario |
| --- | --- |
| [Alabama](https://www.revenue.alabama.gov/wp-content/uploads/2026/01/25f40bk.pdf) | Sliding standard deduction, $1,500 exemption and federal liability deduction |
| [Arizona](https://azdor.gov/forms/individual-income-tax-highlights) | Federal standard deduction |
| [Arkansas](https://www.dfa.arkansas.gov/wp-content/uploads/2025_AR1000F_and_AR1000NR_Instructions.pdf) | $2,470 deduction, $29 personal credit and [indexed regular brackets](https://www.dfa.arkansas.gov/wp-content/uploads/2025_TaxBrackets.pdf) |
| [California](https://www.ftb.ca.gov/forms/2025/2025-540-booklet.html) | $5,706 deduction and $153 personal credit |
| [Colorado](https://tax.colorado.gov/individual-income-tax-FAQ) | Federal taxable income |
| [Connecticut](https://portal.ct.gov/-/media/drs/forms/2025/income/ct-1040-tcs_1225.pdf) | Income-based personal exemption and credit from Tables A and E |
| [Delaware](https://revenue.delaware.gov/software-developer/tax-rate-changes/) | $3,250 deduction and $110 personal credit |
| [District of Columbia](https://otr.cfo.dc.gov/publication/2025-d-40-booklet) | $15,000 deduction |
| [Georgia](https://dor.georgia.gov/document/document/2025-it-511-individual-income-tax-booklet/download) | $12,000 deduction |
| [Hawaii](https://tax.hawaii.gov/FAQ/) | $4,400 deduction and $1,144 exemption |
| [Idaho](https://tax.idaho.gov/taxes/income-tax/individual-income/individual-income-tax-rate-schedule/) | [Federal standard deduction](https://tax.idaho.gov/wp-content/uploads/forms/EFO00089/EFO00089_03-02-2026.pdf), zero rate on first $4,812 of taxable income and [basic $155 food tax credit](https://tax.idaho.gov/pressrelease/whats-new-for-2025-income-tax-returns/) |
| [Illinois](https://tax.illinois.gov/forms/incometax/currentyear/individual/il-1040-instr/what-is-new.html) | $2,850 exemption |
| [Indiana](https://www.in.gov/dor/tax-forms/individual/individual-prior-year/2025-individual-tax-forms) | $1,000 exemption on both state and county bases |
| [Iowa](https://revenue.iowa.gov/media/4401/download?inline=) | Federal taxable income and $40 personal credit. [Des Moines school district 1737](https://revenue.iowa.gov/media/4382/download?inline=) has no surtax |
| [Kansas](https://ksrevenue.gov/incomebook25.html) | $3,605 deduction and $9,160 exemption |
| [Kentucky](https://revenue.ky.gov/Forms/Withholding%20Computer%20Formula.pdf) | $3,270 deduction |
| [Louisiana](https://revenue.louisiana.gov/tax-education-and-faqs/faqs/income-tax-reform/what-is-the-standard-deduction/) | $12,500 deduction |
| [Maine](https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/ind_tax_rate_sched_2025.pdf) | $15,000 deduction and $5,150 exemption |
| [Maryland](https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/2025/resident-booklet.pdf) | $3,350 deduction and $3,200 exemption |
| [Massachusetts](https://www.mass.gov/doc/2025-form-1-instructions/download) | $4,400 exemption and [deduction for mandatory contributions](https://www.mass.gov/info-details/social-security-and-medicare-fica-deduction) up to $2,000. This deduction lowers income tax. The contributions themselves are excluded |
| [Michigan](https://www.michigan.gov/en/taxes/questions/iit/accordion/filing/what-are-the-current-tax-rate-and-exemption-amounts-1) | $5,800 exemption |
| [Minnesota](https://www.revenue.state.mn.us/sites/default/files/2025-01/w-4mnp_1.pdf) | [$14,950 deduction](https://www.revenue.state.mn.us/es/node/9651) |
| [Mississippi](https://www.dor.ms.gov/sites/default/files/tax-forms/individual/80100251%202.pdf) | $2,300 deduction, $6,000 exemption and no tax on the first $10,000 of taxable income |
| [Missouri](https://dor.mo.gov/forms/MO-1040%20Instructions_2025.pdf) | Federal standard deduction plus income-based share of federal tax |
| [Montana](https://revenue.mt.gov/taxes/tax-tables-and-deductions/2025) | Federal taxable income |
| [Nebraska](https://revenue.nebraska.gov/sites/default/files/doc/research/chronology/4-607table1.pdf) | $8,600 deduction and $171 personal credit |
| [New Jersey](https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf) | [$1,000 exemption](https://www.nj.gov/treasury/taxation/git_over.shtml) |
| [New Mexico](https://law.justia.com/codes/new-mexico/chapter-7/article-2/section-7-2-7/) | Federal standard deduction and [sliding exemption](https://law.justia.com/codes/new-mexico/chapter-7/article-2/section-7-2-5-8/) |
| [New York](https://www.tax.ny.gov/forms/html-instructions/2025/it/it201i-2025.htm) | $8,000 deduction |
| [North Carolina](https://www.ncdor.gov/taxes-forms/individual-income-tax/tax-rate-schedules) | $12,750 deduction |
| [North Dakota](https://www.tax.nd.gov/sites/www/files/documents/forms/individual/2025-iit/2025-individual-income-tax-booklet.pdf) | Federal taxable income, zero rate through $48,475 |
| [Ohio](https://tax.ohio.gov/individual/file-now/annual-tax-rates) | [Income-based exemption and $20 credit where applicable](https://dam.assets.ohio.gov/image/upload/tax.ohio.gov/forms/ohio_individual/individual/2025/it1040-booklet.pdf). Tax starts at $342 above $26,050 of taxable income |
| [Oklahoma](https://oklahoma.gov/content/dam/ok/en/tax/documents/forms/individuals/past-year/2025/511-Pkt-2025.pdf) | $6,350 deduction and $1,000 exemption |
| [Oregon](https://www.oregon.gov/dor/forms/formspubs/form-or-40-inst_101-040-1_2025.pdf) | $2,835 deduction, federal tax subtraction up to $8,500, $256 credit and [Chart S rates](https://www.oregon.gov/dor/programs/individuals/Documents/Part-year%20and%20nonresident%20tax%20rate%20charts.pdf) |
| [Pennsylvania](https://www.pa.gov/agencies/revenue/resources/tax-rates) | Gross wages |
| [Rhode Island](https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-12/Tax%20Preparer%20Seminar%2012102025.pdf) | $10,900 deduction and $5,100 exemption |
| [South Carolina](https://dor.sc.gov/sites/dor/files/SoftwareDeveloperForms/SCDOR-Software-Developer-Guide.pdf) | [$15,000 state deduction after the federal adjustment](https://dor.sc.gov/income-tax-south-carolina-internal-revenue-code-conformity-update) |
| [Utah](https://files.tax.utah.gov/tax/forms/current/tc-40-fullpacket.pdf) | Credit of 6% of the federal deduction, reduced by 1.3% of income over $18,213 |
| [Vermont](https://tax.vermont.gov/sites/tax/files/documents/IN-111-2025.pdf) | $7,650 deduction, $5,300 exemption and [Schedule X rates](https://tax.vermont.gov/sites/tax/files/documents/TaxRateSched-2025.pdf) |
| [Virginia](https://www.tax.virginia.gov/news/new-virginia-tax-laws-july-1-2025) | $8,750 deduction and $930 exemption |
| [West Virginia](https://tax.wv.gov/Documents/PIT/2025/it140.TaxRateSchedules.2025.pdf) | $2,000 exemption |
| [Wisconsin](https://www.revenue.wi.gov/TaxForms2025/2025-Form1-Inst.pdf) | $700 exemption and sliding single standard deduction |

## Local taxes and fees

Use the principal city and school district. County and district boundaries vary within some cities. The resident works in the same city for the full year so no commuter offsets apply. Rates use gross wages unless stated otherwise. The local total includes flat employment taxes and service fees in Denver, Pittsburgh and Charleston, WV.

| City | 2025 resident calculation |
| --- | --- |
| [Denver](https://www.denvergov.org/files/assets/public/v/4/finance/documents/treasury/tax-guides/2026/taxguidetopic61_occupationalprivilegetaxes.pdf) | Employee occupational privilege tax of $5.75 for each month with at least $500 earned. [Aurora](https://www.auroragov.org/common/pages/GetFile.ashx?key=TUM6AYi9) repealed its tax in January 2025 |
| [Wilmington](https://www.wilmingtonde.gov/home/showpublisheddocument/12152/638572532123570000) | 1.25% |
| [Fort Wayne and Indianapolis](https://www.in.gov/dor/files/2025-county-tax-rates-and-codes.pdf) | Allen County 1.59% and Marion County 2.02%, respectively, applied to Indiana taxable income |
| [Lexington](https://www.lexingtonky.gov/working/business-licensing-taxes/occupational-license-fee-rates-current-forms) | 2.25% plus the [Fayette County school tax](https://www.fcps.net/community/tax-collection-office) of 0.5% |
| [Louisville](https://louisvilleky.gov/sites/default/files/2024-12/w-1_instructions_2025.pdf) | 2.2% including the resident school charge |
| [Baltimore](https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/2025/resident-booklet.pdf) | 3.2% of Maryland taxable income |
| [Detroit](https://www.michigan.gov/taxes/-/media/Project/Websites/taxes/Forms/City-Withholding/TY2025/5469_ty2025.pdf) | 2.4% after the $600 exemption |
| [Kansas City](https://www.kcmo.gov/city-hall/departments/finance/earnings-tax) and [St. Louis](https://www.stlouis-mo.gov/government/departments/collector/earnings-tax/individual-earnings-tax-info.cfm) | 1% each |
| [New York City](https://www.tax.ny.gov/forms/html-instructions/2025/it/it201i-2025.htm) | Graduated city rates on NY taxable income, less fixed and rate-reduction school tax credits |
| [Cincinnati](https://www.cincinnati-oh.gov/finance/income-taxes/), [Cleveland](https://www.clevelandohio.gov/sites/clevelandohio/files/finance-docs/documents/2025%20City%20of%20Cleveland%20Mayor%27s%20Estimate_FINAL.pdf), [Columbus](https://municipalities.columbus.gov/TaxMuni.aspx?id=116) and [Toledo](https://toledo.oh.gov/pay-taxes/faq) | 1.8% in Cincinnati and 2.5% in the other three. No additional [core district tax](https://dam.assets.ohio.gov/image/upload/v1735926149/tax.ohio.gov/forms/school_district_income/2025/sd100es-instructions-fi.pdf) |
| [Portland, OR](https://www.portland.gov/revenue/documents/2025-arts-tax-return-fill-print/download) | $35 Arts Tax above the one-person poverty guideline. [Metro and Multnomah County income taxes](https://www.portland.gov/revenue/personal-tax) begin above the observed incomes |
| [Philadelphia](https://www.phila.gov/services/business-self-employment/business-taxes/wage-tax-employers/) | 3.75% from January through June and 3.74% from July through December |
| [Pittsburgh](https://www.pittsburghpa.gov/City-Government/Finance-Budget/Taxes) | 3% plus the [$52 local services tax](https://www.pittsburghpa.gov/files/assets/city/v/2/finance/documents/tax-forms/ls-2025-fillable.pdf) at earnings of $12,000 or more |
| [Charleston, WV](https://www.charlestonwv.gov/sites/default/files/documents/2026-03/New%20Business%20Handbook%2012.25.pdf) | $3 weekly city service fee for 52 weeks |
