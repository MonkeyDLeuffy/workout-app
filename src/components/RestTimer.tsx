import { useEffect, useState } from 'react';
import { restRemaining } from '../domain/timer';

const KEY = 'restTimer';
const EVENT = 'rest-timer-change';
type Rest = { startedAt: number; durationSec: number };

function read(): Rest | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Rest) : null;
  } catch {
    return null;
  }
}

function write(r: Rest | null) {
  if (r) localStorage.setItem(KEY, JSON.stringify(r));
  else localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

export function startRest(durationSec: number) {
  write({ startedAt: Date.now(), durationSec });
}

export function stopRest() {
  write(null);
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function RestTimer() {
  const [rest, setRest] = useState<Rest | null>(read);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const sync = () => {
      setRest(read());
      setNow(Date.now());
    };
    window.addEventListener(EVENT, sync);
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => {
      window.removeEventListener(EVENT, sync);
      clearInterval(id);
    };
  }, []);

  const remaining = rest ? restRemaining(rest.startedAt, rest.durationSec, now) : 0;

  useEffect(() => {
    if (rest && remaining === 0) navigator.vibrate?.(400);
  }, [rest, remaining === 0]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!rest) return null;
  const adjust = (d: number) => write({ ...rest, durationSec: Math.max(0, rest.durationSec + d) });

  return (
    <div className="timer" role="timer">
      <span className="time">{remaining === 0 ? 'Rest done' : fmt(remaining)}</span>
      <button onClick={() => adjust(-15)}>−15 s</button>
      <button onClick={() => adjust(15)}>+15 s</button>
      <button onClick={() => write(null)}>Skip</button>
    </div>
  );
}
