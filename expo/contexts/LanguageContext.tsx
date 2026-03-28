import createContextHook from '@nkzw/create-context-hook';
import { useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Language, Translations, translations } from '@/constants/translations';

const LANGUAGE_STORAGE_KEY = '@pass_and_pour_language';

interface LanguageContextValue {
  language: Language;
  t: Translations;
  setLanguage: (lang: Language) => void;
  isLoading: boolean;
}

export const [LanguageProvider, useLanguage] = createContextHook<LanguageContextValue>(() => {
  const [language, setLanguageState] = useState<Language>('en');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadLanguage = async () => {
      try {
        const stored = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
        if (stored && (stored === 'en' || stored === 'no' || stored === 'es' || stored === 'fr' || stored === 'de')) {
          setLanguageState(stored as Language);
        }
      } catch (err) {
        console.error('Error loading language:', err);
      } finally {
        setIsLoading(false);
      }
    };

    loadLanguage();
  }, []);

  const setLanguage = useCallback(async (lang: Language) => {
    try {
      setLanguageState(lang);
      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
      console.log('Language saved:', lang);
    } catch (err) {
      console.error('Error saving language:', err);
    }
  }, []);

  const t = translations[language];

  return {
    language,
    t,
    setLanguage,
    isLoading,
  };
});
