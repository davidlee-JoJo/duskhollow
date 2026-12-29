import { useEffect, type CSSProperties } from 'react';
import { LOADOUT_SLOTS, classKit, type ClassKit, type Loadout } from '../content/classes';
import { BOSSES, CHAPTER_ZONES, isChapterZoneId } from '../content/chapter';
import { PROVING_TRIALS, PROVING_TRIAL_STACK_CAP, isRareProvingTrial } from '../content/proving';
import { MAX_LEVEL, PARAGON_MAX, paragonXpToNext, xpToNext } from '../content/progression';
import { QUESTS, isChapterQuest, questChapterId } from '../content/quests';
import type { LocaleKey, TranslateFn } from '../content/locales';
import { EMBER_STREAK } from '../content/elites';
import { achievementById } from '../content/achievements';
import {
  clearBanner,
  clearBossCardAction,
  clearSubtitleAction,
  clearToast,
  useUi,
  type HudState,
} from '../app/store';
import { useT } from '../app/i18n';
import { BOSS_ART_IDS, actionIconUrl, bossArtSrc, classCrestUrl, skillArtUrl } from '../app/assets';
import { activeQuestsForContext, questProgress } from '../game/sim/quests';
import { PauseIcon } from './icons';

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

function VitalOrb({
  kind,
  label,
  value,
  max,
}: {
  kind: 'life' | 'oath';
  label: string;
  value: number;
  max: number;
}) {
  const ratio = max > 0 ? clamp01(value / max) : 0;
  const low = kind === 'life' && ratio <= 0.3 && value > 0;
  return (
    <div
      className={`orb orb--${kind}${low ? ' is-low' : ''}`}
      style={{ '--value': ratio } as CSSProperties}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(max)}
      aria-valuenow={Math.round(value)}
    >
      <div className="orb__well">
        <div className="orb__fill" />
        <div className="orb__gloss" />
      </div>
      <div className="orb__readout">
        <span className="orb__label">{label}</span>
        <span className="orb__value">
          {Math.round(value)}
          <span className="orb__max"> / {Math.round(max)}</span>
        </span>
      </div>
    </div>
  );
}

function SkillBar({
  hud,
  loadout,
  kit,
  t,
}: {
  hud: HudState;
  loadout: Loadout;
  kit: ClassKit;
  t: TranslateFn;
}) {
  return (
    <div className="skillbar" role="group" aria-label={t('a11y.skills')}>
      {LOADOUT_SLOTS.map((slot) => {
        const skillId = loadout[slot];
        const def = kit.skills[skillId];
        const state = hud.skills[skillId] ?? { id: skillId, cooldown: 0, cooldownTotal: 1, cost: 0, affordable: true };
        const onCd = state.cooldown > 0.04;
        const cdRatio = onCd ? clamp01(state.cooldown / Math.max(0.01, state.cooldownTotal)) : 0;
        const poor = !state.affordable && state.cost > 0;
        const keyLabel = slot === 'RMB' ? 'RMB' : slot;
        const name = def ? t(def.nameKey) : skillId;
        const title = def ? `${name} — ${t(def.descKey)}` : name;
        const aria = `${keyLabel}: ${name}${onCd ? ` (${state.cooldown.toFixed(1)}s)` : ''}${
          state.cost > 0 ? ` · ${state.cost} ${t(kit.resource.nameKey)}` : ''
        }`;
        const cdLabel = state.cooldown >= 1 ? String(Math.ceil(state.cooldown)) : state.cooldown.toFixed(1);

        return (
          <div
            key={slot}
            className={`slot${onCd ? ' is-cooling' : ''}${poor ? ' is-poor' : ''}`}
            role="img"
            aria-label={aria}
            title={title}
            data-skill={skillId}
            data-slot={slot}
          >
            <div className="slot__icon">
              <img className="slot__art" src={skillArtUrl(skillId)} alt="" draggable={false} />
            </div>
            {onCd ? (
              <div
                className="slot__cooldown"
                style={{ '--cd': cdRatio } as CSSProperties}
                aria-hidden="true"
              >
                <span>{cdLabel}</span>
              </div>
            ) : null}
            {state.cost > 0 ? (
              <span className="slot__cost" aria-hidden="true">
                {state.cost}
              </span>
            ) : null}
            <span className="slot__key" aria-hidden="true">
              {keyLabel}
            </span>
          </div>
        );
      })}

      <div className="slot-divider" aria-hidden="true" />

      <div
        className={`slot slot--dodge${hud.dodgeCharges === 0 ? ' is-empty' : ''}`}
        role="img"
        aria-label={`Space: ${t('skill.dodge.name')} (${hud.dodgeCharges}/${hud.dodgeMaxCharges})`}
        title={`${t('skill.dodge.name')} — Space`}
      >
        <div className="slot__icon">
          <img className="slot__art" src={actionIconUrl('dodge')} alt="" draggable={false} />
        </div>
        <div className="slot__pips" aria-hidden="true">
          {Array.from({ length: hud.dodgeMaxCharges }, (_, i) => (
            <span key={i} className={`pip${i < hud.dodgeCharges ? ' is-full' : ''}`} />
          ))}
        </div>
        <span className="slot__key" aria-hidden="true">
          Space
        </span>
      </div>
    </div>
  );
}

function PotionBelt({ hud, t }: { hud: HudState; t: TranslateFn }) {
  const cooling = hud.potionCooldown > 0;
  return (
    <div
      className={`belt${cooling ? ' is-cooling' : ''}`}
      role="group"
      aria-label={`${t('a11y.belt')}: ${t('hud.potionCharges', { n: hud.potions })}`}
      title={t('skill.potion.name')}
    >
      {Array.from({ length: 4 }, (_, i) => (
        <div
          key={i}
          className={`belt-slot${i < hud.potions ? ' is-full' : ''}`}
          role="img"
          aria-label={`${t('controls.potion')} ${i + 1}: ${i < hud.potions ? t('hud.potionCharges', { n: hud.potions }) : t('toast.noPotions')}`}
        >
          <img className="belt-slot__art" src={actionIconUrl('potion')} alt="" draggable={false} />
          <span className="belt-slot__key" aria-hidden="true">
            {i + 1}
          </span>
        </div>
      ))}
    </div>
  );
}

export function Hud({
  onPause,
  onOpenBuild,
  onOpenInventory,
}: {
  onPause: () => void;
  onOpenBuild: () => void;
  onOpenInventory: () => void;
}) {
  const hud = useUi((s) => s.hud);
  const toast = useUi((s) => s.toast);
  const banner = useUi((s) => s.banner);
  const subtitle = useUi((s) => s.subtitle);
  const subtitlesEnabled = useUi((s) => s.settings.subtitles);
  const bossCard = useUi((s) => s.bossCard);
  const achievements = useUi((s) => s.achievements);
  const loadout = useUi((s) => s.build.loadout);
  const classId = useUi((s) => s.build.classId);
  const characterName = useUi((s) => s.character.name);
  const kit = classKit(classId);
  const touchControls = useUi((s) => s.settings.touchControls);
  const skillPoints = useUi((s) => s.build.skillPoints);
  const talentPoints = useUi((s) => s.build.talentPoints);
  const gold = useUi((s) => s.profile.gold);
  const level = useUi((s) => s.build.level);
  const xp = useUi((s) => s.build.xp);
  const paragon = useUi((s) => s.build.paragon ?? 0);
  const paragonXp = useUi((s) => s.build.paragonXp ?? 0);
  const quests = useUi((s) => s.quests);
  const unspentPoints = skillPoints + talentPoints;
  const t = useT();
  const resourceLabel = t(kit.resource.nameKey);
  const titleDef = achievementById(achievements.titleId);
  const classSubLine = titleDef
    ? `${t(titleDef.titleKey)} · ${characterName ? `${characterName} · ${t(kit.titleKey)}` : t(kit.titleKey)}`
    : characterName
      ? `${characterName} · ${t(kit.titleKey)}`
      : t(kit.titleKey);
  const nextXp = xpToNext(level);
  const atMaxLevel = level >= MAX_LEVEL;
  const paragonNext = paragonXpToNext(paragon);
  const paragonMaxed = paragon >= PARAGON_MAX;
  const xpRatio = atMaxLevel ? (paragonMaxed ? 1 : clamp01(paragonXp / paragonNext)) : clamp01(xp / nextXp);
  const chapterMode = hud.chapterZone !== null;
  const chapterDef = chapterMode && isChapterZoneId(hud.chapterZone as string)
    ? CHAPTER_ZONES[hud.chapterZone as keyof typeof CHAPTER_ZONES]
    : null;
  const riftRun = useUi((s) => s.riftRun);
  const riftZone = hud.chapterZone === 'rift';
  // D-7: track only the active chapter's main-chain quests (q.ch1.* / q.ch2.*); hub/proving track the base quests.
  const chapterContext = chapterDef ? chapterDef.chapter : chapterMode;
  const trackedQuests = activeQuestsForContext(quests, chapterContext).slice(0, 3);
  const contextQuests = QUESTS.filter((q) =>
    chapterDef ? questChapterId(q) === chapterDef.chapter : !isChapterQuest(q),
  );
  const completedQuests = contextQuests.filter((q) => questProgress(quests, q.id).completed).length;
  const questTotal = contextQuests.length;
  const bossDef = hud.boss ? BOSSES[hud.boss.id] : null;
  const buildAria =
    unspentPoints > 0
      ? `${t('hud.build')} (K) · ${t('build.pointsSkill', { n: skillPoints })} · ${t('build.pointsTalent', { n: talentPoints })}`
      : `${t('hud.build')} (K)`;

  useEffect(() => {
    if (!toast) return;
    const id = toast.id;
    const timer = window.setTimeout(() => clearToast(id), toast.tone === 'loot' ? 2300 : 1650);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!banner) return;
    const id = banner.id;
    const timer = window.setTimeout(() => clearBanner(id), 2300);
    return () => window.clearTimeout(timer);
  }, [banner]);

  // D-5 / D-26: narration subtitles are event-driven and clear after their duration (default ~2.6 s).
  useEffect(() => {
    if (!subtitle) return;
    const id = subtitle.id;
    const timer = window.setTimeout(() => clearSubtitleAction(id), subtitle.durationMs ?? 2600);
    return () => window.clearTimeout(timer);
  }, [subtitle]);

  // D-22 (A2): boss intro / phase / defeat cinematic card auto-dismiss.
  useEffect(() => {
    if (!bossCard) return;
    const id = bossCard.id;
    const ms = bossCard.kind === 'intro' ? 2300 : bossCard.kind === 'phase' ? 950 : 1600;
    const timer = window.setTimeout(() => clearBossCardAction(id), ms);
    return () => window.clearTimeout(timer);
  }, [bossCard]);

  const countdown = Math.max(0, Math.ceil(hud.waveTimer));

  return (
    <div
      className={`hud${hud.boss ? ' hud--boss' : ''}${touchControls ? ' hud--touch' : ''}`}
      data-class={kit.id}
      style={{ '--class-accent': kit.color } as CSSProperties}
    >
      <div className="hud__top">
        <div className="panel-chip hud__identity">
          <span className="class-mark class-mark--crest" aria-hidden="true">
            <img
              src={classCrestUrl(kit.id)}
              alt=""
              draggable={false}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </span>
          <div className="class-text">
            <span className="class-name">{t(kit.nameKey)}</span>
            <span className="class-sub">{classSubLine}</span>
          </div>
          <span className="level-badge">
            {t('hud.level', { n: level })}
            {paragon > 0 ? <span className="level-badge__paragon"> · {t('hud.paragonBadge', { n: paragon })}</span> : null}
          </span>
        </div>

        {chapterDef || riftZone ? (
          <div className={`panel-chip hud__wave hud__wave--chapter${riftZone ? ' hud__wave--rift' : ''}`}>
            <span className={`status-dot status-dot--${hud.waveState}`} aria-hidden="true" />
            <span className="wave-label">
              {riftZone ? t('hud.riftZone', { tier: riftRun?.tier ?? 1 }) : t(chapterDef!.nameKey)}
            </span>
            <span className="wave-meta">
              {hud.boss
                ? riftZone
                  ? t('hud.riftBoss')
                  : t('hud.chapterBoss')
                : hud.chapterCleared
                  ? riftZone
                    ? t('hud.riftCleared')
                    : t('hud.chapterCleared')
                  : t('hud.chapterWave', { wave: hud.chapterWave, total: Math.max(1, hud.chapterWavesTotal) })}
              {riftZone && hud.riftDepth > 0 ? ` · ${t('hud.riftDepth', { n: hud.riftDepth })}` : ''}
            </span>
            <span className="wave-meta wave-meta--kills">
              <span aria-hidden="true">· </span>
              {t('hud.slain', { n: hud.kills })}
            </span>
          </div>
        ) : (
          <div className="panel-chip hud__wave">
            <span className={`status-dot status-dot--${hud.waveState}`} aria-hidden="true" />
            <span className="wave-label">{t('hud.wave', { wave: hud.wave })}</span>
            <span className="wave-meta">
              {hud.waveState === 'active'
                ? t('hud.enemies', { n: hud.enemiesRemaining })
                : t('hud.nextWave', { seconds: countdown })}
            </span>
            <span className="wave-sep" aria-hidden="true">
              ·
            </span>
            <span className="wave-meta">{t('hud.slain', { n: hud.kills })}</span>
            {hud.bestWave > 0 ? (
              <>
                <span className="wave-sep" aria-hidden="true">
                  ·
                </span>
                <span className="wave-meta wave-meta--best">{t('hud.best', { n: hud.bestWave })}</span>
              </>
            ) : null}
          </div>
        )}

        <div className="hud__actions">
          <span className="gold-chip" aria-label={t('hud.gold', { n: gold })}>
            <span className="gold-chip__coin" aria-hidden="true">
              ◆
            </span>
            <span aria-hidden="true">{gold}</span>
          </span>
          <button
            type="button"
            className="btn btn--pause btn--bag"
            onClick={onOpenInventory}
            aria-label={`${t('hud.inventory')} (I) · ${t('hud.gold', { n: gold })}`}
          >
            <span className="btn__label">{t('hud.inventory')}</span>
            <kbd className="btn__kbd">I</kbd>
          </button>
          <button
            type="button"
            className="btn btn--pause btn--build"
            onClick={onOpenBuild}
            aria-label={buildAria}
          >
            <span className="btn__label">{t('hud.build')}</span>
            <kbd className="btn__kbd">K</kbd>
            {unspentPoints > 0 ? <span className="btn__dot" aria-hidden="true" /> : null}
          </button>
          <button type="button" className="btn btn--pause" onClick={onPause} aria-label={t('hud.pause')}>
            <PauseIcon className="btn__icon" />
            <span className="btn__label">{t('hud.pause')}</span>
            <kbd className="btn__kbd">Esc</kbd>
          </button>
        </div>
      </div>

      {hud.provingMilestone !== null ? (
        <div className="hud__proving" role="status" aria-live="polite">
          <span className="proving-chip proving-chip--label">{t('hud.provingLabel')}</span>
          {hud.provingTrials.length > 0 ? (
            hud.provingTrials.map((entry) => {
              const def = PROVING_TRIALS[entry.id];
              if (!def) return null;
              return (
                <span
                  key={entry.id}
                  className={`proving-chip${isRareProvingTrial(entry.id) ? ' proving-chip--rare' : ''}`}
                  title={t(def.descKey)}
                >
                  {t(def.nameKey)}
                  {entry.stacks > 1 ? (
                    <span className="proving-chip__stacks">
                      {' '}
                      ×{Math.min(entry.stacks, PROVING_TRIAL_STACK_CAP)}
                      {entry.stacks > PROVING_TRIAL_STACK_CAP ? '+' : ''}
                    </span>
                  ) : null}
                </span>
              );
            })
          ) : (
            <span className="proving-chip proving-chip--hint">{t('hud.provingHint')}</span>
          )}
          <span className="proving-chip proving-chip--milestone">
            {t('hud.provingMilestone', { n: hud.provingMilestone })}
          </span>
        </div>
      ) : null}

      {hud.boss && bossDef ? (
        <div
          className="boss-bar"
          role="group"
          aria-label={t(bossDef.nameKey)}
          data-boss={hud.boss.id}
        >
          <span className="boss-bar__art-wrap" aria-hidden="true">
            {BOSS_ART_IDS.has(hud.boss.id) ? (
              <img
                className="boss-bar__art"
                src={bossArtSrc(hud.boss.id, hud.boss.phase)}
                alt=""
                draggable={false}
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
            ) : (
              <span className="boss-bar__sigil">✦</span>
            )}
          </span>
          <div className="boss-bar__body">
            <div className="boss-bar__head">
              <span className="boss-bar__name">{t(bossDef.nameKey)}</span>
              <span className="boss-bar__title">
                {t(bossDef.titleKey)} · {t('boss.phaseLabel', { phase: hud.boss.phase })}
              </span>
            </div>
            <div
              className="boss-bar__track"
              role="progressbar"
              aria-label={t(bossDef.nameKey)}
              aria-valuemin={0}
              aria-valuemax={Math.round(hud.boss.maxHp)}
              aria-valuenow={Math.round(hud.boss.hp)}
            >
              <span
                className="boss-bar__fill"
                data-phase={hud.boss.phase}
                style={{ width: `${clamp01(hud.boss.hp / Math.max(1, hud.boss.maxHp)) * 100}%` }}
              />
              <span className="boss-bar__mark" style={{ left: '66%' }} aria-hidden="true" />
              <span className="boss-bar__mark" style={{ left: '33%' }} aria-hidden="true" />
            </div>
          </div>
        </div>
      ) : null}

      {subtitle && subtitlesEnabled ? (
        <div key={`subtitle-${subtitle.id}`} className="boss-subtitle" role="status" aria-live="polite">
          {t(subtitle.key, subtitle.vars)}
        </div>
      ) : null}

      {bossCard
        ? (() => {
            const def = BOSSES[bossCard.boss];
            const art = BOSS_ART_IDS.has(bossCard.boss) ? bossArtSrc(bossCard.boss, 1) : null;
            const tagKey: LocaleKey =
              bossCard.kind === 'intro'
                ? 'boss.introTag'
                : bossCard.kind === 'phase'
                  ? 'boss.phaseTag'
                  : 'boss.defeatedTag';
            const quoteKey = `boss.${bossCard.boss}.intro` as LocaleKey;
            return (
              <div
                key={`boss-card-${bossCard.id}`}
                className={`boss-card boss-card--${bossCard.kind}`}
                role="status"
                aria-live="polite"
              >
                <div className="boss-card__bar boss-card__bar--top" aria-hidden="true" />
                <div className="boss-card__bar boss-card__bar--bottom" aria-hidden="true" />
                <div className="boss-card__panel">
                  {art ? (
                    <img
                      className="boss-card__art"
                      src={art}
                      alt=""
                      draggable={false}
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  ) : null}
                  <div className="boss-card__text">
                    <span className="boss-card__eyebrow">{t(tagKey)}</span>
                    <span className="boss-card__name">{t(def.nameKey)}</span>
                    <span className="boss-card__title">
                      {t(def.titleKey)}
                      {bossCard.phase ? ` · ${t('boss.phaseLabel', { phase: bossCard.phase })}` : ''}
                    </span>
                    {bossCard.kind !== 'phase' ? (
                      <span className="boss-card__quote">{t(quoteKey)}</span>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })()
        : null}

      {hud.emberStreak >= 2 ? (
        <div
          className="ember-streak"
          role="status"
          aria-live="polite"
          style={{ '--streak': clamp01(hud.emberStreakTimer / EMBER_STREAK.window) } as CSSProperties}
        >
          <span className="ember-streak__flame" aria-hidden="true">
            ✦
          </span>
          <span className="ember-streak__label">{t('hud.emberStreak')}</span>
          <span className="ember-streak__count">×{hud.emberStreak}</span>
          <span className="ember-streak__track" aria-hidden="true">
            <span className="ember-streak__fill" />
          </span>
        </div>
      ) : null}

      <aside className="quest-tracker" aria-label={t('hud.quests')}>
        <div className="quest-tracker__head">
          <span className="quest-tracker__title">{t('hud.quests')}</span>
          <span className="quest-tracker__count">{t('hud.questDone', { n: completedQuests, total: questTotal })}</span>
        </div>
        {trackedQuests.length > 0 ? (
          <ul className="quest-list">
            {trackedQuests.map((quest) => {
              const p = questProgress(quests, quest.id);
              return (
                <li key={quest.id} className="quest-item">
                  <div className="quest-item__row">
                    <span className="quest-item__name">{t(quest.nameKey)}</span>
                    <span className="quest-item__num">
                      {t('hud.questProgress', { n: p.progress, target: quest.target })}
                    </span>
                  </div>
                  <div className="quest-item__bar" aria-hidden="true">
                    <span style={{ width: `${Math.round((p.progress / quest.target) * 100)}%` }} />
                  </div>
                  <span className="quest-item__desc">{t(quest.descKey)}</span>
                </li>
              );
            })}
          </ul>
        ) : null}
      </aside>

      {banner ? (
        <div key={`banner-${banner.id}`} className="banner" role="status" aria-live="polite">
          {t(banner.key, banner.vars)}
        </div>
      ) : null}

      {toast ? (
        <div key={`toast-${toast.id}`} className={`toast toast--${toast.tone ?? 'info'}`} role="status" aria-live="polite">
          {t(toast.key, toast.vars)}
        </div>
      ) : null}

      <div className="hud__bottom">
        <div className="orb-wrap orb-wrap--life">
          <VitalOrb kind="life" label={t('hud.life')} value={hud.hp} max={hud.maxHp} />
        </div>

        <div className="hud__center">
          <div className="xp-wrap">
            <div
              className="xp-bar"
              role="progressbar"
              aria-label={t('hud.xp')}
              aria-valuemin={0}
              aria-valuemax={atMaxLevel ? paragonNext : nextXp}
              aria-valuenow={Math.round(atMaxLevel ? paragonXp : xp)}
            >
              <span className="xp-bar__fill" style={{ width: `${xpRatio * 100}%` }} />
            </div>
            <span className="xp-text">
              {atMaxLevel
                ? paragonMaxed
                  ? t('hud.paragonMax', { n: paragon })
                  : t('hud.paragonXpValue', { n: paragon, xp: Math.round(paragonXp), next: paragonNext })
                : t('hud.xpValue', { xp: Math.round(xp), next: nextXp })}
            </span>
          </div>
          <div className="hud__status">
            {hud.guardTimer > 0 ? (
              <div className="guard-chip" aria-hidden="true">
                {t('hud.guard')} · {hud.guardTimer.toFixed(1)}s
              </div>
            ) : null}
            {hud.unbrokenTimer > 0 ? (
              <div className="guard-chip guard-chip--unbroken" aria-hidden="true">
                {t('hud.unbroken')} · {hud.unbrokenTimer.toFixed(1)}s
              </div>
            ) : null}
          </div>
          <SkillBar hud={hud} loadout={loadout} kit={kit} t={t} />
          <PotionBelt hud={hud} t={t} />
        </div>

        <div className="orb-wrap orb-wrap--oath">
          <VitalOrb kind="oath" label={resourceLabel} value={hud.resource} max={hud.maxResource} />
        </div>
      </div>

      <p className="hud__hint">{t('hud.hint')}</p>
    </div>
  );
}
