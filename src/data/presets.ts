import { GameDocument, WorldBlock } from '../types/game';

function blk(
  id: string,
  type: WorldBlock['type'],
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  color: string,
  rotY = 0,
): WorldBlock {
  return { id, type, x, y, z, sx, sy, sz, rotY, color };
}

export const SKYLINE_OBBY_BLOCKS: WorldBlock[] = [
  // Starting Island
  blk('s1', 'platform', 0, 0, 0, 12, 1.4, 12, '#22C55E'),
  blk('s2', 'spawn', 0, 0.7, 2, 4, 0.6, 4, '#10B981'),
  blk('s3', 'tree', -4.5, 0.7, -3.5, 2.2, 4.4, 2.2, '#16A34A'),
  blk('s4', 'tree', 4.5, 0.7, -3.5, 2.2, 4.4, 2.2, '#15803D'),
  blk('s5', 'arch', 0, 0.7, -4.5, 6, 5, 1.4, '#EF4444'),
  // Stepping course
  blk('s6', 'platform', 0, 1.2, -10, 5, 1, 4, '#3B82F6'),
  blk('s7', 'coin', 0, 3.0, -10, 1.4, 1.4, 1.4, '#FACC15'),
  blk('s8', 'platform', 4.5, 2.2, -15, 4, 1, 4, '#F59E0B'),
  blk('s9', 'coin', 4.5, 4.0, -15, 1.4, 1.4, 1.4, '#FACC15'),
  blk('s10', 'platform', 0, 3.2, -20, 4.5, 1, 4, '#EF4444'),
  blk('s11', 'platform', -4.5, 4.0, -25, 4, 1, 4, '#3B82F6'),
  blk('s12', 'coin', -4.5, 5.8, -25, 1.4, 1.4, 1.4, '#FACC15'),
  // Checkpoint 1 Island
  blk('s13', 'platform', 0, 4.2, -33, 10, 1.2, 9, '#F8FAFC'),
  blk('s14', 'checkpoint', 0, 4.8, -32, 2.4, 3, 2.4, '#2563EB'),
  blk('s15', 'bounce', 0, 4.8, -36, 3, 0.8, 3, '#06B6D4'),
  // Elevated ramp & coins after bounce
  blk('s16', 'platform', 0, 9.2, -45, 7, 1.2, 8, '#3B82F6'),
  blk('s17', 'coin', -1.8, 11.2, -44, 1.4, 1.4, 1.4, '#FACC15'),
  blk('s18', 'coin', 1.8, 11.2, -44, 1.4, 1.4, 1.4, '#FACC15'),
  blk('s19', 'ramp', 0, 9.8, -52, 5, 2.5, 7, '#D97706'),
  // Narrow balance deck
  blk('s20', 'platform', 0, 11.8, -60, 2.4, 1, 10, '#F59E0B'),
  blk('s21', 'coin', 0, 13.6, -59, 1.4, 1.4, 1.4, '#FACC15'),
  blk('s22', 'coin', 0, 13.6, -63, 1.4, 1.4, 1.4, '#FACC15'),
  // Victory Summit
  blk('s23', 'platform', 0, 11.8, -71, 12, 1.4, 12, '#F8FAFC'),
  blk('s24', 'tree', -4.5, 12.5, -74, 2.2, 4.4, 2.2, '#16A34A'),
  blk('s25', 'tree', 4.5, 12.5, -74, 2.2, 4.4, 2.2, '#16A34A'),
  blk('s26', 'goal', 0, 12.5, -73, 4.8, 5.4, 2, '#F59E0B'),
];

export const LAVA_ISLAND_BLOCKS: WorldBlock[] = [
  blk('l1', 'platform', 0, 0, 0, 12, 1.4, 10, '#64748B'),
  blk('l2', 'spawn', 0, 0.7, 1, 4, 0.6, 4, '#10B981'),
  blk('l3', 'tree', -4.5, 0.7, -3, 2.2, 4.4, 2.2, '#16A34A'),
  // Wide lava bed below stepping stones
  blk('l4', 'lava', 0, -0.5, -22, 26, 0.8, 34, '#EA580C'),
  // Stepping stones
  blk('l5', 'platform', 0, 0.6, -9, 4.5, 1.2, 4.5, '#475569'),
  blk('l6', 'coin', 0, 2.5, -9, 1.4, 1.4, 1.4, '#FACC15'),
  blk('l7', 'platform', -5.5, 1.2, -14, 4, 1.2, 4, '#64748B'),
  blk('l8', 'platform', 0, 1.6, -19, 4, 1.2, 4, '#475569'),
  blk('l9', 'coin', 0, 3.5, -19, 1.4, 1.4, 1.4, '#FACC15'),
  blk('l10', 'platform', 5.5, 1.8, -24, 4, 1.2, 4, '#64748B'),
  blk('l11', 'checkpoint', 5.5, 2.4, -24, 2.4, 3, 2.4, '#2563EB'),
  blk('l12', 'platform', 0, 2.2, -30, 4.5, 1.2, 4.5, '#475569'),
  blk('l13', 'bounce', 0, 2.8, -30, 3, 0.8, 3, '#06B6D4'),
  blk('l14', 'platform', 0, 6.2, -41, 10, 1.6, 10, '#64748B'),
  blk('l15', 'coin', -2.5, 8.2, -39, 1.4, 1.4, 1.4, '#FACC15'),
  blk('l16', 'coin', 2.5, 8.2, -39, 1.4, 1.4, 1.4, '#FACC15'),
  blk('l17', 'tree', -3.8, 7.0, -44, 2.2, 4.4, 2.2, '#15803D'),
  blk('l18', 'tree', 3.8, 7.0, -44, 2.2, 4.4, 2.2, '#15803D'),
  blk('l19', 'goal', 0, 7.0, -44, 4.8, 5.4, 2, '#F59E0B'),
];

export const SPRINT_ARENA_BLOCKS: WorldBlock[] = [
  blk('a1', 'platform', 0, 0, 0, 12, 1.2, 10, '#1E293B'),
  blk('a2', 'spawn', 0, 0.6, 2, 4, 0.6, 4, '#10B981'),
  blk('a3', 'arch', 0, 0.6, -4, 7, 5.2, 1.5, '#EF4444'),
  blk('a4', 'ramp', 0, 0.6, -8, 6, 2.6, 7, '#D97706'),
  blk('a5', 'platform', 0, 2.6, -16, 10, 1.2, 9, '#3B82F6'),
  blk('a6', 'bounce', -3, 3.2, -16, 3, 0.8, 3, '#06B6D4'),
  blk('a7', 'bounce', 3, 3.2, -16, 3, 0.8, 3, '#06B6D4'),
  // Dual high/low lanes
  blk('a8', 'platform', -6, 7.2, -26, 4, 1, 10, '#F59E0B'),
  blk('a9', 'coin', -6, 9.0, -24, 1.4, 1.4, 1.4, '#FACC15'),
  blk('a10', 'coin', -6, 9.0, -28, 1.4, 1.4, 1.4, '#FACC15'),
  blk('a11', 'platform', 6, 7.2, -26, 4, 1, 10, '#06B6D4'),
  blk('a12', 'coin', 6, 9.0, -24, 1.4, 1.4, 1.4, '#FACC15'),
  blk('a13', 'coin', 6, 9.0, -28, 1.4, 1.4, 1.4, '#FACC15'),
  blk('a14', 'platform', 0, 7.2, -37, 16, 1.2, 8, '#F8FAFC'),
  blk('a15', 'checkpoint', 0, 7.8, -37, 2.4, 3, 2.4, '#2563EB'),
  blk('a16', 'lava', 0, 6.9, -46, 16, 0.6, 6, '#EA580C'),
  blk('a17', 'platform', -4.5, 7.4, -46, 3.2, 1, 3.2, '#10B981'),
  blk('a18', 'platform', 4.5, 7.4, -46, 3.2, 1, 3.2, '#10B981'),
  blk('a19', 'platform', 0, 7.2, -56, 14, 1.4, 10, '#1E293B'),
  blk('a20', 'goal', 0, 7.9, -58, 5, 5.4, 2, '#F59E0B'),
];

export const CASTLE_COURTYARD_BLOCKS: WorldBlock[] = [
  // Courtyard ground
  blk('c1', 'platform', 0, 0, 0, 20, 1.2, 18, '#94A3B8'),
  blk('c2', 'spawn', 0, 0.6, 5, 4, 0.6, 4, '#10B981'),
  // Gate towers
  blk('c3', 'platform', -7, 0.6, -5, 4, 7, 4, '#E2E8F0'),
  blk('c4', 'platform', 7, 0.6, -5, 4, 7, 4, '#E2E8F0'),
  blk('c5', 'arch', 0, 0.6, -5, 8, 6, 1.8, '#2563EB'),
  blk('c6', 'tree', -7.5, 0.6, 5, 2.2, 4.4, 2.2, '#16A34A'),
  blk('c7', 'tree', 7.5, 0.6, 5, 2.2, 4.4, 2.2, '#16A34A'),
  blk('c8', 'coin', -4, 2.2, 1, 1.4, 1.4, 1.4, '#FACC15'),
  blk('c9', 'coin', 4, 2.2, 1, 1.4, 1.4, 1.4, '#FACC15'),
  // Timber bridge over moat
  blk('c10', 'platform', 0, 0.6, -15, 5, 0.8, 12, '#D97706'),
  blk('c11', 'lava', 0, -1.2, -15, 22, 0.6, 10, '#06B6D4'),
  blk('c12', 'coin', 0, 2.4, -13, 1.4, 1.4, 1.4, '#FACC15'),
  blk('c13', 'coin', 0, 2.4, -18, 1.4, 1.4, 1.4, '#FACC15'),
  // Keep
  blk('c14', 'platform', 0, 0.6, -28, 16, 1.2, 14, '#CBD5E1'),
  blk('c15', 'checkpoint', 0, 1.2, -24, 2.4, 3, 2.4, '#2563EB'),
  blk('c16', 'ramp', 0, 1.2, -29, 5, 3, 6, '#D97706'),
  blk('c17', 'platform', 0, 3.8, -36, 10, 1.4, 8, '#F8FAFC'),
  blk('c18', 'goal', 0, 4.5, -38, 4.8, 5.4, 2, '#F59E0B'),
];

export const SUNSET_TOWER_BLOCKS: WorldBlock[] = [
  blk('t1', 'platform', 0, 0, 0, 12, 1.4, 12, '#F8FAFC'),
  blk('t2', 'spawn', 0, 0.7, 2, 4, 0.6, 4, '#10B981'),
  blk('t3', 'tree', -4.5, 0.7, -4, 2.2, 4.4, 2.2, '#15803D'),
  blk('t4', 'tree', 4.5, 0.7, -4, 2.2, 4.4, 2.2, '#16A34A'),
  // Spiral climb
  blk('t5', 'platform', 0, 1.6, -9, 5, 1, 5, '#D97706'),
  blk('t6', 'platform', 6, 3.0, -9, 5, 1, 5, '#F8FAFC'),
  blk('t7', 'coin', 6, 4.8, -9, 1.4, 1.4, 1.4, '#FACC15'),
  blk('t8', 'platform', 6, 4.5, -2, 5, 1, 5, '#0F766E'),
  blk('t9', 'platform', 6, 6.0, 5, 5, 1, 5, '#D97706'),
  blk('t10', 'coin', 6, 7.8, 5, 1.4, 1.4, 1.4, '#FACC15'),
  blk('t11', 'platform', 0, 7.2, 5, 5, 1, 5, '#F8FAFC'),
  blk('t12', 'checkpoint', 0, 7.8, 5, 2.4, 3, 2.4, '#2563EB'),
  blk('t13', 'bounce', -6, 7.2, 5, 3, 0.8, 3, '#06B6D4'),
  blk('t14', 'platform', -6, 12.2, -3, 6, 1, 6, '#D97706'),
  blk('t15', 'coin', -6, 14.0, -3, 1.4, 1.4, 1.4, '#FACC15'),
  blk('t16', 'ramp', -3, 12.8, -11, 5, 2.6, 7, '#0F766E', 90),
  blk('t17', 'platform', 3, 15.2, -11, 10, 1.4, 10, '#F8FAFC'),
  blk('t18', 'goal', 3, 15.9, -13, 4.8, 5.4, 2, '#F59E0B'),
];

export const BLANK_BASEPLATE_BLOCKS: WorldBlock[] = [
  blk('b1', 'platform', 0, 0, 0, 24, 1.2, 24, '#94A3B8'),
  blk('b2', 'spawn', 0, 0.6, 6, 4, 0.6, 4, '#10B981'),
  blk('b3', 'coin', 0, 2.2, -2, 1.4, 1.4, 1.4, '#FACC15'),
  blk('b4', 'goal', 0, 0.6, -8, 4.5, 5.2, 2, '#F59E0B'),
];

export const OFFICIAL_GAMES: GameDocument[] = [
  {
    id: 'official-skyline-obby',
    title: 'Skyline Obby',
    description: 'Leap across sunlit sky islands, hit the spring pad, and reach the summit arch.',
    genre: 'obby',
    skyTheme: 'daylight',
    coverPreset: 'skyline',
    status: 'published',
    creatorId: 'brickyard-team',
    creatorName: 'Brickyard Team',
    blocks: SKYLINE_OBBY_BLOCKS,
    playsCount: 1482,
    likesCount: 318,
    isOfficial: true,
  },
  {
    id: 'official-lava-island',
    title: 'Lava Run Island',
    description: 'Thread the slate stepping stones above bubbling amber lava to claim the crown.',
    genre: 'adventure',
    skyTheme: 'sunset',
    coverPreset: 'lava',
    status: 'published',
    creatorId: 'brickyard-team',
    creatorName: 'Brickyard Team',
    blocks: LAVA_ISLAND_BLOCKS,
    playsCount: 1126,
    likesCount: 249,
    isOfficial: true,
  },
  {
    id: 'official-sprint-arena',
    title: 'Cloud Sprint Arena',
    description: 'Race down dual boosted lanes over turquoise spring pads and dodge the lava trench.',
    genre: 'arena',
    skyTheme: 'mint',
    coverPreset: 'sprint',
    status: 'published',
    creatorId: 'brickyard-team',
    creatorName: 'Brickyard Team',
    blocks: SPRINT_ARENA_BLOCKS,
    playsCount: 964,
    likesCount: 204,
    isOfficial: true,
  },
  {
    id: 'official-castle-courtyard',
    title: 'Castle Courtyard',
    description: 'Cross the moat bridge beneath the blue banners and climb the limestone keep.',
    genre: 'adventure',
    skyTheme: 'daylight',
    coverPreset: 'castle',
    status: 'published',
    creatorId: 'brickyard-team',
    creatorName: 'Brickyard Team',
    blocks: CASTLE_COURTYARD_BLOCKS,
    playsCount: 842,
    likesCount: 191,
    isOfficial: true,
  },
  {
    id: 'official-sunset-tower',
    title: 'Sunset Sky Tower',
    description: 'Spiral upward through warm golden-hour platforms to the summit portal.',
    genre: 'obby',
    skyTheme: 'sunset',
    coverPreset: 'sunset',
    status: 'published',
    creatorId: 'brickyard-team',
    creatorName: 'Brickyard Team',
    blocks: SUNSET_TOWER_BLOCKS,
    playsCount: 735,
    likesCount: 162,
    isOfficial: true,
  },
];

export interface StudioTemplate {
  id: string;
  name: string;
  summary: string;
  genre: GameDocument['genre'];
  skyTheme: GameDocument['skyTheme'];
  coverPreset: GameDocument['coverPreset'];
  blocks: WorldBlock[];
}

export const STUDIO_TEMPLATES: StudioTemplate[] = [
  {
    id: 'tpl-blank',
    name: 'Blank Baseplate',
    summary: 'Clean 24×24 starter plate with spawn pad, coin, and goal portal.',
    genre: 'sandbox',
    skyTheme: 'daylight',
    coverPreset: 'blueprint',
    blocks: BLANK_BASEPLATE_BLOCKS,
  },
  {
    id: 'tpl-skyline',
    name: 'Skyline Obby',
    summary: 'Floating islands, bounce launch, ramp, and balance beam course.',
    genre: 'obby',
    skyTheme: 'daylight',
    coverPreset: 'skyline',
    blocks: SKYLINE_OBBY_BLOCKS,
  },
  {
    id: 'tpl-lava',
    name: 'Lava Island',
    summary: 'Hazard lava floor with slate stepping stones and checkpoint island.',
    genre: 'adventure',
    skyTheme: 'sunset',
    coverPreset: 'lava',
    blocks: LAVA_ISLAND_BLOCKS,
  },
  {
    id: 'tpl-arena',
    name: 'Sprint Arena',
    summary: 'Twin boosted sky lanes ending at a lava-gap finish platform.',
    genre: 'arena',
    skyTheme: 'mint',
    coverPreset: 'sprint',
    blocks: SPRINT_ARENA_BLOCKS,
  },
  {
    id: 'tpl-castle',
    name: 'Castle Courtyard',
    summary: 'Twin limestone towers, moat bridge, and raised courtyard ramp.',
    genre: 'adventure',
    skyTheme: 'daylight',
    coverPreset: 'castle',
    blocks: CASTLE_COURTYARD_BLOCKS,
  },
];

export function cloneBlocks(blocks: WorldBlock[]): WorldBlock[] {
  return blocks.map((b, idx) => ({
    ...b,
    id: b.id || `b-${Date.now()}-${idx}`,
  }));
}
