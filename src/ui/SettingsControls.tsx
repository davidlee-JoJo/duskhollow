import type { TranslateFn } from '../content/locales';
import { useUi, updateSettings } from '../app/store';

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
      <h3 className="section-title">{t('settings.heading')}</h3>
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
        label={t('settings.subtitles')}
        checked={settings.subtitles}
        onChange={() => updateSettings({ subtitles: !settings.subtitles })}
        t={t}
      />
      <ToggleRow
        label={t('settings.sound')}
        checked={settings.sound}
        onChange={() => updateSettings({ sound: !settings.sound })}
        t={t}
      />
      <ToggleRow
        label={t('settings.touchControls')}
        checked={settings.touchControls}
        onChange={() => updateSettings({ touchControls: !settings.touchControls })}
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
      <VolumeRow
        id="vol-ambient"
        label={t('settings.ambientVolume')}
        value={settings.ambientVolume}
        disabled={!settings.sound}
        onChange={(v) => updateSettings({ ambientVolume: v })}
      />
      <VolumeRow
        id="vol-voice"
        label={t('settings.voiceVolume')}
        value={settings.voiceVolume}
        disabled={!settings.sound}
        onChange={(v) => updateSettings({ voiceVolume: v })}
      />
    </div>
  );
}

export function ControlsList({ t, compact = false }: { t: TranslateFn; compact?: boolean }) {
  const touchControls = useUi((s) => s.settings.touchControls);
  const rows: { label: string; value: string }[] = [
    ...(touchControls ? [{ label: t('controls.touch'), value: t('controls.touchValue') }] : []),
    { label: t('controls.move'), value: t('controls.moveValue') },
    ...(compact ? [] : [{ label: t('controls.aim'), value: t('controls.aimValue') }]),
    { label: t('controls.basic'), value: t('controls.basicValue') },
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
