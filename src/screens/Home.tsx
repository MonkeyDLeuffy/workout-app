import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { db, ensureSeeded } from '../db/db';
import { getActiveSession, lastFinishedDayId, startSession } from '../db/sessions';
import { useLoad } from '../db/useLoad';
import { nextDayId } from '../domain/rotation';
import type { DayId } from '../domain/types';

export default function Home() {
  const navigate = useNavigate();
  const [picked, setPicked] = useState<DayId | null>(null);
  const [data] = useLoad(async () => {
    await ensureSeeded();
    const days = await db.programDays.orderBy('order').toArray();
    const active = await getActiveSession();
    const next = nextDayId(days, await lastFinishedDayId());
    return { days, active, next };
  });
  if (!data) return null;

  const { days, active, next } = data;
  const dayId = picked ?? next;
  const day = days.find((d) => d.id === dayId)!;

  async function start() {
    await startSession(dayId);
    navigate('/workout');
  }

  return (
    <div>
      <h1>Workout</h1>
      {active ? (
        <div className="card stack">
          <div className="muted">In progress</div>
          <h2>{days.find((d) => d.id === active.dayId)?.name}</h2>
          <button className="primary big" onClick={() => navigate('/workout')}>
            Resume
          </button>
        </div>
      ) : (
        <>
          <div className="card stack">
            <div className="muted">{picked ? 'Chosen workout' : 'Next workout'}</div>
            <h2>{day.name}</h2>
            <div className="muted">{day.items.length} exercises</div>
            <button className="primary big" onClick={start}>
              Start
            </button>
          </div>
          <div className="muted">Do another day instead:</div>
          <div className="row" style={{ flexWrap: 'wrap', marginTop: 8 }}>
            {days
              .filter((d) => d.id !== dayId)
              .map((d) => (
                <button key={d.id} onClick={() => setPicked(d.id)}>
                  {d.name}
                </button>
              ))}
          </div>
        </>
      )}
      <nav className="nav">
        <Link className="btn" to="/progress">Progress</Link>
        <Link className="btn" to="/bodyweight">Bodyweight</Link>
        <Link className="btn" to="/program">Program</Link>
        <Link className="btn" to="/settings">Backup</Link>
      </nav>
    </div>
  );
}
