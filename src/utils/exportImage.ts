import { Capacitor } from '@capacitor/core';
import type { Entry, Log } from '../types/models';
import { blobToBase64 } from './backup';
import { dayKey, daysInMonth, monthShort, todayKey } from './dates';
import { isHexColor, readableInk } from './palette';

interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((char) => char + char)
          .join('')
      : clean;
  const value = Number.parseInt(full, 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function mix(hex: string, target: string, amount: number): string {
  const a = hexToRgb(hex);
  const b = hexToRgb(target);
  const channel = (x: number, y: number) => Math.round(x + (y - x) * amount).toString(16).padStart(2, '0');
  return `#${channel(a.r, b.r)}${channel(a.g, b.g)}${channel(a.b, b.b)}`;
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

/** The same colour rules as the on-screen grid, but as real CSS colours. */
export function resolveCellColor(log: Log, entry: Entry | undefined, accent: string): string | null {
  if (!entry) return null;
  if (log.type === 'number') {
    const numeric = typeof entry.value === 'number' ? entry.value : Number(entry.value);
    if (!Number.isFinite(numeric)) return rgba(accent, 0.4);
    const goal = log.goal && log.goal > 0 ? log.goal : Math.max(numeric, 1);
    const ratio = Math.min(1, Math.max(0.1, numeric / goal));
    return rgba(accent, 0.18 + ratio * 0.72);
  }
  if (log.type === 'text') {
    return typeof entry.value === 'string' && entry.value.trim() ? rgba(accent, 0.55) : null;
  }
  if (log.type === 'multi_choice') {
    const values = Array.isArray(entry.value) ? entry.value.map(String) : [];
    return log.levels.find((level) => values.includes(String(level.value)))?.color ?? null;
  }
  return log.levels.find((level) => String(level.value) === String(entry.value))?.color ?? null;
}

function drawLogo(context: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  const radius = size * 0.24;
  roundedRect(context, x, y, size, size, radius);
  context.fillStyle = '#15161D';
  context.fill();
  const cell = size * 0.25;
  const gap = size * 0.06;
  const start = x + size * 0.2;
  const colors = ['#8B84FF', '#C9C6FF', '#F2B8A2', '#7ED9C3'];
  colors.forEach((color, index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    roundedRect(context, start + column * (cell + gap), start + row * (cell + gap), cell, cell, size * 0.06);
    context.fillStyle = color;
    context.fill();
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/**
 * Browser downloads are unreliable in an Android WebView. On native, write the
 * file into the app cache and hand it to the Android share sheet instead, which
 * lets the user save it to Files, Drive, email, and so on.
 */
export async function saveBlob(blob: Blob, filename: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) {
    downloadBlob(blob, filename);
    return;
  }

  const [{ Filesystem, Directory }, { Share }] = await Promise.all([
    import('@capacitor/filesystem'),
    import('@capacitor/share'),
  ]);
  const data = await blobToBase64(blob);
  const { uri } = await Filesystem.writeFile({
    path: filename,
    data,
    directory: Directory.Cache,
  });

  try {
    await Share.share({ title: filename, url: uri, dialogTitle: 'Save or share' });
  } catch (cause) {
    // Dismissing the share sheet is not an export failure; the file is already
    // in the cache and can be exported again.
    if (cause instanceof Error && /cancel/i.test(cause.message)) return;
    throw cause;
  }
}

export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Could not create the PNG.'));
    }, 'image/png');
  });
}

export interface YearImageOptions {
  log: Log;
  year: number;
  entries: Map<string, Entry>;
  accent: string;
}

/** Draws a high-resolution year grid poster. No html2canvas, just canvas. */
export function renderYearGrid({ log, year, entries, accent }: YearImageOptions): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 2380;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available in this browser.');

  context.fillStyle = '#F6F6FA';
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = '#1E1F2B';
  context.font = '800 54px Nunito, Segoe UI, sans-serif';
  context.fillText(`${year} in pixels`, 90, 140);
  context.fillStyle = '#6C6E84';
  context.font = '600 25px Nunito, Segoe UI, sans-serif';
  context.fillText(`${log.name} · ${entries.size} days logged`, 90, 188);

  const today = todayKey();
  const gridLeft = 156;
  const gridTop = 260;
  const cell = 58;
  const step = 64;
  const radius = 12;

  context.font = '800 18px Nunito, Segoe UI, sans-serif';
  context.textAlign = 'center';
  context.fillStyle = '#8A8CA1';
  for (let month = 0; month < 12; month += 1) {
    context.fillText(monthShort(month).toUpperCase(), gridLeft + month * step + cell / 2, gridTop - 18);
  }

  context.textAlign = 'right';
  for (let day = 1; day <= 31; day += 1) {
    if (day === 1 || day % 5 === 0) {
      context.fillStyle = '#8A8CA1';
      context.font = '700 16px Nunito, Segoe UI, sans-serif';
      context.fillText(String(day), gridLeft - 18, gridTop + (day - 1) * step + cell / 2 + 6);
    }
  }
  context.textAlign = 'left';

  for (let month = 0; month < 12; month += 1) {
    const total = daysInMonth(year, month);
    for (let day = 1; day <= 31; day += 1) {
      const x = gridLeft + month * step;
      const y = gridTop + (day - 1) * step;
      if (day > total) continue;
      const key = dayKey(year, month, day);
      const color = resolveCellColor(log, entries.get(key), accent);
      roundedRect(context, x, y, cell, cell, radius);
      context.fillStyle = color ?? '#E9E9F1';
      context.fill();
      if (key === today) {
        roundedRect(context, x - 3, y - 3, cell + 6, cell + 6, radius + 3);
        context.strokeStyle = accent;
        context.lineWidth = 4;
        context.stroke();
      }
    }
  }

  const legendY = gridTop + 31 * step + 46;
  context.font = '700 20px Nunito, Segoe UI, sans-serif';
  context.fillStyle = '#6C6E84';
  const levels = log.levels.slice(0, 5);
  if (levels.length > 0) {
    let x = 90;
    for (const level of levels) {
      roundedRect(context, x, legendY - 18, 26, 26, 7);
      context.fillStyle = level.color;
      context.fill();
      context.fillStyle = '#6C6E84';
      context.fillText(level.label.slice(0, 14), x + 36, legendY + 3);
      x += Math.max(140, context.measureText(level.label).width + 80);
    }
  }

  drawLogo(context, 90, legendY + 58, 58);
  context.fillStyle = '#8A8CA1';
  context.font = '600 20px Nunito, Segoe UI, sans-serif';
  context.fillText('PixelYear · made on this device', 166, legendY + 96);

  return canvas;
}

export interface ReviewImageData {
  year: number;
  accent: string;
  log: Log;
  entries: Map<string, Entry>;
  tiles: Array<{ label: string; value: string }>;
  headline: string;
}

/** A social-ready 1080×1350 review card, drawn without any third-party service. */
export function renderReviewCard({ year, accent, log, entries, tiles, headline }: ReviewImageData): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available in this browser.');

  const base = isHexColor(accent) ? accent : '#6E63EF';
  const background = context.createLinearGradient(0, 0, 1080, 1350);
  background.addColorStop(0, mix(base, '#FFFFFF', 0.86));
  background.addColorStop(1, mix(base, '#FFFFFF', 0.96));
  context.fillStyle = background;
  context.fillRect(0, 0, 1080, 1350);

  roundedRect(context, 0, 0, 1080, 1350, 0);
  context.fillStyle = mix(base, '#FFFFFF', 0.9);
  context.globalAlpha = 0.35;
  context.fillRect(0, 0, 1080, 1350);
  context.globalAlpha = 1;

  drawLogo(context, 72, 64, 62);
  context.fillStyle = '#1E1F2B';
  context.font = '800 24px Nunito, Segoe UI, sans-serif';
  context.fillText('PixelYear', 150, 104);
  context.fillStyle = mix(base, '#1E1F2B', 0.15);
  context.font = '800 120px Nunito, Segoe UI, sans-serif';
  context.fillText(String(year), 72, 268);

  context.fillStyle = '#1E1F2B';
  context.font = '800 34px Nunito, Segoe UI, sans-serif';
  const lines = headline.split('\n');
  lines.forEach((line, index) => context.fillText(line, 72, 334 + index * 44));

  const tileWidth = 448;
  tiles.slice(0, 4).forEach((tile, index) => {
    const x = 72 + (index % 2) * (tileWidth + 32);
    const y = 440 + Math.floor(index / 2) * 128;
    roundedRect(context, x, y, tileWidth, 108, 24);
    context.fillStyle = 'rgba(255,255,255,0.72)';
    context.fill();
    context.fillStyle = '#6C6E84';
    context.font = '800 18px Nunito, Segoe UI, sans-serif';
    context.fillText(tile.label.toUpperCase(), x + 26, y + 36);
    context.fillStyle = '#1E1F2B';
    context.font = '800 42px Nunito, Segoe UI, sans-serif';
    context.fillText(tile.value, x + 26, y + 84);
  });

  const gridTop = 760;
  roundedRect(context, 72, gridTop - 34, 936, 470, 30);
  context.fillStyle = 'rgba(255,255,255,0.6)';
  context.fill();

  const cell = 50;
  const step = 60;
  const left = 120;
  const top = gridTop + 18;
  context.font = '800 14px Nunito, Segoe UI, sans-serif';
  context.textAlign = 'center';
  context.fillStyle = '#8A8CA1';
  for (let month = 0; month < 12; month += 1) {
    context.fillText(monthShort(month).toUpperCase(), left + month * step + cell / 2, top - 10);
  }
  context.textAlign = 'left';

  for (let month = 0; month < 12; month += 1) {
    const total = daysInMonth(year, month);
    for (let day = 1; day <= 31; day += 1) {
      if (day > total) continue;
      const key = dayKey(year, month, day);
      const color = resolveCellColor(log, entries.get(key), base);
      roundedRect(context, left + month * step, top + (day - 1) * step, cell, cell, 9);
      context.fillStyle = color ?? 'rgba(30,31,43,0.08)';
      context.fill();
    }
  }

  const primary = log.levels[log.levels.length - 1]?.color ?? base;
  context.fillStyle = mix(base, '#1E1F2B', 0.25);
  context.font = '800 24px Nunito, Segoe UI, sans-serif';
  context.fillText(`${log.name} · ${entries.size} pixels`, 72, 1244);
  context.fillStyle = '#8A8CA1';
  context.font = '600 19px Nunito, Segoe UI, sans-serif';
  context.fillText('Stored only on this device. No cloud, no tracking.', 72, 1280);

  roundedRect(context, 900, 1216, 32, 32, 9);
  context.fillStyle = primary;
  context.fill();

  return canvas;
}

/** Icon art is also generated here, keeping the brand in one place. */
export function renderAppIcon(size: number, maskable: boolean): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available.');

  context.fillStyle = '#15161D';
  context.fillRect(0, 0, size, size);

  const padding = maskable ? size * 0.22 : size * 0.16;
  const inner = size - padding * 2;
  const gap = inner * 0.07;
  const cell = (inner - gap) / 2;
  const radius = cell * 0.24;
  const colors = ['#8B84FF', '#C9C6FF', '#F2B8A2', '#7ED9C3'];

  colors.forEach((color, index) => {
    const x = padding + (index % 2) * (cell + gap);
    const y = padding + Math.floor(index / 2) * (cell + gap);
    roundedRect(context, x, y, cell, cell, radius);
    context.fillStyle = color;
    context.fill();
  });

  // The offset "pixel" in the bottom-right tile is the brand's small mark.
  const accentX = padding + cell + gap + cell * 0.22;
  const accentY = padding + cell + gap + cell * 0.22;
  roundedRect(context, accentX, accentY, cell * 0.48, cell * 0.48, cell * 0.14);
  context.fillStyle = '#15161D';
  context.globalAlpha = 0.28;
  context.fill();
  context.globalAlpha = 1;

  return canvas;
}

export function todayLabel(): string {
  return todayKey();
}

export function contrastFor(hex: string): string {
  return readableInk(hex);
}
