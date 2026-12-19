import { Link } from 'react-router-dom';
import { db } from '../db/db';
import { historyFor } from '../db/history';
import { useLoad } from '../db/useLoad';
import { formatDate, formatSets } from '../domain/format';

/** Every exercise ever logged (even if no longer in the program), most recently trained first. */
export default function Progress() {
  const [rows] = useLoad(async () => {
    const ids = new Set((await db.sets.filter((s) => s.done).toArray()).map((s) => s.exerciseId));
    const out = [];
    for (const id of ids) {
      const hist = await historyFor(id);
      if (!hist.length) continue;
      const ex = await db.exercises.get(id);
      out.push({ id, name: ex?.name ?? id, last: hist[0], count: hist.length });
    }
    return out.sort((a, b) => b.last.session.startedAt - a.last.session.startedAt);
  });
  if (!rows) return null;
  return (
    <div>
      <Link to="/">← Home</Link>
      <h1>Progress</h1>
      {rows.length === 0 && <p className="muted">Finish a workout and your exercises will show up here.</p>}
      {rows.map((r) => (
        <Link key={r.id} to={`/history/${r.id}`} className="card" style={{ display: 'block', color: 'inherit' }}>
          <h2 style={{ color: 'var(--accent)' }}>{r.name}</h2>
          <div className="muted">
            {formatDate(r.last.session.startedAt)} · {formatSets(r.last.sets)} · {r.count} session{r.count === 1 ? '' : 's'}
          </div>
        </Link>
      ))}
    </div>
  );
}
