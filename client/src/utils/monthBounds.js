/** Calendar month bounds for an ISO date (YYYY-MM-DD). */
export function monthBoundsFromIso(iso) {
  const [y, m] = iso.split('-').map(Number);
  const month = String(m).padStart(2, '0');
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const day = String(lastDay).padStart(2, '0');
  return { from: `${y}-${month}-01`, to: `${y}-${month}-${day}` };
}
