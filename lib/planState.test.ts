import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EMPTY_PLAN, legacyAnswers, normalizePlanState } from './planState.ts';

test('missing or broken saves load as the empty plan', () => {
  assert.deepEqual(normalizePlanState(null), EMPTY_PLAN);
  assert.deepEqual(normalizePlanState(''), EMPTY_PLAN);
  assert.deepEqual(normalizePlanState('{not json'), EMPTY_PLAN);
  assert.deepEqual(normalizePlanState('[1,2]'), EMPTY_PLAN);
  assert.deepEqual(normalizePlanState('null'), EMPTY_PLAN);
});

test('a save from the first redesign build (no answers) keeps its plan and gains empty answers', () => {
  const old = JSON.stringify({ programmeId: 'sculpt', startKey: '2026-12-07', styles: ['Core'], length: 20, reminders: true, onboarded: true });
  const s = normalizePlanState(old);
  assert.equal(s.programmeId, 'sculpt');
  assert.equal(s.startKey, '2026-12-07');
  assert.deepEqual(s.styles, ['Core']);
  assert.equal(s.length, 20);
  assert.equal(s.reminders, true);
  assert.equal(s.onboarded, true);
  assert.equal(s.name, '');
  assert.deepEqual(s.focus, []);
  assert.equal(s.days, null);
  assert.equal(s.reminderTime, null);
  assert.equal(s.remindersAsked, false);
});

test('wrongly typed fields fall back instead of crashing', () => {
  const s = normalizePlanState(JSON.stringify({ programmeId: 3, styles: 'Core', length: '20', focus: ['Core', 4], days: 'x', name: 7, onboarded: 'yes' }));
  assert.equal(s.programmeId, null);
  assert.deepEqual(s.styles, []);
  assert.equal(s.length, null);
  assert.deepEqual(s.focus, ['Core']);
  assert.equal(s.days, null);
  assert.equal(s.name, '');
  assert.equal(s.onboarded, false);
});

test('a full save round-trips', () => {
  const full = { ...EMPTY_PLAN, programmeId: 'pilates', name: 'Ana', goal: 'Tone up', level: 'Some experience', place: 'At the gym', focus: ['Core'], minutes: '20', days: 4, reminderTime: '18:00', reminders: true, remindersAsked: true, onboarded: true };
  assert.deepEqual(normalizePlanState(JSON.stringify(full)), full);
});

test('answers from the earlier single-screen onboarding prefill name, goal, level and focus', () => {
  const raw = JSON.stringify({ name: [' Ana '], goal: ['Tone up'], level: ['Some experience'], focus: ['Core', 'Legs and glutes'], minutes: ['10 minutes'] });
  assert.deepEqual(legacyAnswers(raw), { name: 'Ana', goal: 'Tone up', level: 'Some experience', focus: ['Core', 'Legs and glutes'] });
  assert.deepEqual(legacyAnswers(JSON.stringify({ name: [] })), {});
  assert.deepEqual(legacyAnswers('oops'), {});
  assert.deepEqual(legacyAnswers(null), {});
});
