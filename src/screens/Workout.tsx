import { Link, useNavigate } from 'react-router-dom';
import { useRef } from 'react';
import RestTimer, { startRest, stopRest } from '../components/RestTimer';
import SetRow, { type SetValue } from '../components/SetRow';
import { db } from '../db/db';
import { lastSetsFor } from '../db/history';
import { discardSession, finishSession, getActiveSession, setDoneFlag, setsForSession, upsertSet } from '../db/sessions';
import { useLoad } from '../db/useLoad';
import { formatSets } from '../domain/format';
import { prefill, progressionHint } from '../domain/sets';
import type { Exercise, ProgramItem, SetLog } from '../domain/types';

type Block = { item: ProgramItem; exercise: Exercise; last: SetLog[]; current: SetLog[] };

function formatLast(last: SetLog[], bodyweight: boolean): string {
  if (last.length) return `Last time: ${formatSets(last)}`;
  return bodyweight
    ? 'First time: 0 = bodyweight only. Tap +kg to switch to machine assistance.'
    : 'First time: enter your weight';
}

function formatTarget(item: ProgramItem): string {
  return `${item.sets} × ${item.repMax === null ? 'max' : `${item.repMin}–${item.repMax}`}`;
}

function hintText(suggestKg: number): string {
  return suggestKg < 0
    ? `💡 Top of range hit → less assistance: ${-suggestKg} kg`
    : suggestKg === 0
      ? '💡 Top of range hit → try without assistance'
      : `💡 Top of range hit → try ${suggestKg} kg`;
}

export default function Workout() {
  const navigate = useNavigate();
  const rows = useRef(new Map<string, SetValue>());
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
    rows.current.set(`${exercise.id}:${setIndex}`, v);
    if (v.weightKg === null || v.reps === null) {
      void setDoneFlag(sessionId, exercise.id, setIndex, v.done);
      return;
    }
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
    const unticked = [...rows.current.values()].filter((v) => !v.done && v.weightKg !== null && v.reps !== null).length;
    if (
      unticked > 0 &&
      !window.confirm(
        `${unticked} ${unticked === 1 ? 'set is' : 'sets are'} filled in but not ticked and won't be saved. Finish anyway?`,
      )
    )
      return;
    stopRest();
    await finishSession(sessionId);
    navigate('/');
  }

  async function discard() {
    if (!window.confirm('Discard this workout? Logged sets will be deleted.')) return;
    stopRest();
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
        const bodyweight = exercise.equipment === 'bodyweight';
        const pre = prefill(item, last).map((p) => (bodyweight && p.weightKg === null ? { ...p, weightKg: 0 } : p));
        const hint = progressionHint(item, exercise, last);
        return (
          <section key={exercise.id} className="card" aria-label={exercise.name}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <Link to={`/history/${exercise.id}`}>
                <h2>{exercise.name}</h2>
              </Link>
              <span className="muted">{formatTarget(item)}</span>
            </div>
            <div className="muted">{formatLast(last, bodyweight)}</div>
            {hint && <div className="hint">{hintText(hint.suggestKg)}</div>}
            {pre.map((p, i) => {
              const saved = current.find((s) => s.setIndex === i);
              const initial: SetValue = saved
                ? { weightKg: saved.weightKg, reps: saved.reps, done: saved.done }
                : { ...p, done: false };
              if (!rows.current.has(`${exercise.id}:${i}`)) rows.current.set(`${exercise.id}:${i}`, initial);
              return (
                <SetRow
                  key={i}
                  index={i}
                  initial={initial}
                  onChange={(v) => save(exercise, i, v)}
                  onTick={() => startRest(exercise.restSec)}
                  bodyweight={bodyweight}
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
