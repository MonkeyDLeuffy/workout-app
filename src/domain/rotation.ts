import type { DayId, ProgramDay } from './types';

export function nextDayId(days: ProgramDay[], lastFinishedDayId: DayId | null): DayId {
  const ordered = [...days].sort((a, b) => a.order - b.order);
  const idx = ordered.findIndex((d) => d.id === lastFinishedDayId);
  return ordered[(idx + 1) % ordered.length].id;
}
