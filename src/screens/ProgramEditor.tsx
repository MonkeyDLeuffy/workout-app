import { useState } from 'react';
import { Link } from 'react-router-dom';
import { db, ensureSeeded } from '../db/db';
import { addItem, createExercise, moveItem, removeItem, replaceExercise, updateItem } from '../db/program';
import { useLoad } from '../db/useLoad';
import type { DayId, Equipment, Exercise, ProgramItem } from '../domain/types';

const EQUIPMENT: Equipment[] = ['barbell', 'dumbbell', 'machine', 'cable', 'bodyweight'];

function ExercisePicker({ exercises, onPick, onCancel }: { exercises: Exercise[]; onPick: (id: string) => void; onCancel: () => void }) {
  const [choice, setChoice] = useState(exercises[0]?.id ?? 'new');
  const [name, setName] = useState('');
  const [kind, setKind] = useState<Exercise['kind']>('compound');
  const [equipment, setEquipment] = useState<Equipment>('machine');

  async function use() {
    if (choice !== 'new') return onPick(choice);
    if (!name.trim()) return;
    onPick(await createExercise({ name, kind, equipment }));
  }

  return (
    <div className="stack" style={{ marginTop: 8 }}>
      <label className="muted">
        Exercise
        <select value={choice} onChange={(e) => setChoice(e.target.value)}>
          {[...exercises].sort((a, b) => a.name.localeCompare(b.name)).map((ex) => (
            <option key={ex.id} value={ex.id}>{ex.name}</option>
          ))}
          <option value="new">+ New exercise…</option>
        </select>
      </label>
      {choice === 'new' && (
        <>
          <label className="muted">
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="row">
            <select aria-label="Type" value={kind} onChange={(e) => setKind(e.target.value as Exercise['kind'])}>
              <option value="compound">Compound (2:00 rest)</option>
              <option value="isolation">Isolation (1:30 rest)</option>
            </select>
            <select aria-label="Equipment" value={equipment} onChange={(e) => setEquipment(e.target.value as Equipment)}>
              {EQUIPMENT.map((eq) => <option key={eq} value={eq}>{eq}</option>)}
            </select>
          </div>
        </>
      )}
      <div className="row">
        <button className="primary" onClick={use}>Use</button>
        <button onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

function NumberField({ label, value, onSave }: { label: string; value: number | null; onSave: (v: number | null) => void }) {
  const [text, setText] = useState(value === null ? '' : String(value));
  return (
    <label className="muted" style={{ flex: 1 }}>
      {label}
      <input
        aria-label={label}
        inputMode="numeric"
        value={text}
        placeholder={label === 'Max reps' ? 'max' : ''}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => {
          const t = text.trim();
          if (t === '') return onSave(null);
          if (/^\d+$/.test(t) && Number(t) > 0) onSave(Number(t));
          else setText(value === null ? '' : String(value));
        }}
      />
    </label>
  );
}

function ItemCard(props: {
  dayId: DayId; index: number; item: ProgramItem; exercise?: Exercise; exercises: Exercise[]; count: number; reload: () => void;
}) {
  const { dayId, index, item, exercise, exercises, count, reload } = props;
  const [replacing, setReplacing] = useState(false);
  const run = (p: Promise<void>) => p.then(reload);
  const name = exercise?.name ?? item.exerciseId;
  return (
    <section className="card" aria-label={name}>
      <h2>{name}</h2>
      <div className="row">
        <NumberField label="Sets" value={item.sets} onSave={(v) => v !== null && run(updateItem(dayId, index, { sets: v }))} />
        <NumberField label="Min reps" value={item.repMin} onSave={(v) => v !== null && run(updateItem(dayId, index, { repMin: v }))} />
        <NumberField label="Max reps" value={item.repMax} onSave={(v) => run(updateItem(dayId, index, { repMax: v }))} />
      </div>
      <div className="row" style={{ marginTop: 8, flexWrap: 'wrap' }}>
        <button aria-label="Move up" disabled={index === 0} onClick={() => run(moveItem(dayId, index, -1))}>↑</button>
        <button aria-label="Move down" disabled={index === count - 1} onClick={() => run(moveItem(dayId, index, 1))}>↓</button>
        <button onClick={() => setReplacing(true)}>Replace</button>
        <button className="danger" onClick={() => window.confirm(`Remove ${name} from this day?`) && run(removeItem(dayId, index))}>
          Remove
        </button>
      </div>
      {replacing && (
        <ExercisePicker
          exercises={exercises}
          onCancel={() => setReplacing(false)}
          onPick={(id) => run(replaceExercise(dayId, index, id)).then(() => setReplacing(false))}
        />
      )}
    </section>
  );
}

export default function ProgramEditor() {
  const [dayId, setDayId] = useState<DayId>('upperA');
  const [adding, setAdding] = useState(false);
  const [data, reload] = useLoad(async () => {
    await ensureSeeded();
    return { days: await db.programDays.orderBy('order').toArray(), exercises: await db.exercises.toArray() };
  });
  if (!data) return null;
  const { days, exercises } = data;
  const day = days.find((d) => d.id === dayId)!;
  const byId = new Map(exercises.map((e) => [e.id, e]));

  return (
    <div>
      <Link to="/">← Home</Link>
      <h1>Program</h1>
      <div className="row" style={{ flexWrap: 'wrap', marginBottom: 12 }}>
        {days.map((d) => (
          <button key={d.id} className={d.id === dayId ? 'primary' : ''} onClick={() => setDayId(d.id)}>
            {d.name}
          </button>
        ))}
      </div>
      {day.items.map((item, i) => (
        <ItemCard
          key={`${day.id}-${i}-${item.exerciseId}-${item.sets}-${item.repMin}-${item.repMax}`}
          dayId={day.id}
          index={i}
          item={item}
          exercise={byId.get(item.exerciseId)}
          exercises={exercises}
          count={day.items.length}
          reload={reload}
        />
      ))}
      <div className="card">
        {adding ? (
          <ExercisePicker
            exercises={exercises}
            onCancel={() => setAdding(false)}
            onPick={(id) => addItem(day.id, id).then(() => { setAdding(false); reload(); })}
          />
        ) : (
          <button className="big" onClick={() => setAdding(true)}>+ Add exercise</button>
        )}
      </div>
    </div>
  );
}
