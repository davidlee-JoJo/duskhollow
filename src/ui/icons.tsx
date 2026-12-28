import { useState, type SVGProps } from 'react';
import { itemArtUrl, uiIconUrl, type UiIconId } from '../app/assets';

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

/** D-18: generated transparent UI glyph icons (replaces the old inline SVG pause / arrow / voice glyphs). */
function UiGlyphIcon({ id, className }: { id: UiIconId; className?: string }) {
  return (
    <img
      className={`ui-glyph${className ? ` ${className}` : ''}`}
      src={uiIconUrl(id)}
      alt=""
      aria-hidden="true"
      draggable={false}
    />
  );
}

export function PauseIcon({ className }: { className?: string }) {
  return <UiGlyphIcon id="pause" className={className} />;
}

export function ArrowIcon({ className }: { className?: string }) {
  return <UiGlyphIcon id="arrow" className={className} />;
}

/** D-15: prologue narration button glyph (speaker with two sound waves); D-18 raster icon. */
export function VoiceIcon({ className }: { className?: string }) {
  return <UiGlyphIcon id="voice" className={className} />;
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
