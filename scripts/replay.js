import { replay } from '../docs/src/replay.js';

console.log('Synthetic replay. Each script submits the same eight responses at all three stages.');
const table = {};
for (const stage of ['faulty', 'local', 'shared']) {
  const { rows, scores } = replay(stage);
  table[stage] = {
    'Corrected cases': rows.filter(r => r.corrected).map(r => r.id).join(', ') || 'None',
    'Script 1': scores[0] + '/' + rows.length,
    'Script 2': scores[1] + '/' + rows.length,
  };
}
console.table(table);
