import type { ValidationIssue } from '@histomap/core';
import { getMessages } from '../../i18n/index.js';
import { useEditorStore } from '../../store/editorStore.js';

interface ValidatorBannerProps {
  issues: readonly ValidationIssue[];
}

export function ValidatorBanner({ issues }: ValidatorBannerProps) {
  const lang = useEditorStore((s) => s.lang);
  const selectScene = useEditorStore((s) => s.selectScene);
  const t = getMessages(lang);

  if (issues.length === 0) {
    return (
      <div className="px-4 py-1.5 border-t border-neutral-800 bg-emerald-950/30 text-xs text-emerald-300">
        {t.validator.noIssues}
      </div>
    );
  }

  return (
    <div className="px-4 py-1.5 border-t border-neutral-800 bg-neutral-900/90 max-h-24 overflow-y-auto flex flex-wrap gap-2">
      {issues.map((issue, idx) => (
        <button
          key={`${issue.code}-${String(idx)}`}
          type="button"
          onClick={() => {
            if (issue.sceneId) selectScene(issue.sceneId);
          }}
          className={`rounded px-2 py-0.5 text-xs text-left border transition-colors ${
            issue.blockingExport
              ? 'bg-red-950/60 border-red-700/60 text-red-200 hover:bg-red-900/60'
              : 'bg-amber-950/60 border-amber-700/60 text-amber-200 hover:bg-amber-900/60'
          }`}
        >
          {issue.blockingExport ? `[${t.validator.blocking}] ` : ''}
          {issue.message}
        </button>
      ))}
    </div>
  );
}
