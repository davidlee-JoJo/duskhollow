import { COLS, ROWS } from '../shared/iso';
import { clamp, dist, type Vec2 } from './math';

export type ObstacleKind = 'pillar' | 'brazier' | 'rubble';

export interface Obstacle {
  id: string;
  kind: ObstacleKind;
  pos: Vec2;
  radius: number;
  /** Visual height in tiles; purely presentational. */
  height: number;
  /** Visual radius multiplier for the base footprint (ground tiles). */
  footRadius: number;
}

export interface ArenaDef {
  cols: number;
  rows: number;
  obstacles: Obstacle[];
  spawnPoints: Vec2[];
  playerStart: Vec2;
  /** D-5: optional chest position (defaults to the proving ground's chest spot). */
  chestPos?: Vec2;
}

export const ARENA: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'pillar-nw', kind: 'pillar', pos: { x: 8, y: 7 }, radius: 1.05, height: 2.6, footRadius: 0.95 },
    { id: 'pillar-ne', kind: 'pillar', pos: { x: 24, y: 7 }, radius: 1.05, height: 2.6, footRadius: 0.95 },
    { id: 'pillar-sw', kind: 'pillar', pos: { x: 8, y: 19 }, radius: 1.05, height: 2.6, footRadius: 0.95 },
    { id: 'pillar-se', kind: 'pillar', pos: { x: 24, y: 19 }, radius: 1.05, height: 2.6, footRadius: 0.95 },
    { id: 'brazier-n', kind: 'brazier', pos: { x: 16, y: 5 }, radius: 0.85, height: 1.15, footRadius: 0.8 },
    { id: 'brazier-s', kind: 'brazier', pos: { x: 16, y: 21 }, radius: 0.85, height: 1.15, footRadius: 0.8 },
    { id: 'rubble-w', kind: 'rubble', pos: { x: 12.4, y: 13 }, radius: 0.95, height: 0.7, footRadius: 0.95 },
    { id: 'rubble-e', kind: 'rubble', pos: { x: 19.6, y: 13 }, radius: 0.95, height: 0.7, footRadius: 0.95 },
  ],
  spawnPoints: [
    { x: 3.6, y: 3.6 },
    { x: 16, y: 2.8 },
    { x: 28.4, y: 3.6 },
    { x: 29.2, y: 13 },
    { x: 28.4, y: 22.4 },
    { x: 16, y: 23.2 },
    { x: 3.6, y: 22.4 },
    { x: 2.8, y: 13 },
  ],
  playerStart: { x: 16, y: 13 },
};

// ---------------------------------------------------------------------------
// D-5 — Chapter 1 arenas (same 32×26 grid so the A* navigation cache stays valid)
// ---------------------------------------------------------------------------

/** ch1-a 泣松林 Weeping Pines: an open forest clearing ringed by waystones and bramble. */
export const ARENA_CH1_A: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'pine-brazier-nw', kind: 'brazier', pos: { x: 8.4, y: 7.4 }, radius: 0.85, height: 1.15, footRadius: 0.8 },
    { id: 'pine-brazier-ne', kind: 'brazier', pos: { x: 23.6, y: 7.4 }, radius: 0.85, height: 1.15, footRadius: 0.8 },
    { id: 'pine-root-sw', kind: 'rubble', pos: { x: 7.6, y: 18.6 }, radius: 0.95, height: 0.7, footRadius: 0.95 },
    { id: 'pine-root-se', kind: 'rubble', pos: { x: 24.4, y: 18.6 }, radius: 0.95, height: 0.7, footRadius: 0.95 },
    { id: 'pine-root-c', kind: 'rubble', pos: { x: 16, y: 11.4 }, radius: 0.85, height: 0.55, footRadius: 0.85 },
  ],
  spawnPoints: [
    { x: 4.2, y: 4.2 },
    { x: 16, y: 3.0 },
    { x: 27.8, y: 4.2 },
    { x: 29.2, y: 13 },
    { x: 27.8, y: 21.8 },
    { x: 4.2, y: 21.8 },
    { x: 2.8, y: 13 },
    { x: 10.5, y: 5.2 },
    { x: 21.5, y: 5.2 },
  ],
  playerStart: { x: 16, y: 20.0 },
  chestPos: { x: 11.6, y: 21.0 },
};

/** ch1-b 沉鐘禮拜堂 Sunken Bell Chapel: a pillared nave with two altar braziers. */
export const ARENA_CH1_B: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'chapel-col-nw', kind: 'pillar', pos: { x: 8.7, y: 8.2 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'chapel-col-sw', kind: 'pillar', pos: { x: 8.7, y: 15.6 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'chapel-col-ne', kind: 'pillar', pos: { x: 23.3, y: 8.2 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'chapel-col-se', kind: 'pillar', pos: { x: 23.3, y: 15.6 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'chapel-brazier-nw', kind: 'brazier', pos: { x: 12.4, y: 5.2 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'chapel-brazier-ne', kind: 'brazier', pos: { x: 19.6, y: 5.2 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
  ],
  spawnPoints: [
    { x: 16, y: 3.9 },
    { x: 5.2, y: 6.5 },
    { x: 26.8, y: 6.5 },
    { x: 4.4, y: 13 },
    { x: 27.6, y: 13 },
    { x: 5.6, y: 21.4 },
    { x: 26.4, y: 21.4 },
  ],
  playerStart: { x: 16, y: 20.4 },
  chestPos: { x: 16, y: 11.6 },
};

/** ch1-boss 鳴鐘塔 Bellwarden's Spire: a ritual dais ringed by four braziers. */
export const ARENA_CH1_BOSS: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'spire-brazier-nw', kind: 'brazier', pos: { x: 8.2, y: 8.2 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'spire-brazier-ne', kind: 'brazier', pos: { x: 23.8, y: 8.2 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'spire-brazier-sw', kind: 'brazier', pos: { x: 8.2, y: 18.8 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'spire-brazier-se', kind: 'brazier', pos: { x: 23.8, y: 18.8 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
  ],
  spawnPoints: [
    { x: 16, y: 4.6 },
    { x: 5.2, y: 8.4 },
    { x: 26.8, y: 8.4 },
    { x: 4.6, y: 17.2 },
    { x: 27.4, y: 17.2 },
    { x: 9.2, y: 22.6 },
    { x: 22.8, y: 22.6 },
  ],
  playerStart: { x: 16, y: 20.2 },
  chestPos: { x: 25.4, y: 21.0 },
};

// ---------------------------------------------------------------------------
// D-7 — Chapter 2 arenas (same 32×26 grid so the A* navigation cache stays valid)
// ---------------------------------------------------------------------------

/** ch2-a 霧潮沼 Misttide Marsh: a soggy clearing ringed by will-o'-wisp lanterns and sunken stumps. */
export const ARENA_CH2_A: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'marsh-lantern-nw', kind: 'brazier', pos: { x: 8.6, y: 7.2 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'marsh-lantern-ne', kind: 'brazier', pos: { x: 23.4, y: 7.2 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'marsh-stump-sw', kind: 'rubble', pos: { x: 8.0, y: 18.8 }, radius: 0.9, height: 0.65, footRadius: 0.9 },
    { id: 'marsh-stump-se', kind: 'rubble', pos: { x: 24.0, y: 18.8 }, radius: 0.9, height: 0.65, footRadius: 0.9 },
    { id: 'marsh-reeds-c', kind: 'rubble', pos: { x: 16, y: 12.4 }, radius: 0.8, height: 0.5, footRadius: 0.8 },
  ],
  spawnPoints: [
    { x: 4.2, y: 4.2 },
    { x: 16, y: 3.0 },
    { x: 27.8, y: 4.2 },
    { x: 29.2, y: 13 },
    { x: 27.8, y: 21.8 },
    { x: 4.2, y: 21.8 },
    { x: 2.8, y: 13 },
    { x: 10.6, y: 5.4 },
    { x: 21.4, y: 5.4 },
  ],
  playerStart: { x: 16, y: 20.0 },
  chestPos: { x: 11.4, y: 21.0 },
};

/** ch2-b 沉海書庫 The Drowned Archive: a flooded round hall cut by four pillars and two cold braziers. */
export const ARENA_CH2_B: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'archive-col-nw', kind: 'pillar', pos: { x: 9.2, y: 8.8 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'archive-col-sw', kind: 'pillar', pos: { x: 9.2, y: 17.2 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'archive-col-ne', kind: 'pillar', pos: { x: 22.8, y: 8.8 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'archive-col-se', kind: 'pillar', pos: { x: 22.8, y: 17.2 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'archive-brazier-nw', kind: 'brazier', pos: { x: 13.0, y: 5.0 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'archive-brazier-ne', kind: 'brazier', pos: { x: 19.0, y: 5.0 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
  ],
  spawnPoints: [
    { x: 16, y: 3.9 },
    { x: 5.2, y: 6.5 },
    { x: 26.8, y: 6.5 },
    { x: 4.4, y: 13 },
    { x: 27.6, y: 13 },
    { x: 5.6, y: 21.4 },
    { x: 26.4, y: 21.4 },
  ],
  playerStart: { x: 16, y: 20.4 },
  chestPos: { x: 16, y: 12.6 },
};

/** ch2-boss 沉讀深淵 The Drowned Reading Abyss: a round dais with four tide-lanterns and two sunken shelves. */
export const ARENA_CH2_BOSS: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'abyss-lantern-nw', kind: 'brazier', pos: { x: 8.2, y: 8.2 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'abyss-lantern-ne', kind: 'brazier', pos: { x: 23.8, y: 8.2 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'abyss-lantern-sw', kind: 'brazier', pos: { x: 8.2, y: 18.8 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'abyss-lantern-se', kind: 'brazier', pos: { x: 23.8, y: 18.8 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'abyss-shelf-w', kind: 'rubble', pos: { x: 5.4, y: 13.4 }, radius: 0.85, height: 0.6, footRadius: 0.85 },
    { id: 'abyss-shelf-e', kind: 'rubble', pos: { x: 26.6, y: 13.4 }, radius: 0.85, height: 0.6, footRadius: 0.85 },
  ],
  spawnPoints: [
    { x: 16, y: 4.6 },
    { x: 5.2, y: 8.4 },
    { x: 26.8, y: 8.4 },
    { x: 4.6, y: 17.2 },
    { x: 27.4, y: 17.2 },
    { x: 9.2, y: 22.6 },
    { x: 22.8, y: 22.6 },
  ],
  playerStart: { x: 16, y: 20.2 },
  chestPos: { x: 25.4, y: 21.0 },
};

// ---------------------------------------------------------------------------
// D-8 — Chapter 3 arenas (same 32×26 grid so the A* navigation cache stays valid)
// ---------------------------------------------------------------------------

/** ch3-a 燼脈礦坑 Cindervein Mines: a beam-propped gallery with a central lantern and slag heaps. */
export const ARENA_CH3_A: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'mine-beam-nw', kind: 'pillar', pos: { x: 9.0, y: 8.4 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'mine-beam-ne', kind: 'pillar', pos: { x: 23.0, y: 8.4 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'mine-beam-sw', kind: 'pillar', pos: { x: 9.0, y: 17.6 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'mine-beam-se', kind: 'pillar', pos: { x: 23.0, y: 17.6 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'mine-lantern-n', kind: 'brazier', pos: { x: 16.0, y: 5.2 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'mine-slag-w', kind: 'rubble', pos: { x: 12.4, y: 11.6 }, radius: 0.8, height: 0.55, footRadius: 0.8 },
    { id: 'mine-slag-e', kind: 'rubble', pos: { x: 19.6, y: 11.6 }, radius: 0.8, height: 0.55, footRadius: 0.8 },
  ],
  spawnPoints: [
    { x: 16, y: 3.4 },
    { x: 5.0, y: 6.5 },
    { x: 27.0, y: 6.5 },
    { x: 4.0, y: 13.0 },
    { x: 28.0, y: 13.0 },
    { x: 5.4, y: 21.6 },
    { x: 26.6, y: 21.6 },
    { x: 10.4, y: 4.8 },
  ],
  playerStart: { x: 16, y: 20.4 },
  chestPos: { x: 16, y: 13.2 },
};

/** ch3-b 深爐工坊 Undermount Forge: brass-lined furnace columns with twin crucibles flanking the floor. */
export const ARENA_CH3_B: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'forge-col-nw', kind: 'pillar', pos: { x: 10.2, y: 9.2 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'forge-col-ne', kind: 'pillar', pos: { x: 21.8, y: 9.2 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'forge-col-sw', kind: 'pillar', pos: { x: 10.2, y: 16.8 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'forge-col-se', kind: 'pillar', pos: { x: 21.8, y: 16.8 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'forge-brazier-nw', kind: 'brazier', pos: { x: 12.8, y: 5.2 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'forge-brazier-ne', kind: 'brazier', pos: { x: 19.2, y: 5.2 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'forge-crucible-w', kind: 'rubble', pos: { x: 5.8, y: 13.0 }, radius: 0.85, height: 0.65, footRadius: 0.85 },
    { id: 'forge-crucible-e', kind: 'rubble', pos: { x: 26.2, y: 13.0 }, radius: 0.85, height: 0.65, footRadius: 0.85 },
  ],
  spawnPoints: [
    { x: 16, y: 3.8 },
    { x: 5.0, y: 6.4 },
    { x: 27.0, y: 6.4 },
    { x: 3.8, y: 13.0 },
    { x: 28.2, y: 13.0 },
    { x: 5.8, y: 21.4 },
    { x: 26.2, y: 21.4 },
    { x: 16, y: 22.6 },
  ],
  playerStart: { x: 16, y: 20.4 },
  chestPos: { x: 16, y: 13.0 },
};

/** ch3-boss 心爐王座 Heartforge Throne: the central dais with four forge braziers and twin anvils. */
export const ARENA_CH3_BOSS: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'throne-brazier-nw', kind: 'brazier', pos: { x: 8.4, y: 8.4 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'throne-brazier-ne', kind: 'brazier', pos: { x: 23.6, y: 8.4 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'throne-brazier-sw', kind: 'brazier', pos: { x: 8.4, y: 18.8 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'throne-brazier-se', kind: 'brazier', pos: { x: 23.6, y: 18.8 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'throne-anvil-w', kind: 'rubble', pos: { x: 5.8, y: 13.2 }, radius: 0.85, height: 0.6, footRadius: 0.85 },
    { id: 'throne-anvil-e', kind: 'rubble', pos: { x: 26.2, y: 13.2 }, radius: 0.85, height: 0.6, footRadius: 0.85 },
  ],
  spawnPoints: [
    { x: 16, y: 4.4 },
    { x: 5.4, y: 8.6 },
    { x: 26.6, y: 8.6 },
    { x: 5.0, y: 17.6 },
    { x: 27.0, y: 17.6 },
    { x: 9.6, y: 22.6 },
    { x: 22.4, y: 22.6 },
  ],
  playerStart: { x: 16, y: 20.4 },
  chestPos: { x: 25.2, y: 21.2 },
};

// ---------------------------------------------------------------------------
// D-9 — Chapter 4 arenas (same 32×26 grid so the A* navigation cache stays valid)
// ---------------------------------------------------------------------------

/** ch4-a 寂靜長堤 Silent Causeway: a broken bridge-walk lined with headless statue plinths and fallen rubble. */
export const ARENA_CH4_A: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'causeway-statue-nw', kind: 'pillar', pos: { x: 9.0, y: 8.2 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'causeway-statue-ne', kind: 'pillar', pos: { x: 23.0, y: 8.2 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'causeway-statue-sw', kind: 'pillar', pos: { x: 9.0, y: 17.4 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'causeway-statue-se', kind: 'pillar', pos: { x: 23.0, y: 17.4 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'causeway-rubble-w', kind: 'rubble', pos: { x: 12.6, y: 12.6 }, radius: 0.8, height: 0.55, footRadius: 0.8 },
    { id: 'causeway-rubble-e', kind: 'rubble', pos: { x: 19.4, y: 12.6 }, radius: 0.8, height: 0.55, footRadius: 0.8 },
    { id: 'causeway-beacon-n', kind: 'brazier', pos: { x: 16.0, y: 5.2 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
  ],
  spawnPoints: [
    { x: 16, y: 3.4 },
    { x: 5.0, y: 6.5 },
    { x: 27.0, y: 6.5 },
    { x: 4.0, y: 13.0 },
    { x: 28.0, y: 13.0 },
    { x: 5.4, y: 21.6 },
    { x: 26.6, y: 21.6 },
    { x: 10.4, y: 4.8 },
  ],
  playerStart: { x: 16, y: 20.4 },
  chestPos: { x: 16, y: 13.2 },
};

/** ch4-b 空殼大教堂 Hollow Cathedral: a broken nave with corner pillars, two rows of pews and cold braziers. */
export const ARENA_CH4_B: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'cathedral-col-nw', kind: 'pillar', pos: { x: 8.8, y: 8.4 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'cathedral-col-ne', kind: 'pillar', pos: { x: 23.2, y: 8.4 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'cathedral-col-sw', kind: 'pillar', pos: { x: 8.8, y: 17.6 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'cathedral-col-se', kind: 'pillar', pos: { x: 23.2, y: 17.6 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'cathedral-pew-nw', kind: 'rubble', pos: { x: 12.6, y: 11.4 }, radius: 0.85, height: 0.6, footRadius: 0.85 },
    { id: 'cathedral-pew-ne', kind: 'rubble', pos: { x: 19.4, y: 11.4 }, radius: 0.85, height: 0.6, footRadius: 0.85 },
    { id: 'cathedral-pew-sw', kind: 'rubble', pos: { x: 12.6, y: 15.0 }, radius: 0.85, height: 0.6, footRadius: 0.85 },
    { id: 'cathedral-pew-se', kind: 'rubble', pos: { x: 19.4, y: 15.0 }, radius: 0.85, height: 0.6, footRadius: 0.85 },
    { id: 'cathedral-brazier-nw', kind: 'brazier', pos: { x: 12.4, y: 5.0 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'cathedral-brazier-ne', kind: 'brazier', pos: { x: 19.6, y: 5.0 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
  ],
  spawnPoints: [
    { x: 16, y: 3.8 },
    { x: 5.2, y: 6.4 },
    { x: 26.8, y: 6.4 },
    { x: 4.4, y: 13.0 },
    { x: 27.6, y: 13.0 },
    { x: 5.6, y: 21.6 },
    { x: 26.4, y: 21.6 },
  ],
  playerStart: { x: 16, y: 20.6 },
  chestPos: { x: 16, y: 13.2 },
};

/** ch4-boss 灰燼王座 Ashen Throne: a sunless dais ringed by four pale braziers and twin broken statues. */
export const ARENA_CH4_BOSS: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'ashen-brazier-nw', kind: 'brazier', pos: { x: 8.4, y: 8.4 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'ashen-brazier-ne', kind: 'brazier', pos: { x: 23.6, y: 8.4 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'ashen-brazier-sw', kind: 'brazier', pos: { x: 8.4, y: 18.8 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'ashen-brazier-se', kind: 'brazier', pos: { x: 23.6, y: 18.8 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'ashen-statue-w', kind: 'rubble', pos: { x: 5.8, y: 13.2 }, radius: 0.85, height: 0.6, footRadius: 0.85 },
    { id: 'ashen-statue-e', kind: 'rubble', pos: { x: 26.2, y: 13.2 }, radius: 0.85, height: 0.6, footRadius: 0.85 },
  ],
  spawnPoints: [
    { x: 16, y: 4.4 },
    { x: 5.4, y: 8.6 },
    { x: 26.6, y: 8.6 },
    { x: 5.0, y: 17.6 },
    { x: 27.0, y: 17.6 },
    { x: 9.6, y: 22.6 },
    { x: 22.4, y: 22.6 },
  ],
  playerStart: { x: 16, y: 20.4 },
  chestPos: { x: 25.2, y: 21.2 },
};

/**
 * D-15 rift-void 暮蝕虛空: a floating obsidian platform over the Gloam abyss —
 * four rim monoliths, twin central rubble shards and two ember braziers.
 */
export const ARENA_RIFT_VOID: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'void-pillar-nw', kind: 'pillar', pos: { x: 8.8, y: 8.2 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'void-pillar-ne', kind: 'pillar', pos: { x: 23.2, y: 8.2 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'void-pillar-sw', kind: 'pillar', pos: { x: 8.8, y: 17.8 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'void-pillar-se', kind: 'pillar', pos: { x: 23.2, y: 17.8 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'void-shard-w', kind: 'rubble', pos: { x: 12.6, y: 13.2 }, radius: 0.85, height: 0.65, footRadius: 0.85 },
    { id: 'void-shard-e', kind: 'rubble', pos: { x: 19.4, y: 13.2 }, radius: 0.85, height: 0.65, footRadius: 0.85 },
    { id: 'void-brazier-w', kind: 'brazier', pos: { x: 4.8, y: 13.0 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'void-brazier-e', kind: 'brazier', pos: { x: 27.2, y: 13.0 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
  ],
  spawnPoints: [
    { x: 16, y: 3.8 },
    { x: 5.4, y: 8.6 },
    { x: 26.6, y: 8.6 },
    { x: 5.2, y: 17.6 },
    { x: 26.8, y: 17.6 },
    { x: 9.6, y: 22.4 },
    { x: 22.4, y: 22.4 },
  ],
  playerStart: { x: 16, y: 20.4 },
  chestPos: { x: 25.2, y: 21.2 },
};

/**
 * D-20 rift-tide 溺沒柱廊: a drowned sea-stone colonnade ringed by teal water —
 * four corner pillars, twin coral rubble heaps and left/right stone braziers.
 */
export const ARENA_RIFT_TIDE: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'tide-pillar-nw', kind: 'pillar', pos: { x: 8.8, y: 8.2 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'tide-pillar-ne', kind: 'pillar', pos: { x: 23.2, y: 8.2 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'tide-pillar-sw', kind: 'pillar', pos: { x: 8.8, y: 17.8 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'tide-pillar-se', kind: 'pillar', pos: { x: 23.2, y: 17.8 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'tide-coral-w', kind: 'rubble', pos: { x: 12.4, y: 12.6 }, radius: 0.85, height: 0.65, footRadius: 0.85 },
    { id: 'tide-coral-e', kind: 'rubble', pos: { x: 19.6, y: 12.6 }, radius: 0.85, height: 0.65, footRadius: 0.85 },
    { id: 'tide-brazier-w', kind: 'brazier', pos: { x: 4.8, y: 13.0 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'tide-brazier-e', kind: 'brazier', pos: { x: 27.2, y: 13.0 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
  ],
  spawnPoints: [
    { x: 16, y: 3.8 },
    { x: 5.4, y: 8.6 },
    { x: 26.6, y: 8.6 },
    { x: 5.2, y: 17.6 },
    { x: 26.8, y: 17.6 },
    { x: 9.6, y: 22.4 },
    { x: 22.4, y: 22.4 },
  ],
  playerStart: { x: 16, y: 20.4 },
  chestPos: { x: 25.2, y: 21.2 },
};

/**
 * D-20 rift-forge 熔爐聖所: a floating basalt forge ringed by cooling lava —
 * four heavy corner pillars, twin slag heaps and left/right ember braziers.
 */
export const ARENA_RIFT_FORGE: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'forge-pillar-nw', kind: 'pillar', pos: { x: 9.2, y: 8.6 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'forge-pillar-ne', kind: 'pillar', pos: { x: 22.8, y: 8.6 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'forge-pillar-sw', kind: 'pillar', pos: { x: 9.2, y: 17.4 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'forge-pillar-se', kind: 'pillar', pos: { x: 22.8, y: 17.4 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'forge-slag-w', kind: 'rubble', pos: { x: 13.2, y: 13.4 }, radius: 0.85, height: 0.65, footRadius: 0.85 },
    { id: 'forge-slag-e', kind: 'rubble', pos: { x: 18.8, y: 13.4 }, radius: 0.85, height: 0.65, footRadius: 0.85 },
    { id: 'forge-brazier-w', kind: 'brazier', pos: { x: 4.8, y: 13.0 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'forge-brazier-e', kind: 'brazier', pos: { x: 27.2, y: 13.0 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
  ],
  spawnPoints: [
    { x: 16, y: 3.8 },
    { x: 5.4, y: 8.6 },
    { x: 26.6, y: 8.6 },
    { x: 5.2, y: 17.6 },
    { x: 26.8, y: 17.6 },
    { x: 9.6, y: 22.4 },
    { x: 22.4, y: 22.4 },
  ],
  playerStart: { x: 16, y: 20.4 },
  chestPos: { x: 25.2, y: 21.2 },
};

/**
 * D-20 rift-eclipse 日蝕聖所: an ash-marble sanctuary suspended in violet void —
 * four obsidian corner pillars, twin rubble shards and left/right violet braziers.
 */
export const ARENA_RIFT_ECLIPSE: ArenaDef = {
  cols: COLS,
  rows: ROWS,
  obstacles: [
    { id: 'eclipse-pillar-nw', kind: 'pillar', pos: { x: 8.8, y: 8.2 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'eclipse-pillar-ne', kind: 'pillar', pos: { x: 23.2, y: 8.2 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'eclipse-pillar-sw', kind: 'pillar', pos: { x: 8.8, y: 17.8 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'eclipse-pillar-se', kind: 'pillar', pos: { x: 23.2, y: 17.8 }, radius: 0.95, height: 2.4, footRadius: 0.9 },
    { id: 'eclipse-shard-w', kind: 'rubble', pos: { x: 12.6, y: 13.2 }, radius: 0.85, height: 0.65, footRadius: 0.85 },
    { id: 'eclipse-shard-e', kind: 'rubble', pos: { x: 19.4, y: 13.2 }, radius: 0.85, height: 0.65, footRadius: 0.85 },
    { id: 'eclipse-brazier-w', kind: 'brazier', pos: { x: 4.8, y: 13.0 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
    { id: 'eclipse-brazier-e', kind: 'brazier', pos: { x: 27.2, y: 13.0 }, radius: 0.8, height: 1.15, footRadius: 0.75 },
  ],
  spawnPoints: [
    { x: 16, y: 3.8 },
    { x: 5.4, y: 8.6 },
    { x: 26.6, y: 8.6 },
    { x: 5.2, y: 17.6 },
    { x: 26.8, y: 17.6 },
    { x: 9.6, y: 22.4 },
    { x: 22.4, y: 22.4 },
  ],
  playerStart: { x: 16, y: 20.4 },
  chestPos: { x: 25.2, y: 21.2 },
};

/** Arena override for chapter / rift zones; the proving ground and hub resolve to the classic ARENA. */
export function arenaForZone(zone: string): ArenaDef {
  if (zone === 'ch1-a') return ARENA_CH1_A;
  if (zone === 'ch1-b') return ARENA_CH1_B;
  if (zone === 'ch1-boss') return ARENA_CH1_BOSS;
  if (zone === 'ch2-a') return ARENA_CH2_A;
  if (zone === 'ch2-b') return ARENA_CH2_B;
  if (zone === 'ch2-boss') return ARENA_CH2_BOSS;
  if (zone === 'ch3-a') return ARENA_CH3_A;
  if (zone === 'ch3-b') return ARENA_CH3_B;
  if (zone === 'ch3-boss') return ARENA_CH3_BOSS;
  if (zone === 'ch4-a') return ARENA_CH4_A;
  if (zone === 'ch4-b') return ARENA_CH4_B;
  if (zone === 'ch4-boss') return ARENA_CH4_BOSS;
  if (zone === 'rift-void') return ARENA_RIFT_VOID;
  if (zone === 'rift-tide') return ARENA_RIFT_TIDE;
  if (zone === 'rift-forge') return ARENA_RIFT_FORGE;
  if (zone === 'rift-eclipse') return ARENA_RIFT_ECLIPSE;
  return ARENA;
}

/** Walkable floor tiles exclude a one-tile border around the 32x26 map. */
export function tileWalkable(arena: ArenaDef, tx: number, ty: number): boolean {
  return tx >= 1 && tx <= arena.cols - 2 && ty >= 1 && ty <= arena.rows - 2;
}

/** True if a circle at (x, y) overlaps a wall, the abyss border, or an obstacle. */
export function collides(arena: ArenaDef, x: number, y: number, radius: number): boolean {
  const samples: [number, number][] = [
    [x, y],
    [x + radius, y],
    [x - radius, y],
    [x, y + radius],
    [x, y - radius],
    [x + radius * 0.7071, y + radius * 0.7071],
    [x - radius * 0.7071, y + radius * 0.7071],
    [x + radius * 0.7071, y - radius * 0.7071],
    [x - radius * 0.7071, y - radius * 0.7071],
  ];
  for (const [px, py] of samples) {
    if (!tileWalkable(arena, Math.floor(px), Math.floor(py))) return true;
  }
  for (const ob of arena.obstacles) {
    if (dist({ x, y }, ob.pos) < radius + ob.radius) return true;
  }
  return false;
}

export function isWalkablePoint(arena: ArenaDef, p: Vec2, radius: number): boolean {
  return !collides(arena, p.x, p.y, radius);
}

export interface MoveResult {
  x: number;
  y: number;
  blocked: boolean;
}

/** Slide a circle against walls/obstacles along ground-space axes. */
export function moveWithCollision(arena: ArenaDef, pos: Vec2, dx: number, dy: number, radius: number): MoveResult {
  const total = Math.hypot(dx, dy);
  if (total < 1e-7) return { x: pos.x, y: pos.y, blocked: false };
  const steps = Math.max(1, Math.ceil(total / 0.08));
  const sx = dx / steps;
  const sy = dy / steps;
  let x = pos.x;
  let y = pos.y;
  let blocked = false;

  for (let i = 0; i < steps; i += 1) {
    if (!collides(arena, x + sx, y + sy, radius)) {
      x += sx;
      y += sy;
      continue;
    }
    blocked = true;
    if (!collides(arena, x + sx, y, radius)) {
      x += sx;
    } else if (!collides(arena, x, y + sy, radius)) {
      y += sy;
    } else {
      break;
    }
  }
  return { x, y, blocked };
}

export function hasLineOfSight(arena: ArenaDef, a: Vec2, b: Vec2, radius: number): boolean {
  const d = dist(a, b);
  if (d < 1e-5) return true;
  const steps = Math.max(1, Math.ceil(d / 0.22));
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const x = a.x + (b.x - a.x) * t;
    const y = a.y + (b.y - a.y) * t;
    if (collides(arena, x, y, radius)) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// A* navigation on a half-tile grid
// ---------------------------------------------------------------------------

export const NAV_CELL = 0.5;
export const NAV_COLS = Math.round(COLS / NAV_CELL);
export const NAV_ROWS = Math.round(ROWS / NAV_CELL);
export const NAV_RADIUS = 0.44;

const NAV_COUNT = NAV_COLS * NAV_ROWS;
const walkCache = new WeakMap<ArenaDef, Uint8Array>();

function navWalkable(arena: ArenaDef): Uint8Array {
  const cached = walkCache.get(arena);
  if (cached) return cached;
  const grid = new Uint8Array(NAV_COUNT);
  for (let gy = 0; gy < NAV_ROWS; gy += 1) {
    for (let gx = 0; gx < NAV_COLS; gx += 1) {
      const x = (gx + 0.5) * NAV_CELL;
      const y = (gy + 0.5) * NAV_CELL;
      grid[gy * NAV_COLS + gx] = collides(arena, x, y, NAV_RADIUS) ? 0 : 1;
    }
  }
  walkCache.set(arena, grid);
  return grid;
}

function cellCenter(gx: number, gy: number): Vec2 {
  return { x: (gx + 0.5) * NAV_CELL, y: (gy + 0.5) * NAV_CELL };
}

function cellOf(p: Vec2): { gx: number; gy: number } {
  return {
    gx: clamp(Math.floor(p.x / NAV_CELL), 0, NAV_COLS - 1),
    gy: clamp(Math.floor(p.y / NAV_CELL), 0, NAV_ROWS - 1),
  };
}

function findNearestWalkable(grid: Uint8Array, gx: number, gy: number): number {
  if (grid[gy * NAV_COLS + gx]) return gy * NAV_COLS + gx;
  for (let ring = 1; ring <= 10; ring += 1) {
    let best = -1;
    let bestDist = Infinity;
    for (let dy = -ring; dy <= ring; dy += 1) {
      for (let dx = -ring; dx <= ring; dx += 1) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        const nx = gx + dx;
        const ny = gy + dy;
        if (nx < 0 || ny < 0 || nx >= NAV_COLS || ny >= NAV_ROWS) continue;
        if (!grid[ny * NAV_COLS + nx]) continue;
        const d = dx * dx + dy * dy;
        if (d < bestDist) {
          bestDist = d;
          best = ny * NAV_COLS + nx;
        }
      }
    }
    if (best >= 0) return best;
  }
  return -1;
}

class MinHeap {
  private items: { idx: number; f: number }[] = [];

  get size(): number {
    return this.items.length;
  }

  push(idx: number, f: number): void {
    const items = this.items;
    items.push({ idx, f });
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if ((items[parent] as { f: number }).f <= (items[i] as { f: number }).f) break;
      const tmp = items[parent] as { idx: number; f: number };
      items[parent] = items[i] as { idx: number; f: number };
      items[i] = tmp;
      i = parent;
    }
  }

  pop(): { idx: number; f: number } | undefined {
    const items = this.items;
    if (items.length === 0) return undefined;
    const top = items[0] as { idx: number; f: number };
    const last = items.pop() as { idx: number; f: number };
    if (items.length > 0) {
      items[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let smallest = i;
        if (l < items.length && (items[l] as { f: number }).f < (items[smallest] as { f: number }).f) smallest = l;
        if (r < items.length && (items[r] as { f: number }).f < (items[smallest] as { f: number }).f) smallest = r;
        if (smallest === i) break;
        const tmp = items[smallest] as { idx: number; f: number };
        items[smallest] = items[i] as { idx: number; f: number };
        items[i] = tmp;
        i = smallest;
      }
    }
    return top;
  }
}

const gScore = new Float32Array(NAV_COUNT);
const fScore = new Float32Array(NAV_COUNT);
const cameFrom = new Int32Array(NAV_COUNT);
const closed = new Uint8Array(NAV_COUNT);
const visitedStamp = new Int32Array(NAV_COUNT);
let stamp = 0;

const DIRS: readonly [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, Math.SQRT2],
  [1, -1, Math.SQRT2],
  [-1, 1, Math.SQRT2],
  [-1, -1, Math.SQRT2],
];

function octile(ax: number, ay: number, bx: number, by: number): number {
  const dx = Math.abs(ax - bx);
  const dy = Math.abs(ay - by);
  return Math.max(dx, dy) + (Math.SQRT2 - 1) * Math.min(dx, dy);
}

/**
 * Find a ground-space path. Returns an empty array if unreachable.
 * The final waypoint is the exact goal when the goal is walkable; otherwise
 * it is the nearest walkable cell center.
 */
export function findPath(arena: ArenaDef, start: Vec2, goal: Vec2, radius = NAV_RADIUS): Vec2[] {
  const grid = navWalkable(arena);
  const s = cellOf(start);
  const g = cellOf(goal);
  const startIdx = findNearestWalkable(grid, s.gx, s.gy);
  const goalIdx = findNearestWalkable(grid, g.gx, g.gy);
  if (startIdx < 0 || goalIdx < 0) return [];

  stamp += 1;
  const heap = new MinHeap();
  gScore[startIdx] = 0;
  fScore[startIdx] = 0;
  cameFrom[startIdx] = -1;
  visitedStamp[startIdx] = stamp;
  heap.push(startIdx, 0);

  let found = false;
  while (heap.size > 0) {
    const top = heap.pop();
    if (!top) break;
    const current = top.idx;
    if (closed[current] === stamp) continue;
    closed[current] = stamp;
    if (current === goalIdx) {
      found = true;
      break;
    }
    const cx = current % NAV_COLS;
    const cy = Math.floor(current / NAV_COLS);
    for (const [dx, dy, cost] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= NAV_COLS || ny >= NAV_ROWS) continue;
      const nIdx = ny * NAV_COLS + nx;
      if (!grid[nIdx] || closed[nIdx] === stamp) continue;
      // Prevent cutting corners between two blocked orthogonal cells.
      if (dx !== 0 && dy !== 0) {
        if (!grid[cy * NAV_COLS + nx] || !grid[ny * NAV_COLS + cx]) continue;
      }
      const tentative = gScore[current]! + cost;
      if (visitedStamp[nIdx] !== stamp || tentative < gScore[nIdx]!) {
        visitedStamp[nIdx] = stamp;
        gScore[nIdx] = tentative;
        fScore[nIdx] = tentative + octile(nx, ny, goalIdx % NAV_COLS, Math.floor(goalIdx / NAV_COLS));
        cameFrom[nIdx] = current;
        heap.push(nIdx, fScore[nIdx]!);
      }
    }
  }

  if (!found) return [];

  const cells: number[] = [];
  let cur = goalIdx;
  while (cur !== -1) {
    cells.push(cur);
    cur = cameFrom[cur]!;
  }
  cells.reverse();

  const raw: Vec2[] = cells.map((idx) => cellCenter(idx % NAV_COLS, Math.floor(idx / NAV_COLS)));
  if (raw.length > 0) {
    // Replace last waypoint with the exact goal if it is safe to stand there.
    const useExactGoal = !collides(arena, goal.x, goal.y, Math.min(radius, 0.36));
    if (useExactGoal) raw[raw.length - 1] = { x: goal.x, y: goal.y };
  }

  // Greedy line-of-sight smoothing.
  const smoothed: Vec2[] = [];
  let anchorIdx = 0;
  if (raw.length === 1) {
    smoothed.push(raw[0] as Vec2);
    return smoothed;
  }

  // Try to skip the first cell-center waypoint using the actor's exact position.
  let skipTo = -1;
  for (let j = raw.length - 1; j >= 1; j -= 1) {
    if (hasLineOfSight(arena, start, raw[j] as Vec2, NAV_RADIUS)) {
      skipTo = j;
      break;
    }
  }
  if (skipTo >= 1) {
    smoothed.push(raw[skipTo] as Vec2);
    anchorIdx = skipTo;
  } else {
    smoothed.push(raw[0] as Vec2);
    anchorIdx = 0;
  }

  while (anchorIdx < raw.length - 1) {
    let furthest = anchorIdx + 1;
    for (let j = raw.length - 1; j > anchorIdx + 1; j -= 1) {
      if (hasLineOfSight(arena, raw[anchorIdx] as Vec2, raw[j] as Vec2, NAV_RADIUS)) {
        furthest = j;
        break;
      }
    }
    smoothed.push(raw[furthest] as Vec2);
    anchorIdx = furthest;
  }
  return smoothed;
}
