/**
 * Slate — crisp vector-on-canvas preview card exporter (2x/3x PNG).
 * Renders a faithful Telegram showcase card directly to Canvas so it never
 * fails due to SVG foreignObject tainting or missing browser fonts.
 */

import { isDarkColor } from './color';
import type { Palette, PreviewViewMode, Wallpaper } from './types';
import { rasterizeWallpaper } from './wallpaper';
import { base64ToUint8Array, downloadBlob } from './zip';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawChatMessages(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  x: number,
  y: number,
  w: number,
) {
  const pad = 16;
  // Date pill
  ctx.font = '600 11px "DM Sans", sans-serif';
  const pillW = 60;
  roundRect(ctx, x + (w - pillW) / 2, y + 12, pillW, 22, 11);
  ctx.fillStyle = p.serviceBg || p.bgElevated;
  ctx.fill();
  ctx.fillStyle = p.serviceText || p.textPrimary;
  ctx.textAlign = 'center';
  ctx.fillText('Today', x + w / 2, y + 27);
  ctx.textAlign = 'left';

  // Incoming bubble
  const inW = Math.min(w - pad * 3, 270);
  roundRect(ctx, x + pad, y + 48, inW, 64, 14);
  ctx.fillStyle = p.bubbleInBg;
  ctx.fill();
  ctx.font = '400 13px "DM Sans", sans-serif';
  ctx.fillStyle = p.bubbleInText;
  ctx.fillText('Just pushed the updated Telegram', x + pad + 12, y + 70);
  ctx.fillText('theme build. Much calmer now.', x + pad + 12, y + 89);
  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.fillStyle = p.bubbleInTime;
  ctx.textAlign = 'right';
  ctx.fillText('11:40', x + pad + inW - 10, y + 104);
  ctx.textAlign = 'left';

  // Outgoing bubble with reply bar
  const outW = Math.min(w - pad * 3, 260);
  const outX = x + w - pad - outW;
  roundRect(ctx, outX, y + 124, outW, 88, 14);
  ctx.fillStyle = p.bubbleOutBg;
  ctx.fill();
  roundRect(ctx, outX + 12, y + 134, 3, 30, 1.5);
  ctx.fillStyle = p.bubbleOutReplyBar || p.accentPrimary;
  ctx.fill();
  ctx.font = '600 11px "DM Sans", sans-serif';
  ctx.fillStyle = p.bubbleOutLink || p.accentPrimary;
  ctx.fillText('Nora Chen', outX + 22, y + 146);
  ctx.font = '400 11px "DM Sans", sans-serif';
  ctx.fillStyle = p.bubbleOutTime;
  ctx.fillText('updated Telegram theme build', outX + 22, y + 160);
  ctx.font = '400 13px "DM Sans", sans-serif';
  ctx.fillStyle = p.bubbleOutText;
  ctx.fillText('Looks crisp — the contrast feels', outX + 12, y + 183);
  ctx.fillText('effortless on the eyes.', outX + 12, y + 201);
  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.fillStyle = p.bubbleOutTime;
  ctx.textAlign = 'right';
  ctx.fillText('11:41 ✓✓', outX + outW - 10, y + 204);
  ctx.textAlign = 'left';

  // Incoming voice message
  const vW = Math.min(w - pad * 3, 224);
  roundRect(ctx, x + pad, y + 224, vW, 50, 14);
  ctx.fillStyle = p.bubbleInBg;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + pad + 24, y + 249, 14, 0, Math.PI * 2);
  ctx.fillStyle = p.mediaPlayBgIn || p.accentPrimary;
  ctx.fill();
  ctx.fillStyle = p.mediaPlayIconIn || p.textOnAccent;
  ctx.beginPath();
  ctx.moveTo(x + pad + 20, y + 243);
  ctx.lineTo(x + pad + 31, y + 249);
  ctx.lineTo(x + pad + 20, y + 255);
  ctx.closePath();
  ctx.fill();
  const bars = [6, 12, 8, 16, 10, 18, 13, 7, 15, 11, 14, 9, 12, 6, 10, 8, 5, 9, 13, 7];
  bars.forEach((bh, i) => {
    ctx.fillStyle = i < 9 ? p.mediaWaveActiveIn || p.accentPrimary : p.mediaWaveIn || p.textTertiary;
    roundRect(ctx, x + pad + 48 + i * 6, y + 249 - bh / 2, 3, bh, 1.5);
    ctx.fill();
  });
  ctx.font = '500 10px "JetBrains Mono", monospace';
  ctx.fillStyle = p.bubbleInTime;
  ctx.fillText('0:14', x + pad + 174, y + 253);

  // Outgoing link bubble
  const out2W = Math.min(w - pad * 3, 240);
  const out2X = x + w - pad - out2W;
  roundRect(ctx, out2X, y + 286, out2W, 56, 14);
  ctx.fillStyle = p.bubbleOutBg;
  ctx.fill();
  ctx.font = '400 13px "DM Sans", sans-serif';
  ctx.fillStyle = p.bubbleOutText;
  ctx.fillText('Exported ready for testing:', out2X + 12, y + 308);
  ctx.fillStyle = p.bubbleOutLink || p.accentPrimary;
  ctx.fillText('slate-theme.tdesktop-theme', out2X + 12, y + 327);
}

export async function captureShowcasePng(
  palette: Palette,
  wallpaper: Wallpaper,
  themeName: string,
  target: PreviewViewMode,
  stageBg: string,
  slug: string,
): Promise<boolean> {
  const scale = 2;
  const W = target === 'mobile' ? 480 : target === 'desktop' ? 920 : 1240;
  const H = 740;
  const canvas = document.createElement('canvas');
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.scale(scale, scale);

  // Stage backdrop
  ctx.fillStyle = stageBg || (isDarkColor(palette.bgPrimary) ? '#0B0E14' : '#ECEAE4');
  ctx.fillRect(0, 0, W, H);

  const wpDataUrl = await rasterizeWallpaper(wallpaper, palette, 960, 720, 'image/jpeg');
  const wpImg = await loadImg(wpDataUrl);

  const drawPhone = (px: number, py: number) => {
    const pw = 304;
    const ph = 600;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.38)';
    ctx.shadowBlur = 36;
    ctx.shadowOffsetY = 18;
    roundRect(ctx, px, py, pw, ph, 40);
    ctx.fillStyle = '#0D0F14';
    ctx.fill();
    ctx.restore();

    roundRect(ctx, px + 8, py + 8, pw - 16, ph - 16, 33);
    ctx.save();
    ctx.clip();
    ctx.fillStyle = palette.bgPrimary;
    ctx.fillRect(px + 8, py + 8, pw - 16, ph - 16);

    // Header
    ctx.fillStyle = palette.headerBg;
    ctx.fillRect(px + 8, py + 8, pw - 16, 86);
    // Dynamic island
    roundRect(ctx, px + pw / 2 - 42, py + 16, 84, 22, 11);
    ctx.fillStyle = '#050608';
    ctx.fill();

    // Avatar
    ctx.beginPath();
    ctx.arc(px + 48, py + 68, 16, 0, Math.PI * 2);
    ctx.fillStyle = palette.peerColor4 || palette.accentPrimary;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 11px "Manrope", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NC', px + 48, py + 72);
    ctx.textAlign = 'left';

    ctx.fillStyle = palette.headerText;
    ctx.font = '600 13px "Manrope", sans-serif';
    ctx.fillText('Nora Chen', px + 72, py + 65);
    ctx.fillStyle = palette.onlineDot || palette.accentPrimary;
    ctx.font = '500 11px "DM Sans", sans-serif';
    ctx.fillText('online', px + 72, py + 80);

    // Wallpaper inside chat area
    const chatY = py + 94;
    const chatH = ph - 156;
    if (wpImg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(px + 8, chatY, pw - 16, chatH);
      ctx.clip();
      const s = Math.max((pw - 16) / wpImg.width, chatH / wpImg.height);
      ctx.drawImage(
        wpImg,
        px + pw / 2 - (wpImg.width * s) / 2,
        chatY + chatH / 2 - (wpImg.height * s) / 2,
        wpImg.width * s,
        wpImg.height * s,
      );
      ctx.restore();
    }
    drawChatMessages(ctx, palette, px + 8, chatY + 8, pw - 16);

    // Input bar
    ctx.fillStyle = palette.inputBg;
    ctx.fillRect(px + 8, py + ph - 62, pw - 16, 54);
    roundRect(ctx, px + 22, py + ph - 52, pw - 82, 32, 16);
    ctx.fillStyle = palette.bgElevated;
    ctx.fill();
    ctx.fillStyle = palette.inputPlaceholder;
    ctx.font = '400 12px "DM Sans", sans-serif';
    ctx.fillText('Message', px + 36, py + ph - 32);
    ctx.beginPath();
    ctx.arc(px + pw - 36, py + ph - 36, 15, 0, Math.PI * 2);
    ctx.fillStyle = palette.accentPrimary;
    ctx.fill();

    ctx.restore();
  };

  const drawDesktop = (dx: number, dy: number) => {
    const dw = 760;
    const dh = 520;
    const listW = 240;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.34)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 16;
    roundRect(ctx, dx, dy, dw, dh, 14);
    ctx.fillStyle = palette.bgPrimary;
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRect(ctx, dx, dy, dw, dh, 14);
    ctx.clip();

    // Title bar
    ctx.fillStyle = palette.headerBg;
    ctx.fillRect(dx, dy, dw, 32);
    ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, i) => {
      ctx.beginPath();
      ctx.arc(dx + 16 + i * 16, dy + 16, 5, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
    });
    ctx.fillStyle = palette.headerSubtext;
    ctx.font = '600 11px "Manrope", sans-serif';
    ctx.fillText(`Telegram — ${themeName}`, dx + 68, dy + 20);

    // Chat list
    ctx.fillStyle = palette.listBg;
    ctx.fillRect(dx, dy + 32, listW, dh - 32);
    roundRect(ctx, dx + 12, dy + 44, listW - 24, 30, 15);
    ctx.fillStyle = palette.bgElevated;
    ctx.fill();
    ctx.fillStyle = palette.inputPlaceholder;
    ctx.font = '400 12px "DM Sans", sans-serif';
    ctx.fillText('Search', dx + 26, dy + 63);

    const chats = [
      { initials: 'NC', name: 'Nora Chen', msg: 'Just pushed the updated...', time: '11:42', active: true, badge: '3', peer: palette.peerColor4 },
      { initials: 'DC', name: 'Design Crew', msg: 'Marcus: palette looks clean', time: '10:15', active: false, peer: palette.peerColor2 },
      { initials: 'YK', name: 'Yusuf Karim', msg: 'typing...', time: '09:58', active: false, peer: palette.peerColor3 },
      { initials: 'AO', name: 'Ari Osei', msg: 'Draft: see you at 6', time: 'Tue', active: false, peer: palette.peerColor5 },
      { initials: 'SM', name: 'Saved Messages', msg: 'theme-notes.json', time: 'Mon', active: false, peer: palette.peerColor8 },
    ];
    chats.forEach((ch, idx) => {
      const ry = dy + 86 + idx * 58;
      if (ch.active) {
        roundRect(ctx, dx + 8, ry, listW - 16, 52, 10);
        ctx.fillStyle = palette.listBgActive;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(dx + 34, ry + 26, 17, 0, Math.PI * 2);
      ctx.fillStyle = ch.peer || palette.accentPrimary;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 11px "Manrope", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ch.initials, dx + 34, ry + 30);
      ctx.textAlign = 'left';

      ctx.fillStyle = ch.active ? palette.listNameActive : palette.listName;
      ctx.font = '600 12px "Manrope", sans-serif';
      ctx.fillText(ch.name, dx + 60, ry + 22);
      ctx.fillStyle = ch.active ? palette.listMessageActive : palette.listMessage;
      ctx.font = '400 11px "DM Sans", sans-serif';
      ctx.fillText(ch.msg, dx + 60, ry + 39);
      ctx.fillStyle = ch.active ? palette.listDateActive : palette.listDate;
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(ch.time, dx + listW - 18, ry + 22);
      ctx.textAlign = 'left';
    });

    // Divider
    ctx.fillStyle = palette.divider;
    ctx.fillRect(dx + listW, dy + 32, 1, dh - 32);

    // Chat header
    const cx = dx + listW + 1;
    const cw = dw - listW - 1;
    ctx.fillStyle = palette.headerBg;
    ctx.fillRect(cx, dy + 32, cw, 52);
    ctx.fillStyle = palette.headerText;
    ctx.font = '600 13px "Manrope", sans-serif';
    ctx.fillText('Nora Chen', cx + 18, dy + 54);
    ctx.fillStyle = palette.onlineDot || palette.accentPrimary;
    ctx.font = '500 11px "DM Sans", sans-serif';
    ctx.fillText('online', cx + 18, dy + 70);

    // Chat wallpaper
    const chatY = dy + 84;
    const chatH = dh - 134;
    if (wpImg) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(cx, chatY, cw, chatH);
      ctx.clip();
      const s = Math.max(cw / wpImg.width, chatH / wpImg.height);
      ctx.drawImage(
        wpImg,
        cx + cw / 2 - (wpImg.width * s) / 2,
        chatY + chatH / 2 - (wpImg.height * s) / 2,
        wpImg.width * s,
        wpImg.height * s,
      );
      ctx.restore();
    }
    drawChatMessages(ctx, palette, cx + 14, chatY + 12, cw - 28);

    // Compose bar
    ctx.fillStyle = palette.inputBg;
    ctx.fillRect(cx, dy + dh - 50, cw, 50);
    roundRect(ctx, cx + 16, dy + dh - 40, cw - 74, 30, 10);
    ctx.fillStyle = palette.bgElevated;
    ctx.fill();
    ctx.fillStyle = palette.inputPlaceholder;
    ctx.font = '400 12px "DM Sans", sans-serif';
    ctx.fillText('Write a message...', cx + 28, dy + dh - 21);
    ctx.beginPath();
    ctx.arc(cx + cw - 30, dy + dh - 25, 14, 0, Math.PI * 2);
    ctx.fillStyle = palette.accentPrimary;
    ctx.fill();

    ctx.restore();
  };

  if (target === 'mobile') {
    drawPhone((W - 304) / 2, 70);
  } else if (target === 'desktop') {
    drawDesktop((W - 760) / 2, 110);
  } else {
    drawPhone(72, 70);
    drawDesktop(416, 110);
  }

  const dataUrl = canvas.toDataURL('image/png');
  downloadBlob(base64ToUint8Array(dataUrl), `${slug}-${target}-preview.png`, 'image/png');
  return true;
}
