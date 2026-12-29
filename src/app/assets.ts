/** Resolve a file under `public/assets/` respecting Vite's base path. */
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL ?? './';
  const prefix = base.endsWith('/') ? base : `${base}/`;
  return `${prefix}assets/${path}`;
}

/**
 * Post-processed skill icon slices (from the SKILL_SHEET_* atlases, see docs/ART_ASSETS.md).
 * Skill ids are unique across all class kits (e.g. `rivingArc`, `piercingShot`, `kindle`).
 */
export function skillArtUrl(id: string): string {
  return assetUrl(`art/skills/${id}.jpg`);
}

/**
 * Item art slices processed from `ICON_SHEET_MISSING_01` (art/incoming) plus D-17 generated icons
 * (all 31 item bases + 4 materials now have raster art; see docs/ART_ASSETS.md §3).
 */
export const ITEM_ART_IDS: ReadonlySet<string> = new Set([
  // ICON_SHEET_MISSING_01 (Missing Art Pack)
  'oathkeepersBand',
  'brandbearersGauntlets',
  'lastEmberPendant',
  'cinderCirclet',
  'legendaryEssence',
  'oathHalberd',
  'woodBuckler',
  'sunKiteShield',
  // D-17 ComfyUI Z-Image-Turbo: remaining 24 item bases + 3 materials
  'ironSword',
  'warMaul',
  'ashenBlade',
  'bellMaul',
  'emberScepter',
  'towerShield',
  'emberLantern',
  'ironSallet',
  'wardenGreathelm',
  'paddedHauberk',
  'ironCuirass',
  'oathplate',
  'leatherGloves',
  'ironGrips',
  'scoutBoots',
  'ironGreaves',
  'emberTreads',
  'hideBelt',
  'oathbuckle',
  'emberSash',
  'travelerCharm',
  'gloamTalisman',
  'copperBand',
  'emberSignet',
  'emberDust',
  'shard',
  'gloamResidue',
]);

/**
 * Raster item icon URL for a base id / material id, or null when no processed art exists.
 * D-19 (F2): the 35 item icons were converted from PNG to WebP (q92, ~90% smaller) by
 * `scripts/convert-art-webp.ps1`; PNG originals stay reproducible from art/incoming.
 */
/**
 * D-23: the 9 new high-level bases reuse the closest existing raster icon (no new raw delivery);
 * the art files / ITEM_ART_IDS stay at the 35 processed WebP icons.
 */
export const ITEM_ART_ALIASES: Readonly<Record<string, string>> = {
  dawnReaver: 'ashenBlade',
  gloamfang: 'ashenBlade',
  bulwarkAegis: 'towerShield',
  stormCrown: 'wardenGreathelm',
  ashenMantle: 'oathplate',
  gamblersWraps: 'ironGrips',
  riftstalkersTreads: 'emberTreads',
  cinderheart: 'lastEmberPendant',
  sovereignSignet: 'emberSignet',
};

export function itemArtUrl(id: string | undefined | null): string | null {
  if (!id) return null;
  const resolved = ITEM_ART_ALIASES[id] ?? id;
  if (!ITEM_ART_IDS.has(resolved)) return null;
  return assetUrl(`art/items/${resolved}.webp`);
}

export type ClassCrestId = 'ironbound' | 'gloamhunter' | 'cinderweaver';

/** Class crest from UI_CLASS_CRESTS (bright = selection/HUD, dim = secondary surfaces). */
export function classCrestUrl(classId: string, dim = false): string {
  return assetUrl(`art/ui/crest-${classId}${dim ? '-dim' : ''}.png`);
}

export type TabIconId = 'skills' | 'talents' | 'attributes' | 'inventory' | 'quests' | 'codex' | 'save' | 'settings';

/** UI tab glyph from UI_TAB_ICONS. */
export function tabIconUrl(id: TabIconId): string {
  return assetUrl(`art/ui/tab-${id}.png`);
}

export type ActionIconId = 'dodge' | 'potion';

/** D-17 generated HUD action icons (dodge roll, ember potion) on the item-icon dark plate. */
export function actionIconUrl(id: ActionIconId): string {
  return assetUrl(`art/ui/action-${id}.png`);
}

export type UiIconId = 'pause' | 'arrow' | 'voice';

/** D-18 generated transparent UI glyph icons (pause / arrow / voice). */
export function uiIconUrl(id: UiIconId): string {
  return assetUrl(`art/ui/icon-${id}.png`);
}

export type RarityMarkId = 'common' | 'magic' | 'rare' | 'legendary' | 'set';

/** D-18 generated transparent rarity emblems (circle / diamond / nested diamond / star / crown). */
export function rarityIconUrl(rarity: RarityMarkId): string {
  return assetUrl(`art/ui/rarity-${rarity}.png`);
}

/** Sprite atlas URL under `art/sprites/` (see sprites/atlas.json for cell layout). */
export function spriteAtlasUrl(key: string): string {
  return assetUrl(`art/sprites/${key}.png`);
}

/** Hub NPC standing sprite (2×2 NPC_HUB_SPRITES slice, re-centred per NPC). */
export function npcArtUrl(id: 'mara' | 'orrin' | 'oldPell' | 'elowen'): string {
  return assetUrl(`art/npc/${id}.png`);
}

/**
 * Highest delivered portrait phase per boss (`art/boss/<boss>-p1..p{max}.png`).
 * Bellwarden has P1–P3; the Curator and the Molten Regent have P1 (from art/raw B2/B3) plus
 * P2/P3 from the D-8 art pack (`DUSKHOLLOW_D8_Art_Pack.zip` → `B2_CURATOR_P2/P3.png`,
 * `B3_REGENT_P2/P3.png`); the Hollow Sovereign has P1 (raw `B4_HOLLOW_SOVEREIGN.png` → `sovereign-p1.png`)
 * plus P2/P3 from the CH4 art pack (`DUSKHOLLOW_CH4_Art_Pack.zip` → `B4_HOLLOW_SOVEREIGN_P2/P3.png`
 * → `sovereign-p2/p3.png`), so all four bosses switch portraits every phase. Bosses not listed at
 * all fall back to atlas placeholders + a glyph (sigil) in the UI.
 */
export const BOSS_ART_MAX_PHASE: Record<string, 1 | 2 | 3> = {
  bellwarden: 3,
  curator: 3,
  regent: 3,
  sovereign: 3,
};

/** Boss ids that have at least one delivered phase portrait. */
export const BOSS_ART_IDS: ReadonlySet<string> = new Set(Object.keys(BOSS_ART_MAX_PHASE));

/** Clamp a requested phase to the highest delivered portrait phase for that boss. */
export function bossArtPhase(boss: string, phase: 1 | 2 | 3): 1 | 2 | 3 {
  const max = BOSS_ART_MAX_PHASE[boss] ?? 1;
  return Math.min(phase, max) as 1 | 2 | 3;
}

/** Boss portrait path (defaults to the Bellwarden; see BOSS_ART_IDS for available art). */
export function bossArtUrl(phase: 1 | 2 | 3, boss: string = 'bellwarden'): string {
  return assetUrl(`art/boss/${boss}-p${phase}.png`);
}

/** URL of the best available portrait for a boss at a given phase (P1 fallback for 1-phase bosses). */
export function bossArtSrc(boss: string, phase: 1 | 2 | 3): string {
  return bossArtUrl(bossArtPhase(boss, phase), boss);
}

/** Playable map plate (art/incoming MAP_CH*_*.png → 1920×1080 JPEG). */
export function mapArtUrl(id: string): string {
  return assetUrl(`art/maps/map-${id}.jpg`);
}

/** D-9: ending key art (raw `KEY_ENDING_*.png` → `art/endings/ending-<id>.jpg`, 1600×900). */
export function endingArtUrl(id: string): string {
  return assetUrl(`art/endings/ending-${id}.jpg`);
}

/**
 * D-20: chapter settlement illustrations (CH1–CH4, 16:9 JPEG) shown in `ChapterClearDialog`.
 */
export type ChapterClearArtId = 'ch1' | 'ch2' | 'ch3' | 'ch4';
export function chapterClearArtUrl(id: ChapterClearArtId): string {
  return assetUrl(`art/clear/${id}.jpg`);
}

/**
 * Additive combat VFX atlas art:
 *  - D-19 sheets `vfx-01` / `vfx-02` (4×4 cells of 256px)
 *  - D-20 single additive sprites `vfx-meteor` / `vfx-lightning` / `vfx-holy` / `vfx-elite-aura` (512px)
 */
export function vfxArtUrl(id: string): string {
  return assetUrl(`art/vfx/vfx-${id}.png`);
}

// ---------------------------------------------------------------------------
// D-6 — Audio files (art/incoming/audio → public/assets/audio via scripts/process-audio.ps1)
// ---------------------------------------------------------------------------

/**
 * D-6 delivered music tracks plus in-house ACE-Step generated tracks:
 *  - D-15 `music_rift` (Gloam Rift theme)
 *  - D-19 `music_ch2_explore` / `music_ch2_boss` / `music_ch3_explore` / `music_ch3_boss` /
 *    `music_ch4_explore` / `music_ch4_boss` (dedicated Chapter 2–4 exploration and boss scores)
 *  - D-20 `music_ending` (shared ending theme, played while the EndingDialog is open)
 * All are OGG Vorbis 48 kHz stereo. `music_victory` is the only one-shot track.
 */
export const MUSIC_TRACKS = [
  'music_title',
  'music_hub',
  'music_ch1_explore',
  'music_boss_bellwarden',
  'music_ch1_chapel',
  'music_ch1_boss_p3',
  'music_victory',
  'music_rift',
  'music_ch2_explore',
  'music_ch2_boss',
  'music_ch3_explore',
  'music_ch3_boss',
  'music_ch4_explore',
  'music_ch4_boss',
  'music_ending',
] as const;
export type MusicTrackId = (typeof MUSIC_TRACKS)[number];

/**
 * Background ambience loops: the 3 delivered 40 s loops plus D-20 generated chapter loops
 * (CH2 marsh rain, CH3 forge, CH4 ash wind; 40 s each with short fades at the seam).
 */
export const AMBIENT_TRACKS = [
  'amb_hub_embers',
  'amb_ch1_wind',
  'amb_ch1_chapel',
  'amb_ch2_marsh',
  'amb_ch3_forge',
  'amb_ch4_ash',
] as const;
export type AmbientTrackId = (typeof AMBIENT_TRACKS)[number];

/** URL helper for a file under `public/assets/audio/` (e.g. `sfx_hit.wav`, `music_hub.ogg`). */
export function audioUrl(name: string): string {
  return assetUrl(`audio/${name}`);
}
