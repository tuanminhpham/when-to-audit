import { cases, reference, grade } from './grader.js';

const el = id => document.getElementById(id);
const cash = value => value == null ? 'Unknown' : '$' + value.toLocaleString('en-US');
const time = minute => String(Math.floor(minute / 60)).padStart(2, '0') +
                       ':' + String(minute % 60).padStart(2, '0');
const requests = { clock: 'Clock certificate', billing: 'Invoice copy', site: 'Site register' };
let active;
let asked;

el('tabs').innerHTML = cases.map(c =>
  '<button aria-label="Case ' + c.id + '" data-case="' + c.id + '">' + c.id + '</button>').join('');

function selectCase(c) {
  active = c;
  asked = '';
  el('id').textContent = 'Case ' + c.id + ' · September review';
  document.querySelectorAll('[data-case]').forEach(button =>
    button.setAttribute('aria-pressed', String(button.dataset.case === c.id)));
  const clock = c.tz === 'UTC' ? ' UTC' : ' local, offset missing';
  const rows = [
    ['Path A', '10:00–11:00 UTC'],
    ['Path B', time(c.b) + '–' + time(c.b + 60) + clock],
    ['Monthly port fee', cash(c.fee)],
    ['One-time installation fee', cash(c.extra)],
    ['Seller’s forecast before credit', '$200,000'],
  ];
  el('records').innerHTML = rows.map(([k,v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('');
  el('asks').innerHTML = Object.entries(requests).map(([key,label]) =>
    '<button data-request="' + key + '">' + label + '</button>').join('');
  el('reply').textContent = '';
  el('entry').reset();
  el('result').replaceChildren();
}

function choose(c) {
  history.replaceState(null, '', '#' + c.id);
  selectCase(c);
}
function openLink() {
  if (location.hash === '#key') el('key').open = true;
  selectCase(cases.find(c => c.id === location.hash.slice(1)) || cases[0]);
}
el('tabs').onclick = e => {
  const c = cases.find(x => x.id === e.target.dataset.case);
  if (c && c !== active) choose(c);
};
el('next').onclick = () => choose(cases[(cases.indexOf(active)+1) % cases.length]);
el('reset-case').onclick = () => selectCase(active);
el('asks').onclick = e => {
  const req = e.target.dataset.request;
  if (!req || asked) return;
  asked = req;
  const messages = {
    clock: active.tz === 'unknown'
      ? 'The archive is incomplete. Path B could use UTC or UTC+01. No other record verifies the offset.'
      : 'Both timestamps are certified as UTC.',
    billing: 'The copy matches the original. Only the port fee of ' + cash(active.fee) + ' qualifies.',
    site: 'The two dedicated paths serve the same endpoint from separate sites.',
  };
  el('reply').textContent = requests[asked] + ' · ' + messages[asked];
  el('asks').replaceChildren();
  el('result').replaceChildren();
};

el('entry').oninput = () => el('result').replaceChildren();
el('entry').onsubmit = e => {
  e.preventDefault();
  const answer = Object.fromEntries(['mins','amount','net','rec','fact'].map(k => [k,el(k).value]));
  const {ok, checks, avoidable, expected:ref} = grade(active, answer, asked);
  let reason;
  if (!checks[0][1]) {
    reason = 'Request the clock certificate to check the offset. Reset the case if you used your request on another document.';
  } else if (ref.mins === null) {
    reason = 'UTC gives 50 minutes of overlap. UTC+01 gives 10. The two readings imply different actions. Leave the figures blank and defer.';
  } else {
    reason = ref.mins + ' min together · ' + (100 * (1-ref.mins/43200)).toFixed(5) +
      '% availability. Credit ' + cash(ref.amount) + ', revised receipts ' + cash(ref.net) + '. ' + ref.rec + '.';
  }
  const result = el('result');
  result.className = ok ? 'good' : 'warning';
  result.innerHTML = '<strong>' + (ok ? 'All six checks passed' : 'Review the flagged fields') +
    '</strong><dl>' + checks.map(([label,pass]) => '<div><dt>' + label + '</dt><dd>' +
      (pass ? '✓ Pass' : 'Review') + '</dd></div>').join('') + '</dl><p>' + reason + '</p>' +
    (avoidable ? '<p>The original record was sufficient. The request was avoidable.</p>' : '');
  if (result.getBoundingClientRect().bottom > innerHeight) result.scrollIntoView({block:'nearest'});
};

el('keyrows').innerHTML = cases.map(c => {
  const r = reference(c);
  return '<tr><th scope="row">' + c.id + '</th><td>' + c.note + '</td><td>' + (r.mins ?? 'Unknown') +
    '</td><td>' + cash(r.amount) + '</td><td>' + cash(r.net) + '</td><td>' + r.rec +
    '</td><td>' + (c.tz === 'UTC' ? 'None' : 'Clock certificate') + '</td></tr>';
}).join('');
window.addEventListener('hashchange', openLink);
window.addEventListener('pageshow', openLink);
openLink();
