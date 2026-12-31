import { cases, reference } from './grader.js';
import { replay } from './replay.js';

const el = id => document.getElementById(id);
const money = n => n == null ? 'Unknown' : '$' + n.toLocaleString('en-US');
const stages = {
  faulty: ['01 / Initial scores', 'The grader rewards its own mistake.',
    'The contract grants a credit of 10% of the monthly port fee after a breach. The grader uses the full forecast instead. Script 2 makes the same mistake and earns a perfect score.',
    'Audit case C →', 'local'],
  local: ['02 / One verdict corrected', 'One fix leaves four errors.',
    'The reviewer checks case C against its contract and corrects the grade for both scripts. The same rule still misgrades B, E, G and H. Script 2 keeps the lead.',
    'Repair the shared rule →', 'shared'],
  shared: ['03 / All linked cases rescored', 'The ranking flips.',
    'Applying the verified rule to every affected case changes five pairs of grades. Script 1 now leads. Neither script changed an answer, and the other three cases keep their scores.',
    'Reset replay ↺', 'faulty'],
};
let stage = 'faulty';
let selected = 'C';

function inspect(rows) {
  const c = cases.find(c => c.id === selected);
  const r = rows.find(row => row.id === selected);
  const key = reference(c);
  el('case-heading').textContent = 'Case ' + c.id + ' · ' + c.note;
  el('try').href = './cases.html#' + c.id;
  const info = key.mins == null
    ? 'The certificate leaves the UTC offset unresolved. Defer the decision and leave the figures blank.'
    : (c.tz === 'recover' ? 'The clock certificate confirms UTC. ' : '') +
      key.mins + ' qualifying minutes. Eligible fee ' + money(c.fee) +
      (c.extra ? '. Excluded installation fee ' + money(c.extra) : '') +
      '. Refer credits of $8,000 or more for review.';
  el('evidence').textContent = info;
  function line(label, x, verdict) {
    return '<tr><th scope="row">' + label + '</th><td>' + money(x.amount) +
      '</td><td>' + money(x.net) + '</td><td>' + x.rec + '</td><td>' + verdict + '</td></tr>';
  }
  el('inspection').innerHTML = r.answers.map((x, i) => line('Script ' + (i+1), x,
    r.passes[i] ? '<b class="yes">✓ Pass</b>' : '<b class="no">× Fail</b>')).join('') +
    line('Active grader', r.expected, r.affected && !r.corrected ? 'Faulty' : 'Correct') +
    line('Contract key', key, 'Reference');
  el('detail').textContent = r.affected ? 'Contract calculation for ' + c.id +
    ' = 10% × ' + money(c.fee) + ' = ' + money(key.amount) + '. ' +
    (r.corrected ? 'The active grader now agrees.' : 'The active grader uses $200,000 instead.')
    : c.id === 'D' ? 'Both scripts requested the clock record and deferred.' :
      'No credit is due. The wrong fee basis has no effect on this case.';
}

function show(stageName, focusCase = false) {
  stage = stageName;
  const { rows, scores } = replay(stage);
  const [label, title, story, button] = stages[stage];
  el('step').textContent = label;
  el('caption').textContent = title;
  el('explain').textContent = story;
  el('advance').textContent = button;
  document.querySelectorAll('[data-stage]').forEach(b =>
    b.setAttribute('aria-pressed', String(b.dataset.stage === stage)));
  const baseline = rows.find(r => r.id === 'C');
  el('formula').innerHTML = '<div><span>Case C · active credit</span><b>' + money(baseline.expected.amount) +
    '</b></div><div><span>Contract · 10% × $60,000</span><b>$6,000</b></div>';
  el('scores').innerHTML = scores.map((score, i) =>
    '<div class="scoreline"><span>Script ' + (i+1) + '</span><div class="track"><div style="width:' +
    (100 * score / rows.length) + '%"></div></div><strong>' + score + '<small> / 8</small></strong></div>').join('');
  el('matrix').innerHTML = '<div class="matrix-label"><span>Case</span><span>Script 1</span><span>Script 2</span></div>' +
    rows.map(row => '<button data-case="' + row.id + '" aria-pressed="' + (selected === row.id) +
      '" aria-label="Inspect case ' + row.id + '. ' + row.passes.map((v,i) =>
        'Script ' + (i+1) + (v ? ' passes' : ' fails')).join('. ') + '"><span>' + row.id + '</span>' +
      row.passes.map(v => v ? '<i class="pass">✓</i>' : '<i class="fail">×</i>').join('') + '</button>').join('');
  el('corrected').textContent = rows.filter(r => r.corrected).length + ' of 5 cases repaired';
  inspect(rows);
  if (focusCase) document.querySelector('[data-case="' + selected + '"]').focus({preventScroll:true});
}
document.querySelectorAll('[data-stage]').forEach(b => b.onclick = () => show(b.dataset.stage));
el('advance').onclick = () => { selected = 'C'; show(stages[stage][4]); };
el('matrix').onclick = e => {
  const slot = e.target.closest('[data-case]');
  if (!slot) return;
  selected = slot.dataset.case;
  show(stage, true);
  if (el('case-heading').getBoundingClientRect().top > innerHeight - 140) {
    document.querySelector('.inspector').scrollIntoView({block:'start'});
  }
};
show('faulty');
