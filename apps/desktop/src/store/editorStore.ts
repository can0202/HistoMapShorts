import {
  MONGOL_SAMPLE_PROJECT,
  computeSceneStarts,
  getProjectDuration,
  type AppLang,
  type Project,
  type Scene,
} from '@histomap/core';
import { applyPatches, current, enablePatches, produceWithPatches, type Patch } from 'immer';
import { create } from 'zustand';
import { convertSceneTemplate, createBlankProject, createDefaultScene } from '../features/projects/projectIO.js';

enablePatches();

interface HistoryEntry {
  patches: Patch[];
  inversePatches: Patch[];
}

const MAX_HISTORY = 50;

export interface EditorState {
  project: Project;
  selectedSceneId: string;
  currentTime: number;
  isPlaying: boolean;
  playbackRate: number;
  showSafeArea: boolean;
  halfResolutionPreview: boolean;
  previewAudioEnabled: boolean;
  previewMusicUrl: string | null;
  previewMusicName: string | null;
  lang: AppLang;
  isDirty: boolean;
  lastSavedAt: string | null;
  past: HistoryEntry[];
  future: HistoryEntry[];

  canUndo: () => boolean;
  canRedo: () => boolean;
  mutateProject: (recipe: (draft: Project) => void) => void;
  undo: () => void;
  redo: () => void;

  loadProject: (project: Project, markClean?: boolean) => void;
  newProject: (title?: string) => void;
  markSaved: () => void;

  selectScene: (sceneId: string) => void;
  setCurrentTime: (t: number) => void;
  setPlaying: (playing: boolean) => void;
  togglePlaying: () => void;
  setPlaybackRate: (rate: number) => void;
  toggleSafeArea: () => void;
  toggleHalfResolution: () => void;
  togglePreviewAudio: () => void;
  setPreviewMusic: (url: string | null, name: string | null) => void;
  setLang: (lang: AppLang) => void;

  addScene: (template: Scene['template']) => void;
  duplicateScene: (sceneId: string) => void;
  deleteScene: (sceneId: string) => void;
  reorderScenes: (fromIndex: number, toIndex: number) => void;
  changeSceneTemplate: (sceneId: string, template: Scene['template']) => void;
  updateScene: (sceneId: string, updater: (scene: Scene) => void) => void;
  replaceScene: (sceneId: string, nextScene: Scene) => void;
}

const initialProject = structuredClone(MONGOL_SAMPLE_PROJECT);

export const useEditorStore = create<EditorState>((set, get) => ({
  project: initialProject,
  selectedSceneId: initialProject.scenes[0]?.id ?? '',
  currentTime: 0,
  isPlaying: false,
  playbackRate: 1,
  showSafeArea: false,
  halfResolutionPreview: false,
  previewAudioEnabled: true,
  previewMusicUrl: null,
  previewMusicName: null,
  lang: 'vi',
  isDirty: false,
  lastSavedAt: null,
  past: [],
  future: [],

  canUndo: () => get().past.length > 0,
  canRedo: () => get().future.length > 0,

  mutateProject: (recipe) => {
    set((state) => {
      const [nextProject, patches, inversePatches] = produceWithPatches(state.project, (draft) => {
        recipe(draft);
        draft.scenes = computeSceneStarts(draft.scenes);
        draft.meta.updatedAt = new Date().toISOString();
      });

      if (patches.length === 0) return state;

      const total = getProjectDuration(nextProject);
      const nextTime = Math.min(state.currentTime, Math.max(0, total - 0.001));
      const stillHasSelected = nextProject.scenes.some((s) => s.id === state.selectedSceneId);
      const nextSelected = stillHasSelected
        ? state.selectedSceneId
        : (nextProject.scenes[0]?.id ?? '');

      return {
        project: nextProject,
        selectedSceneId: nextSelected,
        currentTime: nextTime,
        isDirty: true,
        past: [...state.past.slice(-(MAX_HISTORY - 1)), { patches, inversePatches }],
        future: [],
      };
    });
  },

  undo: () => {
    set((state) => {
      const entry = state.past[state.past.length - 1];
      if (!entry) return state;
      const nextProject = applyPatches(state.project, entry.inversePatches);
      const stillHasSelected = nextProject.scenes.some((s) => s.id === state.selectedSceneId);
      return {
        project: nextProject,
        selectedSceneId: stillHasSelected
          ? state.selectedSceneId
          : (nextProject.scenes[0]?.id ?? ''),
        isDirty: true,
        past: state.past.slice(0, -1),
        future: [entry, ...state.future],
      };
    });
  },

  redo: () => {
    set((state) => {
      const entry = state.future[0];
      if (!entry) return state;
      const nextProject = applyPatches(state.project, entry.patches);
      const stillHasSelected = nextProject.scenes.some((s) => s.id === state.selectedSceneId);
      return {
        project: nextProject,
        selectedSceneId: stillHasSelected
          ? state.selectedSceneId
          : (nextProject.scenes[0]?.id ?? ''),
        isDirty: true,
        past: [...state.past, entry],
        future: state.future.slice(1),
      };
    });
  },

  loadProject: (project, markClean = true) => {
    const normalized: Project = {
      ...project,
      scenes: computeSceneStarts(project.scenes),
    };
    set({
      project: normalized,
      selectedSceneId: normalized.scenes[0]?.id ?? '',
      currentTime: 0,
      isPlaying: false,
      isDirty: !markClean,
      past: [],
      future: [],
    });
  },

  newProject: (title) => {
    const lang = get().lang;
    const defaultTitle = title ?? (lang === 'vi' ? 'Dự án mới' : 'Untitled Project');
    const blank = createBlankProject(defaultTitle, lang);
    get().loadProject(blank, false);
  },

  markSaved: () => {
    set({ isDirty: false, lastSavedAt: new Date().toISOString() });
  },

  selectScene: (sceneId) => {
    const scene = get().project.scenes.find((s) => s.id === sceneId);
    set({
      selectedSceneId: sceneId,
      currentTime: scene ? scene.start : get().currentTime,
    });
  },

  setCurrentTime: (t) => {
    const total = getProjectDuration(get().project);
    const clamped = Math.max(0, Math.min(total, t));
    set({ currentTime: clamped });
  },

  setPlaying: (playing) => {
    set({ isPlaying: playing });
  },

  togglePlaying: () => {
    set((s) => ({ isPlaying: !s.isPlaying }));
  },

  setPlaybackRate: (rate) => {
    set({ playbackRate: rate });
  },

  toggleSafeArea: () => {
    set((s) => ({ showSafeArea: !s.showSafeArea }));
  },

  toggleHalfResolution: () => {
    set((s) => ({ halfResolutionPreview: !s.halfResolutionPreview }));
  },

  togglePreviewAudio: () => {
    set((s) => ({ previewAudioEnabled: !s.previewAudioEnabled }));
  },

  setPreviewMusic: (url, name) => {
    const prev = get().previewMusicUrl;
    if (prev && prev !== url && prev.startsWith('blob:')) {
      URL.revokeObjectURL(prev);
    }
    set({ previewMusicUrl: url, previewMusicName: name });
  },

  setLang: (lang) => {
    set({ lang });
  },

  addScene: (template) => {
    const lang = get().lang;
    let newId = '';
    get().mutateProject((draft) => {
      const created = createDefaultScene(template, draft.scenes.length + 1, lang);
      newId = created.id;
      draft.scenes.push(created);
    });
    if (newId) {
      get().selectScene(newId);
    }
  },

  duplicateScene: (sceneId) => {
    let duplicatedId = '';
    get().mutateProject((draft) => {
      const idx = draft.scenes.findIndex((s) => s.id === sceneId);
      const src = draft.scenes[idx];
      if (!src) return;
      const copy = structuredClone(current(src));
      copy.id = `${src.id}-copy-${String(Date.now()).slice(-4)}`;
      duplicatedId = copy.id;
      draft.scenes.splice(idx + 1, 0, copy);
    });
    if (duplicatedId) {
      get().selectScene(duplicatedId);
    }
  },

  deleteScene: (sceneId) => {
    get().mutateProject((draft) => {
      if (draft.scenes.length <= 1) return;
      draft.scenes = draft.scenes.filter((s) => s.id !== sceneId);
    });
  },

  reorderScenes: (fromIndex, toIndex) => {
    get().mutateProject((draft) => {
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= draft.scenes.length ||
        toIndex >= draft.scenes.length
      ) {
        return;
      }
      const [moved] = draft.scenes.splice(fromIndex, 1);
      if (!moved) return;
      draft.scenes.splice(toIndex, 0, moved);
    });
  },

  changeSceneTemplate: (sceneId, template) => {
    const lang = get().lang;
    get().mutateProject((draft) => {
      const idx = draft.scenes.findIndex((s) => s.id === sceneId);
      const existing = draft.scenes[idx];
      if (!existing || existing.template === template) return;
      draft.scenes[idx] = convertSceneTemplate(
        current(existing),
        template,
        idx + 1,
        lang,
      );
    });
  },

  updateScene: (sceneId, updater) => {
    get().mutateProject((draft) => {
      const target = draft.scenes.find((s) => s.id === sceneId);
      if (!target) return;
      updater(target);
    });
  },

  replaceScene: (sceneId, nextScene) => {
    get().mutateProject((draft) => {
      const idx = draft.scenes.findIndex((s) => s.id === sceneId);
      if (idx === -1) return;
      draft.scenes[idx] = nextScene;
    });
  },
}));
