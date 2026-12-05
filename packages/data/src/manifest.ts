import { z } from 'zod';

/**
 * Manifest schema for pluggable historical region packs.
 * Packs are only bundled after license verification in docs/LICENSES_TODO.md.
 */
export const RegionPackManifestSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  license: z.string().min(1),
  source: z.string().min(1),
  year: z.number().int(),
  accuracyNote: z.string(),
});

export type RegionPackManifest = z.infer<typeof RegionPackManifestSchema>;

/**
 * Entry schema for user-editable disputed-area warning list.
 */
export const DisputedAreaEntrySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  bbox: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  note: z.string().min(1),
});

export type DisputedAreaEntry = z.infer<typeof DisputedAreaEntrySchema>;
