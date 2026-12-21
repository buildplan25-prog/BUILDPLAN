import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_EXERCISES,
  EXERCISE_CATALOG,
  filterExercises,
  getSuggestedSetsReps,
} from './exerciseOptions.ts';

test('exercise catalog has 10 clean categories and 120+ unique exercises', () => {
  assert.equal(EXERCISE_CATALOG.length, 10);
  assert.ok(ALL_EXERCISES.length >= 120, `Expected >= 120 exercises, got ${ALL_EXERCISES.length}`);

  const seenNames = new Set<string>();
  for (const ex of ALL_EXERCISES) {
    const key = ex.name.toLowerCase();
    assert.ok(!seenNames.has(key), `Duplicate exercise found: ${ex.name}`);
    seenNames.add(key);
    assert.ok(ex.defaults.beginner.length > 0);
    assert.ok(ex.defaults.pro.length > 0);
  }
});

test('filterExercises filters accurately by category, equipment, and search query', () => {
  const chestOnly = filterExercises({ categoryId: 'chest' });
  assert.ok(chestOnly.length > 10);
  assert.ok(chestOnly.every((e) => e.categoryId === 'chest'));

  const dumbbellBack = filterExercises({ categoryId: 'back', equipment: 'Dumbbell' });
  assert.ok(dumbbellBack.length >= 3);
  assert.ok(dumbbellBack.every((e) => e.categoryId === 'back' && e.equipment === 'Dumbbell'));

  const searchSquat = filterExercises({ query: 'bulgarian' });
  assert.equal(searchSquat.length, 1);
  assert.equal(searchSquat[0].name, 'Bulgarian split squats');

  const noMatch = filterExercises({ query: 'nonexistent-xyz-exercise' });
  assert.equal(noMatch.length, 0);
});

test('getSuggestedSetsReps returns level-appropriate defaults for known and custom exercises', () => {
  assert.equal(getSuggestedSetsReps('Push-ups', 'beginner'), '2×8');
  assert.equal(getSuggestedSetsReps('Push-ups', 'pro'), '5×20');
  assert.equal(getSuggestedSetsReps('Custom exotic lift', 'intermediate'), '3×12');
});
