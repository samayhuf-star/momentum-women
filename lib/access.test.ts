import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FREE_PROGRAMME_IDS, isLocked, programmeRequiresPro, sessionRequiresPro } from './access.ts';
import { programmes, welcomeSession } from '../data/programmes.ts';

test('limited free mode: welcome workouts and the free programme stay open, the rest is Pro', () => {
  for (const p of programmes) {
    assert.equal(sessionRequiresPro(welcomeSession(p).key), false, `${p.id} welcome is free`);
    const free = FREE_PROGRAMME_IDS.includes(p.id);
    assert.equal(programmeRequiresPro(p.id), !free, p.id);
    for (const w of p.weeks) for (const d of w) if (!d.rest) assert.equal(sessionRequiresPro(d.session.key), !free, d.session.key);
  }
  assert.ok(programmes.some((p) => programmeRequiresPro(p.id)), 'at least one programme is Pro');
  assert.ok(programmes.some((p) => !programmeRequiresPro(p.id)), 'at least one programme is free');
});

test('Pro sessions are locked only for people who cannot train', () => {
  assert.equal(isLocked('sculpt-1-1', false), true);
  assert.equal(isLocked('sculpt-1-1', true), false);
  assert.equal(isLocked('sculpt-welcome', false), false);
  assert.equal(isLocked('basics-2-3', false), false);
  assert.equal(isLocked(null, false), false);
});
