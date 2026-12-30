import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { LOADOUT_SLOTS, classKit, type LoadoutSlot } from '../content/classes';
import { MAX_LEVEL, xpToNext } from '../content/progression';
import type { BufferedAction } from '../game/sim/types';
import type { TargetMode } from '../game/input/targeting';
import { useT } from '../app/i18n';
import { useUi } from '../app/store';
import { actionIconUrl, skillArtUrl } from '../app/assets';
import { sfx } from '../game/audio/Sfx';
import { virtualInput } from '../game/input/VirtualInput';

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const SKILL_ACTIONS: Partial<Record<LoadoutSlot, BufferedAction>> = { Q: 'skill2', E: 'skill3', R: 'skill4' };
/**
 * D-28: the right joystick is now the big Attack button. The five skill/dodge buttons fan out
 * around it from left to straight up; angles are degrees in screen space (0° right, 90° down).
 */
const ARC_ANGLES = [195, 216.2, 237.4, 258.6, 279.8] as const;

function arcStyle(index: number): CSSProperties {
  const rad = (ARC_ANGLES[index]! * Math.PI) / 180;
  return { '--dx': Math.cos(rad).toFixed(4), '--dy': Math.sin(rad).toFixed(4) } as CSSProperties;
}

/**
 * D-28 — Mobile mode overlay: left movement stick, a dedicated basic-attack button, a target
 * toggle (normal mobs / strong elite + boss enemies), skill buttons, dodge and healing flask.
 * Rendered only while the player is actively fighting with `touchControls` enabled. Writes into
 * the pure `virtualInput` singleton read by `GameScene.buildInput()`.
 */
function MoveJoystick({ label, onChange }: { label: string; onChange: (x: number, y: number) => void }) {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<number | null>(null);

  const setKnob = (dx: number, dy: number): void => {
    const knob = knobRef.current;
    if (knob) knob.style.transform = `translate(-50%, -50%) translate(${dx}px, ${dy}px)`;
  };

  const update = (clientX: number, clientY: number): void => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const max = rect.width * 0.3;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > max) {
      dx = (dx / len) * max;
      dy = (dy / len) * max;
    }
    setKnob(dx, dy);
    onChange(dx / max, dy / max);
  };

  const reset = (): void => {
    pointerRef.current = null;
    baseRef.current?.classList.remove('is-active');
    setKnob(0, 0);
    onChange(0, 0);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (pointerRef.current !== null) return;
    event.preventDefault();
    pointerRef.current = event.pointerId;
    baseRef.current?.classList.add('is-active');
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Synthetic / unsupported pointer capture is fine; moves still arrive while over the base.
    }
    update(event.clientX, event.clientY);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (pointerRef.current !== event.pointerId) return;
    event.preventDefault();
    update(event.clientX, event.clientY);
  };

  const onPointerEnd = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (pointerRef.current !== event.pointerId) return;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Already released.
    }
    reset();
  };

  return (
    <div
      ref={baseRef}
      className="touch-joystick touch-joystick--move"
      role="group"
      aria-labelledby="touch-joystick-move"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
      onLostPointerCapture={() => {
        if (pointerRef.current !== null) reset();
      }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <span id="touch-joystick-move" className="touch-joystick__caption">
        {label}
      </span>
      <div ref={knobRef} className="touch-joystick__knob" aria-hidden="true" />
    </div>
  );
}

export function TouchControls() {
  const t = useT();
  const hud = useUi((s) => s.hud);
  const loadout = useUi((s) => s.build.loadout);
  const classId = useUi((s) => s.build.classId);
  const level = useUi((s) => s.build.level);
  const xp = useUi((s) => s.build.xp);
  const kit = classKit(classId);
  const resourceLabel = t(kit.resource.nameKey);
  const [targetMode, setTargetMode] = useState<TargetMode>(() => virtualInput.getTargetMode());

  // Reset every held stick / button / queued action whenever the overlay disappears (pause, dialog, death, hub).
  useEffect(() => () => virtualInput.reset(), []);

  const pressAction = (action: BufferedAction): void => {
    sfx.unlock();
    virtualInput.pressAction(action);
  };

  const toggleTargetMode = (): void => {
    sfx.unlock();
    setTargetMode(virtualInput.toggleTargetMode());
  };

  const setAttackHeld = (held: boolean): void => {
    if (held) sfx.unlock();
    virtualInput.setAttackHeld(held);
  };

  const hpRatio = clamp01(hud.hp / Math.max(1, hud.maxHp));
  const resourceRatio = clamp01(hud.resource / Math.max(1, hud.maxResource));
  const nextXp = xpToNext(level);
  const xpRatio = level >= MAX_LEVEL ? 1 : clamp01(xp / Math.max(1, nextXp));
  const targetLabel = targetMode === 'strong' ? t('touch.targetStrong') : t('touch.targetNormal');

  const skillButton = (slot: LoadoutSlot, index: number) => {
    const skillId = loadout[slot];
    const def = kit.skills[skillId];
    const state = hud.skills[skillId] ?? { id: skillId, cooldown: 0, cooldownTotal: 1, cost: 0, affordable: true };
    const onCd = state.cooldown > 0.04;
    const cdRatio = onCd ? clamp01(state.cooldown / Math.max(0.01, state.cooldownTotal)) : 0;
    const poor = !state.affordable && state.cost > 0;
    const name = def ? t(def.nameKey) : skillId;
    const cdLabel = state.cooldown >= 1 ? String(Math.ceil(state.cooldown)) : state.cooldown.toFixed(1);
    const aria = `${name}${onCd ? ` (${cdLabel}s)` : ''}${state.cost > 0 ? ` · ${state.cost} ${resourceLabel}` : ''}`;
    const action = SKILL_ACTIONS[slot];

    if (slot === 'RMB') {
      return (
        <button
          key={slot}
          type="button"
          style={arcStyle(index)}
          className={`touch-btn touch-btn--skill${onCd ? ' is-cooling' : ''}${poor ? ' is-poor' : ''}`}
          aria-label={aria}
          onPointerDown={(event) => {
            event.preventDefault();
            sfx.unlock();
            virtualInput.setRmbHeld(true);
            try {
              event.currentTarget.setPointerCapture(event.pointerId);
            } catch {
              // Ignore unsupported capture.
            }
          }}
          onPointerUp={() => virtualInput.setRmbHeld(false)}
          onPointerCancel={() => virtualInput.setRmbHeld(false)}
          onLostPointerCapture={() => virtualInput.setRmbHeld(false)}
          onContextMenu={(event) => event.preventDefault()}
        >
          <img className="touch-btn__art" src={skillArtUrl(skillId)} alt="" draggable={false} />
          {onCd ? (
            <span className="touch-btn__cd" style={{ '--cd': cdRatio } as CSSProperties} aria-hidden="true">
              {cdLabel}
            </span>
          ) : null}
          <span className="touch-btn__tag" aria-hidden="true">
            {t('touch.rmbTag')}
          </span>
        </button>
      );
    }

    return (
      <button
        key={slot}
        type="button"
        style={arcStyle(index)}
        className={`touch-btn touch-btn--skill${onCd ? ' is-cooling' : ''}${poor ? ' is-poor' : ''}`}
        aria-label={aria}
        onPointerDown={(event) => {
          event.preventDefault();
          if (action) pressAction(action);
          event.currentTarget.classList.add('is-down');
        }}
        onPointerUp={(event) => event.currentTarget.classList.remove('is-down')}
        onPointerCancel={(event) => event.currentTarget.classList.remove('is-down')}
        onPointerLeave={(event) => event.currentTarget.classList.remove('is-down')}
        onContextMenu={(event) => event.preventDefault()}
      >
        <img className="touch-btn__art" src={skillArtUrl(skillId)} alt="" draggable={false} />
        {onCd ? (
          <span className="touch-btn__cd" style={{ '--cd': cdRatio } as CSSProperties} aria-hidden="true">
            {cdLabel}
          </span>
        ) : null}
        <span className="touch-btn__tag" aria-hidden="true">
          {slot}
        </span>
      </button>
    );
  };

  return (
    <div
      className="touch-controls"
      data-class={kit.id}
      style={{ '--class-accent': kit.color } as CSSProperties}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="touch-vitals" role="group" aria-label={`${t('hud.life')} · ${resourceLabel}`}>
        <div
          className="touch-vital"
          role="progressbar"
          aria-label={t('hud.life')}
          aria-valuemin={0}
          aria-valuemax={Math.round(hud.maxHp)}
          aria-valuenow={Math.round(hud.hp)}
        >
          <span className="touch-vital__label">{t('hud.life')}</span>
          <span className="touch-vital__track">
            <span className="touch-vital__fill touch-vital__fill--life" style={{ width: `${hpRatio * 100}%` }} />
          </span>
          <span className="touch-vital__value">
            {Math.round(hud.hp)} / {Math.round(hud.maxHp)}
          </span>
        </div>
        <div
          className="touch-vital"
          role="progressbar"
          aria-label={resourceLabel}
          aria-valuemin={0}
          aria-valuemax={Math.round(hud.maxResource)}
          aria-valuenow={Math.round(hud.resource)}
        >
          <span className="touch-vital__label">{resourceLabel}</span>
          <span className="touch-vital__track">
            <span className="touch-vital__fill touch-vital__fill--resource" style={{ width: `${resourceRatio * 100}%` }} />
          </span>
          <span className="touch-vital__value">
            {Math.round(hud.resource)} / {Math.round(hud.maxResource)}
          </span>
        </div>
        <div
          className="touch-xp"
          role="progressbar"
          aria-label={t('hud.xp')}
          aria-valuemin={0}
          aria-valuemax={nextXp}
          aria-valuenow={Math.round(xp)}
        >
          <span className="touch-xp__label" aria-hidden="true">
            XP
          </span>
          <span className="touch-xp__track">
            <span className="touch-xp__fill" style={{ width: `${xpRatio * 100}%` }} />
          </span>
        </div>
      </div>

      <MoveJoystick label={t('touch.move')} onChange={(x, y) => virtualInput.setMove(x, y)} />

      <div className="touch-combat" role="group" aria-label={t('touch.actions')}>
        <div className="touch-actions">
          {LOADOUT_SLOTS.map((slot, index) => skillButton(slot, index))}
          {/* D-28 follow-up: the aim/target toggle moved into the dodge button's old arc slot. */}
          <button
            type="button"
            style={arcStyle(4)}
            className={`touch-btn touch-btn--target${targetMode === 'strong' ? ' is-strong' : ''}`}
            data-mode={targetMode}
            aria-label={t('touch.targetAria', { mode: targetLabel })}
            onClick={toggleTargetMode}
            onContextMenu={(event) => event.preventDefault()}
          >
            <svg className="touch-target__icon" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="12" cy="12" r="2.2" fill="currentColor" />
              <path
                d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
            <span className="touch-target__mode" aria-hidden="true">
              {targetLabel}
            </span>
            <span className="touch-btn__tag" aria-hidden="true">
              {t('touch.target')}
            </span>
          </button>
        </div>

        {/* D-28 follow-up: dodge now sits beside the attack button in the old target-toggle slot. */}
        <button
          type="button"
          className={`touch-btn touch-btn--dodge touch-dodge${hud.dodgeCharges === 0 ? ' is-empty' : ''}`}
          aria-label={`${t('skill.dodge.name')} (${hud.dodgeCharges}/${hud.dodgeMaxCharges})`}
          onPointerDown={(event) => {
            event.preventDefault();
            pressAction('dodge');
            event.currentTarget.classList.add('is-down');
          }}
          onPointerUp={(event) => event.currentTarget.classList.remove('is-down')}
          onPointerCancel={(event) => event.currentTarget.classList.remove('is-down')}
          onPointerLeave={(event) => event.currentTarget.classList.remove('is-down')}
          onContextMenu={(event) => event.preventDefault()}
        >
          <img className="touch-btn__art" src={actionIconUrl('dodge')} alt="" draggable={false} />
          <span className="touch-btn__badge" aria-hidden="true">
            {hud.dodgeCharges}
          </span>
        </button>

        <button
          type="button"
          className="touch-btn touch-btn--attack"
          aria-label={t('touch.attack')}
          onPointerDown={(event) => {
            event.preventDefault();
            setAttackHeld(true);
            event.currentTarget.classList.add('is-down');
            try {
              event.currentTarget.setPointerCapture(event.pointerId);
            } catch {
              // Ignore unsupported capture.
            }
          }}
          onPointerUp={(event) => {
            setAttackHeld(false);
            event.currentTarget.classList.remove('is-down');
          }}
          onPointerCancel={(event) => {
            setAttackHeld(false);
            event.currentTarget.classList.remove('is-down');
          }}
          onLostPointerCapture={(event) => {
            setAttackHeld(false);
            event.currentTarget.classList.remove('is-down');
          }}
          onContextMenu={(event) => event.preventDefault()}
        >
          <svg className="touch-attack__icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4.8 19.2l3.4-.8L19.4 7.2 16.8 4.6 5.6 15.8 4.8 19.2z" fill="currentColor" />
            <path d="M14.4 6.8l2.8 2.8" stroke="#1b1207" strokeWidth="1.3" />
          </svg>
          <span className="touch-attack__label" aria-hidden="true">
            {t('touch.attack')}
          </span>
        </button>
      </div>

      {/* D-21: healing flask sits close around the LEFT move joystick (upper-right satellite). */}
      <button
        type="button"
        style={{ '--dx': 0.5736, '--dy': -0.8192 } as CSSProperties}
        className={`touch-btn touch-btn--potion touch-potion${hud.potions === 0 ? ' is-empty' : ''}`}
        aria-label={`${t('skill.potion.name')} (${hud.potions}/4)`}
        onPointerDown={(event) => {
          event.preventDefault();
          pressAction('potion');
          event.currentTarget.classList.add('is-down');
        }}
        onPointerUp={(event) => event.currentTarget.classList.remove('is-down')}
        onPointerCancel={(event) => event.currentTarget.classList.remove('is-down')}
        onPointerLeave={(event) => event.currentTarget.classList.remove('is-down')}
        onContextMenu={(event) => event.preventDefault()}
      >
        <img className="touch-btn__art" src={actionIconUrl('potion')} alt="" draggable={false} />
        <span className="touch-btn__badge" aria-hidden="true">
          {hud.potions}
        </span>
      </button>
    </div>
  );
}
