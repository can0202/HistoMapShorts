import { z } from 'zod';
import { AppLangSchema } from './constants.js';
import { createKeyframesSchema } from './interpolation.js';

export const LonLatSchema = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
export type LonLat = z.infer<typeof LonLatSchema>;

export const BBoxSchema = z.tuple([z.number(), z.number(), z.number(), z.number()]);
export type BBox = z.infer<typeof BBoxSchema>;

export const ClaimSourceSchema = z.object({
  title: z.string().min(1),
  url: z.url(),
});

export const ClaimConfidenceSchema = z.enum(['high', 'medium', 'low']);
export type ClaimConfidence = z.infer<typeof ClaimConfidenceSchema>;

export const ClaimSchema = z.object({
  text: z.string().min(1),
  year: z.number().int().optional(),
  sources: z.array(ClaimSourceSchema).default([]),
  confidence: ClaimConfidenceSchema.default('medium'),
  verifiedByUser: z.boolean().default(false),
});
export type Claim = z.infer<typeof ClaimSchema>;

export const ActorKindSchema = z.enum(['stickman', 'cavalry', 'horse']);
export type ActorKind = z.infer<typeof ActorKindSchema>;

export const ActorPoseSchema = z.enum(['walk', 'push', 'run', 'fall', 'point', 'idle', 'gallop']);
export type ActorPose = z.infer<typeof ActorPoseSchema>;

export const ActorKeyframeValueSchema = z.object({
  x: z.number(),
  y: z.number(),
  pose: ActorPoseSchema,
  flip: z.boolean().default(false),
});

export const ActorSchema = z.object({
  id: z.string().min(1),
  kind: ActorKindSchema.default('stickman'),
  pose: ActorPoseSchema,
  x: z.number(),
  y: z.number(),
  height: z.number().positive(),
  color: z.string().min(1),
  flip: z.boolean().default(false),
  track: createKeyframesSchema(ActorKeyframeValueSchema).default([]),
});
export type Actor = z.infer<typeof ActorSchema>;

export const GeoJsonPolygonSchema = z.object({
  type: z.enum(['Polygon', 'MultiPolygon']),
  coordinates: z.unknown(),
});

export const RegionSchema = z.object({
  id: z.string().min(1),
  label: z.string().optional(),
  geometry: z.union([
    GeoJsonPolygonSchema,
    z.object({
      ref: z.string().min(1),
    }),
  ]),
  fill: z.string().min(1),
  stroke: z.string().optional(),
  reveal: z.object({
    mode: z.enum(['sweep', 'fade', 'instant']),
    from: z.union([z.enum(['east', 'west', 'north', 'south']), z.number()]).default('east'),
    start: z.number().min(0),
    end: z.number().min(0),
  }),
});
export type Region = z.infer<typeof RegionSchema>;

export const ArrowSchema = z.object({
  path: z.array(LonLatSchema).min(2),
  start: z.number().min(0),
  end: z.number().min(0),
  color: z.string().min(1),
});
export type Arrow = z.infer<typeof ArrowSchema>;

export const MarkerSchema = z.object({
  lonlat: LonLatSchema,
  label: z.string().min(1),
  kind: z.enum(['city', 'battle', 'capital', 'port']).default('city'),
});
export type Marker = z.infer<typeof MarkerSchema>;

export const MapCameraValueSchema = z.object({
  center: LonLatSchema,
  zoom: z.number().positive(),
});

export const MapTemplateDataSchema = z.object({
  basemap: z.union([z.enum(['europe', 'eurasia', 'world']), z.object({ bbox: BBoxSchema })]),
  projection: z.enum(['mercator', 'naturalEarth1', 'equirectangular']).default('mercator'),
  header: z.object({
    text: z.string(),
    sub: z.string().default(''),
  }),
  regions: z.array(RegionSchema).default([]),
  arrows: z.array(ArrowSchema).default([]),
  markers: z.array(MarkerSchema).default([]),
  actors: z.array(ActorSchema).default([]),
  camera: createKeyframesSchema(MapCameraValueSchema).default([]),
  stamp: z
    .object({
      text: z.string().min(1),
      delay: z.number().min(0).default(1.5),
    })
    .optional(),
  isHypothetical: z.boolean().default(false),
});
export type MapTemplateData = z.infer<typeof MapTemplateDataSchema>;

export const SplitPanelSchema = z.object({
  theme: z.enum(['red', 'gold', 'blue']),
  heading: z.string(),
  sub: z.string().default(''),
  prop: z.enum(['boulder', 'flag', 'none']).default('boulder'),
  propLabel: z.object({
    mode: z.enum(['text', 'counter']),
    text: z.string().optional(),
    from: z.number().optional(),
    to: z.number().optional(),
    prefix: z.string().optional(),
    format: z.enum(['dot', 'comma', 'plain']).default('dot'),
  }),
  actors: z.array(ActorSchema).default([]),
  progress: createKeyframesSchema(z.number()).default([]),
});
export type SplitPanel = z.infer<typeof SplitPanelSchema>;

export const SplitTemplateDataSchema = z.object({
  banner: z.string().optional(),
  top: SplitPanelSchema,
  bottom: SplitPanelSchema,
  vsBadge: z.boolean().default(true),
  isHypothetical: z.boolean().default(false),
});
export type SplitTemplateData = z.infer<typeof SplitTemplateDataSchema>;

export const CalloutSchema = z.object({
  x: z.number(),
  y: z.number(),
  text: z.string(),
  color: z.string().default('#ffffff'),
  start: z.number().min(0).default(0),
});

export const StickmanPropSchema = z.object({
  kind: z.enum(['flag', 'boulder', 'spear', 'scroll']),
  x: z.number(),
  y: z.number(),
  color: z.string().default('#b3261e'),
  label: z.string().optional(),
});

export const StickmanTemplateDataSchema = z.object({
  background: z.enum(['map', 'plain', 'ref']).default('plain'),
  actors: z.array(ActorSchema).default([]),
  callouts: z.array(CalloutSchema).default([]),
  props: z.array(StickmanPropSchema).default([]),
  isHypothetical: z.boolean().default(false),
});
export type StickmanTemplateData = z.infer<typeof StickmanTemplateDataSchema>;

export const BigtextLineSchema = z.object({
  text: z.string(),
  size: z.number().positive().default(56),
  color: z.string().default('#ffffff'),
  enter: z.enum(['pop', 'slide', 'type']).default('pop'),
});

export const BigtextTemplateDataSchema = z.object({
  lines: z.array(BigtextLineSchema).min(1),
  backdrop: z.string().default('#140c0a'),
  isHypothetical: z.boolean().default(false),
});
export type BigtextTemplateData = z.infer<typeof BigtextTemplateDataSchema>;

export const TerraRegionSchema = RegionSchema.extend({
  hatched: z.boolean().default(false),
  glow: z.boolean().default(false),
});
export type TerraRegion = z.infer<typeof TerraRegionSchema>;

export const TerraTemplateDataSchema = z.object({
  basemap: z.union([z.enum(['europe', 'eurasia', 'world']), z.object({ bbox: BBoxSchema })]),
  projection: z.enum(['mercator', 'naturalEarth1', 'equirectangular']).default('mercator'),
  terrainStyle: z.enum(['slate', 'olive', 'desert']).default('slate'),
  hookLines: z
    .array(
      z.object({
        text: z.string(),
        color: z.string().default('#ffffff'),
      }),
    )
    .default([]),
  regions: z.array(TerraRegionSchema).default([]),
  corridors: z
    .array(
      z.object({
        path: z.array(LonLatSchema).min(2),
        start: z.number().min(0),
        end: z.number().min(0),
        color: z.string().default('#ffe600'),
        label: z.string().optional(),
      }),
    )
    .default([]),
  seaLabels: z
    .array(
      z.object({
        lonlat: LonLatSchema,
        text: z.string(),
      }),
    )
    .default([]),
  callouts: z
    .array(
      z.object({
        lonlat: LonLatSchema,
        text: z.string(),
        variant: z.enum(['badge', 'pill']).default('pill'),
      }),
    )
    .default([]),
  counter: z
    .object({
      from: z.number().default(0),
      to: z.number(),
      suffix: z.string().default(''),
      label: z.string().optional(),
      start: z.number().min(0).default(0.6),
    })
    .optional(),
  camera: createKeyframesSchema(MapCameraValueSchema).default([]),
  isHypothetical: z.boolean().default(false),
});
export type TerraTemplateData = z.infer<typeof TerraTemplateDataSchema>;

export const DioramaCharacterSchema = z.object({
  id: z.string().min(1),
  avatar: z.enum(['rooster', 'chibi_soldier', 'chibi_scholar', 'chibi_civilian']),
  x: z.number(),
  y: z.number(),
  scale: z.number().positive().default(1),
  flip: z.boolean().default(false),
  bubble: z.enum(['none', '!', '?']).default('none'),
  label: z.string().optional(),
  track: createKeyframesSchema(
    z.object({
      x: z.number(),
      y: z.number(),
      flip: z.boolean().default(false),
    }),
  ).default([]),
});
export type DioramaCharacter = z.infer<typeof DioramaCharacterSchema>;

export const DioramaTemplateDataSchema = z.object({
  backdrop: z.enum(['meadow', 'twilight', 'blueprint_grid']).default('meadow'),
  tacticalLines: z
    .array(
      z.object({
        points: z.array(z.tuple([z.number(), z.number()])).min(2),
        color: z.string().default('#ffe042'),
        start: z.number().min(0).default(0.3),
        end: z.number().min(0).default(2.5),
      }),
    )
    .default([]),
  props: z
    .array(
      z.object({
        kind: z.enum(['tent', 'fort', 'ship', 'cloud', 'tree', 'mountain']),
        x: z.number(),
        y: z.number(),
        scale: z.number().positive().default(1),
        label: z.string().optional(),
      }),
    )
    .default([]),
  characters: z.array(DioramaCharacterSchema).default([]),
  stamp: z
    .object({
      text: z.string(),
      color: z.string().default('#e11d38'),
      start: z.number().min(0).default(0.8),
    })
    .optional(),
  rewardPill: z
    .object({
      text: z.string(),
      start: z.number().min(0).default(1.2),
    })
    .optional(),
  punchSubtitle: z
    .object({
      words: z.array(
        z.object({
          text: z.string(),
          highlight: z.boolean().default(false),
        }),
      ),
    })
    .optional(),
  isHypothetical: z.boolean().default(false),
});
export type DioramaTemplateData = z.infer<typeof DioramaTemplateDataSchema>;

export const TransitionInSchema = z.object({
  type: z.enum(['cut', 'fade', 'wipe', 'slide', 'zoom']),
  duration: z.number().min(0).max(2).default(0.45),
});

export const NarrationSchema = z.object({
  text: z.string(),
  claims: z.array(ClaimSchema).default([]),
});

const BaseSceneSchema = z.object({
  id: z.string().min(1),
  start: z.number().min(0).default(0),
  duration: z.number().positive(),
  narration: NarrationSchema,
  caption: z.string().optional(),
  transitionIn: TransitionInSchema.optional(),
});

export const SceneSchema = z.discriminatedUnion('template', [
  BaseSceneSchema.extend({
    template: z.literal('map'),
    data: MapTemplateDataSchema,
  }),
  BaseSceneSchema.extend({
    template: z.literal('split'),
    data: SplitTemplateDataSchema,
  }),
  BaseSceneSchema.extend({
    template: z.literal('stickman'),
    data: StickmanTemplateDataSchema,
  }),
  BaseSceneSchema.extend({
    template: z.literal('bigtext'),
    data: BigtextTemplateDataSchema,
  }),
  BaseSceneSchema.extend({
    template: z.literal('terra'),
    data: TerraTemplateDataSchema,
  }),
  BaseSceneSchema.extend({
    template: z.literal('diorama'),
    data: DioramaTemplateDataSchema,
  }),
]);
export type Scene = z.infer<typeof SceneSchema>;

export const StyleTokensSchema = z.object({
  mapSkin: z.enum(['parchment', 'dark', 'blueprint']).default('parchment'),
  fontFamily: z.string().default('"Be Vietnam Pro", system-ui, sans-serif'),
  accentColor: z.string().default('#b3261e'),
});

export const ProjectSchema = z.object({
  schemaVersion: z.literal(1),
  meta: z.object({
    title: z.string().min(1),
    topic: z.string().min(1),
    lang: AppLangSchema.default('vi'),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
  }),
  format: z.object({
    width: z.number().int().positive().default(1080),
    height: z.number().int().positive().default(1920),
    fps: z.number().int().positive().default(30),
  }),
  style: StyleTokensSchema,
  scenes: z.array(SceneSchema).min(1),
  audio: z.object({
    voice: z.object({
      provider: z.string().default('none'),
      voiceId: z.string().default(''),
    }),
    music: z
      .object({
        path: z.string(),
        volume: z.number().min(0).max(1).default(0.15),
        duckDb: z.number().max(0).default(-12),
      })
      .optional(),
  }),
  subtitles: z.object({
    mode: z.enum(['sentence', 'word']).default('sentence'),
    style: z
      .object({
        fontSize: z.number().positive().default(21),
        bgColor: z.string().default('rgba(0,0,0,0.72)'),
        textColor: z.string().default('#ffffff'),
      })
      .default({ fontSize: 21, bgColor: 'rgba(0,0,0,0.72)', textColor: '#ffffff' }),
  }),
  disclosures: z.object({
    whatIfLabel: z.boolean().default(true),
    aiIllustrationNote: z.boolean().default(true),
  }),
});
export type Project = z.infer<typeof ProjectSchema>;

/**
 * Recomputes each scene's `start` timestamp sequentially from preceding durations.
 */
export function computeSceneStarts(scenes: readonly Scene[]): Scene[] {
  let cursor = 0;
  return scenes.map((scene) => {
    const updated: Scene = { ...scene, start: cursor };
    cursor += scene.duration;
    return updated;
  });
}

export function getProjectDuration(project: Pick<Project, 'scenes'>): number {
  return project.scenes.reduce((sum, s) => sum + s.duration, 0);
}
