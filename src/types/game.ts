export type BlockType =
  | 'platform'
  | 'ramp'
  | 'bounce'
  | 'lava'
  | 'checkpoint'
  | 'coin'
  | 'tree'
  | 'arch'
  | 'spawn'
  | 'goal';

export type GameGenre = 'obby' | 'arena' | 'adventure' | 'sandbox';
export type SkyTheme = 'daylight' | 'sunset' | 'alpine' | 'mint';
export type CoverPreset = 'skyline' | 'lava' | 'sprint' | 'castle' | 'sunset' | 'blueprint';
export type GameStatus = 'draft' | 'published';

export interface WorldBlock {
  id: string;
  type: BlockType;
  x: number;
  y: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  rotY: number;
  color: string;
}

export interface GameDocument {
  id: string;
  title: string;
  description: string;
  genre: GameGenre;
  skyTheme: SkyTheme;
  coverPreset: CoverPreset;
  status: GameStatus;
  creatorId: string;
  creatorName: string;
  blocks: WorldBlock[];
  playsCount: number;
  likesCount: number;
  createdAt?: string | Date | null;
  updatedAt?: string | Date | null;
  isOfficial?: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  avatarColor: string;
}

export const BLOCK_LIMIT = 160;
export const TITLE_MIN = 2;
export const TITLE_MAX = 60;
export const DESC_MAX = 280;
export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export interface BlockToolMeta {
  type: BlockType;
  label: string;
  defaultSize: [number, number, number];
  defaultColor: string;
  description: string;
}

export const BLOCK_TOOLS: BlockToolMeta[] = [
  {
    type: 'platform',
    label: 'Platform',
    defaultSize: [4, 1, 4],
    defaultColor: '#3B82F6',
    description: 'Solid brick platform',
  },
  {
    type: 'ramp',
    label: 'Ramp',
    defaultSize: [4, 2, 6],
    defaultColor: '#D97706',
    description: 'Sloped climb ramp',
  },
  {
    type: 'bounce',
    label: 'Bounce',
    defaultSize: [3, 0.8, 3],
    defaultColor: '#06B6D4',
    description: 'High spring jump pad',
  },
  {
    type: 'lava',
    label: 'Lava',
    defaultSize: [6, 0.6, 6],
    defaultColor: '#EA580C',
    description: 'Resets player to checkpoint',
  },
  {
    type: 'checkpoint',
    label: 'Checkpoint',
    defaultSize: [2.4, 3, 2.4],
    defaultColor: '#2563EB',
    description: 'Saves respawn position',
  },
  {
    type: 'coin',
    label: 'Coin',
    defaultSize: [1.4, 1.4, 1.4],
    defaultColor: '#FACC15',
    description: 'Collectible gold token',
  },
  {
    type: 'tree',
    label: 'Tree',
    defaultSize: [2.2, 4.4, 2.2],
    defaultColor: '#16A34A',
    description: 'Blocky stylized pine',
  },
  {
    type: 'arch',
    label: 'Arch',
    defaultSize: [5, 5, 1.5],
    defaultColor: '#E11D48',
    description: 'Decorative gate frame',
  },
  {
    type: 'spawn',
    label: 'Spawn',
    defaultSize: [4, 0.6, 4],
    defaultColor: '#10B981',
    description: 'Starting point pad',
  },
  {
    type: 'goal',
    label: 'Goal',
    defaultSize: [4.5, 5.2, 2],
    defaultColor: '#F59E0B',
    description: 'Finish line portal',
  },
];

export const BRICK_SWATCHES = [
  '#3B82F6', // Cobalt
  '#EF4444', // Coral Red
  '#10B981', // Emerald
  '#F59E0B', // Amber Gold
  '#FACC15', // Sun Yellow
  '#06B6D4', // Teal Spring
  '#64748B', // Slate Stone
  '#F8FAFC', // Ivory White
  '#D97706', // Timber
  '#8B5CF6', // Violet Brick
  '#1E293B', // Charcoal
  '#EC4899', // Berry Pink
];

export interface SkyConfig {
  id: SkyTheme;
  label: string;
  bg: number;
  fog: number;
  fogNear: number;
  fogFar: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  sunColor: number;
  sunIntensity: number;
  rimColor: number;
  cloudColor: number;
}

export const SKY_THEMES: Record<SkyTheme, SkyConfig> = {
  daylight: {
    id: 'daylight',
    label: 'Daylight',
    bg: 0xcbe6ff,
    fog: 0xd9eeff,
    fogNear: 55,
    fogFar: 170,
    hemiSky: 0x9ed4ff,
    hemiGround: 0x7c8a96,
    hemiIntensity: 1.05,
    sunColor: 0xfff5e0,
    sunIntensity: 2.0,
    rimColor: 0x93c5fd,
    cloudColor: 0xffffff,
  },
  sunset: {
    id: 'sunset',
    label: 'Golden Hour',
    bg: 0xffc79e,
    fog: 0xffd5b5,
    fogNear: 50,
    fogFar: 165,
    hemiSky: 0xffd7b0,
    hemiGround: 0x5c4a52,
    hemiIntensity: 0.95,
    sunColor: 0xffbc75,
    sunIntensity: 2.3,
    rimColor: 0xfb923c,
    cloudColor: 0xfff1e6,
  },
  alpine: {
    id: 'alpine',
    label: 'Alpine Dusk',
    bg: 0xc9d6e8,
    fog: 0xd6e1ee,
    fogNear: 50,
    fogFar: 165,
    hemiSky: 0xa5c0e0,
    hemiGround: 0x5b6470,
    hemiIntensity: 1.0,
    sunColor: 0xffe9cc,
    sunIntensity: 1.75,
    rimColor: 0x818cf8,
    cloudColor: 0xeef2f7,
  },
  mint: {
    id: 'mint',
    label: 'Mint Morning',
    bg: 0xc7f0e8,
    fog: 0xdcf7f1,
    fogNear: 55,
    fogFar: 170,
    hemiSky: 0xb7f2e5,
    hemiGround: 0x6b857f,
    hemiIntensity: 1.05,
    sunColor: 0xfffbe6,
    sunIntensity: 1.95,
    rimColor: 0x5eead4,
    cloudColor: 0xf4fffc,
  },
};

export const COVER_IMAGES: Record<Exclude<CoverPreset, 'blueprint'>, string> = {
  skyline: '/src/assets/images/hero_skyline_world_1798480249389.jpg',
  lava: '/src/assets/images/cover_lava_island_1798480248589.jpg',
  sprint: '/src/assets/images/cover_sprint_arena_1798480250318.jpg',
  castle: '/src/assets/images/cover_castle_courtyard_1798480249764.jpg',
  sunset: '/src/assets/images/cover_sunset_parkour_1798480249697.jpg',
};

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_skyline_world_1798480249389.jpg';

export const COVER_PRESET_OPTIONS: { id: CoverPreset; label: string }[] = [
  { id: 'skyline', label: 'Skyline' },
  { id: 'lava', label: 'Lava Island' },
  { id: 'sprint', label: 'Sprint Arena' },
  { id: 'castle', label: 'Castle' },
  { id: 'sunset', label: 'Sunset Tower' },
  { id: 'blueprint', label: 'Studio Grid' },
];

export const GENRE_OPTIONS: { id: GameGenre; label: string }[] = [
  { id: 'obby', label: 'Obby' },
  { id: 'arena', label: 'Arena' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'sandbox', label: 'Sandbox' },
];

export function formatCompactCount(count: number): string {
  if (count >= 1000000) return `${(count / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
  if (count >= 1000) return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(Math.max(0, Math.round(count)));
}

export function formatGenreLabel(genre: GameGenre): string {
  const found = GENRE_OPTIONS.find((g) => g.id === genre);
  return found ? found.label : genre;
}
