import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { EQUIP_SLOTS, MATERIAL_IDS, baseById, type EquipSlot, type MaterialId } from '../content/items';
import { summarizeBuild } from '../content/build';
import { equipmentToGear, salvageYield, sellPrice, type ItemInstance } from '../game/sim/items';
import { canPlace, cellOccupant, cursorStep, footprintOf, type PlacedItem } from '../game/sim/inventory';
import {
  equipItemAction,
  moveItemAction,
  salvageItemAction,
  salvageJunkAction,
  sellItemAction,
  unequipSlotAction,
  useUi,
} from '../app/store';
import { useT } from '../app/i18n';
import {
  baseSlotLabelKey,
  compareTarget,
  formatMaterialList,
  itemName,
  rarityLabel,
  slotLabelKey,
} from '../app/format';
import { sfx } from '../game/audio/Sfx';
import { ItemIcon } from './icons';
import { itemArtUrl } from '../app/assets';
import { ItemPopover, ItemTooltipContent, RarityMark, type TipState } from './ItemTooltip';

const DESKTOP_CELL = 46;
const COMPACT_CELL = 32;

/** D-28: phone-landscape uses a smaller bag grid so equipment, bag and detail fit one screen. */
function useCompactInventory(): boolean {
  const [compact, setCompact] = useState(() => {
    try {
      return window.matchMedia('(pointer: coarse) and (max-height: 500px)').matches;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    let mq: MediaQueryList;
    try {
      mq = window.matchMedia('(pointer: coarse) and (max-height: 500px)');
    } catch {
      return undefined;
    }
    const sync = () => setCompact(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    window.addEventListener('resize', sync);
    return () => {
      mq.removeEventListener('change', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);
  return compact;
}

interface DragState {
  uid: string;
  item: ItemInstance;
  pointerId: number;
  grabX: number;
  grabY: number;
  clientX: number;
  clientY: number;
  startX: number;
  startY: number;
  target: { x: number; y: number } | null;
  moved: boolean;
}

function ItemBlockArt({ item, size }: { item: ItemInstance; size: 'sm' | 'lg' }) {
  const base = baseById(item.baseId);
  return (
    <span className={`inv-item__art inv-item__art--${size}`} aria-hidden="true">
      <ItemIcon baseId={item.baseId} icon={base?.icon ?? 'ring'} />
    </span>
  );
}

export function InventoryDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const profile = useUi((s) => s.profile);
  const build = useUi((s) => s.build);
  const t = useT();
  const compact = useCompactInventory();
  const cell = compact ? COMPACT_CELL : DESKTOP_CELL;

  const dialogRef = useRef<HTMLDialogElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef(new Map<string, HTMLButtonElement>());
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [held, setHeld] = useState<{ uid: string; item: ItemInstance } | null>(null);
  const [cursor, setCursor] = useState({ x: 0, y: 0 });
  const [gridFocused, setGridFocused] = useState(false);
  const [announce, setAnnounce] = useState('');
  const [tip, setTip] = useState<TipState | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);

  const inv = profile.inventory;
  const summary = useMemo(() => summarizeBuild(build, equipmentToGear(profile.equipment)), [build, profile.equipment]);

  // ------------------------------------------------------------------ open/close
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) dialog.show();
      const raf = window.requestAnimationFrame(() => gridRef.current?.focus());
      return () => window.cancelAnimationFrame(raf);
    }
    if (dialog.open) dialog.close();
    return undefined;
  }, [open]);

  useEffect(() => {
    if (open) return;
    setHeld(null);
    setDrag(null);
    setTip(null);
    setAnnounce('');
    setGridFocused(false);
  }, [open]);

  // ------------------------------------------------------------------ keyboard actions
  const cancelHeld = useCallback(() => {
    setHeld((current) => {
      if (current) setAnnounce(t('inv.cancelled', { name: itemName(t, current.item) }));
      return null;
    });
  }, [t]);

  // Esc: cancel drag → hide tooltip → cancel held item → close the drawer.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      if (drag) {
        setDrag(null);
        return;
      }
      if (tip) {
        setTip(null);
        return;
      }
      if (held) {
        cancelHeld();
        return;
      }
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, drag, tip, held, cancelHeld, onClose]);

  const describeCursor = useCallback(
    (c: { x: number; y: number }): string => {
      const occ = cellOccupant(inv, c.x, c.y);
      return t('inv.cursor', {
        x: c.x + 1,
        y: c.y + 1,
        what: occ ? t('inv.cursorItem', { name: itemName(t, occ.item) }) : t('inv.cursorEmpty'),
      });
    },
    [inv, t],
  );

  const pickUp = useCallback(
    (placed: PlacedItem) => {
      setHeld({ uid: placed.item.uid, item: placed.item });
      setCursor({ x: placed.x, y: placed.y });
      setSelectedUid(placed.item.uid);
      setTip(null);
      setAnnounce(t('inv.held', { name: itemName(t, placed.item), x: placed.x + 1, y: placed.y + 1 }));
      gridRef.current?.focus();
    },
    [t],
  );

  const dropHeld = useCallback(() => {
    if (!held) return;
    const name = itemName(t, held.item);
    if (!canPlace(inv, held.item, cursor.x, cursor.y, held.uid)) {
      setAnnounce(t('inv.blocked', { name }));
      return;
    }
    moveItemAction(held.uid, cursor.x, cursor.y);
    setHeld(null);
    setAnnounce(t('inv.dropped', { name, x: cursor.x + 1, y: cursor.y + 1 }));
    sfx.play('equip');
    const uid = held.uid;
    window.requestAnimationFrame(() => itemRefs.current.get(uid)?.focus());
  }, [held, cursor, inv, t]);

  const ARROW_DIRS: Record<string, [number, number]> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  };

  const handleGridKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const dir = ARROW_DIRS[event.key];
    if (event.key === 'Escape' && held) {
      event.preventDefault();
      event.stopPropagation();
      cancelHeld();
      return;
    }
    if (dir) {
      event.preventDefault();
      const next = cursorStep(cursor, dir[0], dir[1]);
      setCursor(next);
      setAnnounce(describeCursor(next));
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (held) {
        dropHeld();
      } else {
        const occ = cellOccupant(inv, cursor.x, cursor.y);
        if (occ) pickUp(occ);
      }
    }
  };

  const handleItemKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, placed: PlacedItem) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      if (held) {
        // Drop attempts happen on the grid cursor; focusing an item cancels the hold.
        cancelHeld();
        return;
      }
      pickUp(placed);
      return;
    }
    const dir = ARROW_DIRS[event.key];
    if (!dir) return;
    event.preventDefault();
    // Move focus to the nearest item in that direction (or fall back to the grid).
    const fp = footprintOf(placed.item);
    const cx = placed.x + fp.w / 2;
    const cy = placed.y + fp.h / 2;
    let bestUid: string | null = null;
    let bestScore = Infinity;
    for (const other of inv.items) {
      if (other.item.uid === placed.item.uid) continue;
      const ofp = footprintOf(other.item);
      const ox = other.x + ofp.w / 2;
      const oy = other.y + ofp.h / 2;
      const dx = ox - cx;
      const dy = oy - cy;
      if (dir[0] !== 0) {
        if (Math.sign(dx) !== dir[0]) continue;
        const score = Math.abs(dx) + Math.abs(dy) * 2;
        if (score < bestScore) {
          bestScore = score;
          bestUid = other.item.uid;
        }
      } else {
        if (Math.sign(dy) !== dir[1]) continue;
        const score = Math.abs(dy) + Math.abs(dx) * 2;
        if (score < bestScore) {
          bestScore = score;
          bestUid = other.item.uid;
        }
      }
    }
    if (bestUid) itemRefs.current.get(bestUid)?.focus();
    else gridRef.current?.focus();
  };

  // ------------------------------------------------------------------ pointer drag
  const onItemPointerDown = (event: ReactPointerEvent<HTMLButtonElement>, placed: PlacedItem) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if (held) cancelHeld();
    const fp = footprintOf(placed.item);
    const rect = event.currentTarget.getBoundingClientRect();
    const grabX = Math.min(fp.w - 1, Math.max(0, Math.floor((event.clientX - rect.left) / cell)));
    const grabY = Math.min(fp.h - 1, Math.max(0, Math.floor((event.clientY - rect.top) / cell)));
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort (older engines).
    }
    setSelectedUid(placed.item.uid);
    setTip(null);
    setDrag({
      uid: placed.item.uid,
      item: placed.item,
      pointerId: event.pointerId,
      grabX,
      grabY,
      clientX: event.clientX,
      clientY: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      target: null,
      moved: false,
    });
  };

  const onItemPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const grid = gridRef.current;
    if (!grid) return;
    const gRect = grid.getBoundingClientRect();
    const tx = Math.floor((event.clientX - gRect.left) / cell) - drag.grabX;
    const ty = Math.floor((event.clientY - gRect.top) / cell) - drag.grabY;
    const moved = drag.moved || Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 5;
    setDrag({ ...drag, clientX: event.clientX, clientY: event.clientY, target: { x: tx, y: ty }, moved });
  };

  const onItemPointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Already released.
    }
    const d = drag;
    setDrag(null);
    if (!d.moved || !d.target) return;
    const { x, y } = d.target;
    const name = itemName(t, d.item);
    if (canPlace(inv, d.item, x, y, d.uid)) {
      moveItemAction(d.uid, x, y);
      setAnnounce(t('inv.dropped', { name, x: x + 1, y: y + 1 }));
      sfx.play('equip');
    } else {
      setAnnounce(t('inv.blocked', { name }));
    }
  };

  const onItemPointerCancel = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (drag && drag.pointerId === event.pointerId) setDrag(null);
  };

  // ------------------------------------------------------------------ item actions
  const handleEquip = (item: ItemInstance) => {
    const name = itemName(t, item);
    const res = equipItemAction(item.uid);
    if (res.ok) {
      setHeld(null);
      setDrag(null);
      setTip(null);
      setAnnounce(t('inv.equipped', { name }));
      sfx.play('equip');
    } else {
      setAnnounce(t('inv.noSpace'));
      sfx.play('deny');
    }
  };

  const handleUnequip = (slot: EquipSlot, item: ItemInstance) => {
    const name = itemName(t, item);
    if (unequipSlotAction(slot)) {
      setTip(null);
      setAnnounce(t('inv.unequipped', { name }));
      sfx.play('equip');
    } else {
      setAnnounce(t('inv.noSpace'));
      sfx.play('deny');
    }
  };

  const handleSalvage = (item: ItemInstance) => {
    const name = itemName(t, item);
    const gained = salvageYield(item);
    if (salvageItemAction(item.uid)) {
      setSelectedUid(null);
      setTip(null);
      setAnnounce(t('inv.salvaged', { name, mats: formatMaterialList(t, gained) }));
      sfx.play('pickup');
    }
  };

  const handleSell = (item: ItemInstance) => {
    const name = itemName(t, item);
    const gold = sellPrice(item);
    if (sellItemAction(item.uid)) {
      setSelectedUid(null);
      setTip(null);
      setAnnounce(t('inv.sold', { name, n: gold }));
      sfx.play('pickup');
    }
  };

  const handleSalvageJunk = () => {
    const count = salvageJunkAction();
    setAnnounce(count > 0 ? t('inv.salvagedJunk', { n: count }) : t('inv.noneJunk'));
    if (count > 0) {
      setHeld(null);
      setTip(null);
      sfx.play('pickup');
    }
  };

  // ------------------------------------------------------------------ derived selections
  const selectedPlaced = profile.inventory.items.find((p) => p.item.uid === selectedUid) ?? null;
  const selectedEquipSlot = EQUIP_SLOTS.find((s) => profile.equipment[s]?.uid === selectedUid) ?? null;
  const selectedEquipItem = selectedEquipSlot ? profile.equipment[selectedEquipSlot] : null;

  const renderEquipTooltip = (item: ItemInstance, anchor: DOMRect) => {
    setTip({ item, compare: undefined, anchor });
  };
  const renderBagTooltip = (item: ItemInstance, anchor: DOMRect) => {
    setTip({ item, compare: compareTarget(profile.equipment, item), anchor });
  };

  const dragFootprint = drag ? footprintOf(drag.item) : null;
  const heldFootprint = held ? footprintOf(held.item) : null;
  const dropValid = drag && drag.target ? canPlace(inv, drag.item, drag.target.x, drag.target.y, drag.uid) : false;

  return (
    <dialog
      ref={dialogRef}
      className="inv-drawer"
      aria-labelledby="inv-title"
      onCancel={(e) => e.preventDefault()}
      data-open={open ? 'true' : 'false'}
    >
      <div className="inv">
        <header className="inv__head">
          <div className="inv__heading">
            <p className="eyebrow">{t('inv.eyebrow')}</p>
            <h2 id="inv-title" className="modal__title">
              {t('inv.title')}
            </h2>
          </div>
          <div className="inv__wallet" aria-label={t('inv.materials')}>
            <span className="wallet-chip wallet-chip--gold">
              <span className="wallet-chip__label">{t('inv.gold')}</span>
              <strong>{profile.gold}</strong>
            </span>
            {MATERIAL_IDS.map((id: MaterialId) => {
              const art = itemArtUrl(id);
              return (
                <span key={id} className={`wallet-chip wallet-chip--${id}`}>
                  {art ? (
                    <img
                      className="wallet-chip__icon"
                      src={art}
                      alt=""
                      aria-hidden="true"
                      draggable={false}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : null}
                  <span className="wallet-chip__label">{t(`material.${id}`)}</span>
                  <strong>{profile.materials[id]}</strong>
                </span>
              );
            })}
          </div>
          <button type="button" className="btn btn--small" onClick={onClose}>
            {t('inv.close')}
            <kbd className="btn__kbd">I</kbd>
          </button>
        </header>

        <div className="inv__body">
          <section className="inv__equip" aria-label={t('inv.equipment')}>
            <h3 className="section-title">{t('inv.equipment')}</h3>
            <div className="equip-grid">
              {EQUIP_SLOTS.map((slot) => {
                const item = profile.equipment[slot];
                const base = item ? baseById(item.baseId) : undefined;
                return (
                  <button
                    key={slot}
                    type="button"
                    className={`equip-slot${item ? ` is-filled item-border--${item.rarity}` : ''}${
                      item && selectedUid === item.uid ? ' is-selected' : ''
                    }`}
                    aria-label={
                      item
                        ? t('inv.equipSlotAria', {
                            slot: t(slotLabelKey(slot)),
                            name: itemName(t, item),
                            rarity: rarityLabel(t, item.rarity),
                          })
                        : t('inv.slotEmptyAria', { slot: t(slotLabelKey(slot)) })
                    }
                    aria-pressed={Boolean(item && selectedUid === item.uid)}
                    onClick={() => item && setSelectedUid(item.uid)}
                    onPointerEnter={(e) => item && renderEquipTooltip(item, e.currentTarget.getBoundingClientRect())}
                    onPointerLeave={() => setTip(null)}
                    onFocus={(e) => item && !drag && renderEquipTooltip(item, e.currentTarget.getBoundingClientRect())}
                    onBlur={() => setTip(null)}
                  >
                    <span className="equip-slot__label">{t(slotLabelKey(slot))}</span>
                    {item ? (
                      <>
                        <span className="equip-slot__icon" aria-hidden="true">
                          <ItemIcon baseId={item.baseId} icon={base?.icon ?? 'ring'} />
                        </span>
                        <span className="equip-slot__text">
                          <span className="equip-slot__name">
                            <RarityMark rarity={item.rarity} className="equip-slot__mark" />
                            <span className="equip-slot__name-text">{itemName(t, item)}</span>
                          </span>
                          <span className="equip-slot__meta">{rarityLabel(t, item.rarity)} · iLv {item.ilvl}</span>
                        </span>
                      </>
                    ) : (
                      <span className="equip-slot__empty">{t('inv.empty')}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <h3 className="section-title inv__stats-title">{t('build.summary')}</h3>
            <dl className="inv-stats">
              <div>
                <dt>{t('build.stat.maxHp')}</dt>
                <dd>{summary.maxHp}</dd>
              </div>
              <div>
                <dt>{t('stat.armor')}</dt>
                <dd>{summary.armor}</dd>
              </div>
              <div>
                <dt>{t('build.stat.reduction')}</dt>
                <dd>{summary.damageReductionPct}%</dd>
              </div>
              <div>
                <dt>{t('build.stat.maxResource')}</dt>
                <dd>{summary.maxResource}</dd>
              </div>
              <div>
                <dt>{t('build.stat.damage')}</dt>
                <dd>+{summary.damagePct}%</dd>
              </div>
              <div>
                <dt>{t('build.stat.burn')}</dt>
                <dd>+{summary.burnPct}%</dd>
              </div>
              <div>
                <dt>{t('build.stat.crit')}</dt>
                <dd>{summary.critChance}%</dd>
              </div>
              <div>
                <dt>{t('build.stat.cooldown')}</dt>
                <dd>+{summary.cooldownRatePct}%</dd>
              </div>
            </dl>
          </section>

          <section className="inv__bag" aria-label={t('inv.bag', { cols: inv.cols, rows: inv.rows })}>
            <div className="inv__bag-head">
              <h3 className="section-title">{t('inv.bag', { cols: inv.cols, rows: inv.rows })}</h3>
              <span className="inv-count">{t('inv.itemCount', { n: inv.items.length })}</span>
            </div>
            <div
              ref={gridRef}
              className="inv-grid"
              role="group"
              aria-label={t('inv.bagLabel', { cols: inv.cols, rows: inv.rows })}
              tabIndex={0}
              style={{
                width: inv.cols * cell,
                height: inv.rows * cell,
                backgroundSize: `${cell}px ${cell}px`,
              }}
              data-held={held ? 'true' : 'false'}
              onKeyDown={handleGridKeyDown}
              onFocus={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setGridFocused(true);
              }}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setGridFocused(false);
              }}
            >
              {inv.items.map((placed) => {
                  const fp = footprintOf(placed.item);
                  const base = baseById(placed.item.baseId);
                  const isDragging = drag?.uid === placed.item.uid && drag.moved;
                  const isSelected = selectedUid === placed.item.uid;
                  const showName = fp.w * fp.h >= 2;
                  return (
                    <button
                      key={placed.item.uid}
                      type="button"
                      ref={(el) => {
                        if (el) itemRefs.current.set(placed.item.uid, el);
                        else itemRefs.current.delete(placed.item.uid);
                      }}
                      draggable={false}
                      className={`inv-item item-border--${placed.item.rarity}${
                        fp.w >= 2 && fp.h >= 2 ? ' inv-item--big' : ''
                      }${isSelected ? ' is-selected' : ''}${
                        isDragging ? ' is-dragging' : ''
                      }${held?.uid === placed.item.uid ? ' is-held' : ''}`}
                      style={{
                        left: placed.x * cell,
                        top: placed.y * cell,
                        width: fp.w * cell - 2,
                        height: fp.h * cell - 2,
                      }}
                      aria-label={t('inv.itemAria', {
                        name: itemName(t, placed.item),
                        rarity: rarityLabel(t, placed.item.rarity),
                        slot: t(baseSlotLabelKey(base!)),
                        x: placed.x + 1,
                        y: placed.y + 1,
                        w: fp.w,
                        h: fp.h,
                      })}
                      title={itemName(t, placed.item)}
                      onPointerDown={(e) => onItemPointerDown(e, placed)}
                      onPointerMove={onItemPointerMove}
                      onPointerUp={onItemPointerUp}
                      onPointerCancel={onItemPointerCancel}
                      onKeyDown={(e) => handleItemKeyDown(e, placed)}
                      onPointerEnter={(e) => {
                        if (!drag && !held) renderBagTooltip(placed.item, e.currentTarget.getBoundingClientRect());
                      }}
                      onPointerLeave={() => setTip(null)}
                      onFocus={(e) => {
                        if (!drag && !held) renderBagTooltip(placed.item, e.currentTarget.getBoundingClientRect());
                      }}
                      onBlur={() => setTip(null)}
                      onClick={() => setSelectedUid(placed.item.uid)}
                    >
                      <span className="inv-item__top">
                        <ItemBlockArt item={placed.item} size={fp.w * fp.h >= 2 ? 'lg' : 'sm'} />
                        <RarityMark rarity={placed.item.rarity} className="inv-item__mark" />
                      </span>
                      {showName ? <span className="inv-item__name">{itemName(t, placed.item)}</span> : null}
                    </button>
                  );
                })}

              {held && heldFootprint ? (
                <div
                  className={`inv-ghost item-border--${held.item.rarity}`}
                  style={{
                    left: cursor.x * cell,
                    top: cursor.y * cell,
                    width: Math.min(inv.cols - cursor.x, heldFootprint.w) * cell - 2,
                    height: heldFootprint.h * cell - 2,
                  }}
                  aria-hidden="true"
                >
                  <ItemBlockArt item={held.item} size="sm" />
                </div>
              ) : null}

              {drag && drag.moved && drag.target && dragFootprint ? (
                <div
                  className={`inv-drop${dropValid ? ' is-valid' : ' is-invalid'}`}
                  style={{
                    left: drag.target.x * cell,
                    top: drag.target.y * cell,
                    width: dragFootprint.w * cell - 2,
                    height: dragFootprint.h * cell - 2,
                  }}
                  aria-hidden="true"
                />
              ) : null}

              {gridFocused && !held ? (
                <div
                  className="inv-cursor"
                  style={{ left: cursor.x * cell, top: cursor.y * cell, width: cell - 2, height: cell - 2 }}
                  aria-hidden="true"
                />
              ) : null}
            </div>
            <p className="inv__hint">{t('inv.hint')}</p>
          </section>

          <aside className="inv__detail" aria-label={t('inv.title')}>
            {selectedPlaced ? (
              <ItemTooltipContent item={selectedPlaced.item} compare={compareTarget(profile.equipment, selectedPlaced.item)} t={t}>
                <div className="inv-actions">
                  <button type="button" className="btn btn--primary btn--small" onClick={() => handleEquip(selectedPlaced.item)}>
                    {t('inv.action.equip')}
                  </button>
                  <button type="button" className="btn btn--small" onClick={() => handleSalvage(selectedPlaced.item)}>
                    {t('inv.action.salvage')}
                  </button>
                  <button type="button" className="btn btn--small" onClick={() => handleSell(selectedPlaced.item)}>
                    {t('inv.action.sell', { n: sellPrice(selectedPlaced.item) })}
                  </button>
                </div>
              </ItemTooltipContent>
            ) : selectedEquipItem && selectedEquipSlot ? (
              <ItemTooltipContent item={selectedEquipItem} t={t}>
                <div className="inv-actions">
                  <button
                    type="button"
                    className="btn btn--small"
                    onClick={() => handleUnequip(selectedEquipSlot, selectedEquipItem)}
                  >
                    {t('inv.action.unequip')}
                  </button>
                </div>
              </ItemTooltipContent>
            ) : (
              <p className="inv__empty-detail">{t('inv.noSelection')}</p>
            )}
          </aside>
        </div>

        <footer className="inv__foot">
          <button type="button" className="btn btn--small" onClick={handleSalvageJunk}>
            {t('inv.action.salvageJunk')}
          </button>
          <p className="inv__live" role="status" aria-live="polite">
            {announce}
          </p>
        </footer>

        {drag && drag.moved && dragFootprint ? (
          <div
            className={`inv-drag-ghost item-border--${drag.item.rarity}`}
            style={{
              left: drag.clientX - (drag.grabX + 0.5) * cell,
              top: drag.clientY - (drag.grabY + 0.5) * cell,
              width: dragFootprint.w * cell - 2,
              height: dragFootprint.h * cell - 2,
            }}
            aria-hidden="true"
          >
            <ItemBlockArt item={drag.item} size="sm" />
            <span className="inv-item__name">{itemName(t, drag.item)}</span>
          </div>
        ) : null}

        <ItemPopover tip={drag ? null : tip} t={t} />
      </div>
    </dialog>
  );
}
