import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const assetsDir = resolve(root, 'assets');
const logoPath = resolve(assetsDir, 'logo.png');
const size = 2732;
const logoSize = Math.round(size * 0.22);

mkdirSync(assetsDir, { recursive: true });

async function writeSplash(background, name) {
  const logo = await sharp(logoPath).resize(logoSize, logoSize).png().toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: logo, gravity: 'center' }])
    .png()
    .toFile(resolve(assetsDir, name));
  console.log(`wrote assets/${name}`);
}

await writeSplash('#F6F6FA', 'splash.png');
await writeSplash('#15161D', 'splash-dark.png');
