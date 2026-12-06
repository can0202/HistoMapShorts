import {
  LOGICAL_H,
  LOGICAL_W,
  evaluateKeyframes,
  lerp,
  type StickmanTemplateData,
} from '@histomap/core';
import { drawActor, drawLine } from '../rig/stickman.js';
import { drawText } from '../text.js';
import type { TemplateModule } from './types.js';

export const stickmanTemplate: TemplateModule<StickmanTemplateData> = {
  draw(ctx, data, localT, env) {
    // Backdrop
    if (data.background === 'map') {
      const g = ctx.createRadialGradient(270, 480, 120, 270, 480, 640);
      g.addColorStop(0, '#e6d3a6');
      g.addColorStop(1, '#a98a55');
      ctx.fillStyle = g;
    } else if (data.background === 'ref') {
      ctx.fillStyle = '#151922';
    } else {
      ctx.fillStyle = '#14110e';
    }
    ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

    // Ground horizon line
    const floorY = 660;
    ctx.strokeStyle = data.background === 'map' ? '#4a331588' : '#ffffff33';
    ctx.lineWidth = 3;
    drawLine(ctx, 40, floorY, LOGICAL_W - 40, floorY);

    // Props
    for (const prop of data.props) {
      ctx.save();
      if (prop.kind === 'flag') {
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 3;
        drawLine(ctx, prop.x, prop.y, prop.x, prop.y - 110);
        ctx.fillStyle = prop.color;
        ctx.beginPath();
        ctx.moveTo(prop.x, prop.y - 110);
        ctx.lineTo(prop.x + 48, prop.y - 90);
        ctx.lineTo(prop.x, prop.y - 72);
        ctx.closePath();
        ctx.fill();
      } else if (prop.kind === 'boulder') {
        ctx.fillStyle = '#5b4b3a';
        ctx.strokeStyle = prop.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(prop.x, prop.y - 40, 40, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (prop.kind === 'spear') {
        ctx.strokeStyle = prop.color;
        ctx.lineWidth = 3;
        drawLine(ctx, prop.x, prop.y, prop.x + 20, prop.y - 100);
      } else {
        ctx.fillStyle = '#efe0b8';
        ctx.fillRect(prop.x - 24, prop.y - 40, 48, 32);
      }
      if (prop.label) {
        drawText(ctx, prop.label, prop.x, prop.y + 24, {
          size: 16,
          color: '#ffffff',
          align: 'center',
          fontFamily: env.fontFamily,
        });
      }
      ctx.restore();
    }

    // Actors
    for (const actor of data.actors) {
      const state = evaluateKeyframes(
        actor.track,
        localT,
        (a, b, k) => ({
          x: lerp(a.x, b.x, k),
          y: lerp(a.y, b.y, k),
          pose: k < 0.5 ? a.pose : b.pose,
          flip: k < 0.5 ? a.flip : b.flip,
        }),
        { x: actor.x, y: actor.y, pose: actor.pose, flip: actor.flip },
      );

      drawActor(ctx, {
        kind: actor.kind,
        x: state.x,
        y: state.y,
        height: actor.height,
        phase: env.globalT * 7,
        pose: state.pose,
        color: actor.color,
        flip: state.flip,
      });
    }

    // Callouts
    for (const callout of data.callouts) {
      if (localT < callout.start) continue;
      const alpha = Math.min(1, (localT - callout.start) * 4);
      ctx.save();
      ctx.globalAlpha = alpha;
      drawText(ctx, callout.text, callout.x, callout.y, {
        size: 24,
        color: callout.color,
        align: 'center',
        maxWidth: 420,
        strokeColor: '#000000',
        fontFamily: env.fontFamily,
      });
      ctx.restore();
    }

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
