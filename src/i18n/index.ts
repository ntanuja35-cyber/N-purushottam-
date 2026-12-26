import { LanguageCode, TranslationStrings } from './types';
import {
  DE_TRANSLATIONS,
  EN_TRANSLATIONS,
  ES_TRANSLATIONS,
  FR_TRANSLATIONS,
  PT_TRANSLATIONS,
} from './locales/en_eu';
import {
  HI_TRANSLATIONS,
  KN_TRANSLATIONS,
  TA_TRANSLATIONS,
  TE_TRANSLATIONS,
} from './locales/indic_part1';
import {
  BN_TRANSLATIONS,
  ML_TRANSLATIONS,
  MR_TRANSLATIONS,
} from './locales/indic_part2';
import {
  AR_TRANSLATIONS,
  JA_TRANSLATIONS,
  KO_TRANSLATIONS,
  ZH_TRANSLATIONS,
} from './locales/asia_mena';

export const TRANSLATIONS: Record<LanguageCode, TranslationStrings> = {
  en: EN_TRANSLATIONS,
  hi: HI_TRANSLATIONS,
  te: TE_TRANSLATIONS,
  ta: TA_TRANSLATIONS,
  kn: KN_TRANSLATIONS,
  ml: ML_TRANSLATIONS,
  bn: BN_TRANSLATIONS,
  mr: MR_TRANSLATIONS,
  es: ES_TRANSLATIONS,
  fr: FR_TRANSLATIONS,
  de: DE_TRANSLATIONS,
  pt: PT_TRANSLATIONS,
  ar: AR_TRANSLATIONS,
  zh: ZH_TRANSLATIONS,
  ja: JA_TRANSLATIONS,
  ko: KO_TRANSLATIONS,
};

export function getTranslations(code: LanguageCode): TranslationStrings {
  return TRANSLATIONS[code] || TRANSLATIONS.en;
}

export function interpolate(
  template: string,
  params: Record<string, string | number>
): string {
  return Object.entries(params).reduce(
    (acc, [key, value]) => acc.replaceAll(`{${key}}`, String(value)),
    template
  );
}
