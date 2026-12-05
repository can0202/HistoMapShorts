import type { AppLang } from '@histomap/core';
import en from './en.json';
import vi from './vi.json';

export type Messages = typeof vi;

const DICTIONARIES: Record<AppLang, Messages> = {
  vi,
  en,
};

export function getMessages(lang: AppLang): Messages {
  return DICTIONARIES[lang];
}
