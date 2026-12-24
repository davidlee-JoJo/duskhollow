import { z } from 'zod';
import type { LocaleKey } from './locales';

// ---------------------------------------------------------------------------
// D-9 — Chapter 4 endings (chosen at the Ashen Throne after the Hollow Sovereign falls).
// Data only; persisted in ChapterState (ending = latest choice, endings = collected set).
// ---------------------------------------------------------------------------

export const ENDING_IDS = ['rekindle', 'shatter', 'bear'] as const;
export type EndingId = (typeof ENDING_IDS)[number];

export interface EndingDef {
  id: EndingId;
  /** Ending name shown on the choice card and in the collection (e.g. Rekindle / 復燃). */
  nameKey: LocaleKey;
  /** Short subtitle / epithet under the name. */
  titleKey: LocaleKey;
  /** One-line card blurb shown under the illustration. */
  summaryKey: LocaleKey;
  /** Full epilogue paragraph shown after confirming the choice. */
  bodyKey: LocaleKey;
  /** File under `public/assets/art/endings/` (16:9 JPEG key art). */
  art: string;
}

export const ENDINGS: Record<EndingId, EndingDef> = {
  rekindle: {
    id: 'rekindle',
    nameKey: 'ending.rekindle.name',
    titleKey: 'ending.rekindle.title',
    summaryKey: 'ending.rekindle.summary',
    bodyKey: 'ending.rekindle.body',
    art: 'ending-rekindle.jpg',
  },
  shatter: {
    id: 'shatter',
    nameKey: 'ending.shatter.name',
    titleKey: 'ending.shatter.title',
    summaryKey: 'ending.shatter.summary',
    bodyKey: 'ending.shatter.body',
    art: 'ending-shatter.jpg',
  },
  bear: {
    id: 'bear',
    nameKey: 'ending.bear.name',
    titleKey: 'ending.bear.title',
    summaryKey: 'ending.bear.summary',
    bodyKey: 'ending.bear.body',
    art: 'ending-bear.jpg',
  },
};

export const ENDING_ORDER: readonly EndingId[] = ENDING_IDS;

const endingSchema = z.object({
  id: z.enum(ENDING_IDS),
  nameKey: z.string().min(1),
  titleKey: z.string().min(1),
  summaryKey: z.string().min(1),
  bodyKey: z.string().min(1),
  art: z.string().min(1),
});
z.array(endingSchema)
  .length(ENDING_IDS.length)
  .refine((list) => new Set(list.map((e) => e.id)).size === ENDING_IDS.length, 'duplicate ending ids')
  .parse(ENDING_IDS.map((id) => ENDINGS[id]));

/** Runtime guard for persisted / external ending ids. */
export function isEndingId(value: unknown): value is EndingId {
  return typeof value === 'string' && (ENDING_IDS as readonly string[]).includes(value);
}

export function endingById(id: string): EndingDef | null {
  return isEndingId(id) ? ENDINGS[id] : null;
}
