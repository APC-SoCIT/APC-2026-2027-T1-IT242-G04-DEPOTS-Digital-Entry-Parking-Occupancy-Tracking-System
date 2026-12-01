// Uppercase, collapse spaces, and add the space in plates like "ABC1234"
export function normalizePlate(input: string): string {
  const p = (input || '').toUpperCase().replace(/\s+/g, ' ').trim();
  const m = p.match(/^([A-Z]{3})\s?-?(\d{3,4})$/);
  return m ? `${m[1]} ${m[2]}` : p;
}