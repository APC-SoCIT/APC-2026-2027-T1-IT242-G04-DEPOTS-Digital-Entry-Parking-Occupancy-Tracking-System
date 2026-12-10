// Plate formats accepted by DEPOTS.
// Keep this list in sync with depots-backend/src/common/plate.util.ts.
// A = a letter, D = a digit, a space marks where a space is shown.
// scan: where the OR/CR reader may look for it:
//   'always'  = anywhere in the text
//   'focused' = only on the lines around the word "PLATE" (fewer false matches)
//   'never'   = typed manually only
export const PLATE_FORMATS = [
  { template: 'AAA DDDD', scan: 'always', category: 'car' }, // cars, current (ABC 1234, NAA 1234)
  { template: 'AAA DDD', scan: 'always', category: 'car' }, // cars, older format / vanity (ABC 123, VIP 123)
  { template: 'AAA DD', scan: 'focused', category: 'special' }, // vanity / special plates (ABC 12, VIP 12)
  { template: 'DDD AAA', scan: 'always', category: 'motorcycle' }, // motorcycles (123 ABC)
  { template: 'AA DDDDD', scan: 'always', category: 'motorcycle' }, // motorcycles 2014 to 2016 (AB 12345)
  { template: 'AA DDDD', scan: 'focused', category: 'motorcycle' }, // motorcycles (AB 1234)
  { template: 'DDDD AA', scan: 'focused', category: 'motorcycle' }, // motorcycles (1234 AB)
  { template: 'A DDD AA', scan: 'focused', category: 'motorcycle' }, // motorcycles current LTO (N 881 LB, N 811 LB)
  { template: 'AA DDD A', scan: 'focused', category: 'motorcycle' }, // motorcycles (AB 123 C)
  { template: 'D AAA DD', scan: 'focused', category: 'motorcycle' }, // motorcycles (1 ABC 23)
  { template: 'A DDDD A', scan: 'focused', category: 'motorcycle' }, // motorcycles (A 1234 B)
  { template: 'A DA DDD', scan: 'focused', category: 'motorcycle' }, // motorcycles (A 1B 234)
  { template: 'A DDA DD', scan: 'focused', category: 'motorcycle' }, // motorcycles (A 12B 34)
  { template: 'DDD DDDD', scan: 'focused', category: 'diplomatic' }, // diplomatic vehicles (100 1000)
  { template: 'DDDDD', scan: 'focused', category: 'exempt' }, // other exempt / diplomatic 5-digit (12345, 10000)
  { template: 'DDDDDD', scan: 'never', category: 'temporary' }, // 6-digit temporary plate
  { template: 'DD', scan: 'focused', category: 'protocol' }, // protocol officials (2-digit, e.g., 16)
  { template: 'D', scan: 'focused', category: 'protocol' }, // protocol officials (1-digit, e.g., 1)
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

const normalizeVehicleType = (vehicleType) => {
  const t = String(vehicleType ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '-')

  if (['motorcycle', 'moto', 'mc', '2-wheel', '2wheel', 'two-wheel'].includes(t)) {
    return 'motorcycle'
  }
  if (['car', 'sedan', 'suv', 'van', 'truck', '4-wheel', '4wheel', 'four-wheel', 'vehicle'].includes(t)) {
    return 'car'
  }
  return t
}

export const getCompiledFormatsForType = (vehicleType) => {
  const normalized = normalizeVehicleType(vehicleType)
  if (!normalized) return COMPILED

  if (normalized === 'motorcycle') {
    return COMPILED.filter((c) => ['motorcycle', 'temporary'].includes(c.category))
  }

  // Default 4-wheel / standard vehicle types allow standard car formats plus special/exempt/protocol/temporary
  return COMPILED.filter((c) => c.category !== 'motorcycle')
}

export const getAllowedPlateTemplates = (vehicleType) =>
  getCompiledFormatsForType(vehicleType).map((c) => c.template)

export const isValidPlateForType = (input, vehicleType) => {
  const raw = String(input ?? '').trim()
  if (!raw || raw.length > 14 || !/^[A-Za-z0-9 -]+$/.test(raw)) return false
  const key = plateKey(raw)
  const candidates = getCompiledFormatsForType(vehicleType)
  return candidates.some((c) => c.key.test(key))
}

export const isValidPlate = (input, vehicleType = '') => {
  if (vehicleType) {
    return isValidPlateForType(input, vehicleType)
  }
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