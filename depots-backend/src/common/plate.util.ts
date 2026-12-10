// Every plate layout DEPOTS accepts.
// A = a letter, D = a digit, a space marks where a space is shown.
// Keep this list in sync with depots-frontend/src/utils/plate.js.
export type PlateCategory =
  | 'car'
  | 'motorcycle'
  | 'special'
  | 'diplomatic'
  | 'exempt'
  | 'temporary'
  | 'protocol';

export interface PlateFormatRule {
  template: string;
  category: PlateCategory;
}

export const PLATE_FORMATS: PlateFormatRule[] = [
  { template: 'AAA DDDD', category: 'car' }, // cars, current format (ABC 1234, NAA 1234)
  { template: 'AAA DDD', category: 'car' }, // cars, older format / vanity (ABC 123, VIP 123)
  { template: 'AAA DD', category: 'special' }, // vanity / special plates (ABC 12, VIP 12)
  { template: 'DDD AAA', category: 'motorcycle' }, // motorcycles (123 ABC)
  { template: 'AA DDDDD', category: 'motorcycle' }, // motorcycles registered 2014 to 2016 (AB 12345)
  { template: 'AA DDDD', category: 'motorcycle' }, // motorcycles (AB 1234)
  { template: 'DDDD AA', category: 'motorcycle' }, // motorcycles (1234 AB)
  { template: 'A DDD AA', category: 'motorcycle' }, // motorcycles current LTO (N 881 LB)
  { template: 'AA DDD A', category: 'motorcycle' }, // motorcycles (AB 123 C)
  { template: 'D AAA DD', category: 'motorcycle' }, // motorcycles (1 ABC 23)
  { template: 'A DDDD A', category: 'motorcycle' }, // motorcycles (A 1234 B)
  { template: 'A DA DDD', category: 'motorcycle' }, // motorcycles (A 1B 234)
  { template: 'A DDA DD', category: 'motorcycle' }, // motorcycles (A 12B 34)
  { template: 'DDD DDDD', category: 'diplomatic' }, // diplomatic vehicles (100 1000)
  { template: 'DDDDD', category: 'exempt' }, // other exempt / diplomatic 5-digit (12345, 10000)
  { template: 'DDDDDD', category: 'temporary' }, // 6-digit temporary plate
  { template: 'DD', category: 'protocol' }, // protocol officials (2-digit, e.g., 16)
  { template: 'D', category: 'protocol' }, // protocol officials (1-digit, e.g., 1)
];

export const PLATE_TEMPLATES = PLATE_FORMATS.map((f) => f.template);

// Turns "AAA" or "AAADDDD" into a regex source like [A-Z]{3}\d{4}
const runsSource = (compact: string): string => {
  let out = '';
  let i = 0;
  while (i < compact.length) {
    const ch = compact[i];
    let j = i;
    while (j < compact.length && compact[j] === ch) j++;
    const n = j - i;
    out += (ch === 'A' ? '[A-Z]' : '\\d') + (n > 1 ? `{${n}}` : '');
    i = j;
  }
  return out;
};

const COMPILED = PLATE_FORMATS.map((f) => ({
  ...f,
  key: new RegExp(`^${runsSource(f.template.replace(/ /g, ''))}$`),
}));

// Letters and numbers only, uppercase: "abc-1234" becomes "ABC1234"
export function plateKey(input: string): string {
  return String(input ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

const formatWithTemplate = (key: string, template: string): string => {
  let out = '';
  let k = 0;
  for (const ch of template) {
    if (ch === ' ') out += ' ';
    else out += key[k++];
  }
  return out;
};

const normalizeVehicleType = (vehicleType?: string): string => {
  const t = String(vehicleType ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '-');

  if (['motorcycle', 'moto', 'mc', '2-wheel', '2wheel', 'two-wheel'].includes(t)) {
    return 'motorcycle';
  }
  if (['car', 'sedan', 'suv', 'van', 'truck', '4-wheel', '4wheel', 'four-wheel', 'vehicle'].includes(t)) {
    return 'car';
  }
  return t;
};

export function getCompiledFormatsForType(vehicleType?: string) {
  const normalized = normalizeVehicleType(vehicleType);
  if (!normalized) return COMPILED;

  if (normalized === 'motorcycle') {
    return COMPILED.filter((c) => ['motorcycle', 'temporary'].includes(c.category));
  }

  if (normalized === 'car') {
    return COMPILED.filter((c) => c.category !== 'motorcycle');
  }

  return COMPILED;
}

export function isValidPlateForType(input: string, vehicleType?: string): boolean {
  const raw = String(input ?? '').trim();
  // Only letters, numbers, spaces and dashes are allowed in what the user typed
  if (!raw || raw.length > 14 || !/^[A-Za-z0-9 -]+$/.test(raw)) return false;
  const key = plateKey(raw);
  const candidates = getCompiledFormatsForType(vehicleType);
  return candidates.some((c) => c.key.test(key));
}

export function isValidPlate(input: string, vehicleType?: string): boolean {
  if (vehicleType) {
    return isValidPlateForType(input, vehicleType);
  }
  const raw = String(input ?? '').trim();
  // Only letters, numbers, spaces and dashes are allowed in what the user typed
  if (!raw || raw.length > 14 || !/^[A-Za-z0-9 -]+$/.test(raw)) return false;
  const key = plateKey(raw);
  return COMPILED.some((c) => c.key.test(key));
}

// Uppercase, tidy spacing, and put the space in the right place: "abc1234" becomes "ABC 1234"
export function normalizePlate(input: string): string {
  const key = plateKey(input);
  const match = COMPILED.find((c) => c.key.test(key));
  if (match) return formatWithTemplate(key, match.template);
  // Not a known layout: just tidy the spaces
  return String(input ?? '').toUpperCase().replace(/\s+/g, ' ').trim();
}