import { useRef, useState } from 'react';
import {
  LOGICAL_H,
  LOGICAL_W,
  evaluateKeyframes,
  lerp,
  type LonLat,
  type MapTemplateData,
} from '@histomap/core';
import { createMapProjection } from '@histomap/renderer';
import { useEditorStore } from '../../store/editorStore.js';

interface MapPolygonOverlayProps {
  sceneId: string;
  data: MapTemplateData;
  localT: number;
  onDone: () => void;
}

export function MapPolygonOverlay({ sceneId, data, localT, onDone }: MapPolygonOverlayProps) {
  const updateScene = useEditorStore((s) => s.updateScene);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draftPoints, setDraftPoints] = useState<LonLat[]>([]);
  const [dragging, setDragging] = useState<{ regionIdx: number; vertexIdx: number } | null>(null);

  const cam = evaluateKeyframes(
    data.camera,
    localT,
    (a, b, k) => ({
      center: [lerp(a.center[0], b.center[0], k), lerp(a.center[1], b.center[1], k)] as LonLat,
      zoom: lerp(a.zoom, b.zoom, k),
    }),
    { center: [16, 48.5] as LonLat, zoom: 1 },
  );

  const projection = createMapProjection(data.projection, cam.center, cam.zoom);

  const clientToLogical = (clientX: number, clientY: number): [number, number] | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return [
      ((clientX - rect.left) / rect.width) * LOGICAL_W,
      ((clientY - rect.top) / rect.height) * LOGICAL_H,
    ];
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (dragging) return;
    const pt = clientToLogical(e.clientX, e.clientY);
    if (!pt || !projection.invert) return;
    const lonlat = projection.invert(pt);
    if (!lonlat) return;
    setDraftPoints((prev) => [
      ...prev,
      [Number(lonlat[0].toFixed(2)), Number(lonlat[1].toFixed(2))],
    ]);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging || !projection.invert) return;
    const pt = clientToLogical(e.clientX, e.clientY);
    if (!pt) return;
    const lonlat = projection.invert(pt);
    if (!lonlat) return;
    const nextLonLat: LonLat = [Number(lonlat[0].toFixed(2)), Number(lonlat[1].toFixed(2))];

    updateScene(sceneId, (draft) => {
      if (draft.template !== 'map') return;
      const reg = draft.data.regions[dragging.regionIdx];
      if (!reg || !('coordinates' in reg.geometry) || reg.geometry.type !== 'Polygon') return;
      const rings = reg.geometry.coordinates as LonLat[][];
      const ring = rings[0];
      if (!ring) return;
      ring[dragging.vertexIdx] = nextLonLat;
      if (dragging.vertexIdx === 0 && ring.length > 1) {
        ring[ring.length - 1] = nextLonLat;
      } else if (dragging.vertexIdx === ring.length - 1 && ring.length > 1) {
        ring[0] = nextLonLat;
      }
    });
  };

  const saveDraftPolygon = () => {
    if (draftPoints.length < 3) return;
    const first = draftPoints[0];
    if (!first) return;
    const closedRing: LonLat[] = [...draftPoints, first];
    updateScene(sceneId, (draft) => {
      if (draft.template !== 'map') return;
      draft.data.regions.push({
        id: `region-${String(Date.now())}`,
        label: `Vùng ${String(draft.data.regions.length + 1)}`,
        geometry: {
          type: 'Polygon',
          coordinates: [closedRing],
        },
        fill: 'rgba(190, 30, 25, 0.55)',
        stroke: '#7a0f0f',
        reveal: {
          mode: 'sweep',
          from: 'east',
          start: 0,
          end: Math.max(1, draft.duration - 1),
        },
      });
    });
    setDraftPoints([]);
  };

  return (
    <div className="absolute inset-0 z-10">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${String(LOGICAL_W)} ${String(LOGICAL_H)}`}
        onClick={handleSvgClick}
        onPointerMove={handlePointerMove}
        onPointerUp={() => {
          setDragging(null);
        }}
        className="w-full h-full cursor-crosshair select-none"
      >
        {/* Existing Polygon region vertices */}
        {data.regions.map((reg, rIdx) => {
          if (!('coordinates' in reg.geometry) || reg.geometry.type !== 'Polygon') return null;
          const ring = (reg.geometry.coordinates as LonLat[][])[0];
          if (!ring) return null;
          return ring.slice(0, -1).map((ll, vIdx) => {
            const p = projection(ll);
            if (!p) return null;
            return (
              <circle
                key={`${reg.id}-${String(vIdx)}`}
                cx={p[0]}
                cy={p[1]}
                r={7}
                fill="#fbbf24"
                stroke="#000"
                strokeWidth={2}
                className="cursor-grab"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setDragging({ regionIdx: rIdx, vertexIdx: vIdx });
                }}
                onClick={(e) => {
                  e.stopPropagation();
                }}
              />
            );
          });
        })}

        {/* Draft polygon polyline */}
        {draftPoints.length > 0 && (
          <>
            <polyline
              fill="rgba(251, 191, 36, 0.2)"
              stroke="#fbbf24"
              strokeWidth={3}
              strokeDasharray="6 4"
              points={draftPoints
                .map((ll) => projection(ll))
                .filter((p): p is [number, number] => Boolean(p))
                .map((p) => `${String(p[0])},${String(p[1])}`)
                .join(' ')}
            />
            {draftPoints.map((ll, idx) => {
              const p = projection(ll);
              if (!p) return null;
              return (
                <circle
                  key={`draft-${String(idx)}`}
                  cx={p[0]}
                  cy={p[1]}
                  r={6}
                  fill="#38bdf8"
                  stroke="#000"
                  strokeWidth={2}
                />
              );
            })}
          </>
        )}
      </svg>

      <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 bg-neutral-950/85 border border-neutral-700 rounded px-2 py-1 text-[11px]">
        <span className="text-neutral-200">
          Click: thêm đỉnh ({draftPoints.length}) · Kéo vàng: sửa
        </span>
        <div className="flex gap-1">
          {draftPoints.length >= 3 && (
            <button
              type="button"
              onClick={saveDraftPolygon}
              className="rounded bg-emerald-500 px-2 py-0.5 font-bold text-neutral-950"
            >
              Lưu vùng
            </button>
          )}
          {draftPoints.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setDraftPoints([]);
              }}
              className="rounded bg-neutral-800 px-2 py-0.5 text-neutral-200"
            >
              Xóa nháp
            </button>
          )}
          <button
            type="button"
            onClick={onDone}
            className="rounded bg-amber-500 px-2 py-0.5 font-bold text-neutral-950"
          >
            Xong
          </button>
        </div>
      </div>
    </div>
  );
}
