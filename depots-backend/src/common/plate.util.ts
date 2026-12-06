// Every plate layout DEPOTS accepts.
// A = a letter, D = a digit, a space marks where a space is shown.
// Keep this list in sync with depots-frontend/src/utils/plate.js.
export const PLATE_TEMPLATES = [
  'AAA DDDD', // cars, current format (ABC 1234, NAA 1234)
  'AAA DDD', // cars, older format / vanity (ABC 123, VIP 123)
  'AAA DD', // vanity / special plates (ABC 12, VIP 12)
  'DDD AAA', // motorcycles (123 ABC)
  'AA DDDDD', // motorcycles registered 2014 to 2016 (AB 12345)
  'AA DDDD', // reported two-letter, four-digit plates
  'DDDD AA', // reported four-digit, two-letter plates
  'A DDD AA', // newer motorcycle layouts
  'AA DDD A',
  'D AAA DD',
  'A DDDD A',
  'A DA DDD',
  'A DDA DD',
  'DDD DDDD', // diplomatic vehicles (100 1000)
  'DDDDD', // other exempt / diplomatic 5-digit (12345, 10000)
  'DDDDDD', // 6-digit temporary plate
  'DD', // protocol officials (2-digit, e.g., 16)
  'D', // protocol officials (1-digit, e.g., 1)
];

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

const COMPILED = PLATE_TEMPLATES.map((template) => ({
  template,
  key: new RegExp(`^${runsSource(template.replace(/ /g, ''))}$`),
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

export function isValidPlate(input: string): boolean {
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