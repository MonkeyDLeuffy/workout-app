import { useNavigate, useParams } from 'react-router-dom';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { db } from '../db/db';
import { historyFor } from '../db/history';
import { useLoad } from '../db/useLoad';
import { formatDate, formatSets } from '../domain/format';
import { estimate1RM } from '../domain/sets';

export default function ExerciseHistory() {
  const { exerciseId = '' } = useParams();
  const navigate = useNavigate();
  const [data] = useLoad(
    async () => ({ exercise: await db.exercises.get(exerciseId), history: await historyFor(exerciseId) }),
    [exerciseId],
  );
  if (!data) return null;
  const { exercise, history } = data;

  const points = [...history].reverse().map(({ session, sets }) => ({
    date: formatDate(session.startedAt),
    top: Math.max(...sets.map((s) => s.weightKg)),
    e1rm: Math.max(...sets.map((s) => estimate1RM(s.weightKg, s.reps))),
  }));

  return (
    <div>
      <button onClick={() => navigate(-1)}>← Back</button>
      <h1>{exercise?.name ?? 'Exercise'}</h1>
      {history.length === 0 ? (
        <p className="muted">No sessions yet</p>
      ) : (
        <>
          {points.length > 1 && (
            <div className="card" style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={points} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke="#2a2f3a" />
                  <XAxis dataKey="date" stroke="#8b93a5" fontSize={12} />
                  <YAxis stroke="#8b93a5" fontSize={12} domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ background: '#1a1d24', border: '1px solid #2a2f3a' }} />
                  <Legend />
                  <Line name="Top set (kg)" dataKey="top" stroke="#4f8cff" strokeWidth={2} dot />
                  <Line name="Est. 1RM (kg)" dataKey="e1rm" stroke="#3ecf8e" strokeWidth={2} dot strokeDasharray="4 3" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          <ul className="card" style={{ listStyle: 'none', padding: 14, margin: 0 }}>
            {history.map(({ session, sets }) => (
              <li key={session.id} className="row" style={{ justifyContent: 'space-between', padding: '8px 0' }}>
                <span className="muted">{formatDate(session.startedAt)}</span>
                <span>{formatSets(sets)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
