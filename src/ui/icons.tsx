import { useState, type SVGProps } from 'react';
import type { SkillIconId } from '../content/skills';
import { itemArtUrl } from '../app/assets';

type IconProps = SVGProps<SVGSVGElement>;

const base = (props: IconProps): IconProps => ({
  viewBox: '0 0 64 64',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
  ...props,
});

/** Original DUSKHOLLOW crest: an ember cradled by a broken oath-ring and raven wings. */
export function CrestIcon(props: IconProps) {
  return (
    <svg {...base(props)} strokeWidth={2.6}>
      <path d="M32 9c6 8 9.5 13.5 9.5 19.2C41.5 34 37.6 38 32 38s-9.5-4-9.5-9.8C22.5 22.5 26 17 32 9Z" fill="currentColor" fillOpacity="0.18" />
      <path d="M32 19c2.6 3.7 4.1 6.2 4.1 9 0 3-1.8 5.2-4.1 5.2s-4.1-2.2-4.1-5.2c0-2.8 1.5-5.3 4.1-9Z" fill="currentColor" fillOpacity="0.55" stroke="none" />
      <path d="M17.5 29c-3.6 6.4-3.2 13.8.9 19.4 3.1 4.2 8 6.7 13.6 6.8" />
      <path d="M46.5 29c3.6 6.4 3.2 13.8-.9 19.4-3.1 4.2-8 6.7-13.6 6.8" />
      <path d="M14 22c5.6.5 10.2 2.8 13.6 6.8M50 22c-5.6.5-10.2 2.8-13.6 6.8" opacity="0.75" />
      <path d="M9 18c5 1 9.6 2.8 13.6 5.6M55 18c-5 1-9.6 2.8-13.6 5.6" opacity="0.55" />
      <path d="M29 48.5c1 .8 2 1.2 3 1.2s2-.4 3-1.2" opacity="0.8" />
      <circle cx="32" cy="55.2" r="1.7" fill="currentColor" stroke="none" />
      <circle cx="25.2" cy="53" r="1.1" fill="currentColor" stroke="none" opacity="0.75" />
      <circle cx="38.8" cy="53" r="1.1" fill="currentColor" stroke="none" opacity="0.75" />
    </svg>
  );
}

/** Skill / slot icons for the Ironbound kit (original geometric glyphs). */
export function SkillIcon({ id, ...props }: IconProps & { id: SkillIconId }) {
  if (id === 'arc') {
    return (
      <svg {...base(props)}>
        <path d="M10 46c5-19 18-31 42-35-12 7-19 16-24 29" fill="currentColor" fillOpacity="0.14" />
        <path d="M8 48c8-22 24-34 46-39" strokeWidth={4.5} />
        <path d="M18 51c7-14 17-23 31-29" opacity="0.7" strokeWidth={2.4} />
        <path d="M27.5 18.5 31 11l2.2 7 6.2-3.3-2 6.7" strokeWidth={2.2} opacity="0.9" />
      </svg>
    );
  }
  if (id === 'bulwark') {
    return (
      <svg {...base(props)}>
        <path d="M32 8c6 4.5 12.5 6.8 19.5 7.2 0 17.5-4.8 30.2-19.5 40.8C17.3 45.4 12.5 32.7 12.5 15.2 19.5 14.8 26 12.5 32 8Z" fill="currentColor" fillOpacity="0.14" />
        <path d="M32 15.5c4 2.8 8 4.3 12.2 4.8-.3 12-3.4 20.6-12.2 28.3-8.8-7.7-11.9-16.3-12.2-28.3 4.2-.5 8.2-2 12.2-4.8Z" strokeWidth={2} opacity="0.65" />
        <path d="M8 32h8M48 32h8M12.5 22.5 19 26M51.5 22.5 45 26M12.5 41.5 19 38M51.5 41.5 45 38" strokeWidth={2.4} opacity="0.85" />
        <path d="M32 25.5c2.6 3.6 4 6 4 8.6 0 2.8-1.8 4.8-4 4.8s-4-2-4-4.8c0-2.6 1.4-5 4-8.6Z" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (id === 'gravebreaker') {
    return (
      <svg {...base(props)}>
        <path d="M32 5v28M25 12h14M32 33l-4.2 18h8.4L32 33Z" fill="currentColor" fillOpacity="0.22" />
        <path d="M11 50c5-3.4 9.5-4.6 14-3.4M53 50c-5-3.4-9.5-4.6-14-3.4M19 58l7-4.2M45 58l-7-4.2M32 58v-3.4" strokeWidth={2.8} opacity="0.9" />
        <path d="M7 45.5 15 48M57 45.5 49 48" strokeWidth={2.2} opacity="0.65" />
        <path d="M23 22c4.5 3.4 13.5 3.4 18 0" strokeWidth={2.4} opacity="0.75" />
      </svg>
    );
  }
  if (id === 'brand') {
    return (
      <svg {...base(props)}>
        <path d="M32 6c4 6 6.5 10 6.5 14.4 0 4.4-2.9 7.4-6.5 7.4s-6.5-3-6.5-7.4C25.5 16 28 12 32 6Z" fill="currentColor" fillOpacity="0.2" />
        <path d="M32 8 54 32 32 56 10 32 32 8Z" strokeWidth={2.4} opacity="0.85" />
        <path d="M32 22v20M24 32h16" strokeWidth={2.6} opacity="0.7" />
        <path d="M32 37c2.4 3.2 3.6 5.4 3.6 7.6 0 2.4-1.6 4.2-3.6 4.2s-3.6-1.8-3.6-4.2c0-2.2 1.2-4.4 3.6-7.6Z" fill="currentColor" stroke="none" />
        <circle cx="32" cy="32" r="23" strokeWidth={1.6} opacity="0.45" strokeDasharray="3 5" />
      </svg>
    );
  }
  if (id === 'sweep') {
    return (
      <svg {...base(props)}>
        <path d="M12 32a20 20 0 0 1 34-14.6" strokeWidth={3.6} />
        <path d="M52 32a20 20 0 0 1-34 14.6" strokeWidth={3.6} opacity="0.85" />
        <path d="m42 13 5.5 5.8-7.8 1.6M22 51l-5.5-5.8 7.8-1.6" strokeWidth={2.8} opacity="0.9" />
        <path d="M32 20c3.4 5 5.4 8.4 5.4 12 0 3.8-2.4 6.4-5.4 6.4s-5.4-2.6-5.4-6.4c0-3.6 2-7 5.4-12Z" fill="currentColor" fillOpacity="0.55" stroke="none" />
        <circle cx="32" cy="32" r="5" strokeWidth={2.2} opacity="0.7" />
      </svg>
    );
  }
  if (id === 'unbroken') {
    return (
      <svg {...base(props)}>
        <path d="M32 9c6.5 4 12 5.8 18 6.2 0 16.5-5 28.6-18 38.8C19 43.8 14 31.7 14 15.2 20 14.8 25.5 13 32 9Z" fill="currentColor" fillOpacity="0.16" />
        <path d="M32 17c3.6 2.2 6.8 3.4 10 3.8-.2 10.6-3 18.4-10 25.2-7-6.8-9.8-14.6-10-25.2 3.2-.4 6.4-1.6 10-3.8Z" strokeWidth={2.2} opacity="0.7" />
        <path d="M5 32c3.5-1 5.8-1 9 0M50 32c3.2-1 5.5-1 9 0M8.5 21c2.8 1.2 5 2.8 6.5 5M55.5 21c-2.8 1.2-5 2.8-6.5 5M8.5 43c2.8-1.2 5-2.8 6.5-5M55.5 43c-2.8-1.2-5-2.8-6.5-5" strokeWidth={2.4} opacity="0.8" />
        <path d="M32 25.5c2.4 3.4 3.8 5.8 3.8 8.2 0 2.6-1.7 4.6-3.8 4.6s-3.8-2-3.8-4.6c0-2.4 1.4-4.8 3.8-8.2Z" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  // locked / reserved slot
  return (
    <svg {...base(props)}>
      <path d="M32 8c8 7 13 12 13 19 0 8-6 13.5-13 13.5S19 35 19 27c0-7 5-12 13-19Z" opacity="0.6" />
      <path d="M22 28c-2 5-1.6 11 1.5 15.4M42 28c2 5 1.6 11-1.5 15.4" opacity="0.45" />
      <path d="M27 50h10v8H27zM29 50v-3.2a3 3 0 0 1 6 0V50" strokeWidth={2.4} opacity="0.75" />
    </svg>
  );
}

export function DodgeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M14 22c6-5.5 14-7 22-4M9 32c8-6 19-7.5 28-3.5M16 43c7-4.5 15-5 23-2.5" strokeWidth={3.2} opacity="0.9" />
      <path d="m36 11 9 7-9 7M45 28.5l9 7-9 7M36 40l8 6-8 6" strokeWidth={3.6} fill="currentColor" fillOpacity="0.15" />
    </svg>
  );
}

export function PotionIcon(props: IconProps) {
  return (
    <svg {...base(props)} strokeWidth={2.8}>
      <path d="M25 9h14M28 9v9.5c0 2.6-6.6 7.4-6.6 15.2 0 8 4.6 13.3 10.6 13.3s10.6-5.3 10.6-13.3c0-7.8-6.6-12.6-6.6-15.2V9" />
      <path d="M23.2 34.5c3.2 2.2 6 2.2 8.8.6s5.6-1.6 8.8.4c0 7.5-4 11.5-8.8 11.5s-8.8-4-8.8-12.5Z" fill="currentColor" fillOpacity="0.55" stroke="none" />
      <path d="M26.5 25.5c1.6-1.6 3.4-3.6 4.6-5.6" opacity="0.55" strokeWidth={2} />
    </svg>
  );
}

export function PauseIcon(props: IconProps) {
  return (
    <svg {...base(props)} viewBox="0 0 24 24" strokeWidth={0} fill="currentColor">
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}

export function ArrowIcon(props: IconProps) {
  return (
    <svg {...base(props)} viewBox="0 0 24 24" strokeWidth={2.4}>
      <path d="M5 12h13M12.5 6l6 6-6 6" />
    </svg>
  );
}

/** D-15: prologue narration button glyph (speaker with two sound waves). */
export function VoiceIcon(props: IconProps) {
  return (
    <svg {...base(props)} viewBox="0 0 24 24" strokeWidth={2.1}>
      <path d="M4 9.5h3.3L12 5.6v12.8l-4.7-3.9H4z" fill="currentColor" fillOpacity="0.2" />
      <path d="M15.4 9.1a4.2 4.2 0 0 1 0 5.8" />
      <path d="M18.2 6.6a7.8 7.8 0 0 1 0 10.8" opacity="0.7" />
    </svg>
  );
}

/**
 * Raster item art for every base/material (ICON_SHEET_MISSING_01 + D-17 generated icons; see
 * docs/ART_ASSETS.md §3); the SVG glyph is only a defensive fallback if the image fails to load.
 */
export function ItemIcon({ baseId, icon, className }: { baseId?: string; icon: string; className?: string }) {
  const art = itemArtUrl(baseId);
  const [failed, setFailed] = useState(false);
  if (art && !failed) {
    return (
      <img
        className={`item-icon${className ? ` ${className}` : ''}`}
        src={art}
        alt=""
        aria-hidden="true"
        draggable={false}
        onError={() => setFailed(true)}
      />
    );
  }
  return <ItemGlyph icon={icon} />;
}

/** Fallback glyphs for item bases if a raster item icon fails to load (all shipped ids have PNG art). */
export function ItemGlyph({ icon, ...props }: IconProps & { icon: string }) {
  const p = base({ viewBox: '0 0 32 32', strokeWidth: 2.2, ...props });
  switch (icon) {
    case 'sword':
      return (
        <svg {...p}>
          <path d="M25 5 14 16M25 5l-2 7-5 2M9 21l7-7M9 21l-3 5 5-3M8 19l5 5" />
        </svg>
      );
    case 'maul':
      return (
        <svg {...p}>
          <path d="M7 25 19 13" />
          <path d="M15 9l8-4 4 4-4 8-6-2-2-6Z" fill="currentColor" fillOpacity="0.25" />
        </svg>
      );
    case 'scepter':
      return (
        <svg {...p}>
          <path d="M6 26 20 12" />
          <path d="M22 6c2.6 1.6 4 3.6 4 6s-1.6 4-4 4-4-1.6-4-4 1.4-4.4 4-6Z" fill="currentColor" fillOpacity="0.3" />
        </svg>
      );
    case 'halberd':
      return (
        <svg {...p}>
          <path d="M6 26 24 8M24 8l-1 8-7 1M18 14l4 6" />
        </svg>
      );
    case 'shield':
      return (
        <svg {...p}>
          <path d="M16 4c4 2.6 8 3.8 11 4 0 10-3 17-11 21C8 25 5 18 5 8c3-.2 7-1.4 11-4Z" fill="currentColor" fillOpacity="0.2" />
          <path d="M16 11v10M11 16h10" />
        </svg>
      );
    case 'lantern':
      return (
        <svg {...p}>
          <path d="M16 4v3M11 10h10l2 6-2 10H11l-2-10 2-6ZM16 14c1.6 2.2 2.4 3.6 2.4 5 0 1.8-1.1 3-2.4 3s-2.4-1.2-2.4-3c0-1.4.8-2.8 2.4-5Z" fill="currentColor" fillOpacity="0.45" />
        </svg>
      );
    case 'helm':
      return (
        <svg {...p}>
          <path d="M7 22v-6c0-6 4-10 9-10s9 4 9 10v6c-3 1.6-6 2.4-9 2.4S10 23.6 7 22Z" fill="currentColor" fillOpacity="0.2" />
          <path d="M12 17h8M16 13v9" />
        </svg>
      );
    case 'circlet':
      return (
        <svg {...p}>
          <path d="M5 20c4-6 8-9 11-9s7 3 11 9c-4 3-7.4 4.4-11 4.4S9 23 5 20Z" fill="currentColor" fillOpacity="0.2" />
          <path d="M16 6l2.4 5.4L16 14l-2.4-2.6L16 6Z" fill="currentColor" />
        </svg>
      );
    case 'chest':
      return (
        <svg {...p}>
          <path d="M6 8 11 5h10l5 3v16l-5 3H11l-5-3V8Z" fill="currentColor" fillOpacity="0.2" />
          <path d="M6 12h20M16 8v6M12 20h8" />
        </svg>
      );
    case 'gloves':
      return (
        <svg {...p}>
          <path d="M9 27V13a2 2 0 0 1 4 0v-5a2 2 0 0 1 4 0v4-6a2 2 0 0 1 4 0v8a2 2 0 0 1 2-1 2 2 0 0 1 2 2v7c0 3-2.4 5-6 5h-4c-3.4 0-6-2-6-4Z" fill="currentColor" fillOpacity="0.18" />
          <path d="M9 21h14" />
        </svg>
      );
    case 'boots':
      return (
        <svg {...p}>
          <path d="M11 4h8v12l7 4c1.6 1 1.4 3.4-.4 4H11c-2 0-3.4-1.4-3.4-3.4V4H11Z" fill="currentColor" fillOpacity="0.2" />
          <path d="M8 20h17M12 9h6" />
        </svg>
      );
    case 'belt':
      return (
        <svg {...p}>
          <path d="M4 12h24v8H4z" fill="currentColor" fillOpacity="0.2" />
          <path d="M12 10h8v12h-8zM15 14h2v4h-2z" />
        </svg>
      );
    case 'amulet':
      return (
        <svg {...p}>
          <path d="M8 5c2 6 5 10 8 12 3-2 6-6 8-12" />
          <path d="M16 17c3 3.4 4.4 5.8 4.4 8 0 2.4-1.8 4-4.4 4s-4.4-1.6-4.4-4c0-2.2 1.4-4.6 4.4-8Z" fill="currentColor" fillOpacity="0.35" />
        </svg>
      );
    case 'ring':
      return (
        <svg {...p}>
          <circle cx="16" cy="19" r="8" fill="currentColor" fillOpacity="0.15" />
          <path d="M12 9 16 4l4 5-4 4-4-4Z" fill="currentColor" fillOpacity="0.45" />
        </svg>
      );
    default:
      return (
        <svg {...p}>
          <circle cx="16" cy="16" r="9" />
        </svg>
      );
  }
}
