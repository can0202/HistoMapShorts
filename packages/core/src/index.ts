export {
  AppLangSchema,
  DEFAULT_FPS,
  EXPORT_H,
  EXPORT_SCALE,
  EXPORT_W,
  LOGICAL_H,
  LOGICAL_W,
  SAFE_AREA_LOGICAL,
  SAFE_AREA_RATIO,
  SUPPORTED_LANGS,
} from './constants.js';
export type { AppLang } from './constants.js';

export {
  EaseTypeSchema,
  applyEase,
  clamp01,
  createKeyframesSchema,
  evaluateKeyframes,
  lerp,
  lerpZoom,
} from './interpolation.js';
export type { EaseType, Keyframe } from './interpolation.js';

export {
  ActorKindSchema,
  ActorPoseSchema,
  ActorSchema,
  ArrowSchema,
  BBoxSchema,
  BigtextTemplateDataSchema,
  ClaimConfidenceSchema,
  ClaimSchema,
  DioramaCharacterSchema,
  DioramaTemplateDataSchema,
  LonLatSchema,
  MapTemplateDataSchema,
  MarkerSchema,
  ProjectSchema,
  RegionSchema,
  SceneSchema,
  SplitPanelSchema,
  SplitTemplateDataSchema,
  StickmanTemplateDataSchema,
  StyleTokensSchema,
  TerraRegionSchema,
  TerraTemplateDataSchema,
  computeSceneStarts,
  getProjectDuration,
} from './schema.js';
export type {
  Actor,
  ActorKind,
  ActorPose,
  Arrow,
  BBox,
  BigtextTemplateData,
  Claim,
  ClaimConfidence,
  DioramaCharacter,
  DioramaTemplateData,
  LonLat,
  MapTemplateData,
  Marker,
  Project,
  Region,
  Scene,
  SplitPanel,
  SplitTemplateData,
  StickmanTemplateData,
  TerraRegion,
  TerraTemplateData,
} from './schema.js';

export {
  VI_WORDS_PER_SEC,
  countWords,
  estimateNarrationDurationSec,
  validateProject,
} from './validators.js';
export type {
  DisputedZoneCheckInput,
  ValidationCode,
  ValidationIssue,
  ValidationSeverity,
} from './validators.js';

export { MONGOL_SAMPLE_PROJECT } from './samples/mongol.js';
export { BACH_DANG_SAMPLE_PROJECT } from './samples/bachDang.js';
export {
  DIORAMA_SAMPLE_PROJECT,
  TERRA_SAMPLE_PROJECT,
} from './samples/channelTemplates.js';
