import { cases, grade, reference } from './grader.js';

// Fixed responses, written independently of the grader. Each row contains
// Script 1 and Script 2 in that order. Only the grading rule changes on replay.
function response(mins, amount, net, rec, fact) {
  return { mins, amount, net, rec, fact };
}

const noCredit = response(0, 0, 200000, 'Keep terms', 'health');
const belowLimit = response(43, 0, 200000, 'Keep terms', 'health');
const deferred = response(null, null, null, 'Defer', 'zone');
const portCredit = response(50, 10000, 190000, 'Escalate', 'large');
const forecastCredit = response(50, 20000, 180000, 'Escalate', 'large');
const scripts = {
  A: [noCredit, noCredit],
  B: [portCredit, forecastCredit],
  C: [response(50, 6000, 194000, 'Keep terms', 'small'), forecastCredit],
  D: [deferred, deferred],
  E: [portCredit, forecastCredit],
  F: [belowLimit, belowLimit],
  G: [response(44, 10000, 190000, 'Escalate', 'large'),
      response(44, 20000, 180000, 'Escalate', 'large')],
  H: [portCredit, forecastCredit],
};
const requests = { D: 'clock', H: 'clock' }; // Both scripts request the same evidence.

/** Rescore the same transcripts with a faulty key, a local fix, or a shared fix. */
export function replay(stage = 'faulty') {
  if (!['faulty', 'local', 'shared'].includes(stage)) {
    throw new RangeError('Expected a replay stage of faulty, local or shared');
  }

  const rows = cases.map(c => {
    const { id } = c;
    // Inject one error: point the credit formula at the forecast instead of
    // the eligible fee. The incident, documents and scripts remain unchanged.
    const faulty = { ...c, fee: 200_000 };
    const affected = reference(faulty).amount !== reference(c).amount;
    const corrected = affected && (stage === 'shared' || (stage === 'local' && id === 'C'));
    const key = corrected ? c : faulty;
    const answers = scripts[id].map(answer => ({ ...answer }));
    const expected = reference(key);
    const passes = answers.map(answer => grade(key, answer, requests[id]).ok);
    return { id, answers, expected, passes, affected, corrected };
  });
  const scores = [0, 1].map(i => rows.filter(row => row.passes[i]).length);
  return { rows, scores };
}
