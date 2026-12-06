import { useState } from 'react';
import type { Scene, ValidationIssue } from '@histomap/core';
import { getMessages } from '../../i18n/index.js';
import { useEditorStore } from '../../store/editorStore.js';

interface SceneListPanelProps {
  issues: readonly ValidationIssue[];
}

const TEMPLATES: readonly Scene['template'][] = [
  'map',
  'terra',
  'diorama',
  'split',
  'stickman',
  'bigtext',
];

export function SceneListPanel({ issues }: SceneListPanelProps) {
  const scenes = useEditorStore((s) => s.project.scenes);
  const selectedSceneId = useEditorStore((s) => s.selectedSceneId);
  const lang = useEditorStore((s) => s.lang);
  const selectScene = useEditorStore((s) => s.selectScene);
  const addScene = useEditorStore((s) => s.addScene);
  const duplicateScene = useEditorStore((s) => s.duplicateScene);
  const deleteScene = useEditorStore((s) => s.deleteScene);
  const reorderScenes = useEditorStore((s) => s.reorderScenes);
  const changeSceneTemplate = useEditorStore((s) => s.changeSceneTemplate);

  const [newTemplate, setNewTemplate] = useState<Scene['template']>('map');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const t = getMessages(lang);

  return (
    <aside
      aria-label={t.scenes.title}
      className="flex flex-col border-r border-neutral-800 bg-neutral-900/60 h-full min-h-0"
    >
      <div className="px-3 py-2.5 border-b border-neutral-800 flex items-center justify-between gap-2">
        <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-300">
          {t.scenes.title} ({scenes.length})
        </h2>
      </div>

      <div className="p-2 border-b border-neutral-800 flex items-center gap-1.5">
        <select
          aria-label={t.scenes.template}
          value={newTemplate}
          onChange={(e) => {
            setNewTemplate(e.target.value as Scene['template']);
          }}
          className="flex-1 rounded bg-neutral-950 border border-neutral-700 px-2 py-1 text-xs text-neutral-100 focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          {TEMPLATES.map((tpl) => (
            <option key={tpl} value={tpl}>
              {t.scenes.templates[tpl]}
            </option>
          ))}
        </select>
        <button
          type="button"
          data-testid="add-scene-btn"
          onClick={() => {
            addScene(newTemplate);
          }}
          className="rounded bg-amber-500 px-2.5 py-1 text-xs font-bold text-neutral-950 hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-amber-400"
        >
          {t.scenes.add}
        </button>
      </div>

      <ul className="flex-1 overflow-y-auto p-2 space-y-2">
        {scenes.map((scene, idx) => {
          const isSelected = scene.id === selectedSceneId;
          const sceneIssues = issues.filter((i) => i.sceneId === scene.id);
          const hasBlocking = sceneIssues.some((i) => i.blockingExport);

          return (
            <li
              key={scene.id}
              draggable
              onDragStart={() => {
                setDragIdx(idx);
              }}
              onDragOver={(e) => {
                e.preventDefault();
              }}
              onDrop={() => {
                if (dragIdx !== null && dragIdx !== idx) {
                  reorderScenes(dragIdx, idx);
                }
                setDragIdx(null);
              }}
              className={`rounded-lg border p-2.5 transition-colors ${
                isSelected
                  ? 'border-amber-500 bg-neutral-800/90'
                  : 'border-neutral-800 bg-neutral-950/70 hover:border-neutral-700'
              }`}
            >
              <button
                type="button"
                data-testid={`scene-item-${String(idx)}`}
                onClick={() => {
                  selectScene(scene.id);
                }}
                className="w-full text-left focus-visible:outline-2 focus-visible:outline-amber-400 rounded"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-xs font-bold text-neutral-100">
                    #{idx + 1} · {t.scenes.templates[scene.template]}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {sceneIssues.length > 0 && (
                      <span
                        title={sceneIssues.map((i) => i.message).join('\n')}
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          hasBlocking
                            ? 'bg-red-500/20 text-red-300 border border-red-500/40'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        }`}
                      >
                        ! {sceneIssues.length}
                      </span>
                    )}
                    <span className="text-[11px] font-mono text-neutral-400">
                      {scene.duration}
                      {t.scenes.durationUnit}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-neutral-400 truncate mt-1">
                  {scene.caption ?? scene.narration.text}
                </p>
              </button>

              <div className="mt-2 pt-2 border-t border-neutral-800/80 flex items-center justify-between gap-1">
                <select
                  aria-label={`${t.scenes.template} #${String(idx + 1)}`}
                  value={scene.template}
                  onChange={(e) => {
                    changeSceneTemplate(scene.id, e.target.value as Scene['template']);
                  }}
                  className="rounded bg-neutral-900 border border-neutral-700 px-1.5 py-0.5 text-[11px] text-neutral-200"
                >
                  {TEMPLATES.map((tpl) => (
                    <option key={tpl} value={tpl}>
                      {t.scenes.templates[tpl]}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => {
                      reorderScenes(idx, idx - 1);
                    }}
                    title={t.scenes.moveUp}
                    className="rounded px-1.5 py-0.5 text-[11px] bg-neutral-900 border border-neutral-700 text-neutral-300 disabled:opacity-30 hover:bg-neutral-800"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === scenes.length - 1}
                    onClick={() => {
                      reorderScenes(idx, idx + 1);
                    }}
                    title={t.scenes.moveDown}
                    className="rounded px-1.5 py-0.5 text-[11px] bg-neutral-900 border border-neutral-700 text-neutral-300 disabled:opacity-30 hover:bg-neutral-800"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      duplicateScene(scene.id);
                    }}
                    title={t.scenes.duplicate}
                    className="rounded px-1.5 py-0.5 text-[11px] bg-neutral-900 border border-neutral-700 text-neutral-300 hover:bg-neutral-800"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    disabled={scenes.length <= 1}
                    onClick={() => {
                      deleteScene(scene.id);
                    }}
                    title={t.scenes.delete}
                    className="rounded px-1.5 py-0.5 text-[11px] bg-neutral-900 border border-neutral-700 text-red-300 disabled:opacity-30 hover:bg-red-950/60"
                  >
                    ×
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
