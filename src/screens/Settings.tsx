import { useState } from 'react';
import { Link } from 'react-router-dom';
import { exportData, importData } from '../db/backup';

const KEY = 'lastBackupAt';
const DAY = 86_400_000;

function describe(last: number | null): string {
  if (!last) return 'Never backed up — export one now.';
  const days = Math.floor((Date.now() - last) / DAY);
  const when = days === 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
  return `Last backup: ${when}${days > 7 ? ' — time for a new one.' : ''}`;
}

async function saveFile(name: string, text: string) {
  const file = new File([text], name, { type: 'application/json' });
  // On iPhone the share sheet offers "Save to Files".
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Settings() {
  const [last, setLast] = useState<number | null>(() => Number(localStorage.getItem(KEY)) || null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  async function doExport() {
    const data = await exportData();
    try {
      await saveFile(`workout-backup-${data.exportedAt.slice(0, 10)}.json`, JSON.stringify(data));
    } catch {
      return; // user cancelled the share sheet
    }
    const now = Date.now();
    localStorage.setItem(KEY, String(now));
    setLast(now);
  }

  async function doImport(file: File | undefined) {
    if (!file) return;
    if (!window.confirm('This replaces ALL data in the app with the backup. Continue?')) return;
    try {
      await importData(JSON.parse(await file.text()));
      setMessage({ ok: true, text: 'Backup restored.' });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof SyntaxError ? 'Not a workout backup' : (e as Error).message });
    }
  }

  return (
    <div>
      <Link to="/">← Home</Link>
      <h1>Backup</h1>
      <div className="card stack">
        <p className="muted" style={{ margin: 0 }}>
          Your data lives only on this phone. Export a backup every week and keep it in Files or iCloud Drive.
        </p>
        <div className={last && Date.now() - last <= 7 * DAY ? 'muted' : 'hint'}>{describe(last)}</div>
        <button className="primary big" onClick={doExport}>Export backup</button>
      </div>
      <div className="card stack">
        <label className="muted" htmlFor="import">Import backup</label>
        <input id="import" type="file" accept="application/json,.json" onChange={(e) => doImport(e.target.files?.[0])} />
        {message && (
          <div role={message.ok ? 'status' : 'alert'} style={{ color: message.ok ? 'var(--good)' : '#ff6b6b' }}>
            {message.text}
          </div>
        )}
      </div>
    </div>
  );
}
