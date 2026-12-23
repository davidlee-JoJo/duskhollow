import type { TranslateFn } from '../content/locales';
import type { ControlScheme } from '../game/sim/types';
import { useUi, updateSettings } from '../app/store';

export function SchemeChooser({ t }: { t: TranslateFn }) {
  const current = useUi((s) => s.settings.controlScheme);
  const options: { id: ControlScheme; title: string; hint: string }[] = [
    { id: 'modern', title: t('settings.schemeModern'), hint: t('settings.schemeModernHint') },
    { id: 'classic', title: t('settings.schemeClassic'), hint: t('settings.schemeClassicHint') },
  ];
  return (
    <div className="scheme-grid" role="group" aria-label={t('settings.controlScheme')}>
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          className={`choice-btn${current === opt.id ? ' is-active' : ''}`}
          aria-pressed={current === opt.id}
          onClick={() => updateSettings({ controlScheme: opt.id })}
        >
          <span className="choice-btn__title">{opt.title}</span>
          <span className="choice-btn__hint">{opt.hint}</span>
        </button>
      ))}
    </div>
  );
}

export function LanguageChooser({ t }: { t: TranslateFn }) {
  const locale = useUi((s) => s.settings.locale);
  return (
    <div className="setting-row setting-row--stack">
      <span id="language-label" className="setting-row__label">
        {t('settings.language')}
      </span>
      <div className="seg" role="group" aria-labelledby="language-label">
        <button
          type="button"
          className={`seg__btn${locale === 'zh-TW' ? ' is-active' : ''}`}
          aria-pressed={locale === 'zh-TW'}
          lang="zh-Hant"
          onClick={() => updateSettings({ locale: 'zh-TW' })}
        >
          繁體中文
        </button>
        <button
          type="button"
          className={`seg__btn${locale === 'en' ? ' is-active' : ''}`}
          aria-pressed={locale === 'en'}
          lang="en"
          onClick={() => updateSettings({ locale: 'en' })}
        >
          English
        </button>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
  t,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
  t: TranslateFn;
}) {
  return (
    <div className="setting-row">
      <span className="setting-row__label">{label}</span>
      <span className="setting-row__control">
        <span className="setting-row__state">{checked ? t('settings.on') : t('settings.off')}</span>
        <button
          type="button"
          className="switch"
          role="switch"
          aria-checked={checked}
          aria-label={label}
          onClick={onChange}
        />
      </span>
    </div>
  );
}

function VolumeRow({
  id,
  label,
  value,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  disabled?: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <div className={`setting-row setting-row--volume${disabled ? ' is-disabled' : ''}`}>
      <label className="setting-row__label" htmlFor={id}>
        {label}
      </label>
      <span className="setting-row__control volume-control">
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          step={5}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.currentTarget.value))}
        />
        <output className="volume-control__value" htmlFor={id}>
          {value}%
        </output>
      </span>
    </div>
  );
}

export function GameSettings({ t }: { t: TranslateFn }) {
  const settings = useUi((s) => s.settings);
  return (
    <div className="settings-block">
      <h3 className="section-title">{t('settings.controlScheme')}</h3>
      <SchemeChooser t={t} />
      <LanguageChooser t={t} />
      <ToggleRow
        label={t('settings.screenShake')}
        checked={settings.screenShake}
        onChange={() => updateSettings({ screenShake: !settings.screenShake })}
        t={t}
      />
      <ToggleRow
        label={t('settings.damageNumbers')}
        checked={settings.damageNumbers}
        onChange={() => updateSettings({ damageNumbers: !settings.damageNumbers })}
        t={t}
      />
      <ToggleRow
        label={t('settings.sound')}
        checked={settings.sound}
        onChange={() => updateSettings({ sound: !settings.sound })}
        t={t}
      />
      {/* D-6: master / effects / music & ambience volume tracks (persisted in localStorage). */}
      <VolumeRow
        id="vol-master"
        label={t('settings.masterVolume')}
        value={settings.masterVolume}
        disabled={!settings.sound}
        onChange={(v) => updateSettings({ masterVolume: v })}
      />
      <VolumeRow
        id="vol-sfx"
        label={t('settings.sfxVolume')}
        value={settings.sfxVolume}
        disabled={!settings.sound}
        onChange={(v) => updateSettings({ sfxVolume: v })}
      />
      <VolumeRow
        id="vol-music"
        label={t('settings.musicVolume')}
        value={settings.musicVolume}
        disabled={!settings.sound}
        onChange={(v) => updateSettings({ musicVolume: v })}
      />
    </div>
  );
}

export function ControlsList({ t, scheme, compact = false }: { t: TranslateFn; scheme?: ControlScheme; compact?: boolean }) {
  const current = useUi((s) => s.settings.controlScheme);
  const active = scheme ?? current;
  const rows: { label: string; value: string }[] = [
    { label: t('controls.move'), value: active === 'modern' ? t('controls.moveModern') : t('controls.moveClassic') },
    ...(compact ? [] : [{ label: t('controls.aim'), value: t('controls.aimValue') }]),
    {
      label: t('controls.basic'),
      value: active === 'modern' ? t('controls.basicModern') : t('controls.basicClassic'),
    },
    { label: t('controls.skill1'), value: t('controls.skill1Value') },
    { label: t('controls.skills'), value: t('controls.skillsValue') },
    { label: t('controls.build'), value: t('controls.buildValue') },
    { label: t('controls.inventory'), value: t('controls.inventoryValue') },
    { label: t('controls.dodge'), value: t('controls.dodgeValue') },
    { label: t('controls.potion'), value: t('controls.potionValue') },
    ...(compact ? [] : [{ label: t('controls.pause'), value: t('controls.pauseValue') }]),
  ];

  return (
    <div className="controls-block">
      <h3 className="section-title">{t('controls.heading')}</h3>
      <dl className="controls-list">
        {rows.map((row) => (
          <div key={row.label} className="controls-list__row">
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
