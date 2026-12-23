import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { affixById } from '../content/affixes';
import { ITEM_STATS, baseById, legendaryById, type ItemStat, type Rarity } from '../content/items';
import type { TranslateFn } from '../content/locales';
import { itemStatLines, salvageYield, sellPrice, type ItemInstance } from '../game/sim/items';
import { itemArtUrl } from '../app/assets';
import {
  baseSlotLabelKey,
  formatMaterialList,
  formatStatValue,
  isPercentStat,
  itemName,
  rarityLabel,
  statLabelKey,
} from '../app/format';

/** Shape + colour rarity mark so rarity never relies on colour alone. */
export function RarityMark({ rarity, className }: { rarity: Rarity; className?: string }) {
  const cls = `rarity-mark rarity-mark--${rarity}${className ? ` ${className}` : ''}`;
  if (rarity === 'common') {
    return (
      <svg className={cls} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <circle cx="8" cy="8" r="4" fill="currentColor" />
      </svg>
    );
  }
  if (rarity === 'magic') {
    return (
      <svg className={cls} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="M8 1.5 14.5 8 8 14.5 1.5 8Z" fill="currentColor" />
      </svg>
    );
  }
  if (rarity === 'rare') {
    return (
      <svg className={cls} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="M8 1 15 8 8 15 1 8Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M8 4.6 11.4 8 8 11.4 4.6 8Z" fill="currentColor" />
      </svg>
    );
  }
  if (rarity === 'legendary') {
    return (
      <svg className={cls} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <path d="M8 0.8 9.9 5.9 15.2 8 9.9 10.1 8 15.2 6.1 10.1 0.8 8 6.1 5.9Z" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg className={cls} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M1.5 12.5 3.2 4.5 6.2 8 8 2.5 9.8 8l3-3.5 1.7 8Z" fill="currentColor" />
      <path d="M2 14h12" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function statTotalsOf(item: ItemInstance): Partial<Record<ItemStat, number>> {
  const out: Partial<Record<ItemStat, number>> = {};
  for (const line of itemStatLines(item)) out[line.stat] = (out[line.stat] ?? 0) + line.value;
  return out;
}

function formatDiff(stat: ItemStat, diff: number): string {
  const rounded = Math.round(Math.abs(diff) * 10) / 10;
  return `${diff > 0 ? '+' : '−'}${rounded}${isPercentStat(stat) ? '%' : ''}`;
}

function CompareBlock({ item, compare, t }: { item: ItemInstance; compare: ItemInstance; t: TranslateFn }) {
  const after = statTotalsOf(item);
  const before = statTotalsOf(compare);
  const diffs: { stat: ItemStat; diff: number }[] = [];
  for (const stat of ITEM_STATS) {
    const diff = (after[stat] ?? 0) - (before[stat] ?? 0);
    if (Math.abs(diff) > 0.001) diffs.push({ stat, diff });
  }
  return (
    <div className="tip__compare-block">
      <p className="tip__compare-name">{itemName(t, compare)}</p>
      {diffs.length === 0 ? (
        <p className="tip__compare-same">{t('inv.compareSame')}</p>
      ) : (
        <ul className="tip__deltas">
          {diffs.map(({ stat, diff }) => (
            <li key={stat} className={diff > 0 ? 'is-gain' : 'is-loss'}>
              <span aria-hidden="true">{diff > 0 ? '▲' : '▼'}</span> {formatDiff(stat, diff)} {t(statLabelKey(stat))}
              <span className="visually-hidden"> ({diff > 0 ? t('inv.compareGain') : t('inv.compareLoss')})</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface TooltipContentProps {
  item: ItemInstance;
  /** undefined = hide comparison, null = compare against an empty slot. */
  compare?: ItemInstance | null;
  t: TranslateFn;
  children?: ReactNode;
}

export function ItemTooltipContent({ item, compare, t, children }: TooltipContentProps) {
  const base = baseById(item.baseId);
  const legendary = item.legendaryId ? legendaryById(item.legendaryId) : null;
  const lines = itemStatLines(item);
  const baseLines = lines.filter((l) => l.source === 'implicit' || l.source === 'fixed');
  const upgradeLines = lines.filter((l) => l.source === 'upgrade');
  const affixLines = lines.filter((l) => l.source === 'affix');
  const salvage = salvageYield(item);

  return (
    <div className={`tip tip--${item.rarity}`}>
      <header className="tip__head">
        {itemArtUrl(item.baseId) ? (
          <img
            className="tip__art"
            src={itemArtUrl(item.baseId) ?? undefined}
            alt=""
            aria-hidden="true"
            draggable={false}
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        ) : null}
        <div className="tip__head-text">
          <div className="tip__name-row">
            <RarityMark rarity={item.rarity} className="tip__mark" />
            <h3 className="tip__name">{itemName(t, item)}</h3>
          </div>
          <p className="tip__meta">
            <span>{rarityLabel(t, item.rarity)}</span>
            <span aria-hidden="true"> · </span>
            <span>{base ? t(baseSlotLabelKey(base)) : ''}</span>
            <span aria-hidden="true"> · </span>
            <span>{t('inv.itemLevel', { n: item.ilvl })}</span>
          </p>
        </div>
      </header>

      {baseLines.length > 0 ? (
        <section className="tip__section-block">
          <h4 className="tip__section">{t('inv.implicit')}</h4>
          <ul className="tip__stats">
            {baseLines.map((line, i) => (
              <li key={`b${i}`}>
                {formatStatValue(line.stat, line.value)} {t(statLabelKey(line.stat))}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {upgradeLines.length > 0 ? (
        <section className="tip__section-block">
          <h4 className="tip__section">{t('inv.refineBonus', { n: item.upgradeLevel })}</h4>
          <ul className="tip__stats tip__stats--upgrade">
            {upgradeLines.map((line, i) => (
              <li key={`u${i}`}>
                {formatStatValue(line.stat, line.value)} {t(statLabelKey(line.stat))}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {legendary ? (
        <section className="tip__power">
          <h4 className="tip__section">{t('inv.power')}</h4>
          <p>{t(legendary.descKey)}</p>
        </section>
      ) : null}

      {affixLines.length > 0 ? (
        <section className="tip__section-block">
          <h4 className="tip__section">{t('inv.affixes')}</h4>
          <ul className="tip__stats tip__stats--affix">
            {affixLines.map((line, i) => {
              const affix = line.affixId ? affixById(line.affixId) : undefined;
              return (
                <li key={`a${i}`}>
                  {affix ? <span className="tip__affix-name">{t(affix.nameKey)}</span> : null}{' '}
                  {formatStatValue(line.stat, line.value)} {t(statLabelKey(line.stat))}
                  <span className="tip__tier">{t('inv.affixTier', { tier: (line.tier ?? 0) + 1 })}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {compare !== undefined ? (
        <section className="tip__compare">
          <h4 className="tip__section">{t('inv.compare')}</h4>
          {compare ? <CompareBlock item={item} compare={compare} t={t} /> : <p className="tip__compare-same">{t('inv.compareNone')}</p>}
        </section>
      ) : null}

      {children}

      <footer className="tip__foot">
        <span>{t('inv.sellValue', { n: sellPrice(item) })}</span>
        <span>
          {t('inv.salvageValue')}: {formatMaterialList(t, salvage)}
        </span>
      </footer>
    </div>
  );
}

export interface TipState {
  item: ItemInstance;
  compare?: ItemInstance | null;
  anchor: DOMRect;
}

/**
 * Item tooltip rendered in a native Popover (`popover="manual"`) so it sits in
 * the top layer above dialogs. Positioned next to the anchor rect with a
 * viewport-clamped fallback (no positioning library needed).
 */
export function ItemPopover({ tip, t }: { tip: TipState | null; t: TranslateFn }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !tip) return;
    const supportsPopover = typeof el.showPopover === 'function';
    if (supportsPopover && !el.matches(':popover-open')) {
      try {
        el.showPopover();
      } catch {
        // Fallback below still positions the element as a fixed layer.
      }
    }
    const rect = el.getBoundingClientRect();
    const margin = 10;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    let left = tip.anchor.right + 12;
    if (left + rect.width > vw - margin) left = tip.anchor.left - rect.width - 12;
    if (left < margin) left = Math.max(margin, Math.min(vw - rect.width - margin, tip.anchor.left));
    let top = tip.anchor.top - 8;
    if (top + rect.height > vh - margin) top = vh - rect.height - margin;
    if (top < margin) top = margin;
    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
  }, [tip]);

  useLayoutEffect(() => {
    return () => {
      const el = ref.current;
      if (el && typeof el.hidePopover === 'function' && el.matches(':popover-open')) {
        try {
          el.hidePopover();
        } catch {
          // Element already removed from the top layer.
        }
      }
    };
  }, []);

  if (!tip) return null;
  return (
    <div ref={ref} popover="manual" role="tooltip" className="item-popover">
      <ItemTooltipContent item={tip.item} compare={tip.compare} t={t} />
    </div>
  );
}
