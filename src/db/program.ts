import type { DayId, Equipment, Exercise, ProgramItem } from '../domain/types';
import { db } from './db';

async function editDay(dayId: DayId, edit: (items: ProgramItem[]) => ProgramItem[]): Promise<void> {
  await db.transaction('rw', db.programDays, async () => {
    const day = await db.programDays.get(dayId);
    if (!day) throw new Error(`Unknown day ${dayId}`);
    await db.programDays.put({ ...day, items: edit([...day.items]) });
  });
}

function slug(name: string): string {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'exercise';
}

export async function createExercise(input: { name: string; kind: Exercise['kind']; equipment: Equipment }): Promise<string> {
  const base = slug(input.name);
  let id = base;
  for (let n = 2; await db.exercises.get(id); n++) id = `${base}-${n}`;
  await db.exercises.add({ id, ...input, name: input.name.trim(), restSec: input.kind === 'compound' ? 120 : 90 });
  return id;
}

export const replaceExercise = (dayId: DayId, index: number, exerciseId: string) =>
  editDay(dayId, (items) => items.map((it, i) => (i === index ? { ...it, exerciseId } : it)));

export const removeItem = (dayId: DayId, index: number) => editDay(dayId, (items) => items.filter((_, i) => i !== index));

export const moveItem = (dayId: DayId, index: number, dir: -1 | 1) =>
  editDay(dayId, (items) => {
    const j = index + dir;
    if (j < 0 || j >= items.length) return items;
    [items[index], items[j]] = [items[j], items[index]];
    return items;
  });

export const updateItem = (dayId: DayId, index: number, patch: Partial<Omit<ProgramItem, 'exerciseId'>>) =>
  editDay(dayId, (items) => items.map((it, i) => (i === index ? { ...it, ...patch } : it)));

export const addItem = (dayId: DayId, exerciseId: string) =>
  editDay(dayId, (items) => [...items, { exerciseId, sets: 3, repMin: 8, repMax: 12 }]);
