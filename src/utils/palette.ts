import type { Level, LogType } from '../types/models';

export interface Palette {
  id: string;
  name: string;
  colors: string[];
}

export const PALETTES: Palette[] = [
  { id: 'iris', name: 'Iris', colors: ['#C7C2FF', '#AAA2FF', '#8B84FF', '#6E63EF', '#4E45C4'] },
  { id: 'mood', name: 'Meadow', colors: ['#E89AA6', '#EDB48F', '#EBD08C', '#A9D3A0', '#7BC6A2'] },
  { id: 'blossom', name: 'Blossom', colors: ['#F8D3DC', '#F4B2C3', '#EE8FA8', '#E26A8B', '#C94A70'] },
  { id: 'ocean', name: 'Ocean', colors: ['#D2EAF6', '#A5D5EC', '#74BDE2', '#419FD0', '#267FAC'] },
  { id: 'forest', name: 'Forest', colors: ['#DBEDD8', '#B5DCAF', '#8AC786', '#63AC66', '#428A4C'] },
  { id: 'sunset', name: 'Sunset', colors: ['#FBE3C8', '#F8C795', '#F3A662', '#E6833B', '#C4621F'] },
  { id: 'candy', name: 'Candy', colors: ['#F3DCF8', '#E4B8F1', '#D292E6', '#BA6BD6', '#9C4AAE'] },
  { id: 'mono', name: 'Mono', colors: ['#E6E6EE', '#CBCBD9', '#A8A8B9', '#80808F', '#565666'] },
];

export const ACCENT_PRESETS = [
  { name: 'Iris', value: '#6E63EF' },
  { name: 'Lagoon', value: '#2F9C95' },
  { name: 'Coral', value: '#E2695E' },
  { name: 'Honey', value: '#C98A22' },
  { name: 'Rose', value: '#D45C87' },
  { name: 'Fern', value: '#4C8C4A' },
  { name: 'Sky', value: '#2E86C8' },
  { name: 'Plum', value: '#7D5BA6' },
] as const;

export function paletteById(id: string | undefined): Palette {
  return PALETTES.find((palette) => palette.id === id) ?? PALETTES[0];
}

export function levelsForLabels(
  labels: string[],
  type: Extract<LogType, 'rating' | 'mood' | 'yes_no' | 'multi_choice'>,
  paletteId?: string,
): Level[] {
  const colors = paletteById(paletteId).colors;
  return labels.map((label, index) => ({
    label,
    color: colors[Math.min(index, colors.length - 1)],
    value: type === 'multi_choice' ? label : type === 'yes_no' ? (index === 0 ? 1 : 0) : index + 1,
  }));
}

export function isHexColor(value: string): boolean {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value);
}

/** Mixes a colour toward white; used to keep accents readable on dark surfaces. */
export function lighten(hex: string, amount: number): string {
  const rgb = expandHex(hex);
  if (!rgb) return hex;
  return `#${rgb
    .map((channel) => Math.round(channel + (255 - channel) * amount).toString(16).padStart(2, '0'))
    .join('')}`;
}

function expandHex(hex: string): [number, number, number] | null {
  if (!isHexColor(hex)) return null;
  const clean = hex.slice(1);
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((char) => char + char)
          .join('')
      : clean;
  return [
    Number.parseInt(full.slice(0, 2), 16),
    Number.parseInt(full.slice(2, 4), 16),
    Number.parseInt(full.slice(4, 6), 16),
  ];
}

export function hexToChannels(hex: string): string | null {
  const rgb = expandHex(hex);
  return rgb ? `${rgb[0]} ${rgb[1]} ${rgb[2]}` : null;
}

export function withAlpha(hex: string, alpha: number): string {
  const rgb = expandHex(hex);
  if (!rgb) return `rgba(110, 99, 239, ${alpha})`;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

/** Picks near-white or near-black text for a colored surface. */
export function readableInk(hex: string): string {
  const luminance = luminanceOf(hex);
  if (luminance === null) return '#171821';
  // 0.18 is where black and white text have equal contrast; pastels get dark ink.
  return luminance > 0.18 ? '#171821' : '#FFFFFF';
}

/** Accent buttons keep white text until the accent is genuinely pale. */
export function accentInk(hex: string): string {
  const luminance = luminanceOf(hex);
  if (luminance === null) return '#FFFFFF';
  return luminance > 0.55 ? '#171821' : '#FFFFFF';
}

function luminanceOf(hex: string): number | null {
  const rgb = expandHex(hex);
  if (!rgb) return null;
  const [r, g, b] = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
