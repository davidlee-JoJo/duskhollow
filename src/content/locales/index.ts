import { zhTW, type LocaleKey } from './zh-TW';
import { en } from './en';

export type Locale = 'zh-TW' | 'en';
export type { LocaleKey };

export const LOCALES: readonly Locale[] = ['zh-TW', 'en'];

const DICTIONARIES: Record<Locale, Record<LocaleKey, string>> = {
  'zh-TW': zhTW,
  en,
};

export type TranslateFn = (key: LocaleKey, vars?: Record<string, string | number>) => string;

export function translate(locale: Locale, key: LocaleKey, vars?: Record<string, string | number>): string {
  const template = DICTIONARIES[locale]?.[key] ?? zhTW[key] ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name];
    return value === undefined ? match : String(value);
  });
}

export function makeT(locale: Locale): TranslateFn {
  return (key, vars) => translate(locale, key, vars);
}

export function localeLabel(locale: Locale): string {
  return locale === 'zh-TW' ? '繁體中文' : 'English';
}

export function nextLocale(locale: Locale): Locale {
  return locale === 'zh-TW' ? 'en' : 'zh-TW';
}
