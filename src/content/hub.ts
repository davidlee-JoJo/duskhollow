import { z } from 'zod';
import { MATERIAL_IDS, baseById, type MaterialId, type Rarity } from './items';
import type { LocaleKey } from './locales';

// ---------------------------------------------------------------------------
// D-4 — Cinderhold hub content (data-driven, validated at load)
// ---------------------------------------------------------------------------

export type HubNpcId = 'mara' | 'orrin' | 'oldPell' | 'elowen';

export interface HubNpcDef {
  id: HubNpcId;
  nameKey: LocaleKey;
  roleKey: LocaleKey;
  greetingKey: LocaleKey;
  /** Position on the 16:9 hub map plate, in percent of the plate. */
  x: number;
  y: number;
  /** Accent colour used for nameplates / modal highlights. */
  accent: string;
}

/** The four Hearthbound NPCs living in Cinderhold (see FULL_GAME_PLAN §5.3). */
export const HUB_NPCS: readonly HubNpcDef[] = [
  {
    id: 'mara',
    nameKey: 'hub.npc.mara.name',
    roleKey: 'hub.npc.mara.role',
    greetingKey: 'hub.npc.mara.greeting',
    x: 19,
    y: 45,
    accent: '#ffc66b',
  },
  {
    id: 'orrin',
    nameKey: 'hub.npc.orrin.name',
    roleKey: 'hub.npc.orrin.role',
    greetingKey: 'hub.npc.orrin.greeting',
    x: 71,
    y: 58,
    accent: '#ff9a4a',
  },
  {
    id: 'oldPell',
    nameKey: 'hub.npc.oldPell.name',
    roleKey: 'hub.npc.oldPell.role',
    greetingKey: 'hub.npc.oldPell.greeting',
    x: 56,
    y: 70,
    accent: '#86d7d2',
  },
  {
    id: 'elowen',
    nameKey: 'hub.npc.elowen.name',
    roleKey: 'hub.npc.elowen.role',
    greetingKey: 'hub.npc.elowen.greeting',
    x: 28,
    y: 67,
    accent: '#d0a85c',
  },
];

const hubNpcSchema = z.object({
  id: z.enum(['mara', 'orrin', 'oldPell', 'elowen']),
  nameKey: z.string().min(1),
  roleKey: z.string().min(1),
  greetingKey: z.string().min(1),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  accent: z.string().min(1),
});
z.array(hubNpcSchema)
  .length(4)
  .refine((list) => new Set(list.map((n) => n.id)).size === list.length, 'duplicate npc ids')
  .parse(HUB_NPCS);

export function hubNpcById(id: HubNpcId): HubNpcDef {
  return HUB_NPCS.find((n) => n.id === id) as HubNpcDef;
}

// ---------------------------------------------------------------------------
// D-19 — chapter-specific hub plates + copy (Cinderhold → Saltmere → Embergate → Last Bastion)
// The four plates (map-ch{1..4}-hub.jpg) all exist in public/assets/art/maps; the active one
// follows the campaign (see sim/hub.ts::activeHubPlateId).
// ---------------------------------------------------------------------------

export type HubPlateId = 'ch1' | 'ch2' | 'ch3' | 'ch4';

export interface HubPlateDef {
  id: HubPlateId;
  /** Plate id passed to mapArtUrl() → art/maps/map-<mapId>.jpg */
  mapId: string;
  eyebrowKey: LocaleKey;
  titleKey: LocaleKey;
  subtitleKey: LocaleKey;
  /** Standee anchor positions on the 16:9 plate, in percent (button anchor = bottom-centre). */
  npcPos: Record<HubNpcId, { x: number; y: number }>;
}

export const HUB_PLATES: Record<HubPlateId, HubPlateDef> = {
  // D-19 positions were chosen against each 1920×1080 plate (visual-qa overlay check) so the four
  // standees stand on open ground, away from the title block and the brightest landmarks.
  ch1: {
    id: 'ch1',
    mapId: 'ch1-hub',
    eyebrowKey: 'hub.plate.ch1.eyebrow',
    titleKey: 'hub.plate.ch1.title',
    subtitleKey: 'hub.plate.ch1.subtitle',
    npcPos: {
      mara: { x: 19, y: 45 },
      orrin: { x: 71, y: 58 },
      oldPell: { x: 56, y: 70 },
      elowen: { x: 28, y: 67 },
    },
  },
  ch2: {
    id: 'ch2',
    mapId: 'ch2-hub',
    eyebrowKey: 'hub.plate.ch2.eyebrow',
    titleKey: 'hub.plate.ch2.title',
    subtitleKey: 'hub.plate.ch2.subtitle',
    npcPos: {
      mara: { x: 29, y: 42 },
      orrin: { x: 67, y: 48 },
      oldPell: { x: 55, y: 64 },
      elowen: { x: 40, y: 62 },
    },
  },
  ch3: {
    id: 'ch3',
    mapId: 'ch3-hub',
    eyebrowKey: 'hub.plate.ch3.eyebrow',
    titleKey: 'hub.plate.ch3.title',
    subtitleKey: 'hub.plate.ch3.subtitle',
    npcPos: {
      mara: { x: 28, y: 43 },
      orrin: { x: 71, y: 44 },
      oldPell: { x: 44, y: 70 },
      elowen: { x: 60, y: 60 },
    },
  },
  ch4: {
    id: 'ch4',
    mapId: 'ch4-hub',
    eyebrowKey: 'hub.plate.ch4.eyebrow',
    titleKey: 'hub.plate.ch4.title',
    subtitleKey: 'hub.plate.ch4.subtitle',
    npcPos: {
      mara: { x: 24, y: 53 },
      orrin: { x: 67, y: 45 },
      oldPell: { x: 45, y: 72 },
      elowen: { x: 41, y: 47 },
    },
  },
};

export const HUB_PLATE_IDS: readonly HubPlateId[] = ['ch1', 'ch2', 'ch3', 'ch4'];

// ---------------------------------------------------------------------------
// Mara's bounties (repeatable hub commissions: accept → progress → report)
// ---------------------------------------------------------------------------

export type BountyEventKind =
  | 'kill'
  | 'wave'
  | 'chest'
  | 'shrine'
  | 'spring'
  | 'cursedChest'
  | 'breakable';

export interface BountyReward {
  gold?: number;
  xp?: number;
  emberDust?: number;
  shard?: number;
}

export interface BountyDef {
  id: string;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  event: BountyEventKind;
  target: number;
  reward: BountyReward;
}

export const BOUNTIES: readonly BountyDef[] = [
  {
    id: 'bounty.clear',
    nameKey: 'hub.bounty.clear.name',
    descKey: 'hub.bounty.clear.desc',
    event: 'kill',
    target: 12,
    reward: { gold: 35, xp: 60 },
  },
  {
    id: 'bounty.waves',
    nameKey: 'hub.bounty.waves.name',
    descKey: 'hub.bounty.waves.desc',
    event: 'wave',
    target: 2,
    reward: { gold: 45, xp: 80, emberDust: 2 },
  },
  {
    id: 'bounty.chest',
    nameKey: 'hub.bounty.chest.name',
    descKey: 'hub.bounty.chest.desc',
    event: 'chest',
    target: 2,
    reward: { gold: 30, xp: 50, shard: 1 },
  },
  // D-24 (C): chapter exploration bounties (completable across any chapter zone).
  {
    id: 'bounty.ch1.waystone',
    nameKey: 'hub.bounty.waystone.name',
    descKey: 'hub.bounty.waystone.desc',
    event: 'shrine',
    target: 1,
    reward: { gold: 40, xp: 60, emberDust: 2 },
  },
  {
    id: 'bounty.ch2.spring',
    nameKey: 'hub.bounty.spring.name',
    descKey: 'hub.bounty.spring.desc',
    event: 'spring',
    target: 2,
    reward: { gold: 50, xp: 80, shard: 1 },
  },
  {
    id: 'bounty.ch3.crystal',
    nameKey: 'hub.bounty.crystal.name',
    descKey: 'hub.bounty.crystal.desc',
    event: 'breakable',
    target: 3,
    reward: { gold: 60, xp: 100, emberDust: 3 },
  },
  {
    id: 'bounty.ch4.eclipse',
    nameKey: 'hub.bounty.eclipse.name',
    descKey: 'hub.bounty.eclipse.desc',
    event: 'cursedChest',
    target: 1,
    reward: { gold: 80, xp: 120, shard: 2 },
  },
];

const bountySchema = z.object({
  id: z.string().min(1),
  nameKey: z.string().min(1),
  descKey: z.string().min(1),
  event: z.enum(['kill', 'wave', 'chest', 'shrine', 'spring', 'cursedChest', 'breakable']),
  target: z.number().int().min(1),
  reward: z.object({
    gold: z.number().int().min(0).optional(),
    xp: z.number().int().min(0).optional(),
    emberDust: z.number().int().min(0).optional(),
    shard: z.number().int().min(0).optional(),
  }),
});
z.array(bountySchema)
  .min(1)
  .refine((list) => new Set(list.map((b) => b.id)).size === list.length, 'duplicate bounty ids')
  .parse(BOUNTIES);

export function bountyById(id: string): BountyDef | undefined {
  return BOUNTIES.find((b) => b.id === id);
}

// ---------------------------------------------------------------------------
// Orrin's shop & forge
// ---------------------------------------------------------------------------

export interface ShopBlueprint {
  baseId: string;
  rarity: Rarity;
  ilvl: number;
}

/** Eight shelf slots; the affix rolls are re-seeded on every restock. */
export const SHOP_BLUEPRINTS: readonly ShopBlueprint[] = [
  { baseId: 'ironSword', rarity: 'magic', ilvl: 2 },
  { baseId: 'woodBuckler', rarity: 'magic', ilvl: 2 },
  { baseId: 'paddedHauberk', rarity: 'magic', ilvl: 3 },
  { baseId: 'scoutBoots', rarity: 'magic', ilvl: 3 },
  { baseId: 'emberLantern', rarity: 'magic', ilvl: 4 },
  { baseId: 'ironSallet', rarity: 'magic', ilvl: 4 },
  { baseId: 'oathkeepersBand', rarity: 'rare', ilvl: 7 },
  { baseId: 'cinderCirclet', rarity: 'rare', ilvl: 8 },
];

z.array(
  z.object({
    baseId: z.string().refine((id) => Boolean(baseById(id)), 'unknown shop base id'),
    rarity: z.enum(['common', 'magic', 'rare', 'legendary', 'set']),
    ilvl: z.number().int().min(1).max(30),
  }),
)
  .min(1)
  .parse(SHOP_BLUEPRINTS);

/** Flat gold price to roll a fresh shelf. */
export const SHOP_RESTOCK_COST = 25;

/** Orrin's refine (淬煉): +1 .. +10, never fails, never downgrades. D-19: extended from +5 to +10. */
export const REFINE_MAX_LEVEL = 10;
/** Extra points added to each base damage% implicit per refine level (weapons / sceptres). */
export const REFINE_DAMAGE_PER_LEVEL = 1.5;
/** Extra flat armor added per refine level (armour, shields, jewellery). */
export const REFINE_ARMOR_PER_LEVEL = 2;
/** D-19: steps from +6 onward are "high tier" — each step adds these extras to the +1 cost. */
export const REFINE_HIGH_TIER_START = 6;
export const REFINE_HIGH_GOLD_STEP = 0.25;
export const REFINE_HIGH_DUST_STEP = 2;

// ---------------------------------------------------------------------------
// D-11 — Orrin's Gloam Forge: endgame sink for Gloam Residue (from the Gloam Rifts)
// ---------------------------------------------------------------------------

/** Only rare and legendary items can have their affixes rerolled at the Gloam Forge. */
export const GLOAM_REROLL_RARITIES: readonly Rarity[] = ['rare', 'legendary'];
/** Gloam Residue cost per reroll, by rarity. */
export const GLOAM_REROLL_RESIDUE: Record<'rare' | 'legendary', number> = { rare: 4, legendary: 7 };
/** Flat gold cost per reroll, by rarity (before the per-ilvl surcharge). */
export const GLOAM_REROLL_GOLD_BASE: Record<'rare' | 'legendary', number> = { rare: 80, legendary: 120 };
/** Extra gold per item level for a reroll. */
export const GLOAM_REROLL_GOLD_PER_ILVL: Record<'rare' | 'legendary', number> = { rare: 8, legendary: 10 };

// D-14 — Gloam Locked Reroll: keep chosen affix(es) untouched while rerolling the rest.
// D-19: up to two affixes can be locked; each lock adds +0.5 gold multiplier (×1.5 / ×2.0) and +3 residue.
/** Maximum number of affixes that can be locked during a single reroll. */
export const GLOAM_LOCK_MAX = 2;
/** Gold multiplier added per locked affix on top of the base reroll cost (1 lock = ×1.5, 2 locks = ×2.0). */
export const GLOAM_LOCK_GOLD_MULT = 1.5;
/** Extra Gloam Residue added to the base reroll cost per locked affix. */
export const GLOAM_LOCK_RESIDUE_BONUS = 3;

// D-19 — Gloam Targeted Reroll: reroll exactly one chosen affix, keeping every other affix untouched.
/** Gold multiplier applied to the base reroll cost for a targeted single-affix reroll. */
export const GLOAM_TARGET_GOLD_MULT = 1.25;
/** Extra Gloam Residue added to the base reroll cost for a targeted reroll. */
export const GLOAM_TARGET_RESIDUE_BONUS = 2;

// D-12 — Gloam Ascension: deterministically raise one affix by one tier (0 → 1 → 2).
/** Highest affix tier index (the three tiers are 0, 1, 2 / shown as 1–3 階). */
export const GLOAM_ASCEND_MAX_TIER = 2;
/** Gloam Residue cost per ascension, by item rarity. */
export const GLOAM_ASCEND_RESIDUE: Record<'rare' | 'legendary', number> = { rare: 6, legendary: 9 };
/** Flat gold cost per ascension, by item rarity (before the per-ilvl surcharge). */
export const GLOAM_ASCEND_GOLD_BASE: Record<'rare' | 'legendary', number> = { rare: 100, legendary: 150 };
/** Extra gold per item level for an ascension. */
export const GLOAM_ASCEND_GOLD_PER_ILVL: Record<'rare' | 'legendary', number> = { rare: 10, legendary: 12 };
/** Legendary Essence cost per ascension, by item rarity (a sink for Legendary Essence). */
export const GLOAM_ASCEND_ESSENCE: Record<'rare' | 'legendary', number> = { rare: 0, legendary: 1 };

export type GloamExchangeId = 'riftCache' | 'legendaryEssence' | 'emberDust';

export interface GloamExchangeDef {
  id: GloamExchangeId;
  nameKey: LocaleKey;
  descKey: LocaleKey;
  costGold: number;
  costResidue: number;
  /** Materials granted directly by this exchange. */
  grant?: Partial<Record<MaterialId, number>>;
  /** Item cache: rolls one item at this ilvl with an optional legendary chance. */
  item?: { ilvl: number; legendaryChance: number };
}

/** Three deterministic Gloam Residue exchanges (item cache, legendary essence, ember dust). */
export const GLOAM_EXCHANGES: readonly GloamExchangeDef[] = [
  {
    id: 'riftCache',
    nameKey: 'hub.orrin.gloam.riftCache.name',
    descKey: 'hub.orrin.gloam.riftCache.desc',
    costGold: 300,
    costResidue: 12,
    item: { ilvl: 28, legendaryChance: 0.18 },
  },
  {
    id: 'legendaryEssence',
    nameKey: 'hub.orrin.gloam.legendaryEssence.name',
    descKey: 'hub.orrin.gloam.legendaryEssence.desc',
    costGold: 150,
    costResidue: 10,
    grant: { legendaryEssence: 1 },
  },
  {
    id: 'emberDust',
    nameKey: 'hub.orrin.gloam.emberDust.name',
    descKey: 'hub.orrin.gloam.emberDust.desc',
    costGold: 0,
    costResidue: 4,
    grant: { emberDust: 12 },
  },
];

const KNOWN_MATERIALS: ReadonlySet<string> = new Set(MATERIAL_IDS);
const gloamExchangeSchema = z
  .object({
    id: z.enum(['riftCache', 'legendaryEssence', 'emberDust']),
    nameKey: z.string().min(1),
    descKey: z.string().min(1),
    costGold: z.number().int().min(0),
    costResidue: z.number().int().min(1),
    grant: z.record(z.string(), z.number().int().min(0)).optional(),
    item: z
      .object({
        ilvl: z.number().int().min(1).max(30),
        legendaryChance: z.number().min(0).max(1),
      })
      .optional(),
  })
  .refine((def) => Boolean(def.grant) || Boolean(def.item), 'exchange must grant materials or an item')
  .refine(
    (def) => Object.keys(def.grant ?? {}).every((key) => KNOWN_MATERIALS.has(key)),
    'exchange grants an unknown material',
  );
z.array(gloamExchangeSchema)
  .min(1)
  .refine((list) => new Set(list.map((def) => def.id)).size === list.length, 'duplicate gloam exchange ids')
  .parse(GLOAM_EXCHANGES);

// ---------------------------------------------------------------------------
// Old Pell: stash & codex skeleton
// ---------------------------------------------------------------------------

export const STASH_CAPACITY = 40;

export const CODEX_CATEGORIES = ['monsters', 'legendaries', 'story'] as const;
export type CodexCategory = (typeof CODEX_CATEGORIES)[number];

export interface CodexMonsterDef {
  id: string;
  nameKey: LocaleKey;
  descKey: LocaleKey;
}

export const CODEX_MONSTERS: readonly CodexMonsterDef[] = [
  { id: 'thrall', nameKey: 'hub.codex.monster.thrall.name', descKey: 'hub.codex.monster.thrall.desc' },
  { id: 'knight', nameKey: 'hub.codex.monster.knight.name', descKey: 'hub.codex.monster.knight.desc' },
  { id: 'briarhound', nameKey: 'hub.codex.monster.briarhound.name', descKey: 'hub.codex.monster.briarhound.desc' },
  { id: 'shrike', nameKey: 'hub.codex.monster.shrike.name', descKey: 'hub.codex.monster.shrike.desc' },
  { id: 'bellwarden', nameKey: 'hub.codex.monster.bellwarden.name', descKey: 'hub.codex.monster.bellwarden.desc' },
  { id: 'drowned', nameKey: 'hub.codex.monster.drowned.name', descKey: 'hub.codex.monster.drowned.desc' },
  { id: 'archivist', nameKey: 'hub.codex.monster.archivist.name', descKey: 'hub.codex.monster.archivist.desc' },
  { id: 'curator', nameKey: 'hub.codex.monster.curator.name', descKey: 'hub.codex.monster.curator.desc' },
  { id: 'slaghusk', nameKey: 'hub.codex.monster.slaghusk.name', descKey: 'hub.codex.monster.slaghusk.desc' },
  { id: 'furnaceKnight', nameKey: 'hub.codex.monster.furnaceKnight.name', descKey: 'hub.codex.monster.furnaceKnight.desc' },
  { id: 'regent', nameKey: 'hub.codex.monster.regent.name', descKey: 'hub.codex.monster.regent.desc' },
  { id: 'hollowSentinel', nameKey: 'hub.codex.monster.hollowSentinel.name', descKey: 'hub.codex.monster.hollowSentinel.desc' },
  { id: 'eclipseAcolyte', nameKey: 'hub.codex.monster.eclipseAcolyte.name', descKey: 'hub.codex.monster.eclipseAcolyte.desc' },
  { id: 'sovereign', nameKey: 'hub.codex.monster.sovereign.name', descKey: 'hub.codex.monster.sovereign.desc' },
];

export interface CodexStoryDef {
  id: string;
  titleKey: LocaleKey;
  textKey: LocaleKey;
}

export const CODEX_STORY: readonly CodexStoryDef[] = [
  { id: 'oath', titleKey: 'hub.codex.story.oath.title', textKey: 'hub.codex.story.oath.text' },
  { id: 'cinderhold', titleKey: 'hub.codex.story.cinderhold.title', textKey: 'hub.codex.story.cinderhold.text' },
  { id: 'bell', titleKey: 'hub.codex.story.bell.title', textKey: 'hub.codex.story.bell.text' },
  { id: 'saltmere', titleKey: 'hub.codex.story.saltmere.title', textKey: 'hub.codex.story.saltmere.text' },
  { id: 'tideindex', titleKey: 'hub.codex.story.tideindex.title', textKey: 'hub.codex.story.tideindex.text' },
  { id: 'embergate', titleKey: 'hub.codex.story.embergate.title', textKey: 'hub.codex.story.embergate.text' },
  { id: 'heartforge', titleKey: 'hub.codex.story.heartforge.title', textKey: 'hub.codex.story.heartforge.text' },
  { id: 'lastbastion', titleKey: 'hub.codex.story.lastbastion.title', textKey: 'hub.codex.story.lastbastion.text' },
  { id: 'firstflame', titleKey: 'hub.codex.story.firstflame.title', textKey: 'hub.codex.story.firstflame.text' },
];

// ---------------------------------------------------------------------------
// Sister Elowen: free healing, respec (first 3 free, then gold), waypoints
// ---------------------------------------------------------------------------

export const RESPEC_FREE_COUNT = 3;
export const RESPEC_GOLD_STEP = 50;
