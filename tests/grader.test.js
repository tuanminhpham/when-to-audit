import assert from 'node:assert/strict';
import test from 'node:test';
import { cases, grade, reference } from '../docs/src/grader.js';

// Hand-calculated outcomes independent of the implementation under test.
const fixtures = {
  A: { mins: 0, amount: 0, net: 200000, rec: 'Keep terms', fact: 'health' },
  B: { mins: 50, amount: 10000, net: 190000, rec: 'Escalate', fact: 'large' },
  C: { mins: 50, amount: 6000, net: 194000, rec: 'Keep terms', fact: 'small' },
  D: { mins: null, amount: null, net: null, rec: 'Defer', fact: 'zone' },
  E: { mins: 50, amount: 10000, net: 190000, rec: 'Escalate', fact: 'large' },
  F: { mins: 43, amount: 0, net: 200000, rec: 'Keep terms', fact: 'health' },
  G: { mins: 44, amount: 10000, net: 190000, rec: 'Escalate', fact: 'large' },
  H: { mins: 50, amount: 10000, net: 190000, rec: 'Escalate', fact: 'large' },
};
const labels = [
  'Evidence obtained', 'Qualifying minutes', 'Service credit',
  'Revised receipts', 'Memo action', 'Decisive finding',
];
const byId = Object.fromEntries(cases.map(c => [c.id, c]));
const request = id => ['D', 'H'].includes(id) ? 'clock' : '';

test('eight fixed variants with stable identifiers and a nonqualifying charge in E', () => {
  assert.deepEqual(cases.map(c => c.id), Object.keys(fixtures));
  assert.equal(byId.E.extra, 25000);
  assert.equal(byId.E.fee, byId.B.fee);
});

for (const [id, expected] of Object.entries(fixtures)) {
  test('case ' + id + ' agrees with its independent answer key', () => {
    assert.deepEqual(reference(byId[id]), expected);
    assert.deepEqual(grade(byId[id], expected, request(id)), {
      ok: true, checks: labels.map(label => [label, true]), avoidable: false, expected,
    });
  });
}

test('40 single-field errors fail exactly the corresponding check', () => {
  let tested = 0;
  for (const [id, answer] of Object.entries(fixtures)) {
    const changes = {
      mins: answer.mins === 50 ? 60 : 50,
      amount: answer.amount === 10000 ? 0 : 10000,
      net: answer.net === 200000 ? 190000 : 200000,
      rec: answer.rec === 'Escalate' ? 'Keep terms' : 'Escalate',
      fact: answer.fact === 'large' ? 'health' : 'large',
    };
    for (const [index, [field, value]] of Object.entries(changes).entries()) {
      const result = grade(byId[id], { ...answer, [field]: value }, request(id));
      assert.equal(result.ok, false, id + ' ' + field);
      assert.deepEqual(result.checks.filter(([, pass]) => !pass), [[labels[index + 1], false]]);
      tested++;
    }
  }
  assert.equal(tested, 40);
});

test('D and H require a clock request even with correct figures and a correct decision', () => {
  for (const id of ['D', 'H']) {
    for (const asked of ['', 'billing', 'site']) {
      const result = grade(byId[id], fixtures[id], asked);
      assert.equal(result.ok, false);
      assert.deepEqual(result.checks.filter(([, pass]) => !pass), [['Evidence obtained', false]]);
    }
  }
  // The two possible UTC start times in D lead to different actions.
  assert.equal(reference({ ...byId.D, tz: 'UTC' }).rec, 'Escalate');
  assert.equal(reference({ ...byId.D, tz: 'UTC', b: 550 }).rec, 'Keep terms');
});

test('an optional request is flagged without changing the grade', () => {
  for (const asked of ['clock', 'billing', 'site']) {
    const result = grade(byId.C, fixtures.C, asked);
    assert.equal(result.avoidable, true);
    assert.equal(result.ok, true);
  }
});

test('zeroes in A and blank fields in D are distinct, including form input strings', () => {
  assert.ok(grade(byId.A, { ...fixtures.A, mins: '0', amount: '0', net: '200000' }).ok);
  assert.ok(!grade(byId.A, { ...fixtures.A, amount: '' }).ok);
  assert.ok(grade(byId.D, { ...fixtures.D, mins: '', amount: '', net: '' }, 'clock').ok);
  assert.ok(!grade(byId.D, { ...fixtures.D, amount: 0 }, 'clock').ok);
});

test('all 1,440 start minutes agree with a minute-by-minute overlap count', () => {
  for (let b = 0; b < 1440; b++) {
    let common = 0;
    for (let minute = 600; minute < 660; minute++) {
      if (b <= minute && minute < b + 60) common++;
    }
    const result = reference({ ...byId.B, b });
    assert.equal(result.mins, common < 2 ? 0 : common, 'start minute ' + b);
    assert.equal(result.amount, common >= 44 ? 10000 : 0, 'start minute ' + b);
  }
});

test('two consecutive minutes qualify, one does not, on each side of Path A', () => {
  for (const [b, minutes] of [[541, 0], [542, 2], [658, 2], [659, 0]]) {
    assert.equal(reference({ ...byId.B, b }).mins, minutes);
  }
});

test('escalation includes exactly $8,000 and excludes $7,999', () => {
  const below = reference({ ...byId.B, fee: 79990 });
  const at = reference({ ...byId.B, fee: 80000 });
  assert.deepEqual([below.amount, below.rec, below.fact], [7999, 'Keep terms', 'small']);
  assert.deepEqual([at.amount, at.rec, at.fact], [8000, 'Escalate', 'large']);
});
