import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// HTMLFormElement exposes controls by both id and name. A button called
// "reset" shadows form.reset(), carrying C's numbers into the next case.
for (const file of ['docs/cases.html', 'archive/ANET_Diligence_Pilot.html']) {
  test(file + ' keeps the form reset method accessible', () => {
    const html = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    const form = html.match(/<form\b[^>]*\bid="entry"[^>]*>([\s\S]*?)<\/form>/i)?.[1];
    assert.ok(form, 'The analyst response form must exist');
    assert.doesNotMatch(form, /\s(?:id|name)\s*=\s*(?:"reset"|'reset'|reset(?=[\s>]))/i);
    assert.match(form, /<button\b[^>]*type="button"[^>]*>Reset case<\/button>/);
  });
}
