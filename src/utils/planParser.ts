import type { CustomRoutine, RoutineDayTemplate, WorkoutEntry } from '../types/workout';
import { createId, MAX_EXERCISES_PER_ENTRY, MAX_TEXT_LENGTH, MAX_TITLE_LENGTH, sanitizeText } from './calendar';

export const MAX_UPLOAD_BYTES = 256 * 1024; // 256 KB
const ALLOWED_EXTENSIONS = ['.json', '.csv', '.txt', '.md'] as const;

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
const DAY_LOOKUP: Record<string, number> = {
  mon: 0,
  monday: 0,
  tue: 1,
  tues: 1,
  tuesday: 1,
  wed: 2,
  wednesday: 2,
  thu: 3,
  thur: 3,
  thurs: 3,
  thursday: 3,
  fri: 4,
  friday: 4,
  sat: 5,
  saturday: 5,
  sun: 6,
  sunday: 6,
};

export interface ParsedPlanResult {
  name: string;
  sourceFile: string;
  days: RoutineDayTemplate[];
  datedEntries: Array<{
    date: string;
    title: string;
    exercises: Array<{ name: string; setsReps: string }>;
    notes: string;
    isRestDay: boolean;
  }>;
  warnings: string[];
}

export function validatePlanFileMeta(fileName: string, byteSize: number): string | null {
  const lower = fileName.trim().toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) {
    return 'Unsupported file type. Upload a .json, .csv, .txt, or .md workout plan.';
  }
  if (byteSize <= 0) {
    return 'The uploaded file is empty.';
  }
  if (byteSize > MAX_UPLOAD_BYTES) {
    return 'File is too large. Please keep workout plan files under 256 KB.';
  }
  return null;
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._\- ]/g, '').trim().slice(0, 120) || 'uploaded-plan';
}

function normalizeExercises(raw: unknown): Array<{ name: string; setsReps: string }> {
  if (!Array.isArray(raw)) return [];
  const result: Array<{ name: string; setsReps: string }> = [];
  for (const item of raw.slice(0, MAX_EXERCISES_PER_ENTRY)) {
    if (typeof item === 'string') {
      const parsed = parseExerciseLine(item);
      if (parsed) result.push(parsed);
    } else if (item && typeof item === 'object') {
      const obj = item as Record<string, unknown>;
      const name = sanitizeText(obj.name ?? obj.exercise ?? obj.title, MAX_TITLE_LENGTH);
      if (name) {
        result.push({
          name,
          setsReps: sanitizeText(obj.setsReps ?? obj.sets_reps ?? obj.reps ?? obj.sets, 64),
        });
      }
    }
  }
  return result;
}

function parseExerciseLine(line: string): { name: string; setsReps: string } | null {
  const cleaned = line.replace(/^[-*•\d.)\s]+/, '').trim();
  if (!cleaned) return null;

  // Match patterns like "Push-ups 3x12", "Push-ups: 3×12", "Plank - 2×30 sec"
  const colonSplit = cleaned.split(/[:–—]\s*/);
  if (colonSplit.length === 2 && /\d/.test(colonSplit[1])) {
    return {
      name: sanitizeText(colonSplit[0], MAX_TITLE_LENGTH),
      setsReps: sanitizeText(colonSplit[1], 64),
    };
  }

  const setsMatch = /^(.*?)[\s-]+(\d+\s*[x×]\s*[\w\s\-–/]+)$/i.exec(cleaned);
  if (setsMatch && setsMatch[1].trim().length > 0) {
    return {
      name: sanitizeText(setsMatch[1], MAX_TITLE_LENGTH),
      setsReps: sanitizeText(setsMatch[2].replace(/x/i, '×'), 64),
    };
  }

  return {
    name: sanitizeText(cleaned, MAX_TITLE_LENGTH),
    setsReps: '',
  };
}

function resolveDayIndex(label: string): number | null {
  const clean = label.toLowerCase().replace(/[^a-z]/g, '');
  if (clean in DAY_LOOKUP) return DAY_LOOKUP[clean];
  for (const [key, idx] of Object.entries(DAY_LOOKUP)) {
    if (clean.startsWith(key)) return idx;
  }
  return null;
}

function isValidDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function parseJsonPlan(text: string, safeName: string): ParsedPlanResult {
  const parsed = JSON.parse(text) as unknown;
  const warnings: string[] = [];
  const days: RoutineDayTemplate[] = [];
  const datedEntries: ParsedPlanResult['datedEntries'] = [];

  let planName = safeName.replace(/\.[^.]+$/, '');
  let sourceList: unknown[] = [];

  if (Array.isArray(parsed)) {
    sourceList = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (typeof obj.name === 'string' && obj.name.trim()) {
      planName = sanitizeText(obj.name, MAX_TITLE_LENGTH);
    }
    if (Array.isArray(obj.days)) {
      sourceList = obj.days;
    } else if (Array.isArray(obj.workouts)) {
      sourceList = obj.workouts;
    } else if (Array.isArray(obj.entries)) {
      sourceList = obj.entries;
    }
  }

  for (const item of sourceList) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const rawDate = typeof obj.date === 'string' ? obj.date.trim() : '';
    const rawDay = String(obj.dayName ?? obj.day ?? '');
    const title = sanitizeText(obj.title ?? obj.workout ?? obj.focus, MAX_TITLE_LENGTH) || 'Workout';
    const isRestDay = Boolean(obj.isRestDay ?? /\brest\b/i.test(title));
    const exercises = normalizeExercises(obj.exercises);
    const notes = sanitizeText(obj.notes ?? obj.note ?? '', MAX_TEXT_LENGTH);

    if (isValidDateKey(rawDate)) {
      datedEntries.push({ date: rawDate, title, exercises, notes, isRestDay });
      continue;
    }

    const idx =
      typeof obj.weekdayIndex === 'number' && obj.weekdayIndex >= 0 && obj.weekdayIndex <= 6
        ? Math.floor(obj.weekdayIndex)
        : resolveDayIndex(rawDay);

    if (idx !== null && !days.some((d) => d.weekdayIndex === idx)) {
      days.push({
        weekdayIndex: idx,
        dayName: DAY_NAMES[idx],
        title,
        isRestDay,
        exercises,
        notes,
      });
    } else if (days.length < 7 && idx === null) {
      const nextIdx = [0, 1, 2, 3, 4, 5, 6].find((n) => !days.some((d) => d.weekdayIndex === n));
      if (nextIdx !== undefined) {
        days.push({
          weekdayIndex: nextIdx,
          dayName: DAY_NAMES[nextIdx],
          title,
          isRestDay,
          exercises,
          notes,
        });
      }
    }
  }

  if (days.length === 0 && datedEntries.length === 0) {
    warnings.push('No valid workout days or entries were found in this JSON file.');
  }

  days.sort((a, b) => a.weekdayIndex - b.weekdayIndex);
  return { name: planName, sourceFile: safeName, days, datedEntries, warnings };
}

function splitCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

function parseCsvPlan(text: string, safeName: string): ParsedPlanResult {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) {
    return {
      name: safeName.replace(/\.[^.]+$/, ''),
      sourceFile: safeName,
      days: [],
      datedEntries: [],
      warnings: ['No rows found in CSV file.'],
    };
  }

  const header = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
  const hasHeader = header.some((h) =>
    ['day', 'date', 'title', 'workout', 'exercise', 'sets', 'notes'].some((k) => h.includes(k)),
  );
  const startIdx = hasHeader ? 1 : 0;

  const col = (nameList: string[], fallback: number): number => {
    if (!hasHeader) return fallback;
    const found = header.findIndex((h) => nameList.some((n) => h.includes(n)));
    return found >= 0 ? found : fallback;
  };

  const dayCol = col(['day', 'date'], 0);
  const titleCol = col(['title', 'workout', 'focus'], 1);
  const exCol = col(['exercise'], 2);
  const setsCol = col(['set', 'rep'], 3);
  const notesCol = col(['note'], 4);

  const dayBuckets = new Map<number, RoutineDayTemplate>();
  const dateBuckets = new Map<
    string,
    { date: string; title: string; exercises: Array<{ name: string; setsReps: string }>; notes: string; isRestDay: boolean }
  >();

  for (let i = startIdx; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    const dayOrDate = cells[dayCol] || '';
    const title = sanitizeText(cells[titleCol] || 'Workout', MAX_TITLE_LENGTH);
    const exerciseName = sanitizeText(cells[exCol] || '', MAX_TITLE_LENGTH);
    const setsReps = sanitizeText(cells[setsCol] || '', 64);
    const notes = sanitizeText(cells[notesCol] || '', MAX_TEXT_LENGTH);
    const isRest = /\brest\b/i.test(title);

    if (isValidDateKey(dayOrDate)) {
      const bucket = dateBuckets.get(dayOrDate) ?? {
        date: dayOrDate,
        title,
        exercises: [],
        notes,
        isRestDay: isRest,
      };
      if (exerciseName && bucket.exercises.length < MAX_EXERCISES_PER_ENTRY) {
        bucket.exercises.push({ name: exerciseName, setsReps });
      }
      if (notes && !bucket.notes) bucket.notes = notes;
      dateBuckets.set(dayOrDate, bucket);
      continue;
    }

    const idx = resolveDayIndex(dayOrDate);
    if (idx === null) continue;
    const bucket = dayBuckets.get(idx) ?? {
      weekdayIndex: idx,
      dayName: DAY_NAMES[idx],
      title,
      isRestDay: isRest,
      exercises: [],
      notes,
    };
    if (exerciseName && bucket.exercises.length < MAX_EXERCISES_PER_ENTRY) {
      bucket.exercises.push({ name: exerciseName, setsReps });
    }
    if (notes && !bucket.notes) bucket.notes = notes;
    dayBuckets.set(idx, bucket);
  }

  const days = Array.from(dayBuckets.values()).sort((a, b) => a.weekdayIndex - b.weekdayIndex);
  const datedEntries = Array.from(dateBuckets.values());
  const warnings =
    days.length === 0 && datedEntries.length === 0
      ? ['Could not recognize day names (Monday–Sunday) or YYYY-MM-DD dates in CSV.']
      : [];

  return {
    name: safeName.replace(/\.[^.]+$/, ''),
    sourceFile: safeName,
    days,
    datedEntries,
    warnings,
  };
}

function parseTextPlan(text: string, safeName: string): ParsedPlanResult {
  const lines = text.split(/\r?\n/);
  const dayBuckets = new Map<number, RoutineDayTemplate>();
  let currentDayIdx: number | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Detect heading like "Monday: Chest + Triceps" or "## Tuesday - Back + Biceps"
    const cleanHeading = line.replace(/^#+\s*/, '').replace(/\*\*/g, '');
    const headingMatch = /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|Mon|Tue|Tues|Wed|Thu|Thur|Thurs|Fri|Sat|Sun)\s*(?:[:–—-]\s*(.*))?$/i.exec(
      cleanHeading,
    );

    if (headingMatch) {
      const idx = resolveDayIndex(headingMatch[1]);
      if (idx !== null) {
        currentDayIdx = idx;
        const title = sanitizeText(headingMatch[2] || 'Workout', MAX_TITLE_LENGTH) || 'Workout';
        dayBuckets.set(idx, {
          weekdayIndex: idx,
          dayName: DAY_NAMES[idx],
          title,
          isRestDay: /\brest\b/i.test(title),
          exercises: [],
          notes: '',
        });
        continue;
      }
    }

    if (currentDayIdx !== null) {
      const bucket = dayBuckets.get(currentDayIdx);
      if (!bucket) continue;
      if (/^notes?\s*:/i.test(line)) {
        bucket.notes = sanitizeText(line.replace(/^notes?\s*:/i, ''), MAX_TEXT_LENGTH);
      } else if (bucket.exercises.length < MAX_EXERCISES_PER_ENTRY) {
        const parsed = parseExerciseLine(line);
        if (parsed) bucket.exercises.push(parsed);
      }
    }
  }

  const days = Array.from(dayBuckets.values()).sort((a, b) => a.weekdayIndex - b.weekdayIndex);
  const warnings =
    days.length === 0
      ? ['Start each day with its name, e.g. "Monday: Chest + Triceps", followed by exercises.']
      : [];

  return {
    name: safeName.replace(/\.[^.]+$/, ''),
    sourceFile: safeName,
    days,
    datedEntries: [],
    warnings,
  };
}

export function parseUploadedPlanFile(fileName: string, content: string): ParsedPlanResult {
  const safeName = sanitizeFileName(fileName);
  const lower = safeName.toLowerCase();

  if (lower.endsWith('.json')) {
    try {
      return parseJsonPlan(content, safeName);
    } catch {
      return {
        name: safeName.replace(/\.[^.]+$/, ''),
        sourceFile: safeName,
        days: [],
        datedEntries: [],
        warnings: ['Invalid JSON syntax. Please check the file formatting or download the sample template.'],
      };
    }
  }

  if (lower.endsWith('.csv')) {
    return parseCsvPlan(content, safeName);
  }

  return parseTextPlan(content, safeName);
}

export function parsedPlanToCustomRoutine(plan: ParsedPlanResult): CustomRoutine | null {
  if (plan.days.length === 0) return null;
  const nowIso = new Date().toISOString();
  return {
    id: createId('rt'),
    name: sanitizeText(plan.name, MAX_TITLE_LENGTH) || 'Custom Plan',
    sourceFile: plan.sourceFile,
    days: plan.days.slice(0, 7),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function buildSamplePlanJson(): string {
  return JSON.stringify(
    {
      name: 'BUILDPLAN Custom Plan',
      days: [
        {
          dayName: 'Monday',
          title: 'Push Strength',
          isRestDay: false,
          exercises: [
            { name: 'Push-ups', setsReps: '4×12' },
            { name: 'Incline push-ups', setsReps: '3×12' },
            { name: 'Plank', setsReps: '3×45 sec' },
          ],
          notes: 'Focus on controlled tempo.',
        },
        {
          dayName: 'Wednesday',
          title: 'Legs + Core',
          isRestDay: false,
          exercises: [
            { name: 'Squats', setsReps: '4×15' },
            { name: 'Reverse lunges', setsReps: '3×12 per leg' },
            { name: 'Glute bridges', setsReps: '3×15' },
          ],
          notes: 'Keep chest upright.',
        },
        {
          dayName: 'Friday',
          title: 'Pull + Arms',
          isRestDay: false,
          exercises: [
            { name: 'Backpack rows', setsReps: '4×12' },
            { name: 'Backpack curls', setsReps: '3×12' },
          ],
          notes: 'Rest 75 seconds between sets.',
        },
        {
          dayName: 'Sunday',
          title: 'Rest',
          isRestDay: true,
          exercises: [],
          notes: 'Active recovery and stretching.',
        },
      ],
    },
    null,
    2,
  );
}

export function exportEntriesAsJson(entries: WorkoutEntry[], planName = 'BuildMode Export'): string {
  return JSON.stringify(
    {
      name: planName,
      workouts: entries.map((e) => ({
        date: e.date,
        title: e.title,
        isRestDay: Boolean(e.isRestDay),
        exercises: e.exercises.map((ex) => ({ name: ex.name, setsReps: ex.setsReps })),
        notes: e.notes,
      })),
    },
    null,
    2,
  );
}
