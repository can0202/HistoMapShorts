import { LOGICAL_H, LOGICAL_W, applyEase, clamp01, type BigtextTemplateData } from '@histomap/core';
import { drawText } from '../text.js';
import type { TemplateModule } from './types.js';

export const bigtextTemplate: TemplateModule<BigtextTemplateData> = {
  draw(ctx, data, localT, env) {
    ctx.fillStyle = data.backdrop;
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    const count = data.lines.length;
    const lineGap = 86;
    const startY = LOGICAL_H / 2 - ((count - 1) * lineGap) / 2;

    data.lines.forEach((line, idx) => {
      const delay = idx * 0.25;
      if (localT < delay) return;

      const progress = clamp01((localT - delay) / 0.45);
      const eased = applyEase(progress, 'outBack');
      const y = startY + idx * lineGap;

      ctx.save();
      if (line.enter === 'pop') {
        const sc = 0.6 + 0.4 * eased;
        ctx.translate(LOGICAL_W / 2, y);
        ctx.scale(sc, sc);
        drawText(ctx, line.text, 0, 0, {
          size: line.size,
          color: line.color,
          align: 'center',
          maxWidth: 460,
          strokeColor: '#000000',
          fontFamily: env.fontFamily,
        });
      } else if (line.enter === 'slide') {
        const offsetY = (1 - applyEase(progress, 'out')) * 40;
        ctx.globalAlpha = applyEase(progress, 'out');
        drawText(ctx, line.text, LOGICAL_W / 2, y + offsetY, {
          size: line.size,
          color: line.color,
          align: 'center',
          maxWidth: 460,
          strokeColor: '#000000',
          fontFamily: env.fontFamily,
        });
      } else {
        const chars = Math.max(1, Math.ceil(line.text.length * progress));
        drawText(ctx, line.text.slice(0, chars), LOGICAL_W / 2, y, {
          size: line.size,
          color: line.color,
          align: 'center',
          maxWidth: 460,
          strokeColor: '#000000',
          fontFamily: env.fontFamily,
        });
      }
      ctx.restore();
    });

    if (data.isHypothetical && env.whatIfLabel) {
      ctx.save();
      ctx.fillStyle = 'rgba(179, 38, 30, 0.9)';
      ctx.beginPath();
      ctx.roundRect(388, 128, 124, 28, 6);
      ctx.fill();
      drawText(ctx, 'GIẢ ĐỊNH', 450, 148, {
        size: 14,
        color: '#ffffff',
        align: 'center',
        fontFamily: env.fontFamily,
      });
      ctx.restore();
    }
  },
};
