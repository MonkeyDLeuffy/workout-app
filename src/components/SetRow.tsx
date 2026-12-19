import { useState } from 'react';
import { parseWeight } from '../domain/sets';

export type SetValue = { weightKg: number | null; reps: number | null; done: boolean };

type Props = {
  index: number;
  initial: SetValue;
  onChange: (v: SetValue) => void;
  onTick?: () => void;
};

const fmt = (n: number | null) => (n === null ? '' : String(n));

export default function SetRow({ index, initial, onChange, onTick }: Props) {
  const [weight, setWeight] = useState(fmt(initial.weightKg));
  const [reps, setReps] = useState(fmt(initial.reps));
  const [done, setDone] = useState(initial.done);

  const parsedWeight = parseWeight(weight);
  const parsedReps = /^\d+$/.test(reps.trim()) ? Number(reps) : null;
  const valid = parsedWeight !== null && parsedReps !== null;

  function emit(next: Partial<{ weight: string; reps: string; done: boolean }>) {
    const w = parseWeight(next.weight ?? weight);
    const rStr = (next.reps ?? reps).trim();
    const r = /^\d+$/.test(rStr) ? Number(rStr) : null;
    onChange({ weightKg: w, reps: r, done: next.done ?? done });
  }

  return (
    <div className="setrow">
      <span className="muted">Set {index + 1}</span>
      <input
        aria-label={`Weight set ${index + 1}`}
        inputMode="decimal"
        placeholder="kg"
        value={weight}
        onChange={(e) => {
          setWeight(e.target.value);
          emit({ weight: e.target.value });
        }}
      />
      <input
        aria-label={`Reps set ${index + 1}`}
        inputMode="numeric"
        placeholder="reps"
        value={reps}
        onChange={(e) => {
          setReps(e.target.value);
          emit({ reps: e.target.value });
        }}
      />
      <button
        aria-label={`Tick set ${index + 1}`}
        className={`tick${done ? ' done' : ''}`}
        disabled={!valid && !done}
        onClick={() => {
          setDone(!done);
          emit({ done: !done });
          if (!done) onTick?.();
        }}
      >
        ✓
      </button>
    </div>
  );
}
