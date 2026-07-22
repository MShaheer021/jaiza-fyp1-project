import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiMapPin, FiSearch } from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import { categories } from '../data/businesses';
import { STORAGE_KEYS } from '../constants/storageKeys';
import BusinessCard from '../components/cards/BusinessCard';
import MapPanel from '../components/sections/MapPanel';
import { t } from '../i18n';
import { matchesPlaceFilters, normalizeSearchText } from '../utils/placeFilters';
import { readStorage, writeStorage } from '../utils/storage';
import { defaultUserPreferences, preferenceStorageKey } from '../config/userPreferenceOptions';
import styles from './HomePage.module.css';

export default function HomePage() {
  const { businesses, language, settings, session } = useApp();
  const storedPrefs = useMemo(() => ({
    ...defaultUserPreferences,
    ...readStorage(preferenceStorageKey, {}),
  }), []);
  const initialCategory = session?.role === 'user'
    ? String(storedPrefs.categories || '').split(',').map(item => item.trim()).filter(Boolean)[0] || 'All'
    : 'All';
  const [category, setCategory] = useState(initialCategory);
  const [query, setQuery] = useState('');
  const [radius, setRadius] = useState(session?.role === 'user' ? storedPrefs.radius || settings.defaultMapRadius || 1 : settings.defaultMapRadius || 1);
  const [openPlaces, setOpenPlaces] = useState(() => readStorage(STORAGE_KEYS.OPEN_PLACES, []));

  const filteredBusinesses = useMemo(() => businesses.filter((business) => {
    const term = normalizeSearchText(query);
    const matchesCategory = category === 'All' || business.category === category;
    const matchesRadius = business.distance <= radius;
    const matchesQuery = !term || [
      business.name,
      business.urdu,
      business.type,
      business.category,
      business.area,
      business.address,
    ].filter(Boolean).some(value => normalizeSearchText(value).includes(term));

    return matchesCategory && matchesRadius && matchesQuery;
  }), [businesses, category, radius, query]);

  const filteredOpenPlaces = useMemo(
    () => openPlaces.filter(place => matchesPlaceFilters(place, query, category)),
    [category, openPlaces, query],
  );

  const categoryOptions = useMemo(() => Array.from(new Set([
    ...categories,
    ...openPlaces.map(place => place.category).filter(Boolean),
  ])), [openPlaces]);

  const totalResults = filteredBusinesses.length + filteredOpenPlaces.length;

  useEffect(() => {
    writeStorage(STORAGE_KEYS.OPEN_PLACES, openPlaces);
  }, [openPlaces]);

  return (
    <div className={styles.page}>
      <section className={styles.searchbar}>
        <div>
          <FiSearch />
          <input
            value={query}
            onChange={event => setQuery(event.target.value)}
            placeholder={t(language, 'searchPlaceholder')}
            aria-label={t(language, 'searchPlaceholder')}
          />
        </div>
        <div>
          <FiMapPin />
          <strong>{settings.defaultCity || t(language, 'location')}</strong>
        </div>
      </section>

      <div className={styles.layout}>
        <aside className={styles.results}>
          <div className={styles.heading}>
            <h1><FiMapPin /> {settings.defaultCity || t(language, 'location')}</h1>
            <strong>{totalResults} {t(language, 'results')}</strong>
          </div>

          <div className={styles.mapCount}>
            {filteredBusinesses.length} Jaiza businesses and {filteredOpenPlaces.length} open-map places in selected radius
          </div>

          <div className={styles.categories}>
            {categoryOptions.map(option => (
              <button
                key={option}
                type="button"
                onClick={() => setCategory(option)}
                className={category === option ? styles.active : ''}
              >
                {option}
              </button>
            ))}
          </div>

          <div className={styles.cards}>
            {filteredBusinesses.map((business, index) => (
              <motion.div
                key={business.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <BusinessCard business={business} index={index} />
              </motion.div>
            ))}

            {filteredOpenPlaces.map((place, index) => (
              <motion.article
                key={place.id}
                className={styles.openPlaceCard}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: (filteredBusinesses.length + index) * 0.03 }}
              >
                <Link to={`/business/${place.id}`}>
                  <span>OpenStreetMap</span>
                  <strong>{place.name}</strong>
                  <small>{place.category} - {place.type}</small>
                </Link>
                <b>{place.distance ?? '?'} km</b>
              </motion.article>
            ))}
          </div>
        </aside>

        <MapPanel
          businesses={businesses}
          radius={radius}
          onRadiusChange={setRadius}
          activeCategory={category}
          searchQuery={query}
          onPlacesChange={setOpenPlaces}
        />
      </div>
    </div>
  );
}
