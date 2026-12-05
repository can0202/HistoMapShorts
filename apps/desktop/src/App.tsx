import { useState } from 'react';
import {
  DEFAULT_FPS,
  EXPORT_H,
  EXPORT_W,
  LOGICAL_H,
  LOGICAL_W,
  SUPPORTED_LANGS,
  type AppLang,
} from '@histomap/core';
import { getMessages } from './i18n/index.js';

export function App() {
  const [lang, setLang] = useState<AppLang>('vi');
  const t = getMessages(lang);

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col">
      <header className="border-b border-neutral-800 px-6 py-4 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-black tracking-tight">{t.app.name}</h1>
            <span className="rounded bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300 border border-amber-500/30">
              {t.app.milestone}
            </span>
          </div>
          <p className="text-xs text-neutral-400 mt-0.5">{t.app.tagline}</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-neutral-400">{t.nav.language}:</span>
          {SUPPORTED_LANGS.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setLang(code);
              }}
              className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                lang === code
                  ? 'bg-amber-500 text-neutral-950'
                  : 'bg-neutral-900 text-neutral-300 border border-neutral-700 hover:bg-neutral-800'
              }`}
            >
              {t.nav[code]}
            </button>
          ))}
        </div>
      </header>

      <section className="flex-1 p-6 max-w-4xl w-full mx-auto flex flex-col gap-6 justify-center">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900/70 p-6 space-y-4">
          <p className="text-sm font-semibold text-emerald-400">{t.app.statusReady}</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-lg bg-neutral-950 border border-neutral-800 p-4">
              <div className="text-xs text-neutral-400">{t.workspace.logicalCanvas}</div>
              <div className="text-xl font-bold mt-1">
                {LOGICAL_W} × {LOGICAL_H}
              </div>
            </div>
            <div className="rounded-lg bg-neutral-950 border border-neutral-800 p-4">
              <div className="text-xs text-neutral-400">{t.workspace.exportResolution}</div>
              <div className="text-xl font-bold mt-1">
                {EXPORT_W} × {EXPORT_H}
              </div>
            </div>
            <div className="rounded-lg bg-neutral-950 border border-neutral-800 p-4">
              <div className="text-xs text-neutral-400">{t.workspace.defaultFps}</div>
              <div className="text-xl font-bold mt-1">{DEFAULT_FPS} fps</div>
            </div>
          </div>

          <div className="rounded-lg bg-neutral-950 border border-neutral-800 p-4">
            <div className="text-xs text-neutral-400">{t.workspace.fontCheckTitle}</div>
            <p className="text-base font-black mt-1 text-neutral-100">
              {t.workspace.fontCheckSample}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
