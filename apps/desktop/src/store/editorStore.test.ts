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

  it('converts scenes to terra while keeping distinct per-scene content, Vietnam geo, and animated camera', () => {
    const store = useEditorStore.getState();
    store.loadProject(
      {
        ...structuredClone(MONGOL_SAMPLE_PROJECT),
        scenes: [
          {
            id: 'vn-1',
            template: 'bigtext',
            start: 0,
            duration: 4,
            narration: { text: 'Nước ta đã đổi tên bao nhiêu lần trong lịch sử?', claims: [] },
            caption: 'Nước ta đổi tên mấy lần?',
            data: {
              lines: [
                { text: 'NƯỚC TA', size: 60, color: '#ffc247', enter: 'pop' },
                { text: 'ĐỔI TÊN MẤY LẦN?', size: 42, color: '#ffffff', enter: 'slide' },
              ],
              backdrop: '#140c0a',
              isHypothetical: false,
            },
          },
          {
            id: 'vn-2',
            template: 'diorama',
            start: 4,
            duration: 5,
            narration: { text: 'Năm 1010, Lý Thái Tổ dời đô về Thăng Long thời Đại Việt.', claims: [] },
            caption: 'Đại Việt năm 1010',
            data: {
              backdrop: 'meadow',
              tacticalLines: [],
              props: [],
              characters: [],
              punchSubtitle: {
                words: [
                  { text: 'Đại', highlight: false },
                  { text: 'Việt', highlight: true },
                ],
              },
              isHypothetical: false,
            },
          },
        ],
      },
      true,
    );

    useEditorStore.getState().changeSceneTemplate('vn-1', 'terra');
    useEditorStore.getState().changeSceneTemplate('vn-2', 'terra');

    const [s1, s2] = useEditorStore.getState().project.scenes;
    expect(s1?.template).toBe('terra');
    expect(s2?.template).toBe('terra');
    if (s1?.template === 'terra' && s2?.template === 'terra') {
      expect(s1.data.basemap).toEqual({ bbox: [100, 8, 112, 24] });
      expect(s2.data.basemap).toEqual({ bbox: [100, 8, 112, 24] });
      expect(s1.data.hookLines[0]?.text).not.toBe(s2.data.hookLines[0]?.text);
      expect(s1.data.hookLines[0]?.text).toBe('NƯỚC TA');
      expect(s2.data.hookLines[0]?.text).toBe('Đại Việt');
      expect(s1.data.terrainStyle).not.toBe(s2.data.terrainStyle);
      expect(s1.data.camera).toHaveLength(2);
      expect(s2.data.camera).toHaveLength(2);
      expect(s1.data.camera[0]?.value.zoom).toBeGreaterThanOrEqual(2);
      expect(s1.data.regions.length).toBeGreaterThanOrEqual(1);
      expect(s2.transitionIn).toEqual({ type: 'zoom', duration: 0.75 });
      expect(JSON.stringify([s1, s2])).not.toContain('BOSPHORUS');
    }
  });
});
