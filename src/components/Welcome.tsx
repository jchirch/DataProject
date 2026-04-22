import { useCallback, useRef, useState } from 'react';
import { parseTicksCsv } from '../lib/csv';
import type { Tick } from '../types';

interface Props {
  onLoaded: (ticks: Tick[], source: string) => void;
}

export function Welcome({ onLoaded }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  const handleText = useCallback((text: string, source: string) => {
    const { ticks, errors, skipped } = parseTicksCsv(text);
    if (ticks.length === 0) {
      setError(
        errors[0] ||
          "Couldn't find any climbs in that file. Make sure it's the CSV export from mountainproject.com.",
      );
      return;
    }
    if (skipped > 0) {
      console.info(`Skipped ${skipped} empty row(s).`);
    }
    onLoaded(ticks, source);
  }, [onLoaded]);

  const handleFile = useCallback((file: File) => {
    setError('');
    const reader = new FileReader();
    reader.onerror = () => setError('Could not read file.');
    reader.onload = () => handleText(String(reader.result ?? ''), file.name);
    reader.readAsText(file);
  }, [handleText]);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className="welcome">
      <div className="welcome__inner">
        <h1 className="welcome__title">
          Welcome to <span className="accent">DataProject</span>
        </h1>
        <p className="welcome__lead">
          Import a CSV export from{' '}
          <a href="https://www.mountainproject.com/user/ticks" target="_blank" rel="noreferrer">
            mountainproject.com
          </a>{' '}
          to get started.
        </p>
        <p className="welcome__hint">
          On Mountain Project: <em>Profile → Ticks → Export CSV</em>. Everything stays in your
          browser — no upload, no account.
        </p>

        <div
          className={`dropzone${dragging ? ' dropzone--active' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          role="button"
          tabIndex={0}
        >
          <div className="dropzone__icon">📄</div>
          <div className="dropzone__main">Drop your CSV here</div>
          <div className="dropzone__sub">or click to choose a file</div>
          <input
            ref={inputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
            hidden
          />
        </div>

        {error && <div className="welcome__error">{error}</div>}

        <div className="welcome__footer">
          <span>
            Built for climbers who like charts almost as much as they like
            clipping chains.
          </span>
        </div>
      </div>
    </div>
  );
}
