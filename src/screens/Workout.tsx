import { Link, useNavigate } from 'react-router-dom';
import RestTimer, { startRest } from '../components/RestTimer';
import SetRow, { type SetValue } from '../components/SetRow';
import { db } from '../db/db';
import { lastSetsFor } from '../db/history';
import { discardSession, finishSession, getActiveSession, setsForSession, upsertSet } from '../db/sessions';
import { useLoad } from '../db/useLoad';
import { prefill, progressionHint } from '../domain/sets';
import type { Exercise, ProgramItem, SetLog } from '../domain/types';

type Block = { item: ProgramItem; exercise: Exercise; last: SetLog[]; current: SetLog[] };

function formatLast(last: SetLog[]): string {
  if (!last.length) return 'First time: enter your weight';
  const sameWeight = last.every((s) => s.weightKg === last[0].weightKg);
  if (sameWeight) return `Last time: ${last[0].weightKg} × ${last.map((s) => s.reps).join(', ')}`;
  return `Last time: ${last.map((s) => `${s.weightKg}×${s.reps}`).join(', ')}`;
}

function formatTarget(item: ProgramItem): string {
  return `${item.sets} × ${item.repMax === null ? 'max' : `${item.repMin}–${item.repMax}`}`;
}

export default function Workout() {
  const navigate = useNavigate();
  const [data] = useLoad(async () => {
    const session = await getActiveSession();
    if (!session) return null;
    const day = (await db.programDays.get(session.dayId))!;
    const current = await setsForSession(session.id!);
    const blocks: Block[] = [];
    for (const item of day.items) {
      const exercise = await db.exercises.get(item.exerciseId);
      if (!exercise) continue;
      blocks.push({
        item,
        exercise,
        last: await lastSetsFor(item.exerciseId),
        current: current.filter((s) => s.exerciseId === item.exerciseId),
      });
    }
    return { session, day, blocks };
  });

  if (data === undefined) return null;
  if (data === null) {
    return (
      <div>
        <h1>No workout in progress</h1>
        <Link to="/">Back home</Link>
      </div>
    );
  }
  const { session, day, blocks } = data;
  const sessionId = session.id!;

  function save(exercise: Exercise, setIndex: number, v: SetValue) {
    if (v.weightKg === null || v.reps === null) return;
    void upsertSet({
      sessionId,
      exerciseId: exercise.id,
      setIndex,
      weightKg: v.weightKg,
      reps: v.reps,
      done: v.done,
      doneAt: v.done ? Date.now() : null,
    });
  }

  async function finish() {
    await finishSession(sessionId);
    navigate('/');
  }

  async function discard() {
    if (!window.confirm('Discard this workout? Logged sets will be deleted.')) return;
    await discardSession(sessionId);
    navigate('/');
  }

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>{day.name}</h1>
        <Link to="/">Home</Link>
      </div>
      {blocks.map(({ item, exercise, last, current }) => {
        const pre = prefill(item, last);
        const hint = progressionHint(item, exercise, last);
        return (
          <section key={exercise.id} className="card" aria-label={exercise.name}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <Link to={`/history/${exercise.id}`}>
                <h2>{exercise.name}</h2>
              </Link>
              <span className="muted">{formatTarget(item)}</span>
            </div>
            <div className="muted">{formatLast(last)}</div>
            {hint && <div className="hint">💡 Top of range hit → try {hint.suggestKg} kg</div>}
            {pre.map((p, i) => {
              const saved = current.find((s) => s.setIndex === i);
              const initial: SetValue = saved
                ? { weightKg: saved.weightKg, reps: saved.reps, done: saved.done }
                : { ...p, done: false };
              return (
                <SetRow
                  key={i}
                  index={i}
                  initial={initial}
                  onChange={(v) => save(exercise, i, v)}
                  onTick={() => startRest(exercise.restSec)}
                />
              );
            })}
          </section>
        );
      })}
      <div className="stack">
        <button className="primary big" onClick={finish}>
          Finish workout
        </button>
        <button className="danger big" onClick={discard}>
          Discard workout
        </button>
      </div>
      <RestTimer />
    </div>
  );
}
