import { getProjectDuration } from '@histomap/core';
import { getMessages } from '../../i18n/index.js';
import { useEditorStore } from '../../store/editorStore.js';

export function TimelineBar() {
  const project = useEditorStore((s) => s.project);
  const currentTime = useEditorStore((s) => s.currentTime);
  const selectedSceneId = useEditorStore((s) => s.selectedSceneId);
  const lang = useEditorStore((s) => s.lang);
  const selectScene = useEditorStore((s) => s.selectScene);
  const setCurrentTime = useEditorStore((s) => s.setCurrentTime);

  const totalDuration = Math.max(0.1, getProjectDuration(project));
  const t = getMessages(lang);
  const playheadPct = Math.min(100, Math.max(0, (currentTime / totalDuration) * 100));

  return (
    <section
      aria-label={t.timeline.title}
      className="border-t border-neutral-800 bg-neutral-900/90 px-4 py-2.5 flex flex-col gap-2"
    >
      <div className="flex items-center justify-between text-xs text-neutral-400">
        <span className="font-bold uppercase tracking-wider text-neutral-300">
          {t.timeline.title}
        </span>
        <span className="font-mono">
          {t.timeline.total}: {totalDuration.toFixed(1)}s
        </span>
      </div>

      <div className="relative">
        <input
          type="range"
          min={0}
          max={totalDuration}
          step={1 / 30}
          value={currentTime}
          onChange={(e) => {
            setCurrentTime(Number(e.target.value));
          }}
          aria-label="Playhead"
          className="w-full accent-amber-500 cursor-pointer"
        />
      </div>

      <div className="relative flex h-11 rounded-lg overflow-hidden border border-neutral-800 bg-neutral-950">
        {project.scenes.map((scene, idx) => {
          const widthPct = (scene.duration / totalDuration) * 100;
          const isSelected = scene.id === selectedSceneId;
          return (
            <button
              key={scene.id}
              type="button"
              onClick={() => {
                selectScene(scene.id);
              }}
              style={{ width: `${String(widthPct)}%` }}
              className={`h-full px-2 py-1 text-left border-r border-neutral-800 last:border-r-0 flex flex-col justify-center transition-colors overflow-hidden ${
                isSelected
                  ? 'bg-amber-500/20 text-amber-200 border-b-2 border-b-amber-400'
                  : 'bg-neutral-900/60 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              <span className="text-[11px] font-bold truncate">
                #{idx + 1} {t.scenes.templates[scene.template]} ({scene.duration}s)
              </span>
              <span className="text-[10px] text-neutral-400 truncate">
                {scene.caption ?? scene.narration.text}
              </span>
            </button>
          );
        })}

        <div
          aria-hidden="true"
          style={{ left: `${String(playheadPct)}%` }}
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-amber-400 shadow-[0_0_6px_#fbbf24]"
        />
      </div>

      {/* Subtitle & Voice Track Summary */}
      <div className="flex h-5 rounded overflow-hidden border border-neutral-800/80 bg-neutral-950/80 text-[10px]">
        {project.scenes.map((scene) => {
          const widthPct = (scene.duration / totalDuration) * 100;
          const hasText = Boolean((scene.caption ?? scene.narration.text).trim());
          return (
            <div
              key={`${scene.id}-sub`}
              style={{ width: `${String(widthPct)}%` }}
              className={`h-full px-1.5 flex items-center border-r border-neutral-800/80 last:border-r-0 truncate ${
                hasText ? 'bg-sky-950/50 text-sky-300' : 'text-neutral-600'
              }`}
              title={scene.caption ?? scene.narration.text}
            >
              {hasText ? `CC: ${scene.caption ?? scene.narration.text}` : '—'}
            </div>
          );
        })}
      </div>
    </section>
  );
}
