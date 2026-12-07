import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'public', 'icons');
const assetsDir = resolve(root, 'assets');
mkdirSync(outDir, { recursive: true });
mkdirSync(assetsDir, { recursive: true });

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
}

function encodePng(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function roundedRectHit(px, py, x, y, w, h, r) {
  if (px < x || py < y || px > x + w || py > y + h) return false;
  const cx = Math.min(Math.max(px, x + r), x + w - r);
  const cy = Math.min(Math.max(py, y + r), y + h - r);
  const dx = px - cx;
  const dy = py - cy;
  return dx * dx + dy * dy <= r * r;
}

function hex(value) {
  return [
    Number.parseInt(value.slice(1, 3), 16),
    Number.parseInt(value.slice(3, 5), 16),
    Number.parseInt(value.slice(5, 7), 16),
  ];
}

const TILES = ['#8B84FF', '#C9C6FF', '#F2B8A2', '#7ED9C3'].map(hex);
const BACKGROUND = hex('#15161D');

/** 4×4 supersampling keeps the rounded icon edges smooth without a canvas library. */
function renderIcon(size, maskable) {
  const rgba = Buffer.alloc(size * size * 4);
  const padding = size * (maskable ? 0.225 : 0.16);
  const inner = size - padding * 2;
  const gap = inner * 0.07;
  const cell = (inner - gap) / 2;
  const radius = cell * 0.24;
  const acx = padding + cell + gap + cell * 0.22;
  const acy = padding + cell + gap + cell * 0.22;
  const accentSize = cell * 0.48;
  const samples = 4;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const px = x + (sx + 0.5) / samples;
          const py = y + (sy + 0.5) / samples;
          let color = BACKGROUND;
          for (let index = 0; index < 4; index += 1) {
            const tx = padding + (index % 2) * (cell + gap);
            const ty = padding + Math.floor(index / 2) * (cell + gap);
            if (roundedRectHit(px, py, tx, ty, cell, cell, radius)) {
              color = TILES[index];
              if (roundedRectHit(px, py, acx, acy, accentSize, accentSize, accentSize * 0.3)) {
                color = [
                  Math.round(color[0] * 0.72 + BACKGROUND[0] * 0.28),
                  Math.round(color[1] * 0.72 + BACKGROUND[1] * 0.28),
                  Math.round(color[2] * 0.72 + BACKGROUND[2] * 0.28),
                ];
              }
            }
          }
          r += color[0];
          g += color[1];
          b += color[2];
        }
      }
      const count = samples * samples;
      const offset = (y * size + x) * 4;
      rgba[offset] = Math.round(r / count);
      rgba[offset + 1] = Math.round(g / count);
      rgba[offset + 2] = Math.round(b / count);
      rgba[offset + 3] = 255;
    }
  }

  return encodePng(size, size, rgba);
}

const targets = [
  ['icon-192.png', 192, false],
  ['icon-512.png', 512, false],
  ['maskable-192.png', 192, true],
  ['maskable-512.png', 512, true],
  ['apple-touch-icon.png', 180, false],
];

for (const [name, size, maskable] of targets) {
  writeFileSync(resolve(outDir, name), renderIcon(size, maskable));
  console.log(`wrote public/icons/${name}`);
}

// Native launcher source. @capacitor/assets needs at least 1024×1024.
writeFileSync(resolve(assetsDir, 'logo.png'), renderIcon(1024, false));
console.log('wrote assets/logo.png');
