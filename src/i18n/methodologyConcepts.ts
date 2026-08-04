import type { SupportedLanguage } from "./index";
import { methodologyEnglish } from "./methodology.en";
import { methodologyChinese } from "./methodology.zh";

const translations: Partial<Record<SupportedLanguage, Record<string, { name: string; definition: string }>>> = {
  en: methodologyEnglish,
  zh: methodologyChinese,
};

export function localizedConceptName(conceptId: string, language: SupportedLanguage, fallback: string): string {
  return translations[language]?.[conceptId]?.name ?? fallback;
}

export function localizedConceptDefinition(conceptId: string, language: SupportedLanguage, fallback: string): string {
  return translations[language]?.[conceptId]?.definition ?? fallback;
}
