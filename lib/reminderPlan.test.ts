import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planReminders } from './reminderPlan.ts';

test('2-3 reminders per day when on, none when opted out', () => {
  const on = planReminders(true);
  assert.ok(on.length >= 2 && on.length <= 3);
  assert.equal(new Set(on.map((s) => `${s.hour}:${s.minute}`)).size, on.length);
  assert.equal(planReminders(false).length, 0);
});
