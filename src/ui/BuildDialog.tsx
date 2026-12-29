import { useState, type ChangeEvent } from 'react';
import {
  LOADOUT_SLOTS,
  MAX_SKILL_LEVEL,
  classKit,
  talentByIdInKit,
  talentsByBranchInKit,
  tierGate,
  variantsForSkill,
  type LoadoutSlot,
  type TalentNodeDef,
  type VariantTier,
} from '../content/classes';
import {
  canUpgradeSkill,
  chooseVariant,
  isVariantUnlocked,
  learnTalent,
  setLoadoutSlot,
  skillLevel,
  spentInBranch,
  summarizeBuild,
  talentAvailability,
  upgradeSkill,
  type BuildState,
} from '../content/build';
import { ATTR_DEFS, ATTR_IDS } from '../content/progression';
import { spendAttributeAction, useUi, updateBuild } from '../app/store';
import { useT } from '../app/i18n';
import { assetUrl, skillArtUrl, tabIconUrl } from '../app/assets';
import type { TranslateFn } from '../content/locales';
import { Modal } from './Modal';

type Tab = 'skills' | 'talents' | 'attributes';

function slotLabel(slot: LoadoutSlot, t: TranslateFn): string {
  if (slot === 'RMB') return t('build.slotRMB');
  if (slot === 'Q') return t('build.slotQ');
  if (slot === 'E') return t('build.slotE');
  return t('build.slotR');
}

function VariantGroup({
  build,
  skillId,
  tier,
  onChoose,
  t,
}: {
  build: BuildState;
  skillId: string;
  tier: VariantTier;
  onChoose: (skillId: string, tier: VariantTier, id: string | null) => void;
  t: TranslateFn;
}) {
  const kit = classKit(build.classId);
  const unlocked = isVariantUnlocked(build, skillId, tier);
  const chosen = build.variants[skillId]?.[tier];
  const options = variantsForSkill(kit, skillId, tier);
  return (
    <div className={`variant-group${unlocked ? '' : ' is-locked'}`}>
      <div className="variant-group__head">
        <span className="variant-group__title">{t('build.variantTier', { tier })}</span>
        <span className="variant-group__state">
          {unlocked ? null : t('build.variantLocked', { tier })}
        </span>
      </div>
      <div className="variant-group__options" role="group" aria-label={t('build.variantTier', { tier })}>
        {options.map((v) => {
          const active = chosen === v.id;
          return (
            <button
              key={v.id}
              type="button"
              className={`variant-btn${active ? ' is-active' : ''}`}
              aria-pressed={active}
              disabled={!unlocked}
              onClick={() => onChoose(skillId, tier, active ? null : v.id)}
            >
              <span className="variant-btn__name">{t(v.nameKey)}</span>
              <span className="variant-btn__desc">{t(v.descKey)}</span>
              {active ? <span className="variant-btn__mark">◆ {t('build.pressAgain')}</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TalentNodeButton({
  build,
  node,
  onLearn,
  t,
}: {
  build: BuildState;
  node: TalentNodeDef;
  onLearn: (id: string) => void;
  t: TranslateFn;
}) {
  const avail = talentAvailability(build, node.id);
  const rank = build.talents[node.id] ?? 0;
  const lockedTier = avail === 'tier-locked';
  const status =
    avail === 'maxed'
      ? t('build.talentMaxed')
      : lockedTier
        ? t('build.talentTierLocked', { n: tierGate(node.tier) - spentInBranch(build, node.branch) })
        : avail === 'no-points'
          ? t('build.talentNoPoints')
          : null;
  return (
    <button
      type="button"
      className={`talent-node talent-node--${avail}${rank > 0 ? ' is-learned' : ''}`}
      disabled={avail !== 'available'}
      title={status ?? t('build.upgrade')}
      onClick={() => onLearn(node.id)}
    >
      <span className="talent-node__top">
        <span className="talent-node__name">{t(node.nameKey)}</span>
        <span className="talent-node__rank">
          {t('build.rank', { r: rank, max: node.maxRank })}
        </span>
      </span>
      <span className="talent-node__desc">{t(node.descKey)}</span>
      {status ? <span className="talent-node__status">{status}</span> : null}
    </button>
  );
}

export function BuildDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const build = useUi((s) => s.build);
  const t = useT();
  const [tab, setTab] = useState<Tab>('skills');
  const [announce, setAnnounce] = useState('');
  const kit = classKit(build.classId);

  const summary = summarizeBuild(build);

  const handleLoadout = (slot: LoadoutSlot, event: ChangeEvent<HTMLSelectElement>) => {
    const skillId = event.target.value;
    const next = setLoadoutSlot(build, slot, skillId);
    updateBuild(next);
    const def = kit.skills[skillId];
    setAnnounce(t('build.msg.loadout', { slot: slotLabel(slot, t), name: def ? t(def.nameKey) : skillId }));
  };

  const handleUpgrade = (skillId: string) => {
    const next = upgradeSkill(build, skillId);
    if (next === build) return;
    updateBuild(next);
    const def = kit.skills[skillId];
    setAnnounce(t('build.msg.upgraded', { name: def ? t(def.nameKey) : skillId, lv: skillLevel(next, skillId) }));
  };

  const handleVariant = (skillId: string, tier: VariantTier, id: string | null) => {
    const next = chooseVariant(build, skillId, tier, id);
    if (next === build) return;
    updateBuild(next);
    const def = kit.skills[skillId];
    const skillName = def ? t(def.nameKey) : skillId;
    if (id) {
      const v = variantsForSkill(kit, skillId, tier).find((x) => x.id === id);
      setAnnounce(t('build.msg.variant', { name: skillName, variant: v ? t(v.nameKey) : id }));
    } else {
      setAnnounce(t('build.msg.variantCleared', { name: skillName }));
    }
  };

  const handleLearn = (nodeId: string) => {
    const next = learnTalent(build, nodeId);
    if (next === build) return;
    updateBuild(next);
    const node = talentByIdInKit(kit, nodeId);
    setAnnounce(t('build.msg.talent', { name: node ? t(node.nameKey) : nodeId, r: next.talents[nodeId] ?? 1 }));
  };

  const handleAddAttribute = (attr: (typeof ATTR_IDS)[number]) => {
    if (build.attributePoints <= 0) return;
    spendAttributeAction(attr);
    setAnnounce(t('build.msg.attribute', { name: t(ATTR_DEFS[attr].nameKey), n: (build.attributes[attr] ?? 0) + 1 }));
  };

  return (
    <Modal open={open} labelledBy="build-title" dismissible onClose={onClose} className="modal--build">
      <div className="build">
        <header className="build__head">
          <img className="build__portrait" src={assetUrl(kit.portrait)} alt="" draggable={false} />
          <div className="build__heading">
            <p className="eyebrow">
              {t('build.eyebrow')} · {t(kit.titleKey)}
            </p>
            <h2 id="build-title" className="modal__title">
              {t('build.title')} · {t(kit.nameKey)}
            </h2>
            <div className="build__points">
              <span className="point-chip">{t('hud.level', { n: build.level })}</span>
              {(build.paragon ?? 0) > 0 ? (
                <span className="point-chip">{t('hud.paragonBadge', { n: build.paragon })}</span>
              ) : null}
              <span className="point-chip">{t('build.pointsSkill', { n: build.skillPoints })}</span>
              <span className="point-chip">{t('build.pointsTalent', { n: build.talentPoints })}</span>
              <span className="point-chip">{t('build.pointsAttr', { n: build.attributePoints })}</span>
            </div>
          </div>
          <div className="build__tabs" role="tablist" aria-label={t('build.tabsLabel')}>
            <button
              type="button"
              role="tab"
              id="build-tab-skills"
              aria-selected={tab === 'skills'}
              aria-controls="build-panel"
              className={`tab-btn${tab === 'skills' ? ' is-active' : ''}`}
              data-autofocus
              onClick={() => setTab('skills')}
            >
              <img className="tab-btn__icon" src={tabIconUrl('skills')} alt="" aria-hidden="true" draggable={false} />
              {t('build.tabSkills')}
            </button>
            <button
              type="button"
              role="tab"
              id="build-tab-talents"
              aria-selected={tab === 'talents'}
              aria-controls="build-panel"
              className={`tab-btn${tab === 'talents' ? ' is-active' : ''}`}
              onClick={() => setTab('talents')}
            >
              <img className="tab-btn__icon" src={tabIconUrl('talents')} alt="" aria-hidden="true" draggable={false} />
              {t('build.tabTalents')}
            </button>
            <button
              type="button"
              role="tab"
              id="build-tab-attributes"
              aria-selected={tab === 'attributes'}
              aria-controls="build-panel"
              className={`tab-btn${tab === 'attributes' ? ' is-active' : ''}`}
              onClick={() => setTab('attributes')}
            >
              <img className="tab-btn__icon" src={tabIconUrl('attributes')} alt="" aria-hidden="true" draggable={false} />
              {t('build.tabAttributes')}
            </button>
          </div>
        </header>

        <div
          id="build-panel"
          role="tabpanel"
          aria-labelledby={
            tab === 'skills'
              ? 'build-tab-skills'
              : tab === 'talents'
                ? 'build-tab-talents'
                : 'build-tab-attributes'
          }
          className="build__panel"
        >
          {tab === 'skills' ? (
            <>
              <section className="build-section" aria-label={t('build.loadout')}>
                <h3 className="section-title">{t('build.loadout')}</h3>
                <p className="build-hint">{t('build.loadoutHint')}</p>
                <div className="loadout-grid">
                  {LOADOUT_SLOTS.map((slot) => {
                    const current = build.loadout[slot];
                    return (
                      <div key={slot} className="loadout-slot">
                        <div className="loadout-slot__icon">
                          <img src={skillArtUrl(current)} alt="" draggable={false} />
                        </div>
                        <label className="loadout-slot__field">
                          <span className="loadout-slot__key">{slotLabel(slot, t)}</span>
                          <select
                            className="select"
                            value={current}
                            aria-label={t('build.slotLabel', { slot: slotLabel(slot, t) })}
                            onChange={(e) => handleLoadout(slot, e)}
                          >
                            {kit.skillIds.map((id) => {
                              const def = kit.skills[id];
                              return (
                                <option key={id} value={id}>
                                  {def ? t(def.nameKey) : id}
                                </option>
                              );
                            })}
                          </select>
                        </label>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="build-section" aria-label={t('build.classSkills', { name: t(kit.nameKey) })}>
                <div className="skill-cards">
                  <article key="basic" className="skill-card skill-card--basic">
                    <div className="skill-card__head">
                      <div className="skill-card__icon skill-card__icon--basic" aria-hidden="true">
                        {kit.basic.icon ? (
                          <img src={skillArtUrl(kit.basic.icon)} alt="" draggable={false} />
                        ) : (
                          '◆'
                        )}
                      </div>
                      <div className="skill-card__title">
                        <h4>{t(kit.basic.nameKey)}</h4>
                        <span className="skill-card__meta">
                          {t('build.basicAttack')} · {t('build.skillBasic')} · {kit.basic.damage}
                        </span>
                      </div>
                    </div>
                    <p className="skill-card__desc">{t(kit.basic.descKey)}</p>
                    <p className="skill-card__note">{t('build.variantBasicNote')}</p>
                  </article>
                  {kit.skillIds.map((id) => {
                    const def = kit.skills[id];
                    if (!def) return null;
                    const lv = skillLevel(build, id);
                    const boundSlot = LOADOUT_SLOTS.find((s) => build.loadout[s] === id);
                    const canUp = canUpgradeSkill(build, id);
                    return (
                      <article key={id} className="skill-card">
                        <div className="skill-card__head">
                          <div className="skill-card__icon">
                            <img src={skillArtUrl(id)} alt="" draggable={false} />
                          </div>
                          <div className="skill-card__title">
                            <h4>{t(def.nameKey)}</h4>
                            <span className="skill-card__meta">
                              {t('build.skillLevel', { lv, max: MAX_SKILL_LEVEL })} ·{' '}
                              {boundSlot ? t('build.inLoadout', { slot: slotLabel(boundSlot, t) }) : t('build.benched')}
                              {def.cost > 0 ? ` · ${def.cost} ${t(kit.resource.nameKey)}` : ''}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="btn btn--small"
                            disabled={!canUp}
                            onClick={() => handleUpgrade(id)}
                          >
                            {lv >= MAX_SKILL_LEVEL
                              ? t('build.maxLevel')
                              : canUp
                                ? t('build.upgrade')
                                : t('build.noSkillPoints')}
                          </button>
                        </div>
                        <p className="skill-card__desc">{t(def.descKey)}</p>
                        <VariantGroup build={build} skillId={id} tier={3} onChoose={handleVariant} t={t} />
                        <VariantGroup build={build} skillId={id} tier={5} onChoose={handleVariant} t={t} />
                      </article>
                    );
                  })}
                </div>
              </section>
            </>
          ) : tab === 'talents' ? (
            <section className="build-section" aria-label={t('build.tabTalents')}>
              <div className="talent-toolbar">
                <p className="build-hint">{t('build.respecHint')}</p>
              </div>
              <div className="talent-branches">
                {kit.talentBranches.map((branch) => {
                  const nodes = talentsByBranchInKit(kit, branch.id);
                  const tiers = Array.from(new Set(nodes.map((n) => n.tier))).sort((a, b) => a - b);
                  return (
                    <div key={branch.id} className={`talent-branch talent-branch--${branch.id}`}>
                      <header className="talent-branch__head">
                        <h3>{t(branch.nameKey)}</h3>
                        <p>{t(branch.descKey)}</p>
                        <span className="talent-branch__points">
                          {t('build.branchPoints', { n: spentInBranch(build, branch.id) })}
                        </span>
                      </header>
                      {tiers.map((tier) => (
                        <div key={tier} className="talent-tier">
                          <span className="talent-tier__label">{t('build.tier', { n: tier + 1 })}</span>
                          <div className="talent-tier__nodes">
                            {nodes
                              .filter((n) => n.tier === tier)
                              .map((node) => (
                                <TalentNodeButton key={node.id} build={build} node={node} onLearn={handleLearn} t={t} />
                              ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </section>
          ) : (
            <section className="build-section" aria-label={t('build.tabAttributes')}>
              <p className="build-hint">{t('build.attrHint')}</p>
              <div className="attr-grid">
                {ATTR_IDS.map((attr) => {
                  const def = ATTR_DEFS[attr];
                  const value = build.attributes[attr] ?? 0;
                  return (
                    <div key={attr} className="attr-card">
                      <div className="attr-card__head">
                        <h4>{t(def.nameKey)}</h4>
                        <span className="attr-card__value">{t('build.attrCurrent', { n: value })}</span>
                      </div>
                      <p className="attr-card__desc">{t(def.descKey)}</p>
                      <button
                        type="button"
                        className="btn btn--small"
                        disabled={build.attributePoints <= 0}
                        aria-label={t('build.attrAdd', { name: t(def.nameKey) })}
                        onClick={() => handleAddAttribute(attr)}
                      >
                        +1
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        <section className="build-summary" aria-label={t('build.summary')}>
          <h3 className="section-title">{t('build.summary')}</h3>
          <dl className="stat-grid">
            <div>
              <dt>{t('build.stat.maxHp')}</dt>
              <dd>{summary.maxHp}</dd>
            </div>
            <div>
              <dt>{t('build.stat.maxResourceOf', { resource: t(kit.resource.nameKey) })}</dt>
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
              <dt>{t('build.stat.critMult')}</dt>
              <dd>×{summary.critMult}</dd>
            </div>
            <div>
              <dt>{t('build.stat.cooldown')}</dt>
              <dd>+{summary.cooldownRatePct}%</dd>
            </div>
            <div>
              <dt>{t('build.stat.reduction')}</dt>
              <dd>{summary.damageReductionPct}%</dd>
            </div>
          </dl>
        </section>

        <footer className="build__footer">
          <p className="build__live" role="status" aria-live="polite">
            {announce}
          </p>
          <button type="button" className="btn btn--primary" onClick={onClose}>
            {t('build.close')}
          </button>
        </footer>
      </div>
    </Modal>
  );
}
