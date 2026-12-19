import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { db } from '../db/db';
import { useLoad } from '../db/useLoad';
import { parseWeight } from '../domain/sets';

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export async function saveBodyweight(date: string, weightKg: number): Promise<void> {
  await db.transaction('rw', db.bodyweight, async () => {
    const existing = await db.bodyweight.where('date').equals(date).first();
    if (existing) await db.bodyweight.update(existing.id!, { weightKg });
    else await db.bodyweight.add({ date, weightKg });
  });
}

export default function Bodyweight() {
  const [weight, setWeight] = useState('');
  const [date, setDate] = useState(today());
  const [entries, reload] = useLoad(() => db.bodyweight.orderBy('date').toArray());
  const parsed = parseWeight(weight);

  async function save() {
    if (parsed === null || parsed <= 0 || !date) return;
    await saveBodyweight(date, parsed);
    setWeight('');
    reload();
  }

  const list = entries ?? [];
  const change = list.length > 1 ? Math.round((list[list.length - 1].weightKg - list[0].weightKg) * 10) / 10 : null;

  return (
    <div>
      <Link to="/">← Home</Link>
      <h1>Bodyweight</h1>
      <div className="card stack">
        <label className="muted" htmlFor="bw">Weight (kg)</label>
        <input id="bw" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="e.g. 51.5" />
        <label className="muted" htmlFor="bwdate">Date</label>
        <input id="bwdate" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <button className="primary big" onClick={save} disabled={parsed === null || parsed <= 0}>
          Save
        </button>
      </div>
      {change !== null && (
        <div className="card">
          <span className="muted">Since {list[0].date}: </span>
          <strong style={{ color: change >= 0 ? 'var(--good)' : 'var(--warn)' }}>
            {change >= 0 ? '+' : ''}
            {change} kg
          </strong>
        </div>
      )}
      {list.length > 1 && (
        <div className="card" style={{ height: 220 }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={list} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid stroke="#2a2f3a" />
              <XAxis dataKey="date" stroke="#8b93a5" fontSize={11} tickFormatter={(d: string) => d.slice(5)} />
              <YAxis stroke="#8b93a5" fontSize={12} domain={['auto', 'auto']} />
              <Tooltip contentStyle={{ background: '#1a1d24', border: '1px solid #2a2f3a' }} />
              <Line dataKey="weightKg" name="kg" stroke="#4f8cff" strokeWidth={2} dot />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
      <ul className="card" style={{ listStyle: 'none', padding: 14, margin: 0 }}>
        {[...list].reverse().map((e) => (
          <li key={e.id} className="row" style={{ justifyContent: 'space-between', padding: '6px 0' }}>
            <span className="muted">{e.date}</span>
            <span>{e.weightKg} kg</span>
          </li>
        ))}
        {list.length === 0 && <li className="muted">No entries yet</li>}
      </ul>
    </div>
  );
}
