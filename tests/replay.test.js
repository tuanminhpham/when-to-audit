import assert from 'node:assert/strict';
import test from 'node:test';
import { cases, reference } from '../docs/src/grader.js';
import { replay } from '../docs/src/replay.js';

const faulty = replay();
const local = replay('local');
const shared = replay('shared');
const ids = rows => rows.map(row => row.id).join('');

test('only the shared correction reverses the script ranking', () => {
  assert.deepEqual(faulty, replay('faulty'));
  assert.deepEqual(faulty.scores, [3, 8]);
  assert.deepEqual(local.scores, [4, 7]);
  assert.deepEqual(shared.scores, [8, 3]);
  assert.throws(() => replay('other'), RangeError);
});

test('the same eight pairs are evaluated at every stage', () => {
  for (const result of [faulty, local, shared]) {
    assert.equal(ids(result.rows), 'ABCDEFGH');
    assert.equal(ids(result.rows.filter(r => r.affected)), 'BCEGH');
    for (const [i, row] of result.rows.entries()) {
      assert.deepEqual(row.answers, faulty.rows[i].answers);
      assert.deepEqual(row.passes, row.answers.map(answer =>
        Object.keys(row.expected).every(field => answer[field] === row.expected[field])
      ));
    }
  }
});

test('only C changes its memo action, although five credits need repair', () => {
  assert.equal(ids(faulty.rows.filter(r => r.corrected)), '');
  assert.equal(ids(local.rows.filter(r => r.corrected)), 'C');
  assert.equal(ids(shared.rows.filter(r => r.corrected)), 'BCEGH');
  assert.equal(ids(shared.rows.filter((r, i) => r.expected.rec !== faulty.rows[i].expected.rec)), 'C');
  for (const [i, c] of cases.entries()) {
    const before = faulty.rows[i];
    const after = shared.rows[i];
    assert.deepEqual(after.expected, reference(c));
    assert.deepEqual(local.rows[i], c.id === 'C' ? after : before);
    if (!before.affected) {
      assert.deepEqual(before, after);
      continue;
    }
    assert.equal(before.expected.amount, 20000);
    assert.equal(before.expected.net, 180000);
    assert.equal(after.expected.amount, c.id === 'C' ? 6000 : 10000);
    assert.deepEqual(before.passes, [false, true]);
    assert.deepEqual(after.passes, [true, false]);
  }
});

test('editing a displayed response cannot change another case or the next replay', () => {
  const trial = replay();
  trial.rows[1].answers[1].net = 0;
  assert.equal(trial.rows[2].answers[1].net, 180000);
  assert.deepEqual(replay(), faulty);
});
