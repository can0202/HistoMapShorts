import type { Project } from '@histomap/core';

/**
 * Generates a plain-text `sources.txt` summary of all historical claims and citations in a project.
 */
export function generateSourcesTxt(project: Project): string {
  const lines: string[] = [
    `Title: ${project.meta.title}`,
    `Topic: ${project.meta.topic}`,
    `Generated: ${new Date().toISOString()}`,
    '',
    '=== SOURCES & CLAIMS ===',
  ];

  let claimCount = 0;
  project.scenes.forEach((scene, idx) => {
    if (scene.narration.claims.length === 0) return;
    lines.push('');
    lines.push(`[Scene ${String(idx + 1)}: ${scene.id}]`);
    for (const claim of scene.narration.claims) {
      claimCount++;
      const yearStr = claim.year !== undefined ? ` (${String(claim.year)})` : '';
      const status = claim.verifiedByUser ? 'VERIFIED' : 'UNVERIFIED';
      lines.push(`- ${claim.text}${yearStr} [${claim.confidence.toUpperCase()} | ${status}]`);
      if (claim.sources.length === 0) {
        lines.push('  * (No source URL provided)');
      } else {
        for (const src of claim.sources) {
          lines.push(`  * ${src.title}: ${src.url}`);
        }
      }
    }
  });

  if (claimCount === 0) {
    lines.push('');
    lines.push('(No structured claims recorded in this project.)');
  }

  if (project.disclosures.aiIllustrationNote) {
    lines.push('');
    lines.push('Note: Maps and animations are illustrative visualizations generated from data.');
  }

  return lines.join('\n');
}
