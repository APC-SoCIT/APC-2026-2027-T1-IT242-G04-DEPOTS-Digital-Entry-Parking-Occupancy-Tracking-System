export function computeSlotSummary(slots: any[]) {
  const total = slots.length;
  const unavailable = slots.filter((s) => s.is_unavailable).length;
  const occupied = slots.filter(
    (s) => !s.is_unavailable && s.status === 'occupied',
  ).length;
  const available = Math.max(0, total - occupied - unavailable);

  return { total, occupied, unavailable, available };
}