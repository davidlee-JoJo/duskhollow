import { useMemo } from 'react';
import { makeT, type TranslateFn } from '../content/locales';
import { useUi } from './store';

export function useT(): TranslateFn {
  const locale = useUi((s) => s.settings.locale);
  return useMemo(() => makeT(locale), [locale]);
}
