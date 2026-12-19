export function restRemaining(startedAt: number, durationSec: number, now: number): number {
  return Math.max(0, Math.floor(durationSec - (now - startedAt) / 1000));
}
