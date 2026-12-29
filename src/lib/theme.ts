export type Palette = { name: string; sky: string; far: string; on: string; accent: string; bar: string; lit: string };
export const PALETTES: Record<string, Palette> = {
  alert: { name: 'Red alert', sky: '#c9281a', far: '#8e170d', on: '#f4efe8', accent: '#ff6b5a', bar: '#e8392a', lit: '#f4efe8' },
  brass: { name: 'Brass hour', sky: '#d9a32b', far: '#a87613', on: '#0c0b0b', accent: '#e9b949', bar: '#d9a32b', lit: '#fff0c4' },
  canal: { name: 'Canal blue', sky: '#1f5f9e', far: '#123f6d', on: '#f4efe8', accent: '#7db8f0', bar: '#3f8ad0', lit: '#e3f1ff' },
  paper: { name: 'Paper white', sky: '#e6e1d8', far: '#b3aca0', on: '#0c0b0b', accent: '#e6e1d8', bar: '#cfc8bb', lit: '#ffffff' },
  signal: { name: 'Signal violet', sky: '#5b39b5', far: '#3b2180', on: '#f4efe8', accent: '#b9a0ff', bar: '#7f5ee0', lit: '#efe8ff' },
  morning: { name: 'Morning', sky: '#f5895a', far: '#c65a2f', on: '#0c0b0b', accent: '#ffa27a', bar: '#f0774a', lit: '#fff3e6' },
};
export const C = { bg: '#0c0b0b', ink: '#f4efe8', soft: '#b9b2ab', line: '#3a3634', raised: '#1c1a19', edge: '#8d867e', dark: '#2b2524' };
export const F = { title: 'Anton_400Regular', body: 'Archivo_400Regular', mid: 'Archivo_600SemiBold', bold: 'Archivo_800ExtraBold' };
export const RARITY: Record<string, { label: string; color: string }> = {
  common: { label: 'Common', color: '#b9b2ab' },
  rare: { label: 'Rare', color: '#7db8f0' },
  epic: { label: 'Epic', color: '#b9a0ff' },
  legendary: { label: 'Legendary', color: '#e9b949' },
  mythic: { label: 'Mythic', color: '#ff6b5a' },
};
