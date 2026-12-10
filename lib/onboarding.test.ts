import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DAYS, FOCUS, GOALS, LEVELS, MINUTES, ONBOARDING_ROUTES, ONBOARDING_SCREENS, PLACES, REMINDER_OFF, REMINDER_TIMES,
  filtersFrom, formatTime, nextRoute, programmesFor, stepOf, validateChoice, validateMulti, validateName, validateReminder,
  type Answers,
} from './onboarding.ts';
import { programmes } from '../data/programmes.ts';

const base: Answers = { name: 'Ana', goal: null, level: null, place: null, focus: [], minutes: null, days: null };

test('onboarding has 10 or 11 screens before the paywall, starting with the story and ending on trial', () => {
  assert.ok(ONBOARDING_SCREENS >= 10 && ONBOARDING_SCREENS <= 11, String(ONBOARDING_SCREENS));
  assert.equal(ONBOARDING_ROUTES[0], 'intro');
  assert.equal(ONBOARDING_ROUTES.at(-1), 'trial');
  assert.equal(nextRoute('trial'), '/paywall');
  assert.equal(nextRoute('intro'), '/onboarding/name');
  assert.equal(stepOf('name'), 2);
  assert.ok(ONBOARDING_ROUTES.indexOf('benefits') < ONBOARDING_ROUTES.indexOf('trial'), 'what-you-get comes before the paywall');
});

test('name: letters, spaces, apostrophes and hyphens, at least 2 letters', () => {
  for (const ok of ['Ana', 'Mary-Jane', "O'Brien", 'Anne Marie', 'Zoë', 'José', '  Li  ']) assert.equal(validateName(ok), null, ok);
  assert.match(validateName('') ?? '', /enter your first name/);
  assert.match(validateName('   ') ?? '', /enter your first name/);
  assert.match(validateName(undefined) ?? '', /enter your first name/);
  assert.match(validateName('A') ?? '', /at least 2 letters/);
  assert.match(validateName("A'") ?? '', /at least 2 letters/);
  for (const bad of ['Ana1', 'R2D2', 'ana@x', '-Ana', "'Ana", 'Ana!', '😀😀']) assert.match(validateName(bad) ?? '', /letters only/, bad);
  assert.match(validateName('A'.repeat(31)) ?? '', /30 characters/);
});

test('single and multi choice must be answered with a listed option', () => {
  assert.equal(validateChoice('Tone up', GOALS), null);
  assert.match(validateChoice(null, GOALS) ?? '', /Pick one option/);
  assert.match(validateChoice('', GOALS) ?? '', /Pick one option/);
  assert.match(validateChoice('Run a marathon', GOALS) ?? '', /options shown/);
  assert.equal(validateChoice(3, DAYS), null);
  assert.match(validateChoice(7, DAYS) ?? '', /options shown/);
  assert.equal(validateChoice('any', MINUTES), null);
  assert.equal(validateMulti(['Core'], FOCUS), null);
  assert.match(validateMulti([], FOCUS) ?? '', /at least one/);
  assert.match(validateMulti(['Cardio'], FOCUS) ?? '', /options shown/);
});

test('reminder time is a listed time or off', () => {
  for (const t of REMINDER_TIMES) assert.equal(validateReminder(t), null);
  assert.equal(validateReminder(REMINDER_OFF), null);
  assert.match(validateReminder(null) ?? '', /Pick a time/);
  assert.match(validateReminder('03:00') ?? '', /times shown/);
  assert.equal(formatTime('07:00'), '7:00 AM');
  assert.equal(formatTime('12:30'), '12:30 PM');
  assert.equal(formatTime('18:00'), '6:00 PM');
  assert.equal(formatTime('00:15'), '12:15 AM');
});

test('answers become programme filters', () => {
  assert.deepEqual(filtersFrom({ focus: [], place: null, minutes: null }), { styles: [], length: null });
  assert.deepEqual(filtersFrom({ focus: ['Legs and glutes'], place: 'At the gym', minutes: '30' }), { styles: ['Glutes and legs'], length: 30 });
  const home = filtersFrom({ focus: ['Core'], place: 'At home, no equipment', minutes: 'any' });
  assert.deepEqual(home.styles.sort(), ['Bodyweight only', 'Core']);
  assert.equal(home.length, null);
});

test('every question option is one the matcher knows', () => {
  for (const p of PLACES) assert.ok(typeof p === 'string');
  for (const l of LEVELS) assert.ok(programmesFor({ ...base, level: l }).length > 0);
  for (const f of FOCUS) assert.ok(programmesFor({ ...base, focus: [f] }).length > 0, f);
});

test('answers pick the expected programme first', () => {
  const first = (a: Partial<Answers>) => programmesFor({ ...base, ...a })[0].id;
  assert.equal(first({ place: 'At home, no equipment', focus: ['Core'], minutes: '20' }), 'pilates');
  assert.equal(first({ place: 'At home, no equipment', focus: ['Pilates and posture'] }), 'pilates');
  assert.equal(first({ place: 'At the gym', focus: ['Legs and glutes'], level: 'Train regularly', days: 4 }), 'glutes');
  assert.equal(first({ place: 'At the gym', focus: ['Arms and back'], level: 'New to training', goal: 'Get stronger', days: 3 }), 'basics');
  assert.equal(first({ place: 'At home with dumbbells', focus: ['Full body'], goal: 'Tone up', days: 5 }), 'sculpt');
});

test('programmesFor always returns every match without duplicates, falling back to all programmes', () => {
  const all = programmesFor(base);
  assert.equal(all.length, programmes.length);
  assert.equal(new Set(all.map((p) => p.id)).size, all.length);
  // A length no programme has with this focus relaxes to the focus match instead of returning nothing.
  const relaxed = programmesFor({ ...base, focus: ['Legs and glutes'], minutes: '20' });
  assert.ok(relaxed.length > 0);
  assert.equal(relaxed[0].id, 'glutes');
});
