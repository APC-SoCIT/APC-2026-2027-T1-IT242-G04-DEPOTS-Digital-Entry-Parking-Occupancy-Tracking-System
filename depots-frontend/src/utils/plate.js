// Plate formats accepted by DEPOTS.
// Keep this list in sync with depots-backend/src/common/plate.util.ts.
// A = a letter, D = a digit, a space marks where a space is shown.
// scan: where the OR/CR reader may look for it:
//   'always'  = anywhere in the text
//   'focused' = only on the lines around the word "PLATE" (fewer false matches)
//   'never'   = typed manually only
export const PLATE_FORMATS = [
  { template: 'AAA DDDD', scan: 'always' }, // cars, current (ABC 1234, NAA 1234)
  { template: 'AAA DDD', scan: 'always' }, // cars, older format / vanity (ABC 123, VIP 123)
  { template: 'AAA DD', scan: 'focused' }, // vanity / special plates (ABC 12, VIP 12)
  { template: 'DDD AAA', scan: 'always' }, // motorcycles (123 ABC)
  { template: 'AA DDDDD', scan: 'always' }, // motorcycles 2014 to 2016 (AB 12345)
  { template: 'AA DDDD', scan: 'focused' },
  { template: 'DDDD AA', scan: 'focused' },
  { template: 'A DDD AA', scan: 'focused' },
  { template: 'AA DDD A', scan: 'focused' },
  { template: 'D AAA DD', scan: 'focused' },
  { template: 'A DDDD A', scan: 'focused' },
  { template: 'A DA DDD', scan: 'focused' },
  { template: 'A DDA DD', scan: 'focused' },
  { template: 'DDD DDDD', scan: 'focused' }, // diplomatic vehicles (100 1000)
  { template: 'DDDDD', scan: 'focused' }, // other exempt / diplomatic 5-digit (12345, 10000)
  { template: 'DDDDDD', scan: 'never' }, // 6-digit temporary plate
  { template: 'DD', scan: 'focused' }, // protocol officials (2-digit, e.g., 16)
  { template: 'D', scan: 'focused' }, // protocol officials (1-digit, e.g., 1)
]

// "AAA" or "AAADDDD" becomes a regex source like [A-Z]{3}\d{4}
const runsSource = (compact) => {
  let out = ''
  let i = 0
  while (i < compact.length) {
    const ch = compact[i]
    let j = i
    while (j < compact.length && compact[j] === ch) j++
    const n = j - i
    out += (ch === 'A' ? '[A-Z]' : '\\d') + (n > 1 ? `{${n}}` : '')
    i = j
  }
  return out
}

const COMPILED = PLATE_FORMATS.map((f) => ({
  ...f,
  key: new RegExp(`^${runsSource(f.template.replace(/ /g, ''))}$`),
  scanRe:
    f.scan === 'never'
      ? null
      : new RegExp(`\\b${f.template.split(' ').map(runsSource).join('[ -]?')}\\b`, 'g'),
}))

// Letters and numbers only, uppercase: "abc-1234" becomes "ABC1234"
export const plateKey = (input) =>
  String(input ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')

const formatWithTemplate = (key, template) => {
  let out = ''
  let k = 0
  for (const ch of template) {
    if (ch === ' ') out += ' '
    else out += key[k++]
  }
  return out
}

export const isValidPlate = (input) => {
  const raw = String(input ?? '').trim()
  if (!raw || raw.length > 14 || !/^[A-Za-z0-9 -]+$/.test(raw)) return false
  const key = plateKey(raw)
  return COMPILED.some((c) => c.key.test(key))
}

// Uppercase, tidy spacing, and put the space in the right place
export const normalizePlate = (input) => {
  const key = plateKey(input)
  const match = COMPILED.find((c) => c.key.test(key))
  if (match) return formatWithTemplate(key, match.template)
  return String(input ?? '').toUpperCase().replace(/\s+/g, ' ').trim()
}

const findPlateIn = (text, scopes) => {
  const hits = []
  for (const f of COMPILED) {
    if (!f.scanRe || !scopes.includes(f.scan)) continue
    for (const m of text.matchAll(f.scanRe)) {
      hits.push({ index: m.index, length: m[0].length, value: normalizePlate(m[0]) })
    }
  }
  if (hits.length === 0) return ''
  // The longest match wins, then the earliest one
  hits.sort((a, b) => b.length - a.length || a.index - b.index)
  return hits[0].value
}

// Finds a plate number in text read from an OR/CR image
export const extractPlateFromText = (text) => {
  const upper = String(text || '').toUpperCase()
  const lines = upper.split(/\r?\n/)

  // The lines around the word PLATE are the most likely place
  const focused = []
  lines.forEach((line, i) => {
    if (line.includes('PLATE')) {
      focused.push(line)
      if (lines[i + 1]) focused.push(lines[i + 1])
    }
  })

  return (
    findPlateIn(focused.join('\n'), ['always', 'focused']) ||
    findPlateIn(upper, ['always'])
  )
}
