import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { seedBusinesses } from '../data/businesses';
import { seedReviews } from '../data/reviews';
import { STORAGE_KEYS } from '../constants/storageKeys';
import { readStorage, writeStorage } from '../utils/storage';
import { defaultSettings } from '../config/defaultSettings';
const AppContext = createContext(null);
function mergeSeedBusinesses(storedBusinesses) {
  const stored = Array.isArray(storedBusinesses) ? storedBusinesses : [];
  const storedIds = new Set(stored.map(business => business.id));
  return [
    ...stored,
    ...seedBusinesses.filter(business => !storedIds.has(business.id)),
  ];
}
const demoUsers = [{
  id: 'u1',
  name: 'Muhammad Ali',
  email: 'user@jaiza.pk',
  password: 'User123!',
  role: 'user'
}, {
  id: 'u2',
  name: 'Business Owner',
  email: 'owner@jaiza.pk',
  password: 'Owner123!',
  role: 'owner'
}, {
  id: 'u3',
  name: 'Ahmad Raza',
  email: 'admin@jaiza.pk',
  password: 'Admin123!',
  role: 'admin'
}];
export function AppProvider({
  children
}) {
  const [businesses, setBusinesses] = useState(() => mergeSeedBusinesses(readStorage(STORAGE_KEYS.BUSINESSES, seedBusinesses)));
  const [reviews, setReviews] = useState(() => readStorage(STORAGE_KEYS.REVIEWS, seedReviews));
  const [users, setUsers] = useState(() => readStorage(STORAGE_KEYS.USERS, demoUsers));
  const [session, setSession] = useState(() => readStorage(STORAGE_KEYS.SESSION, null));
  const [language, setLanguage] = useState(() => readStorage(STORAGE_KEYS.LANGUAGE, 'en'));
  const [theme, setTheme] = useState(() => readStorage(STORAGE_KEYS.THEME, 'light'));
  const [favourites, setFavourites] = useState(() => readStorage(STORAGE_KEYS.FAVOURITES, []));
  const [claims, setClaims] = useState(() => readStorage(STORAGE_KEYS.CLAIMS, []));
  const [toasts, setToasts] = useState([]);
  const [settings, setSettings] = useState(() => ({
    ...defaultSettings,
    ...readStorage(STORAGE_KEYS.SETTINGS, {})
  }));
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ur' ? 'rtl' : 'ltr';
  }, [language]);
  const persist = (key, setter) => value => {
    setter(value);
    writeStorage(key, value);
  };
  const dismissToast = useCallback(id => {
    setToasts(items => items.filter(item => item.id !== id));
  }, []);
  const showToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToasts(items => [...items.slice(-3), {
      id,
      message,
      type
    }]);
    window.setTimeout(() => dismissToast(id), 3200);
  }, [dismissToast]);
  const value = useMemo(() => ({
    businesses,
    reviews,
    users,
    session,
    language,
    theme,
    favourites,
    claims,
    toasts,
    settings,
    setBusinesses: persist(STORAGE_KEYS.BUSINESSES, setBusinesses),
    setReviews: persist(STORAGE_KEYS.REVIEWS, setReviews),
    setUsers: persist(STORAGE_KEYS.USERS, setUsers),
    setSession: persist(STORAGE_KEYS.SESSION, setSession),
    setLanguage: persist(STORAGE_KEYS.LANGUAGE, setLanguage),
    setTheme: persist(STORAGE_KEYS.THEME, setTheme),
    setFavourites: persist(STORAGE_KEYS.FAVOURITES, setFavourites),
    setClaims: persist(STORAGE_KEYS.CLAIMS, setClaims),
    setSettings: persist(STORAGE_KEYS.SETTINGS, setSettings),
    showToast,
    dismissToast
  }), [businesses, reviews, users, session, language, theme, favourites, claims, toasts, settings, showToast, dismissToast]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
export const useApp = () => useContext(AppContext);
