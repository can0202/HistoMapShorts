import { useEffect, useState } from 'react';
import {
  SceneSchema,
  type Actor,
  type ActorKind,
  type ActorPose,
  type Scene,
} from '@histomap/core';
import { getMessages } from '../../i18n/index.js';
import { useEditorStore } from '../../store/editorStore.js';
import { AssistantPanel } from '../assistant/AssistantPanel.js';
import { FactcheckPanel } from '../factcheck/FactcheckPanel.js';

export function InspectorPanel() {
  const scenes = useEditorStore((s) => s.project.scenes);
  const selectedSceneId = useEditorStore((s) => s.selectedSceneId);
  const lang = useEditorStore((s) => s.lang);
  const updateScene = useEditorStore((s) => s.updateScene);
  const replaceScene = useEditorStore((s) => s.replaceScene);

  const scene = scenes.find((s) => s.id === selectedSceneId) ?? scenes[0];
  const [panelMode, setPanelMode] = useState<'inspector' | 'assistant' | 'factcheck'>('inspector');
  const [tab, setTab] = useState<'form' | 'json'>('form');
  const [rawJson, setRawJson] = useState<string>('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const t = getMessages(lang);

  useEffect(() => {
    if (scene) {
      setRawJson(JSON.stringify(scene, null, 2));
      setJsonError(null);
    }
  }, [scene]);

  if (!scene) return null;

  const applyRawJson = () => {
    try {
      const parsed: unknown = JSON.parse(rawJson);
      const result = SceneSchema.safeParse(parsed);
      if (!result.success) {
        setJsonError(result.error.issues.map((i) => i.message).join('; '));
        return;
      }
      setJsonError(null);
      replaceScene(scene.id, result.data);
    } catch (err) {
      setJsonError(err instanceof Error ? err.message : t.inspector.jsonInvalid);
    }
  };

  return (
    <aside
      aria-label={t.inspector.title}
      className="flex flex-col border-l border-neutral-800 bg-neutral-900/60 h-full min-h-0"
    >
      <div className="px-2 py-2 border-b border-neutral-800 flex items-center justify-between gap-1">
        <div className="flex rounded border border-neutral-700 overflow-hidden">
          {(['inspector', 'assistant', 'factcheck'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setPanelMode(mode);
              }}
              className={`px-2 py-1 text-[11px] font-bold ${
                panelMode === mode
                  ? 'bg-amber-500 text-neutral-950'
                  : 'bg-neutral-950 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              {mode === 'inspector'
                ? t.inspector.title
                : mode === 'assistant'
                  ? t.assistant.tab
                  : t.factcheck.tab}
            </button>
          ))}
        </div>

        {panelMode === 'inspector' && (
          <div className="flex rounded border border-neutral-700 overflow-hidden">
            <button
              type="button"
              onClick={() => {
                setTab('form');
              }}
              className={`px-2 py-0.5 text-[11px] font-semibold ${
                tab === 'form'
                  ? 'bg-amber-500 text-neutral-950'
                  : 'bg-neutral-950 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              {t.inspector.tabForm}
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('json');
              }}
              className={`px-2 py-0.5 text-[11px] font-semibold ${
                tab === 'json'
                  ? 'bg-amber-500 text-neutral-950'
                  : 'bg-neutral-950 text-neutral-300 hover:bg-neutral-800'
              }`}
            >
              {t.inspector.tabJson}
            </button>
          </div>
        )}
      </div>

      {panelMode === 'assistant' ? (
        <AssistantPanel />
      ) : panelMode === 'factcheck' ? (
        <FactcheckPanel />
      ) : tab === 'json' ? (
        <div className="flex-1 flex flex-col p-3 gap-2 min-h-0">
          <textarea
            aria-label={t.inspector.tabJson}
            value={rawJson}
            onChange={(e) => {
              setRawJson(e.target.value);
            }}
            spellCheck={false}
            className="flex-1 w-full rounded bg-neutral-950 border border-neutral-700 p-2 font-mono text-[11px] text-neutral-200 resize-none focus-visible:outline-2 focus-visible:outline-amber-400"
          />
          {jsonError && (
            <p className="text-xs text-red-400 break-words">
              {t.inspector.jsonInvalid}: {jsonError}
            </p>
          )}
          <button
            type="button"
            onClick={applyRawJson}
            className="rounded bg-amber-500 px-3 py-1.5 text-xs font-bold text-neutral-950 hover:bg-amber-400"
          >
            {t.inspector.applyJson}
          </button>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
          {/* Common fields */}
          <div className="space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
              {t.inspector.common}
            </div>

            <label className="block space-y-1">
              <span className="text-neutral-300">{t.inspector.duration}</span>
              <input
                type="number"
                min={1}
                max={60}
                step={0.5}
                data-testid="inspector-duration"
                value={scene.duration}
                onChange={(e) => {
                  const val = Math.max(0.5, Number(e.target.value) || 1);
                  updateScene(scene.id, (draft) => {
                    draft.duration = val;
                  });
                }}
                className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-neutral-300">{t.inspector.caption}</span>
              <input
                type="text"
                data-testid="inspector-caption"
                value={scene.caption ?? ''}
                onChange={(e) => {
                  const val = e.target.value;
                  updateScene(scene.id, (draft) => {
                    draft.caption = val;
                  });
                }}
                className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-neutral-300">{t.inspector.narration}</span>
              <textarea
                rows={2}
                data-testid="inspector-narration"
                value={scene.narration.text}
                onChange={(e) => {
                  const val = e.target.value;
                  updateScene(scene.id, (draft) => {
                    draft.narration.text = val;
                  });
                }}
                className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100 resize-y"
              />
            </label>

            <label className="flex items-center gap-2 text-neutral-200 cursor-pointer">
              <input
                type="checkbox"
                checked={scene.data.isHypothetical}
                onChange={(e) => {
                  const checked = e.target.checked;
                  updateScene(scene.id, (draft) => {
                    draft.data.isHypothetical = checked;
                  });
                }}
                className="accent-amber-500"
              />
              <span>{t.inspector.isHypothetical}</span>
            </label>

            <div className="grid grid-cols-[1fr_92px] gap-2">
              <label className="block space-y-1">
                <span className="text-neutral-300">{t.inspector.transitionType}</span>
                <select
                  aria-label={t.inspector.transitionType}
                  value={scene.transitionIn?.type ?? 'cut'}
                  onChange={(e) => {
                    const type = e.target.value as 'cut' | 'fade' | 'wipe' | 'slide' | 'zoom';
                    updateScene(scene.id, (draft) => {
                      if (type === 'cut') {
                        draft.transitionIn = { type: 'cut', duration: 0 };
                      } else {
                        const prevDur = draft.transitionIn?.duration ?? 0;
                        draft.transitionIn = { type, duration: prevDur > 0 ? prevDur : 0.45 };
                      }
                    });
                  }}
                  className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
                >
                  <option value="cut">{t.inspector.transitions.cut}</option>
                  <option value="fade">{t.inspector.transitions.fade}</option>
                  <option value="slide">{t.inspector.transitions.slide}</option>
                  <option value="wipe">{t.inspector.transitions.wipe}</option>
                  <option value="zoom">{t.inspector.transitions.zoom}</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-neutral-300">{t.inspector.transitionDuration}</span>
                <input
                  type="number"
                  min={0}
                  max={2}
                  step={0.05}
                  disabled={!scene.transitionIn || scene.transitionIn.type === 'cut'}
                  value={scene.transitionIn?.duration ?? 0}
                  onChange={(e) => {
                    const dur = Math.max(0, Math.min(2, Number(e.target.value) || 0));
                    updateScene(scene.id, (draft) => {
                      const type = draft.transitionIn?.type ?? 'fade';
                      draft.transitionIn = { type, duration: dur };
                    });
                  }}
                  className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100 disabled:opacity-40"
                />
              </label>
            </div>
          </div>

          {/* Template-specific fields */}
          {scene.template === 'map' && (
            <MapFields scene={scene} updateScene={updateScene} lang={lang} />
          )}
          {scene.template === 'split' && (
            <SplitFields scene={scene} updateScene={updateScene} lang={lang} />
          )}
          {scene.template === 'stickman' && (
            <StickmanFields scene={scene} updateScene={updateScene} lang={lang} />
          )}
          {scene.template === 'bigtext' && (
            <BigtextFields scene={scene} updateScene={updateScene} lang={lang} />
          )}
          {scene.template === 'terra' && (
            <TerraFields scene={scene} updateScene={updateScene} lang={lang} />
          )}
          {scene.template === 'diorama' && (
            <DioramaFields scene={scene} updateScene={updateScene} lang={lang} />
          )}
        </div>
      )}
    </aside>
  );
}

interface SubProps<K extends Scene['template']> {
  scene: Extract<Scene, { template: K }>;
  updateScene: (id: string, updater: (scene: Scene) => void) => void;
  lang: 'vi' | 'en';
}

function MapFields({ scene, updateScene, lang }: SubProps<'map'>) {
  const mapSkin = useEditorStore((s) => s.project.style.mapSkin);
  const mutateProject = useEditorStore((s) => s.mutateProject);
  const t = getMessages(lang);
  return (
    <div className="space-y-2.5 pt-3 border-t border-neutral-800">
      <label className="block space-y-1">
        <span className="text-neutral-300">{t.inspector.mapSkin}</span>
        <select
          value={mapSkin}
          onChange={(e) => {
            const skin = e.target.value as 'parchment' | 'dark' | 'blueprint';
            mutateProject((draft) => {
              draft.style.mapSkin = skin;
            });
          }}
          className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
        >
          <option value="parchment">{t.inspector.skins.parchment}</option>
          <option value="dark">{t.inspector.skins.dark}</option>
          <option value="blueprint">{t.inspector.skins.blueprint}</option>
        </select>
      </label>

      <label className="block space-y-1">
        <span className="text-neutral-300">{t.inspector.mapHeader}</span>
        <input
          type="text"
          data-testid="inspector-map-header"
          value={scene.data.header.text}
          onChange={(e) => {
            const val = e.target.value;
            updateScene(scene.id, (draft) => {
              if (draft.template === 'map') draft.data.header.text = val;
            });
          }}
          className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
        />
      </label>

      <label className="block space-y-1">
        <span className="text-neutral-300">{t.inspector.mapSub}</span>
        <input
          type="text"
          value={scene.data.header.sub}
          onChange={(e) => {
            const val = e.target.value;
            updateScene(scene.id, (draft) => {
              if (draft.template === 'map') draft.data.header.sub = val;
            });
          }}
          className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
        />
      </label>

      <label className="block space-y-1">
        <span className="text-neutral-300">{t.inspector.mapStamp}</span>
        <input
          type="text"
          value={scene.data.stamp?.text ?? ''}
          placeholder="GIẢ ĐỊNH"
          onChange={(e) => {
            const val = e.target.value;
            updateScene(scene.id, (draft) => {
              if (draft.template !== 'map') return;
              if (!val.trim()) {
                delete draft.data.stamp;
              } else {
                draft.data.stamp = { text: val, delay: draft.data.stamp?.delay ?? 1.5 };
              }
            });
          }}
          className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
        />
      </label>

      <label className="block space-y-1">
        <span className="text-neutral-300">{t.inspector.mapProjection}</span>
        <select
          value={scene.data.projection}
          onChange={(e) => {
            const val = e.target.value as 'mercator' | 'naturalEarth1' | 'equirectangular';
            updateScene(scene.id, (draft) => {
              if (draft.template === 'map') draft.data.projection = val;
            });
          }}
          className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
        >
          <option value="mercator">Mercator</option>
          <option value="naturalEarth1">Natural Earth</option>
          <option value="equirectangular">Equirectangular</option>
        </select>
      </label>

      {scene.data.regions.length > 0 && (
        <div className="space-y-2 pt-2">
          <div className="text-neutral-400 font-semibold">{t.inspector.mapRegions}</div>
          {scene.data.regions.map((reg, idx) => (
            <div
              key={reg.id}
              className="rounded border border-neutral-800 bg-neutral-950 p-2 space-y-1.5"
            >
              <div className="font-semibold text-neutral-200">{reg.label ?? reg.id}</div>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  aria-label={t.inspector.revealMode}
                  value={reg.reveal.mode}
                  onChange={(e) => {
                    const mode = e.target.value as 'sweep' | 'fade' | 'instant';
                    updateScene(scene.id, (draft) => {
                      if (draft.template === 'map' && draft.data.regions[idx]) {
                        draft.data.regions[idx].reveal.mode = mode;
                      }
                    });
                  }}
                  className="rounded bg-neutral-900 border border-neutral-700 px-1.5 py-1 text-neutral-100"
                >
                  <option value="sweep">sweep</option>
                  <option value="fade">fade</option>
                  <option value="instant">instant</option>
                </select>
                <select
                  aria-label={t.inspector.revealFrom}
                  value={typeof reg.reveal.from === 'string' ? reg.reveal.from : 'east'}
                  onChange={(e) => {
                    const from = e.target.value as 'east' | 'west' | 'north' | 'south';
                    updateScene(scene.id, (draft) => {
                      if (draft.template === 'map' && draft.data.regions[idx]) {
                        draft.data.regions[idx].reveal.from = from;
                      }
                    });
                  }}
                  className="rounded bg-neutral-900 border border-neutral-700 px-1.5 py-1 text-neutral-100"
                >
                  <option value="east">east</option>
                  <option value="west">west</option>
                  <option value="north">north</option>
                  <option value="south">south</option>
                </select>
              </div>
            </div>
          ))}
        </div>
      )}

      <ActorListEditor
        actors={scene.data.actors}
        lang={lang}
        defaultY={495}
        defaultColor="#2b1d0a"
        onChange={(updater) => {
          updateScene(scene.id, (draft) => {
            if (draft.template === 'map') {
              updater(draft.data.actors);
            }
          });
        }}
      />
    </div>
  );
}

function SplitFields({ scene, updateScene, lang }: SubProps<'split'>) {
  const t = getMessages(lang);
  return (
    <div className="space-y-3 pt-3 border-t border-neutral-800">
      <label className="block space-y-1">
        <span className="text-neutral-300">{t.inspector.splitBanner}</span>
        <input
          type="text"
          value={scene.data.banner ?? ''}
          onChange={(e) => {
            const val = e.target.value;
            updateScene(scene.id, (draft) => {
              if (draft.template === 'split') draft.data.banner = val;
            });
          }}
          className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
        />
      </label>

      {(['top', 'bottom'] as const).map((side) => {
        const panel = scene.data[side];
        return (
          <div
            key={side}
            className="rounded border border-neutral-800 bg-neutral-950 p-2 space-y-2"
          >
            <div className="font-semibold text-neutral-200">
              {side === 'top' ? t.inspector.splitTop : t.inspector.splitBottom}
            </div>
            <input
              type="text"
              aria-label={`${side} ${t.inspector.heading}`}
              value={panel.heading}
              onChange={(e) => {
                const val = e.target.value;
                updateScene(scene.id, (draft) => {
                  if (draft.template === 'split') draft.data[side].heading = val;
                });
              }}
              className="w-full rounded bg-neutral-900 border border-neutral-700 px-2 py-1 text-neutral-100"
            />
            <input
              type="text"
              aria-label={`${side} ${t.inspector.sub}`}
              value={panel.sub}
              onChange={(e) => {
                const val = e.target.value;
                updateScene(scene.id, (draft) => {
                  if (draft.template === 'split') draft.data[side].sub = val;
                });
              }}
              className="w-full rounded bg-neutral-900 border border-neutral-700 px-2 py-1 text-neutral-100"
            />
          </div>
        );
      })}
    </div>
  );
}

function StickmanFields({ scene, updateScene, lang }: SubProps<'stickman'>) {
  const t = getMessages(lang);
  return (
    <div className="space-y-2.5 pt-3 border-t border-neutral-800">
      <label className="block space-y-1">
        <span className="text-neutral-300">{t.inspector.stickmanBg}</span>
        <select
          value={scene.data.background}
          onChange={(e) => {
            const val = e.target.value as 'map' | 'plain' | 'ref';
            updateScene(scene.id, (draft) => {
              if (draft.template === 'stickman') draft.data.background = val;
            });
          }}
          className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
        >
          <option value="map">map</option>
          <option value="plain">plain</option>
          <option value="ref">ref</option>
        </select>
      </label>

      <ActorListEditor
        actors={scene.data.actors}
        lang={lang}
        defaultY={660}
        defaultColor={scene.data.background === 'map' ? '#2b1d0a' : '#f5f0e6'}
        onChange={(updater) => {
          updateScene(scene.id, (draft) => {
            if (draft.template === 'stickman') {
              updater(draft.data.actors);
            }
          });
        }}
      />
    </div>
  );
}

const ACTOR_POSES: readonly ActorPose[] = [
  'walk',
  'gallop',
  'run',
  'push',
  'point',
  'idle',
  'fall',
];

function ActorListEditor({
  actors,
  lang,
  defaultY,
  defaultColor,
  onChange,
}: {
  actors: readonly Actor[];
  lang: 'vi' | 'en';
  defaultY: number;
  defaultColor: string;
  onChange: (updater: (actors: Actor[]) => void) => void;
}) {
  const t = getMessages(lang);
  const addActor = (kind: ActorKind) => {
    onChange((list) => {
      list.push({
        id: `actor-${String(Date.now()).slice(-5)}`,
        kind,
        pose: kind === 'stickman' ? 'walk' : 'gallop',
        x: 270,
        y: defaultY,
        height: kind === 'stickman' ? 76 : 86,
        color: defaultColor,
        flip: false,
        track: [],
      });
    });
  };

  return (
    <div className="space-y-2 pt-2 border-t border-neutral-800/80">
      <div className="flex items-center justify-between gap-1">
        <span className="text-neutral-400 font-semibold">
          {t.inspector.actors} ({actors.length})
        </span>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => {
              addActor('cavalry');
            }}
            className="rounded bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[10px] font-bold text-amber-300 hover:bg-amber-500/30"
          >
            {t.inspector.addCavalry}
          </button>
          <button
            type="button"
            onClick={() => {
              addActor('stickman');
            }}
            className="rounded bg-neutral-800 border border-neutral-700 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-200 hover:bg-neutral-700"
          >
            {t.inspector.addStickman}
          </button>
        </div>
      </div>

      {actors.map((actor, idx) => (
        <div
          key={actor.id}
          className="rounded border border-neutral-800 bg-neutral-950 p-2 space-y-1.5"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono text-[11px] text-neutral-300 truncate">{actor.id}</span>
            <button
              type="button"
              onClick={() => {
                onChange((list) => {
                  list.splice(idx, 1);
                });
              }}
              className="rounded px-1.5 py-0.5 text-[10px] text-red-300 hover:bg-red-950/60"
            >
              ×
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <select
              aria-label={t.inspector.actorKind}
              value={actor.kind}
              onChange={(e) => {
                const kind = e.target.value as ActorKind;
                onChange((list) => {
                  const target = list[idx];
                  if (target) target.kind = kind;
                });
              }}
              className="rounded bg-neutral-900 border border-neutral-700 px-1.5 py-1 text-neutral-100"
            >
              <option value="stickman">{t.inspector.actorKinds.stickman}</option>
              <option value="cavalry">{t.inspector.actorKinds.cavalry}</option>
              <option value="horse">{t.inspector.actorKinds.horse}</option>
            </select>
            <select
              aria-label={t.inspector.actorPose}
              value={actor.pose}
              onChange={(e) => {
                const pose = e.target.value as ActorPose;
                onChange((list) => {
                  const target = list[idx];
                  if (target) target.pose = pose;
                });
              }}
              className="rounded bg-neutral-900 border border-neutral-700 px-1.5 py-1 text-neutral-100"
            >
              {ACTOR_POSES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              checked={actor.flip}
              onChange={(e) => {
                const flip = e.target.checked;
                onChange((list) => {
                  const target = list[idx];
                  if (target) target.flip = flip;
                });
              }}
              className="accent-amber-500"
            />
            <span>{t.inspector.actorFlip}</span>
          </label>
        </div>
      ))}
    </div>
  );
}

function BigtextFields({ scene, updateScene, lang }: SubProps<'bigtext'>) {
  const t = getMessages(lang);
  return (
    <div className="space-y-2.5 pt-3 border-t border-neutral-800">
      <label className="block space-y-1">
        <span className="text-neutral-300">{t.inspector.bigtextBackdrop}</span>
        <input
          type="text"
          value={scene.data.backdrop}
          onChange={(e) => {
            const val = e.target.value;
            updateScene(scene.id, (draft) => {
              if (draft.template === 'bigtext') draft.data.backdrop = val;
            });
          }}
          className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
        />
      </label>

      <div className="space-y-1.5">
        <span className="text-neutral-300">{t.inspector.bigtextLines}</span>
        {scene.data.lines.map((line, idx) => (
          <input
            key={idx}
            type="text"
            value={line.text}
            onChange={(e) => {
              const val = e.target.value;
              updateScene(scene.id, (draft) => {
                if (draft.template === 'bigtext' && draft.data.lines[idx]) {
                  draft.data.lines[idx].text = val;
                }
              });
            }}
            className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
          />
        ))}
      </div>
    </div>
  );
}

function TerraFields({ scene, updateScene, lang }: SubProps<'terra'>) {
  const t = getMessages(lang);
  return (
    <div className="space-y-2.5 pt-3 border-t border-neutral-800">
      <label className="block space-y-1">
        <span className="text-neutral-300">{t.inspector.terraTerrain}</span>
        <select
          value={scene.data.terrainStyle}
          onChange={(e) => {
            const val = e.target.value as 'slate' | 'olive' | 'desert';
            updateScene(scene.id, (draft) => {
              if (draft.template === 'terra') draft.data.terrainStyle = val;
            });
          }}
          className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
        >
          <option value="slate">Slate (Terra Dark)</option>
          <option value="olive">Olive Stone</option>
          <option value="desert">Desert Khaki</option>
        </select>
      </label>

      {scene.data.hookLines.map((line, idx) => (
        <label key={idx} className="block space-y-1">
          <span className="text-neutral-300">
            {t.inspector.terraHook} #{idx + 1}
          </span>
          <input
            type="text"
            value={line.text}
            onChange={(e) => {
              const val = e.target.value;
              updateScene(scene.id, (draft) => {
                if (draft.template === 'terra' && draft.data.hookLines[idx]) {
                  draft.data.hookLines[idx].text = val;
                }
              });
            }}
            className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
          />
        </label>
      ))}

      {scene.data.counter && (
        <label className="block space-y-1">
          <span className="text-neutral-300">{t.inspector.terraCounter}</span>
          <input
            type="number"
            value={scene.data.counter.to}
            onChange={(e) => {
              const val = Number(e.target.value) || 0;
              updateScene(scene.id, (draft) => {
                if (draft.template === 'terra' && draft.data.counter) {
                  draft.data.counter.to = val;
                }
              });
            }}
            className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
          />
        </label>
      )}
    </div>
  );
}

function DioramaFields({ scene, updateScene, lang }: SubProps<'diorama'>) {
  const t = getMessages(lang);
  return (
    <div className="space-y-2.5 pt-3 border-t border-neutral-800">
      <label className="block space-y-1">
        <span className="text-neutral-300">{t.inspector.dioramaBackdrop}</span>
        <select
          value={scene.data.backdrop}
          onChange={(e) => {
            const val = e.target.value as 'meadow' | 'twilight' | 'blueprint_grid';
            updateScene(scene.id, (draft) => {
              if (draft.template === 'diorama') draft.data.backdrop = val;
            });
          }}
          className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
        >
          <option value="meadow">Meadow (Pastel Sky)</option>
          <option value="twilight">Twilight Battlefield</option>
          <option value="blueprint_grid">Tech Blueprint Grid</option>
        </select>
      </label>

      <label className="block space-y-1">
        <span className="text-neutral-300">{t.inspector.dioramaStamp}</span>
        <input
          type="text"
          value={scene.data.stamp?.text ?? ''}
          placeholder="CÓ THẬT"
          onChange={(e) => {
            const val = e.target.value;
            updateScene(scene.id, (draft) => {
              if (draft.template !== 'diorama') return;
              if (!val.trim()) {
                delete draft.data.stamp;
              } else {
                draft.data.stamp = {
                  text: val,
                  color: draft.data.stamp?.color ?? '#e11d38',
                  start: draft.data.stamp?.start ?? 0.6,
                };
              }
            });
          }}
          className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
        />
      </label>

      {scene.data.punchSubtitle && (
        <label className="block space-y-1">
          <span className="text-neutral-300">{t.inspector.dioramaSubtitle}</span>
          <input
            type="text"
            value={scene.data.punchSubtitle.words.map((w) => w.text).join(' ')}
            onChange={(e) => {
              const tokens = e.target.value.split(/\s+/).filter(Boolean);
              updateScene(scene.id, (draft) => {
                if (draft.template === 'diorama') {
                  draft.data.punchSubtitle = {
                    words: tokens.map((word, i) => ({
                      text: word,
                      highlight: i % 2 === 1,
                    })),
                  };
                }
              });
            }}
            className="w-full rounded bg-neutral-950 border border-neutral-700 px-2 py-1.5 text-neutral-100"
          />
        </label>
      )}
    </div>
  );
}
