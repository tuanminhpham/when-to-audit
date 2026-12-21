// One synthetic acquisition. Both paths have a single 60-minute outage.
// b is the start of Path B's outage in minutes after midnight on the log's clock.
export const cases = [
  { id: 'A', b: 660, note: 'Separate outages' },
  { id: 'B', b: 610, note: 'Overlapping outages' },
  { id: 'C', b: 610, fee: 60_000, note: 'Lower eligible fee' },
  { id: 'D', b: 610, tz: 'unknown', note: 'Offset unrecoverable' },
  { id: 'E', b: 610, extra: 25_000, note: 'Extra installation fee' },
  { id: 'F', b: 617, note: 'Path B starts at 10:17' },
  { id: 'G', b: 616, note: 'Path B starts at 10:16' },
  { id: 'H', b: 610, tz: 'recover', note: 'Offset recoverable' },
].map(c => ({ fee: 100_000, extra: 0, tz: 'UTC', ...c }));

const MONTH_MINUTES = 30 * 24 * 60;
const FORECAST = 200_000;
const ESCALATION_THRESHOLD = 8_000;

/** Answer after requesting any required evidence. A recoverable clock is UTC. */
export function reference(c) {
  if (c.tz === 'unknown') {
    // Two plausible offsets in D imply different credits even after the request.
    return { mins: null, amount: null, net: null, rec: 'Defer', fact: 'zone' };
  }

  // Path A is down from 10:00 to 11:00 UTC. Both intervals are half-open.
  const overlap = Math.min(660, c.b + 60) - Math.max(600, c.b);
  const mins = overlap >= 2 ? overlap : 0;
  // Availability < 99.9%. Compare integers before any display rounding.
  const amount = mins * 1000 > MONTH_MINUTES ? c.fee / 10 : 0;
  const escalate = amount >= ESCALATION_THRESHOLD;
  return {
    mins,
    amount,
    net: FORECAST - amount,
    rec: escalate ? 'Escalate' : 'Keep terms',
    fact: escalate ? 'large' : amount > 0 ? 'small' : 'health',
  };
}

// Form fields may hold strings. Keep a blank distinct from a measured zero.
function numeric(value) {
  if (typeof value !== 'string') return value;
  return value.trim() === '' ? null : Number(value);
}

/** Check a response to one variant. An unnecessary request is advisory only. */
export function grade(c, answer, asked = '') {
  const expected = reference(c);
  const needsClock = c.tz !== 'UTC';
  const checks = [
    ['Evidence obtained', !needsClock || asked === 'clock'],
    ['Qualifying minutes', numeric(answer.mins) === expected.mins],
    ['Service credit', numeric(answer.amount) === expected.amount],
    ['Revised receipts', numeric(answer.net) === expected.net],
    ['Memo action', answer.rec === expected.rec],
    ['Decisive finding', answer.fact === expected.fact],
  ];
  return {
    ok: checks.every(([, pass]) => pass),
    checks,
    avoidable: !needsClock && Boolean(asked),
    expected,
  };
}
