import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSamplePlanJson,
  parseUploadedPlanFile,
  validatePlanFileMeta,
} from './planParser';

test('validatePlanFileMeta rejects disallowed extensions and oversized files', () => {
  assert.ok(validatePlanFileMeta('malware.exe', 100));
  assert.ok(validatePlanFileMeta('script.html', 100));
  assert.ok(validatePlanFileMeta('empty.json', 0));
  assert.ok(validatePlanFileMeta('huge.json', 300 * 1024));
  assert.equal(validatePlanFileMeta('plan.json', 1024), null);
  assert.equal(validatePlanFileMeta('coach.csv', 1024), null);
  assert.equal(validatePlanFileMeta('routine.txt', 512), null);
  assert.equal(validatePlanFileMeta('split.md', 512), null);
});

test('parseUploadedPlanFile parses BuildMode JSON template accurately', () => {
  const sample = buildSamplePlanJson();
  const parsed = parseUploadedPlanFile('my-plan.json', sample);
  assert.equal(parsed.warnings.length, 0);
  assert.equal(parsed.name, 'BUILDPLAN Custom Plan');
  assert.equal(parsed.days.length, 4);
  assert.equal(parsed.days[0].dayName, 'Monday');
  assert.equal(parsed.days[0].exercises.length, 3);
  assert.equal(parsed.days[3].isRestDay, true);
});

test('parseUploadedPlanFile parses CSV rows into day buckets', () => {
  const csv = [
    'Day,Title,Exercise,SetsReps,Notes',
    'Monday,Chest Day,Push-ups,3x12,Slow eccentric',
    'Monday,Chest Day,Dips,3x10,',
    'Tuesday,Rest,,,' ,
  ].join('\n');
  const parsed = parseUploadedPlanFile('coach.csv', csv);
  assert.equal(parsed.warnings.length, 0);
  assert.equal(parsed.days.length, 2);
  assert.equal(parsed.days[0].exercises.length, 2);
  assert.equal(parsed.days[1].isRestDay, true);
});

test('parseUploadedPlanFile parses plain text / markdown workout notes', () => {
  const txt = `
Monday: Upper Push
- Push-ups 3x12
- Incline push-ups 3x10
Notes: Focus on breathing.

Thursday: Rest
- Light walk 25 min
`;
  const parsed = parseUploadedPlanFile('split.txt', txt);
  assert.equal(parsed.warnings.length, 0);
  assert.equal(parsed.days.length, 2);
  assert.equal(parsed.days[0].title, 'Upper Push');
  assert.equal(parsed.days[0].exercises[0].setsReps, '3×12');
  assert.equal(parsed.days[0].notes, 'Focus on breathing.');
  assert.equal(parsed.days[1].isRestDay, true);
});

test('parseUploadedPlanFile handles malformed JSON gracefully', () => {
  const parsed = parseUploadedPlanFile('broken.json', '{not valid json');
  assert.equal(parsed.days.length, 0);
  assert.ok(parsed.warnings.length > 0);
});
