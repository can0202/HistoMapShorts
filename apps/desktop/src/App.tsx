import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EXPORT_H,
  EXPORT_W,
  MONGOL_SAMPLE_PROJECT,
  SUPPORTED_LANGS,
  getProjectDuration,
  type AppLang,
} from '@histomap/core';
import { renderFrame, type CanvasLike } from '@histomap/renderer';
import { getMessages } from './i18n/index.js';

declare global {
  interface Window {
    __draw?: (t: number) => void;
  }
}

export function App() {
  const [lang, setLang] = useState<AppLang>('vi');
  const [paused, setPaused] = useState<boolean>(false);
  const [showSafeArea, setShowSafeArea] = useState<boolean>(false);
  const [timeSec, setTimeSec] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef<number>(0);
  const totalDuration = getProjectDuration(MONGOL_SAMPLE_PROJECT);
  const t = getMessages(lang);

  const drawAt = useCallback(
    (tt: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      renderFrame(MONGOL_SAMPLE_PROJECT, tt, ctx as unknown as CanvasLike, {
        overlays: showSafeArea ? 'safeArea' : 'none',
      });
    },
    [showSafeArea],
  );

  useEffect(() => {
    window.__draw = (tt: number) => {
      timeRef.current = tt;
      setTimeSec(tt);
      drawAt(tt);
    };
    return () => {
      delete window.__draw;
    };
  }, [drawAt]);

  useEffect(() => {
    drawAt(timeRef.current);
  }, [drawAt]);

  useEffect(() => {
    if (paused) return;
    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      let next = timeRef.current + dt;
      if (next >= totalDuration) {
        next -= totalDuration;
      }
      timeRef.current = next;
      setTimeSec(next);
      drawAt(next);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [drawAt, paused, totalDuration]);

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col">
      <header className="border-b border-neutral-800 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-base font-black tracking-tight">{t.app.name}</h1>
          <span className="rounded bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300 border border-amber-500/30">
            {t.app.milestone}
          </span>
          <span className="text-xs text-neutral-400 hidden sm:inline">{t.app.statusReady}</span>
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
              className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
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

      <section className="flex-1 p-4 flex flex-col items-center justify-center gap-3 min-h-0">
        <div className="h-[68vh] aspect-[9/16] rounded-xl overflow-hidden border border-neutral-800 shadow-2xl bg-black">
          <canvas
            ref={canvasRef}
            width={EXPORT_W}
            height={EXPORT_H}
            aria-label={MONGOL_SAMPLE_PROJECT.meta.title}
            className="w-full h-full block"
          />
        </div>

        <div className="w-full max-w-md flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={totalDuration}
              step={1 / 30}
              value={timeSec}
              onChange={(e) => {
                const next = Number(e.target.value);
                timeRef.current = next;
                setTimeSec(next);
                drawAt(next);
              }}
              className="flex-1 accent-amber-500"
              aria-label={t.preview.time}
            />
            <span className="text-xs font-mono text-neutral-300 w-20 text-right">
              {timeSec.toFixed(1)}s / {totalDuration}s
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPaused((p) => !p);
              }}
              className="rounded px-3 py-1.5 text-xs font-semibold bg-amber-500 text-neutral-950 hover:bg-amber-400"
            >
              {paused ? t.preview.play : t.preview.pause}
            </button>

            {MONGOL_SAMPLE_PROJECT.scenes.map((scene, idx) => {
              const active = timeSec >= scene.start && timeSec < scene.start + scene.duration;
              return (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => {
                    timeRef.current = scene.start;
                    setTimeSec(scene.start);
                    drawAt(scene.start);
                  }}
                  className={`rounded px-3 py-1.5 text-xs font-semibold border transition-colors ${
                    active
                      ? 'bg-red-700 text-white border-red-500'
                      : 'bg-neutral-900 text-neutral-300 border-neutral-700 hover:bg-neutral-800'
                  }`}
                >
                  {t.preview.scenePrefix} {idx + 1}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setShowSafeArea((s) => !s);
              }}
              className={`rounded px-3 py-1.5 text-xs font-semibold border transition-colors ${
                showSafeArea
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500'
                  : 'bg-neutral-900 text-neutral-300 border-neutral-700 hover:bg-neutral-800'
              }`}
            >
              {t.preview.safeArea}
            </button>
          </div>
          <p className="text-center text-xs text-neutral-500">{t.preview.illustrationNote}</p>
        </div>
      </section>
    </main>
  );
}
