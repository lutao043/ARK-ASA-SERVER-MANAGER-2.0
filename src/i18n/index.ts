import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import en from './locales/en.json';
import de from './locales/de.json';
import fr from './locales/fr.json';
import es from './locales/es.json';
import it from './locales/it.json';
import ptBR from './locales/pt-BR.json';
import ru from './locales/ru.json';
import tr from './locales/tr.json';
import ja from './locales/ja.json';
import ko from './locales/ko.json';
import zhCN from './locales/zh-CN.json';
import zhTW from './locales/zh-TW.json';
import ta from './locales/ta.json';

export const supportedLanguages = [
    { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
    { code: 'de', name: 'German', nativeName: 'Deutsch', flag: '🇩🇪' },
    { code: 'fr', name: 'French', nativeName: 'Français', flag: '🇫🇷' },
    { code: 'es', name: 'Spanish', nativeName: 'Español', flag: '🇪🇸' },
    { code: 'it', name: 'Italian', nativeName: 'Italiano', flag: '🇮🇹' },
    { code: 'pt-BR', name: 'Portuguese (Brazil)', nativeName: 'Português (Brasil)', flag: '🇧🇷' },
    { code: 'ru', name: 'Russian', nativeName: 'Русский', flag: '🇷🇺' },
    { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', flag: '🇹🇷' },
    { code: 'ja', name: 'Japanese', nativeName: '日本語', flag: '🇯🇵' },
    { code: 'ko', name: 'Korean', nativeName: '한국어', flag: '🇰🇷' },
    { code: 'zh-CN', name: 'Simplified Chinese', nativeName: '简体中文', flag: '🇨🇳' },
    { code: 'zh-TW', name: 'Traditional Chinese', nativeName: '繁體中文', flag: '🇹🇼' },
    { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', flag: '🇮🇳' },
] as const;

export type LanguageCode = typeof supportedLanguages[number]['code'];

const languageCodes = supportedLanguages.map((l) => l.code) as string[];

/**
 * Map an arbitrary browser/OS locale (e.g. "zh-Hans-CN", "zh_TW", "pt-PT", "en-GB")
 * onto one of the bundled language codes. Falls back to `undefined` when unknown.
 */
export function normalizeLanguage(lng?: string | null): LanguageCode | undefined {
    if (!lng) return undefined;
    const tag = lng.replace(/_/g, '-').trim();
    if (!tag) return undefined;

    if (/^zh\b/i.test(tag)) {
        // Traditional Chinese regions (and explicit Hant scripts) use the TW bundle
        return /(?:hant|-tw\b|-hk\b|-mo\b)/i.test(tag) ? 'zh-TW' : 'zh-CN';
    }

    const exact = languageCodes.find((code) => code.toLowerCase() === tag.toLowerCase());
    if (exact) return exact as LanguageCode;

    const base = tag.split('-')[0].toLowerCase();
    if (base === 'pt') return 'pt-BR';
    const byBase = languageCodes.find((code) => code.toLowerCase() === base);
    return byBase as LanguageCode | undefined;
}

i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        resources: {
            en: { translation: en },
            de: { translation: de },
            fr: { translation: fr },
            es: { translation: es },
            it: { translation: it },
            'pt-BR': { translation: ptBR },
            ru: { translation: ru },
            tr: { translation: tr },
            ja: { translation: ja },
            ko: { translation: ko },
            'zh-CN': { translation: zhCN },
            'zh-TW': { translation: zhTW },
            ta: { translation: ta },
        },
        supportedLngs: languageCodes,
        fallbackLng: 'en',
        load: 'currentOnly',
        interpolation: {
            escapeValue: false, // React already escapes
        },
        detection: {
            order: ['localStorage', 'navigator'],
            lookupLocalStorage: 'ark_sm_language',
            caches: ['localStorage'],
            // "zh", "zh-Hans", "zh-CN", "zh-Hans-CN" all resolve to a bundled Chinese bundle
            convertDetectedLanguage: (lng: string) => normalizeLanguage(lng) ?? 'en',
        },
        saveMissing: false,
        returnEmptyString: false,
    });

/** Keep <html lang> in sync so CJK fonts, hyphenation and screen readers behave. */
const syncDocumentLanguage = (lng: string) => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = normalizeLanguage(lng) ?? lng;
};

i18n.on('languageChanged', syncDocumentLanguage);
syncDocumentLanguage(i18n.language);

export default i18n;
