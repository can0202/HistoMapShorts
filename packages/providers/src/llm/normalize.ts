type JsonRecord = Record<string, unknown>;

function asRecord(val: unknown): JsonRecord | null {
  return val && typeof val === 'object' && !Array.isArray(val) ? (val as JsonRecord) : null;
}

function asString(val: unknown, fallback = ''): string {
  return typeof val === 'string' ? val : fallback;
}

function asNumber(val: unknown, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function normalizeBasemap(val: unknown): unknown {
  if (val === 'europe' || val === 'eurasia' || val === 'world') return val;
  const rec = asRecord(val);
  if (rec && Array.isArray(rec.bbox) && rec.bbox.length === 4) {
    return { bbox: rec.bbox };
  }
  if (typeof val === 'string') {
    const lower = val.toLowerCase();
    if (
      lower.includes('viet') ||
      lower.includes('vn') ||
      lower.includes('indochina') ||
      lower.includes('sea') ||
      lower.includes('dong nam a')
    ) {
      return { bbox: [100, 8, 112, 24] };
    }
    if (lower.includes('asia') || lower.includes('china') || lower.includes('mongol')) {
      return 'eurasia';
    }
    if (lower.includes('eu')) return 'europe';
  }
  return 'eurasia';
}

function normalizeClaim(raw: unknown): unknown {
  if (typeof raw === 'string') {
    return { text: raw, sources: [], confidence: 'low', verifiedByUser: false };
  }
  const rec = asRecord(raw);
  if (!rec) return raw;
  const sources = Array.isArray(rec.sources)
    ? rec.sources
        .map((s) => {
          const sr = asRecord(s);
          if (!sr) return null;
          const url = asString(sr.url);
          if (!url.startsWith('http://') && !url.startsWith('https://')) return null;
          return { title: asString(sr.title, url), url };
        })
        .filter((s): s is { title: string; url: string } => s !== null)
    : [];
  const conf = rec.confidence === 'high' || rec.confidence === 'medium' ? rec.confidence : 'low';
  return {
    text: asString(rec.text, 'Sự kiện lịch sử'),
    ...(typeof rec.year === 'number' && Number.isInteger(rec.year) ? { year: rec.year } : {}),
    sources,
    confidence: conf,
    verifiedByUser: Boolean(rec.verifiedByUser),
  };
}

function normalizeRegions(raw: unknown): unknown[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx) => {
      const rec = asRecord(item);
      if (!rec) return null;
      let geom = rec.geometry;
      const geomRec = asRecord(geom);
      if (geomRec && geomRec.type === 'Feature' && geomRec.geometry) {
        geom = geomRec.geometry;
      }
      const revealRec = asRecord(rec.reveal);
      return {
        id: asString(rec.id, `reg-${String(idx + 1)}`),
        ...(typeof rec.label === 'string' ? { label: rec.label } : {}),
        geometry: geom ?? { ref: 'pack:placeholder' },
        fill: asString(rec.fill, 'rgba(179,38,30,0.65)'),
        ...(typeof rec.stroke === 'string' ? { stroke: rec.stroke } : {}),
        ...(typeof rec.hatched === 'boolean' ? { hatched: rec.hatched } : {}),
        ...(typeof rec.glow === 'boolean' ? { glow: rec.glow } : {}),
        reveal: {
          mode:
            revealRec?.mode === 'sweep' || revealRec?.mode === 'instant'
              ? revealRec.mode
              : 'fade',
          from: revealRec?.from ?? 'east',
          start: Math.max(0, asNumber(revealRec?.start, 0)),
          end: Math.max(0.2, asNumber(revealRec?.end, 1.5)),
        },
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);
}

function normalizeActor(raw: unknown, idx: number): unknown {
  const rec = asRecord(raw);
  if (!rec) return raw;
  const kind =
    rec.kind === 'cavalry' || rec.kind === 'horse' || rec.kind === 'stickman'
      ? rec.kind
      : 'stickman';
  const validPoses = new Set(['walk', 'push', 'run', 'fall', 'point', 'idle', 'gallop']);
  const pose = typeof rec.pose === 'string' && validPoses.has(rec.pose) ? rec.pose : 'idle';
  return {
    id: asString(rec.id, `actor-${String(idx + 1)}`),
    kind,
    pose,
    x: asNumber(rec.x, 270),
    y: asNumber(rec.y, 660),
    height: Math.max(20, asNumber(rec.height, 88)),
    color: asString(rec.color, '#2b1d0a'),
    flip: Boolean(rec.flip),
    track: Array.isArray(rec.track) ? rec.track : [],
  };
}

function normalizeSplitPanel(raw: unknown, defaultTheme: 'red' | 'gold' | 'blue'): JsonRecord {
  const rec = asRecord(raw) ?? {};
  const propLabelRec = asRecord(rec.propLabel);
  const prop = rec.prop === 'flag' || rec.prop === 'none' ? rec.prop : 'boulder';
  return {
    theme:
      rec.theme === 'red' || rec.theme === 'gold' || rec.theme === 'blue'
        ? rec.theme
        : defaultTheme,
    heading: asString(rec.heading, 'MỐC'),
    sub: asString(rec.sub, ''),
    prop,
    propLabel: propLabelRec
      ? {
          mode: propLabelRec.mode === 'counter' ? 'counter' : 'text',
          ...(typeof propLabelRec.text === 'string' ? { text: propLabelRec.text } : {}),
          ...(typeof propLabelRec.from === 'number' ? { from: propLabelRec.from } : {}),
          ...(typeof propLabelRec.to === 'number' ? { to: propLabelRec.to } : {}),
          ...(typeof propLabelRec.prefix === 'string' ? { prefix: propLabelRec.prefix } : {}),
          format:
            propLabelRec.format === 'comma' || propLabelRec.format === 'plain'
              ? propLabelRec.format
              : 'dot',
        }
      : { mode: 'text', text: '', format: 'plain' },
    actors: Array.isArray(rec.actors) ? rec.actors.map(normalizeActor) : [],
    progress: Array.isArray(rec.progress) ? rec.progress : [],
  };
}

/**
 * Coerces common LLM JSON shorthand shapes (e.g. string arrays in bigtext,
 * country-name basemaps, missing header objects or boilerplate metadata) into
 * canonical Scene JSON before strict Zod validation runs.
 */
function asLonLat(val: unknown): [number, number] | null {
  if (
    Array.isArray(val) &&
    val.length >= 2 &&
    typeof val[0] === 'number' &&
    typeof val[1] === 'number' &&
    Number.isFinite(val[0]) &&
    Number.isFinite(val[1])
  ) {
    return [Math.max(-180, Math.min(180, val[0])), Math.max(-90, Math.min(90, val[1]))];
  }
  return null;
}

function inferDefaultCenter(basemap: unknown, points: unknown[], idx: number): [number, number] {
  for (const pt of points) {
    const rec = asRecord(pt);
    const coords = asLonLat(rec?.lonlat);
    if (coords) return coords;
  }
  const bmRec = asRecord(basemap);
  if (bmRec && Array.isArray(bmRec.bbox) && bmRec.bbox.length === 4) {
    const bbox = bmRec.bbox as unknown[];
    const w = bbox[0];
    const s = bbox[1];
    const e = bbox[2];
    const n = bbox[3];
    if (
      typeof w === 'number' &&
      typeof s === 'number' &&
      typeof e === 'number' &&
      typeof n === 'number' &&
      Number.isFinite(w) &&
      Number.isFinite(s) &&
      Number.isFinite(e) &&
      Number.isFinite(n)
    ) {
      const centerLon = (w + e) / 2;
      const centerLat = (s + n) / 2 + ((idx % 3) - 1) * 0.8;
      return [
        Math.max(-180, Math.min(180, centerLon)),
        Math.max(-85, Math.min(85, centerLat)),
      ];
    }
  }
  if (basemap === 'europe') return [20, 48];
  return [105.85, 21.03];
}

function ensureAnimatedCamera(
  rawCamera: unknown,
  basemap: unknown,
  points: unknown[],
  duration: number,
  idx: number,
): unknown[] {
  const bmRec = asRecord(basemap);
  const isNarrowBbox = Boolean(bmRec && Array.isArray(bmRec.bbox) && bmRec.bbox.length === 4);

  if (Array.isArray(rawCamera) && rawCamera.length >= 2) {
    const keyframes = rawCamera as unknown[];
    // Boost under-scaled zooms if LLM generated zoom <= 1.5 on a narrow country bbox (like Vietnam)
    if (isNarrowBbox) {
      return keyframes.map((kf): unknown => {
        const rec = asRecord(kf);
        const val = asRecord(rec?.value);
        if (rec && val && typeof val.zoom === 'number' && val.zoom < 1.8) {
          return { ...rec, value: { ...val, zoom: Number((val.zoom * 2.1).toFixed(2)) } };
        }
        return kf;
      });
    }
    return keyframes;
  }

  let center = inferDefaultCenter(basemap, points, idx);
  const baseZoom = isNarrowBbox ? 2.45 : 1.22;
  const isPullOut = idx % 4 === 3;
  let startZoom = isPullOut ? baseZoom * 1.52 : baseZoom + (idx % 3) * (isNarrowBbox ? 0.3 : 0.1);

  if (Array.isArray(rawCamera) && rawCamera.length === 1) {
    const kf = asRecord(rawCamera[0]);
    const val = asRecord(kf?.value);
    const kfCenter = asLonLat(val?.center);
    if (kfCenter) center = kfCenter;
    if (typeof val?.zoom === 'number' && val.zoom > 0) {
      startZoom = isNarrowBbox && val.zoom < 1.8 ? val.zoom * 2.1 : val.zoom;
    }
  }

  const endZoom = isPullOut ? Math.max(baseZoom, startZoom * 0.72) : startZoom * 1.38;

  return [
    { t: 0, value: { center, zoom: Number(startZoom.toFixed(2)) }, ease: 'linear' },
    {
      t: Math.max(1, Number((duration - 0.25).toFixed(2))),
      value: {
        center: [
          Math.max(-180, Math.min(180, center[0] + (idx % 2 === 0 ? 0.55 : -0.45))),
          Math.max(-85, Math.min(85, center[1] + (idx % 3 === 0 ? 0.45 : -0.35))),
        ],
        zoom: Number(endZoom.toFixed(2)),
      },
      ease: 'inOutCubic',
    },
  ];
}

export function normalizeLlmScene(raw: unknown, idx = 0): unknown {
  const rec = asRecord(raw);
  if (!rec) return raw;

  const template = asString(rec.template, 'map');
  const duration = Math.max(1, asNumber(rec.duration, 5));
  const caption = typeof rec.caption === 'string' ? rec.caption : undefined;
  const narrationRaw = rec.narration;
  const narrationRec = asRecord(narrationRaw);
  const narrationText =
    typeof narrationRaw === 'string'
      ? narrationRaw
      : asString(narrationRec?.text, caption ?? 'Cảnh lịch sử.');
  const claims = Array.isArray(narrationRec?.claims)
    ? narrationRec.claims.map(normalizeClaim)
    : [];

  const dataRec = asRecord(rec.data) ?? {};
  const isHypothetical = Boolean(dataRec.isHypothetical);
  let normalizedData: JsonRecord = dataRec;

  if (template === 'bigtext') {
    const rawLines = Array.isArray(dataRec.lines) ? dataRec.lines : [];
    const lines = rawLines
      .map((line, i) => {
        if (typeof line === 'string') {
          return {
            text: line,
            size: i === 0 ? 58 : 36,
            color: i === 0 ? '#ffc247' : '#ffffff',
            enter: i === 0 ? 'pop' : 'slide',
          };
        }
        const lr = asRecord(line);
        if (!lr) return null;
        return {
          text: asString(lr.text, ''),
          size: Math.max(12, asNumber(lr.size, i === 0 ? 58 : 36)),
          color: asString(lr.color, i === 0 ? '#ffc247' : '#ffffff'),
          enter: lr.enter === 'slide' || lr.enter === 'type' ? lr.enter : 'pop',
        };
      })
      .filter((l): l is NonNullable<typeof l> => l !== null && l.text.length > 0);
    if (lines.length === 0) {
      lines.push({
        text: caption ?? narrationText.slice(0, 40),
        size: 54,
        color: '#ffc247',
        enter: 'pop',
      });
    }
    normalizedData = {
      lines,
      backdrop: asString(dataRec.backdrop, '#140c0a'),
      isHypothetical,
    };
  } else if (template === 'map') {
    const basemap = normalizeBasemap(dataRec.basemap);
    const markers = Array.isArray(dataRec.markers) ? dataRec.markers : [];
    const rawHeader = dataRec.header;
    const headerRec = asRecord(rawHeader);
    const header =
      typeof rawHeader === 'string'
        ? { text: rawHeader, sub: '' }
        : {
            text: asString(headerRec?.text, caption ?? `CẢNH ${String(idx + 1)}`),
            sub: asString(headerRec?.sub, ''),
          };
    normalizedData = {
      basemap,
      projection:
        dataRec.projection === 'naturalEarth1' || dataRec.projection === 'equirectangular'
          ? dataRec.projection
          : 'mercator',
      header,
      regions: normalizeRegions(dataRec.regions),
      arrows: Array.isArray(dataRec.arrows) ? dataRec.arrows : [],
      markers,
      actors: Array.isArray(dataRec.actors) ? dataRec.actors.map(normalizeActor) : [],
      camera: ensureAnimatedCamera(dataRec.camera, basemap, markers, duration, idx),
      ...(asRecord(dataRec.stamp) ? { stamp: dataRec.stamp } : {}),
      isHypothetical,
    };
  } else if (template === 'terra') {
    const basemap = normalizeBasemap(dataRec.basemap);
    const callouts = Array.isArray(dataRec.callouts) ? dataRec.callouts : [];
    const rawHooks = Array.isArray(dataRec.hookLines) ? dataRec.hookLines : [];
    const hookLines = rawHooks
      .map((h) => {
        if (typeof h === 'string') return { text: h, color: '#ffffff' };
        const hr = asRecord(h);
        return hr ? { text: asString(hr.text, ''), color: asString(hr.color, '#ffffff') } : null;
      })
      .filter((h): h is { text: string; color: string } => h !== null && h.text.length > 0);
    if (hookLines.length === 0) {
      hookLines.push({
        text: (caption ?? narrationText).slice(0, 36),
        color: '#ffffff',
      });
    }
    const regions = normalizeRegions(dataRec.regions);
    const bmRec = asRecord(basemap);
    const bbox = Array.isArray(bmRec?.bbox) ? (bmRec.bbox as unknown[]) : null;
    const isVnBbox =
      bbox &&
      typeof bbox[0] === 'number' &&
      typeof bbox[2] === 'number' &&
      bbox[0] >= 95 &&
      bbox[2] <= 116;
    if (regions.length === 0 && isVnBbox) {
      const fills = [
        'rgba(235, 42, 36, 0.74)',
        'rgba(68, 227, 201, 0.62)',
        'rgba(214, 166, 48, 0.72)',
      ];
      regions.push({
        id: `terra-vn-${String(idx + 1)}`,
        label: (hookLines[0]?.text ?? caption ?? 'VIỆT NAM').slice(0, 20),
        geometry: {
          type: 'Polygon',
          coordinates: [
            [
              [102.2, 22.4],
              [105.3, 23.38],
              [108.05, 21.52],
              [106.82, 20.82],
              [105.75, 18.75],
              [107.68, 16.56],
              [109.23, 13.78],
              [107.08, 10.34],
              [104.88, 8.58],
              [104.48, 10.38],
              [106.1, 11.35],
              [107.6, 14.8],
              [105.6, 18.0],
              [102.2, 22.4],
            ],
          ],
        },
        fill: fills[idx % fills.length] ?? 'rgba(235, 42, 36, 0.74)',
        stroke: '#111111',
        hatched: idx % 2 === 0,
        glow: true,
        reveal: { mode: 'fade', from: 'east', start: 0.05, end: 0.9 },
      });
    }

    normalizedData = {
      basemap,
      projection:
        dataRec.projection === 'naturalEarth1' || dataRec.projection === 'equirectangular'
          ? dataRec.projection
          : 'mercator',
      terrainStyle:
        dataRec.terrainStyle === 'olive' || dataRec.terrainStyle === 'desert'
          ? dataRec.terrainStyle
          : 'slate',
      hookLines,
      regions,
      corridors: Array.isArray(dataRec.corridors) ? dataRec.corridors : [],
      seaLabels: Array.isArray(dataRec.seaLabels) ? dataRec.seaLabels : [],
      callouts,
      ...(asRecord(dataRec.counter) ? { counter: dataRec.counter } : {}),
      camera: ensureAnimatedCamera(dataRec.camera, basemap, callouts, duration, idx),
      isHypothetical,
    };
  } else if (template === 'diorama') {
    normalizedData = {
      backdrop:
        dataRec.backdrop === 'twilight' || dataRec.backdrop === 'blueprint_grid'
          ? dataRec.backdrop
          : 'meadow',
      tacticalLines: Array.isArray(dataRec.tacticalLines) ? dataRec.tacticalLines : [],
      props: Array.isArray(dataRec.props) ? dataRec.props : [],
      characters: Array.isArray(dataRec.characters) ? dataRec.characters : [],
      ...(asRecord(dataRec.stamp) ? { stamp: dataRec.stamp } : {}),
      ...(asRecord(dataRec.rewardPill) ? { rewardPill: dataRec.rewardPill } : {}),
      ...(asRecord(dataRec.punchSubtitle) ? { punchSubtitle: dataRec.punchSubtitle } : {}),
      isHypothetical,
    };
  } else if (template === 'split') {
    normalizedData = {
      ...(typeof dataRec.banner === 'string' ? { banner: dataRec.banner } : {}),
      top: normalizeSplitPanel(dataRec.top, 'red'),
      bottom: normalizeSplitPanel(dataRec.bottom, 'gold'),
      vsBadge: typeof dataRec.vsBadge === 'boolean' ? dataRec.vsBadge : true,
      isHypothetical,
    };
  } else if (template === 'stickman') {
    normalizedData = {
      background:
        dataRec.background === 'map' || dataRec.background === 'ref'
          ? dataRec.background
          : 'plain',
      actors: Array.isArray(dataRec.actors) ? dataRec.actors.map(normalizeActor) : [],
      callouts: Array.isArray(dataRec.callouts) ? dataRec.callouts : [],
      props: Array.isArray(dataRec.props) ? dataRec.props : [],
      isHypothetical,
    };
  }

  const rawTransition = asRecord(rec.transitionIn);
  const transitionIn = rawTransition
    ? rawTransition
    : idx > 0 && (template === 'terra' || template === 'map')
      ? { type: 'zoom', duration: 0.75 }
      : undefined;

  return {
    id: asString(rec.id, `scene-${String(idx + 1)}`),
    template,
    start: Math.max(0, asNumber(rec.start, 0)),
    duration,
    narration: {
      text: narrationText,
      claims,
    },
    ...(caption !== undefined ? { caption } : {}),
    ...(transitionIn ? { transitionIn } : {}),
    data: normalizedData,
  };
}

export function normalizeLlmProject(raw: unknown): unknown {
  const rec = asRecord(raw);
  if (!rec || !Array.isArray(rec.scenes) || rec.scenes.length === 0) {
    return raw;
  }

  const now = new Date().toISOString();
  const metaRec = asRecord(rec.meta);
  const formatRec = asRecord(rec.format);
  const styleRec = asRecord(rec.style);
  const audioRec = asRecord(rec.audio);
  const voiceRec = asRecord(audioRec?.voice);
  const subtitlesRec = asRecord(rec.subtitles);
  const disclosuresRec = asRecord(rec.disclosures);

  return {
    schemaVersion: 1,
    meta: {
      title: asString(metaRec?.title, 'Video lịch sử AI'),
      topic: asString(metaRec?.topic, asString(metaRec?.title, 'Lịch sử')),
      lang: metaRec?.lang === 'en' ? 'en' : 'vi',
      createdAt: asString(metaRec?.createdAt, now),
      updatedAt: asString(metaRec?.updatedAt, now),
    },
    format: {
      width: asNumber(formatRec?.width, 1080),
      height: asNumber(formatRec?.height, 1920),
      fps: asNumber(formatRec?.fps, 30),
    },
    style: {
      mapSkin:
        styleRec?.mapSkin === 'dark' || styleRec?.mapSkin === 'blueprint'
          ? styleRec.mapSkin
          : 'parchment',
      fontFamily: asString(styleRec?.fontFamily, '"Be Vietnam Pro", system-ui, sans-serif'),
      accentColor: asString(styleRec?.accentColor, '#b3261e'),
    },
    scenes: rec.scenes.map((scene, idx) => normalizeLlmScene(scene, idx)),
    audio: {
      voice: {
        provider: asString(voiceRec?.provider, 'none'),
        voiceId: asString(voiceRec?.voiceId, ''),
      },
      ...(asRecord(audioRec?.music) ? { music: audioRec?.music } : {}),
    },
    subtitles: {
      mode: subtitlesRec?.mode === 'word' ? 'word' : 'sentence',
      ...(asRecord(subtitlesRec?.style) ? { style: subtitlesRec?.style } : {}),
    },
    disclosures: {
      whatIfLabel:
        typeof disclosuresRec?.whatIfLabel === 'boolean' ? disclosuresRec.whatIfLabel : true,
      aiIllustrationNote:
        typeof disclosuresRec?.aiIllustrationNote === 'boolean'
          ? disclosuresRec.aiIllustrationNote
          : true,
    },
  };
}
