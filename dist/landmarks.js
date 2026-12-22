// Each glyph occupies a 90 by 100 viewBox with the ground at y=100.
const deep = '#152f48'
const side = '#28506b'
const light = '#fdcb87'
const rim = '#467089'

const shape = (d, color = deep) => `<path fill="${color}" d="${d}"/>`
const line = (d, color = side, width = 1) =>
  `<path fill="none" stroke="${color}" stroke-width="${width}" d="${d}"/>`
const dot = (x, y, r = 0.95, color = light) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`
const lights = d => line(d, light, 1.3)
const place = (x,y,scale,markup) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">${markup}</g>`

function palm(x, height, lean = 1) {
  return `<g transform="translate(${x} 100) scale(${lean * height / 100} ${height / 100})">` +
    shape('M-4 0Q-4-43 8-78L11-78Q1-44 3 0Z') +
    shape('M-1 0Q-2-40 10-78Q2-39 3 0Z',side) +
    shape('M9-78Q-5-96-26-79L-15-82L-16-80L-7-82L-9-80Q0-81 6-77Q-20-81-20-53L-14-64V-61L-9-68V-66L-1-72L-2-69L8-76Q-3-64 5-49L7-59L9-57L10-68L12-66L11-77Q24-70 29-51L29-61L32-58L30-67L34-64Q29-78 14-79Q29-81 42-68L37-75L42-73Q32-90 14-82Q21-94 35-95Q17-101 10-84Q6-100-10-99L-2-94H-6L1-90H-3Z') +
    shape('M10-80Q27-88 40-73Q25-82 10-80M9-80Q-1-90-20-81Q-6-92 9-80',side) + '</g>'
}

// Two open towers, suspended roadway and individual hangers.
function goldenGate() {
  const tower = x => place(x,0,1,
    shape('M-7 100V10H-6V5H-3V10H3V5H6V10H7V100H3V75H-3V100ZM-3 14V24H3V14ZM-3 28V38H3V28ZM-3 42V52H3V42ZM-3 56V68H3V56Z') +
    shape('M4 10H7V100H4ZM-6 10H-5V100H-6Z',side) +
    line('M-5 11H5M-5 25H5M-5 39H5M-5 53H5',rim,.8) +
    dot(-4.5,4) + dot(4.5,4)
  )
  return line('M0 49Q11 35 19 9Q45 87 71 9Q79 35 90 49',deep,2.2) +
    line('M4 44V70M10 32V70M29 33V70M34 41V70M39 46V70M45 48V70M51 46V70M56 41V70M61 33V70M80 32V70M86 44V70',side,1.1) +
    tower(19) + tower(71) + shape('M0 68H90V74H0Z') + line('M0 69H90',rim,1.1) +
    lights('M2 69h2M11 69h2M28 69h2M42 69h2M60 69h2M77 69h2M86 69h2')
}

function libertyPlace() {
  return line('M45 1V22',deep,1.8) + dot(45,1) +
    shape('M26 100V54L31 48V42L36 36V30L45 14L54 30V36L59 42V48L64 54V100Z') +
    shape('M45 14L54 30V36L59 42V48L64 54V100H45Z',side) +
    line('M27 54L45 40L63 54M31 42L45 30L59 42M36 30L45 23L54 30M45 15V100',rim,1.2) +
    line('M31 54V100M36 51V100M41 48V100',side) +
    lights('M37 31l8-7 8 7M29 68h3M39 72h2M49 62h3M55 77h4M35 86h2')
}

function courthouse() {
  return line('M45 5V20',deep,1.3) + dot(45,5) +
    shape('M8 100V63H16V56H30V46H35V30H34Q35 20 45 16Q55 20 56 30H55V46H60V56H74V63H82V100Z') +
    shape('M45 16Q53 21 54 30H45ZM47 31H54V45H47ZM60 59H73V64H60ZM64 68H82V100H64Z',side) +
    shape('M25 68L45 52L65 68Z',side) + dot(45,38,4,light) +
    line('M45 35V38L47 39',deep,1.3) +
    line('M12 68H77M12 85H77M30 70V98M38 70V98M46 70V98M54 70V98M62 70V98',rim,1.2) +
    lights('M17 72v6M22 72v6M68 72v6M72 72v6M43 75v5M32 46H58')
}

const buildings = {
  // Empire State Building
  'New York': () =>
    line('M45 1V21',deep,1.7) + dot(45,1) +
    shape('M28 100V73H31V40H35V31H38V25H41V17H49V25H52V31H55V40H59V73H62V100Z') +
    shape('M45 17H49V25H52V31H55V40H59V73H62V100H45Z',side) +
    line('M35 42V98M40 34V98M43 34V98',side,1.3) +
    line('M50 35V98M54 43V98M58 79V98',deep,1.1) +
    lights('M41 23H49M38 29H52M36 33H54M34 51h2M39 61h2M43 49h2M48 78h3M54 68h2M34 85h2'),

  // U.S. Bank Tower
  'Los Angeles': () =>
    shape('M28 100V51H31V26H34V16L38 12V8H52V12L56 16V26H59V51H62V100Z') +
    shape('M47 13H53L56 16V26H59V51H62V100H46Z',side) +
    line('M34 17Q45 14 56 17M31 27Q45 24 59 27M28 51Q45 48 62 51M34 31V99M39 30V99',side,1.8) +
    line('M54 29V99M58 55V99',deep,1.5) +
    lights('M36 16Q45 13 54 16M32 26Q45 23 58 26M36 57h3M51 36h2M52 69h3M32 76h3') +
    palm(17,61) + palm(67,47),

  // Willis Tower
  Chicago: () =>
    line('M39 2V27M51 2V27',deep,2.1) + dot(39,1.5) + dot(51,1.5) +
    shape('M23 100V68H28V44H34V23H56V54H62V76H67V100Z') +
    shape('M46 23H56V54H62V76H67V100H46ZM28 44H34V100H28Z',side) +
    line('M35 26H55M35 33H55M35 43H55M35 53H55M35 66H55M35 74H55',rim,1) +
    line('M56 53V100M62 75V100M49 23V100',deep,1.35) +
    lights('M37 15h4M49 15h4M36 32h4M43 47h3M37 62h3M50 59h2M57 73h3M29 81h3M43 86h4'),

  // Bank of America Center
  Houston: () =>
    shape('M18 100V52L31 37V30L44 16V9L51 2L58 9V16L66 24V47L72 54V100Z') +
    shape('M51 2L58 9V16L66 24V47L72 54V100H51ZM31 37L38 44V100H31Z',side) +
    line('M19 53L31 40L39 47M32 31L44 19L51 26M45 10L51 4L57 10M56 26V99M61 30V99M66 52V99',rim,1) +
    line('M24 54V99M29 50V99M41 30V99M46 27V99',side,1.2) +
    lights('M44 19l7 7M31 41l5 5M24 66h3M44 41h2M55 53h3M59 67h4M40 82h3'),

  // Westward Ho's radio mast
  Phoenix: () =>
    line('M35 55L45 3L55 55M39 35H51L37 48H53L40 35L49 23H41L51 35M45 2V54',deep,1.5) +
    dot(45,2) + dot(45,22,.75) +
    shape('M12 100V66H24V59H31V50H59V59H66V66H78V100Z') +
    shape('M47 51H59V59H66V66H78V100H47ZM13 67H23V100H13Z',side) +
    line('M30 55H60M24 62H66M11 71H79',rim,1.5) +
    lights('M18 76v4M27 76v4M36 62v4M40 62v4M53 67v5M60 76v4M70 76v4') + palm(15,54),

  Philadelphia: libertyPlace,

  // Tower of the Americas
  'San Antonio': () =>
    line('M45 1V22',deep,2) + dot(45,1.5) +
    shape('M39 100L41 39L33 33H31V28H28V20H33L37 16H53L57 20H62V28H59V33H57L49 39L51 100Z') +
    shape('M45 39H49L51 100H45ZM50 21H62V27H50ZM49 29H58V32H49Z',side) +
    line('M29 27H61M33 33H57M39 38H51',rim,1.2) +
    lights('M30 23H34M35 23H39M40 23H44M45 23H49M50 23H54M55 23H60'),

  // One America Plaza
  'San Diego': () =>
    shape('M27 100V35L32 28L36 10L45 2L54 10L58 28L63 35V100Z') +
    shape('M45 2L54 10L58 28L63 35V100H45ZM32 29L36 13V92H32Z',side) +
    line('M28 35L45 26L62 35M32 28L45 21L58 28M36 11L45 19L54 11M45 2V99',rim,1.3) +
    lights('M37 12l8 8 8-8M31 50h4M31 63h2M50 44h3M57 71h4') +
    palm(16,55) + palm(72,55,-1),

  // Reunion Tower
  Dallas: () =>
    shape('M37 100L39 32H51L53 100Z') +
    shape('M45 33H49L51 100H45Z',side) +
    dot(45,23,19,deep) +
    line('M27 20H63M28 30H62M35 8L27 20L35 30L45 41L55 30L63 20L55 8L45 5L35 8L45 20L55 8L58 20L55 30L45 20L35 30L32 20L35 8M45 5V20M45 41V30M35 30L45 30L55 30M32 20L45 30L58 20',rim,1.05) +
    [[45,5],[35,8],[55,8],[28,20],[36,20],[45,20],[54,20],[62,20],[30,30],[39,30],[49,30],[59,30],[39,38],[50,38]].map(([x,y])=>dot(x,y,1.15)).join(''),

  'Fort Worth': courthouse,

  // Frost Bank Tower
  Austin: () =>
    shape('M26 100V50H31V33L36 22L33 7L43 15L45 3L47 15L57 7L54 22L59 33V50H64V100Z') +
    shape('M45 3L47 15L57 7L54 22L59 33V50H64V100H45Z',side) +
    line('M33 8L45 25L57 8M32 33L45 45L58 33M27 51L45 63L63 51M45 4V99',rim,1.4) +
    line('M35 43V99M40 48V99',side,1.5) +
    lights('M35 12L45 26L55 12M32 34L38 39M52 39L58 34M33 65h3M52 72h4M39 83h3'),

  // Bank of America Corporate Center
  Charlotte: () =>
    shape('M23 100V77H27V58H30V40H33V26H35V19H38V11H40V6H42V12H48V6H50V11H52V19H55V26H57V40H60V58H63V77H67V100Z') +
    shape('M45 12H48V6H50V11H52V19H55V26H57V40H60V58H63V77H67V100H45Z',side) +
    line('M35 19H55M32 26H58M30 40H60M27 58H63M23 77H67',rim,1.2) +
    lights('M38 12H52M35 19H55M33 24H57M37 35h4M52 46h3M32 69h4M49 72h3M58 83h3'),

  'San Francisco': goldenGate,

  // Wells Fargo Center
  Denver: () =>
    shape('M20 100V42H29V30Q29 8 50 8Q66 8 66 23V100Z') +
    shape('M49 8Q66 8 66 23V100H49Z',side) +
    line('M29 31Q30 11 49 11Q61 11 64 22M28 36H65M20 42H66M20 47H66M26 53V99M33 53V99M40 53V99',side,1.6) +
    line('M50 31H66M50 38H66M50 46H66M56 53V99M62 53V99',deep,1.5) +
    lights('M31 26Q35 13 48 13M24 50h6M35 50h5M55 50h5M36 64h4M44 78h2'),

  // AT&T Building
  Nashville: () =>
    line('M28 2V29M62 2V29',deep,1.6) + dot(28,2) + dot(62,2) +
    shape('M21 100V47H24V34H26V19H30V26L34 32Q45 20 56 32L60 26V19H64V34H66V47H69V100Z') +
    shape('M45 26Q51 26 56 32L60 26V19H64V34H66V47H69V100H45ZM25 37H31V99H25Z',side) +
    line('M24 36H66M31 40Q45 31 59 40M21 48H69M33 51V100M39 51V100',rim,1.3) +
    lights('M34 32Q45 21 56 32M26 36h4M60 36h4M36 58h3M44 66h3M54 58h3M54 84h3'),

  // Washington Monument
  Washington: () =>
    shape('M36 100L39 15L45 3L51 15L54 100Z') +
    shape('M45 3L51 15L54 100H45Z',side) +
    shape('M39 15L45 3V16Z',rim) +
    line('M39 15L45 16L51 15M38 56H52',rim,.8) +
    lights('M40 19h1.5M43 19h1M47 19h1.5M50 19h1'),

  // The STRAT
  'Las Vegas': () =>
    line('M45 1V32',deep,1.75) + dot(45,1.3) +
    shape('M31 100L39 51L30 40H27L29 35H34L39 30H41V25H49V30H51L56 35H61L63 40H60L51 51L59 100H53L47 65L48 100H42L43 65L37 100Z') +
    shape('M45 50H51L59 100H54ZM45 30H51L56 35H45ZM45 40H60L51 50H45Z',side) +
    line('M27 40H63M33 44H57M39 51H51M40 32H50',rim,1.2) +
    lights('M42 24h6M30 37H60M34 43H56M39 48H51'),

  // Prudential Tower
  Boston: () =>
    line('M45 2V29M41 18V28M50 13V28',deep,1.9) + dot(45,1.5) +
    shape('M27 100V30H31V24H59V30H63V100Z') +
    shape('M50 25H59V30H63V100H50Z',side) +
    line('M28 31H63M28 39H63M29 43V99M35 43V99M41 43V99M47 43V99',side,1.4) +
    line('M54 43V99M60 43V99',deep,1.3) +
    lights('M29 35H33M34 35H40M41 35H46M47 35H52M53 35H60M32 52h4M43 66h4M55 71h4'),

  // Renaissance Center
  Detroit: () => {
    const cylinder = (x,y,w) => place(x,y,1,
      shape(`M0 ${100-y}V4Q${w/2} -2 ${w} 4V${100-y}Z`) +
      shape(`M${w*.68} 3L${w*.89} 4V${100-y}H${w*.68}Z`,side) +
      line(`M0 10Q${w/2} 7 ${w} 10M0 14Q${w/2} 11 ${w} 14`,rim,1.2) +
      lights(`M2 7Q${w/2} 4 ${w-2} 7M4 21h3M${w/2} 32h4M3 44h3`))
    return cylinder(9,36,20) + cylinder(61,36,20) + cylinder(30,3,30) + cylinder(19,43,23) + cylinder(48,43,23)
  },

  // Bank of America Plaza
  Atlanta: () =>
    line('M45 1V21',deep,1.6) + dot(45,1.4) +
    shape('M23 100V63H28V41H32V33H58V41H62V63H67V100Z') +
    shape('M45 33H58V41H62V63H67V100H45Z',side) +
    line('M32 33L45 9L58 33ZM45 9V33M38 22H52M35 28H55M38 33L45 17L52 33',deep,1.8) +
    line('M28 42H62M23 64H67M31 46V99M37 46V99M43 46V99',rim,1.2) +
    lights('M33 32L45 10L57 32M33 35H57M36 50h3M42 67h3M54 58h3M57 80h3'),

  Miami: () => palm(64,65,-1) + palm(35,98) + palm(15,51),

  // Gateway Arch
  'St. Louis': () =>
    shape('M1 100C5 40 22 10 45 10C68 10 85 40 89 100H77C77 51 65 16 45 16C25 16 13 51 13 100Z') +
    shape('M1 100C5 40 22 10 45 10C68 10 85 40 89 100H83C81 44 64 12 45 12C24 12 9 44 7 100Z',side) +
    line('M6 92C11 33 27 11 45 11C63 11 79 33 84 92',rim,1.05)
}

export function landmark(city) {
  return Object.prototype.hasOwnProperty.call(buildings, city) ? buildings[city]() : ''
}
