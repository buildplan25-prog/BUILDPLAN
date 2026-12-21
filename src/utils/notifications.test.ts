import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidTimeHHMM, shouldFireReminder } from './notifications';

test('isValidTimeHHMM validates 24-hour clock strings', () => {
  assert.equal(isValidTimeHHMM('00:00'), true);
  assert.equal(isValidTimeHHMM('18:30'), true);
  assert.equal(isValidTimeHHMM('23:59'), true);
  assert.equal(isValidTimeHHMM('24:00'), false);
  assert.equal(isValidTimeHHMM('9:00'), false);
  assert.equal(isValidTimeHHMM('invalid'), false);
});

test('shouldFireReminder triggers once per day at matching time when enabled', () => {
  assert.equal(
    shouldFireReminder({
      enabled: true,
      reminderEnabled: true,
      reminderTime: '18:00',
      currentTimeHHMM: '18:00',
      todayKey: '2026-12-21',
    }),
    true,
  );

  // Already fired today -> no duplicate
  assert.equal(
    shouldFireReminder({
      enabled: true,
      reminderEnabled: true,
      reminderTime: '18:00',
      currentTimeHHMM: '18:00',
      todayKey: '2026-12-21',
      lastFiredDate: '2026-12-21',
    }),
    false,
  );

  // Wrong time
  assert.equal(
    shouldFireReminder({
      enabled: true,
      reminderEnabled: true,
      reminderTime: '18:00',
      currentTimeHHMM: '18:01',
      todayKey: '2026-12-21',
    }),
    false,
  );

  // Disabled globally
  assert.equal(
    shouldFireReminder({
      enabled: false,
      reminderEnabled: true,
      reminderTime: '18:00',
      currentTimeHHMM: '18:00',
      todayKey: '2026-12-21',
    }),
    false,
  );
});
