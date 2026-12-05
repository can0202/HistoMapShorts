import { validateProject } from '@histomap/core';
import { DEFAULT_DISPUTED_AREAS } from '@histomap/data';
import { getMessages } from '../../i18n/index.js';
import { useEditorStore } from '../../store/editorStore.js';

export function FactcheckPanel() {
  const project = useEditorStore((s) => s.project);
  const lang = useEditorStore((s) => s.lang);
  const mutateProject = useEditorStore((s) => s.mutateProject);
  const selectScene = useEditorStore((s) => s.selectScene);

  const t = getMessages(lang);
  const disputedIssues = validateProject(project, DEFAULT_DISPUTED_AREAS).filter(
    (i) => i.code === 'DISPUTED_AREA_INTERSECTION',
  );

  const allClaims = project.scenes.flatMap((scene, sIdx) =>
    scene.narration.claims.map((claim, cIdx) => ({
      sceneId: scene.id,
      sceneIndex: sIdx,
      claimIndex: cIdx,
      claim,
    })),
  );

  return (
    <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
      <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
        {t.factcheck.title} ({allClaims.length})
      </div>

      {disputedIssues.length > 0 && (
        <div className="rounded border border-amber-600/60 bg-amber-950/50 p-2 space-y-1 text-amber-200">
          <div className="font-bold">{t.factcheck.disputedTitle}</div>
          {disputedIssues.map((d, idx) => (
            <div key={idx} className="text-[11px]">
              • {d.message}
            </div>
          ))}
        </div>
      )}

      {allClaims.length === 0 ? (
        <p className="text-neutral-500">{t.factcheck.empty}</p>
      ) : (
        <div className="space-y-2.5">
          {allClaims.map(({ sceneId, sceneIndex, claimIndex, claim }) => (
            <div
              key={`${sceneId}-${String(claimIndex)}`}
              className={`rounded-lg border p-2.5 space-y-2 ${
                claim.verifiedByUser
                  ? 'border-emerald-800/70 bg-emerald-950/20'
                  : 'border-amber-700/70 bg-amber-950/20'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    selectScene(sceneId);
                  }}
                  className="text-[11px] font-bold text-amber-300 hover:underline"
                >
                  #{sceneIndex + 1} {claim.year ? `(${String(claim.year)})` : ''}
                </button>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    claim.confidence === 'high'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : claim.confidence === 'medium'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-red-500/20 text-red-300'
                  }`}
                >
                  {claim.confidence}
                </span>
              </div>

              <p className="text-neutral-200">{claim.text}</p>

              {claim.sources.length > 0 && (
                <ul className="space-y-0.5 text-[11px] text-sky-300">
                  {claim.sources.map((src, sIdx) => (
                    <li key={sIdx} className="truncate">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:underline"
                      >
                        ↗ {src.title}
                      </a>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                data-testid={`verify-claim-${String(sceneIndex)}-${String(claimIndex)}`}
                onClick={() => {
                  mutateProject((draft) => {
                    const target = draft.scenes[sceneIndex]?.narration.claims[claimIndex];
                    if (target) {
                      target.verifiedByUser = !target.verifiedByUser;
                    }
                  });
                }}
                className={`w-full rounded px-2 py-1 text-[11px] font-bold transition-colors ${
                  claim.verifiedByUser
                    ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-600/50 hover:bg-emerald-600/40'
                    : 'bg-amber-500 text-neutral-950 hover:bg-amber-400'
                }`}
              >
                {claim.verifiedByUser ? t.factcheck.verified : t.factcheck.markVerified}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
