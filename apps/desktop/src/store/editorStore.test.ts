import { MONGOL_SAMPLE_PROJECT } from '@histomap/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { parseHmproj, serializeHmproj } from '../features/projects/projectIO.js';
import { useEditorStore } from './editorStore.js';

describe('editorStore & .hmproj IO', () => {
  beforeEach(() => {
    useEditorStore.getState().loadProject(structuredClone(MONGOL_SAMPLE_PROJECT), true);
  });

  it('supports undo and redo via Immer patches when editing a scene', () => {
    const store = useEditorStore.getState();
    const firstId = store.project.scenes[0]?.id ?? '';
    const originalCaption = store.project.scenes[0]?.caption;

    store.updateScene(firstId, (scene) => {
      scene.caption = 'Tiêu đề đã sửa';
    });

    expect(useEditorStore.getState().project.scenes[0]?.caption).toBe('Tiêu đề đã sửa');
    expect(useEditorStore.getState().canUndo()).toBe(true);

    useEditorStore.getState().undo();
    expect(useEditorStore.getState().project.scenes[0]?.caption).toBe(originalCaption);
    expect(useEditorStore.getState().canRedo()).toBe(true);

    useEditorStore.getState().redo();
    expect(useEditorStore.getState().project.scenes[0]?.caption).toBe('Tiêu đề đã sửa');
  });

  it('adds, duplicates, reorders, and deletes scenes while recomputing starts', () => {
    const store = useEditorStore.getState();
    expect(store.project.scenes).toHaveLength(3);

    store.addScene('bigtext');
    expect(useEditorStore.getState().project.scenes).toHaveLength(4);
    expect(useEditorStore.getState().project.scenes[3]?.start).toBe(20);

    const addedId = useEditorStore.getState().project.scenes[3]?.id ?? '';
    useEditorStore.getState().duplicateScene(addedId);
    expect(useEditorStore.getState().project.scenes).toHaveLength(5);

    useEditorStore.getState().reorderScenes(4, 0);
    expect(useEditorStore.getState().project.scenes[0]?.template).toBe('bigtext');
    expect(useEditorStore.getState().project.scenes[0]?.start).toBe(0);

    const movedId = useEditorStore.getState().project.scenes[0]?.id ?? '';
    useEditorStore.getState().deleteScene(movedId);
    expect(useEditorStore.getState().project.scenes).toHaveLength(4);
  });

  it('roundtrips .hmproj JSON cleanly with zod validation', () => {
    const store = useEditorStore.getState();
    const firstId = store.project.scenes[0]?.id ?? '';
    store.updateScene(firstId, (scene) => {
      scene.caption = 'Roundtrip OK';
    });

    const json = serializeHmproj(useEditorStore.getState().project);
    const restored = parseHmproj(json);
    expect(restored.scenes[0]?.caption).toBe('Roundtrip OK');
    expect(restored.scenes.map((s) => s.start)).toEqual([0, 6, 13]);
  });
});
