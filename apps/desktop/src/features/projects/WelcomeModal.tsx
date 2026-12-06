import {
  BACH_DANG_SAMPLE_PROJECT,
  DIORAMA_SAMPLE_PROJECT,
  MONGOL_SAMPLE_PROJECT,
  TERRA_SAMPLE_PROJECT,
} from '@histomap/core';
import { getMessages } from '../../i18n/index.js';
import { useEditorStore } from '../../store/editorStore.js';

interface WelcomeModalProps {
  open: boolean;
  onClose: () => void;
  onOpenAiTopic: () => void;
  onOpenHmproj: () => void;
}

export function WelcomeModal({ open, onClose, onOpenAiTopic, onOpenHmproj }: WelcomeModalProps) {
  const lang = useEditorStore((s) => s.lang);
  const loadProject = useEditorStore((s) => s.loadProject);
  const newProject = useEditorStore((s) => s.newProject);
  const t = getMessages(lang);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.welcome.title}
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg rounded-xl border border-neutral-700 bg-neutral-900 p-6 space-y-4 shadow-2xl text-xs">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-neutral-100">{t.welcome.title}</h2>
            <p className="text-neutral-400 mt-0.5">{t.welcome.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded px-2 py-1 text-neutral-400 hover:bg-neutral-800"
          >
            ×
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAiTopic();
            }}
            className="rounded-lg border border-sky-600/60 bg-sky-950/40 p-3 text-left hover:bg-sky-900/50"
          >
            <div className="font-bold text-sky-300">{t.toolbar.aiTopic}</div>
            <div className="text-[11px] text-neutral-400 mt-1">{t.welcome.aiDesc}</div>
          </button>

          <button
            type="button"
            onClick={() => {
              newProject();
              onClose();
            }}
            className="rounded-lg border border-neutral-700 bg-neutral-950 p-3 text-left hover:bg-neutral-800"
          >
            <div className="font-bold text-neutral-100">{t.toolbar.newProject}</div>
            <div className="text-[11px] text-neutral-400 mt-1">{t.welcome.blankDesc}</div>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenHmproj();
            }}
            className="rounded-lg border border-neutral-700 bg-neutral-950 p-3 text-left hover:bg-neutral-800"
          >
            <div className="font-bold text-neutral-100">{t.toolbar.openHmproj}</div>
            <div className="text-[11px] text-neutral-400 mt-1">{t.welcome.openDesc}</div>
          </button>
        </div>

        <div className="space-y-2 pt-2 border-t border-neutral-800">
          <div className="font-bold uppercase tracking-wider text-[11px] text-neutral-400">
            {t.welcome.samplesTitle}
          </div>

          <button
            type="button"
            onClick={() => {
              loadProject(structuredClone(MONGOL_SAMPLE_PROJECT), true);
              onClose();
            }}
            className="w-full rounded-lg border border-amber-600/50 bg-neutral-950 p-3 text-left hover:bg-neutral-800 flex items-center justify-between"
          >
            <div>
              <div className="font-bold text-amber-300">Mông Cổ 1241 (What-if)</div>
              <div className="text-[11px] text-neutral-400">20s · Map + Split + GIẢ ĐỊNH</div>
            </div>
            <span className="text-amber-400 font-bold">→</span>
          </button>

          <button
            type="button"
            onClick={() => {
              loadProject(structuredClone(BACH_DANG_SAMPLE_PROJECT), true);
              onClose();
            }}
            className="w-full rounded-lg border border-sky-600/50 bg-neutral-950 p-3 text-left hover:bg-neutral-800 flex items-center justify-between"
          >
            <div>
              <div className="font-bold text-sky-300">Trận Bạch Đằng 938</div>
              <div className="text-[11px] text-neutral-400">
                14s · BigText + Stickman · Blueprint
              </div>
            </div>
            <span className="text-sky-400 font-bold">→</span>
          </button>

          <button
            type="button"
            onClick={() => {
              loadProject(structuredClone(TERRA_SAMPLE_PROJECT), true);
              onClose();
            }}
            className="w-full rounded-lg border border-rose-600/50 bg-neutral-950 p-3 text-left hover:bg-neutral-800 flex items-center justify-between"
          >
            <div>
              <div className="font-bold text-rose-300">Terra &amp; Time · Eo biển Bosphorus</div>
              <div className="text-[11px] text-neutral-400">
                12s · Bản đồ nổi 2.5D + sọc vùng + bộ đếm KM²
              </div>
            </div>
            <span className="text-rose-400 font-bold">→</span>
          </button>

          <button
            type="button"
            onClick={() => {
              loadProject(structuredClone(DIORAMA_SAMPLE_PROJECT), true);
              onClose();
            }}
            className="w-full rounded-lg border border-yellow-500/50 bg-neutral-950 p-3 text-left hover:bg-neutral-800 flex items-center justify-between"
          >
            <div>
              <div className="font-bold text-yellow-300">Nguyễn Văn Kê · Hannibal Diorama</div>
              <div className="text-[11px] text-neutral-400">
                11s · Mascot gà trống + chibi + phụ đề vàng viền đen
              </div>
            </div>
            <span className="text-yellow-400 font-bold">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
