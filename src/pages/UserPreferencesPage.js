import { useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { FiMapPin, FiSave, FiSliders } from 'react-icons/fi';
import Button from '../components/common/Button';
import { useApp } from '../context/AppContext';
import {
  defaultUserPreferences,
  categorySubcategoryOptions,
  foodCuisineOptions,
  preferenceStorageKey,
  servicePreferenceOptions,
} from '../config/userPreferenceOptions';
import { readStorage, writeStorage } from '../utils/storage';
import styles from './UserPreferencesPage.module.css';

function csvToArray(value) {
  return String(value || '').split(',').map(item => item.trim()).filter(Boolean);
}

function toggleValue(items, value) {
  return items.includes(value) ? items.filter(item => item !== value) : [...items, value];
}

const maxMainCategories = 3;
const maxSubcategoriesPerCategory = 6;

export default function UserPreferencesPage() {
  const {
    session,
    users,
    setUsers,
    setSession,
    settings,
    showToast,
  } = useApp();
  const navigate = useNavigate();
  const stored = useMemo(() => ({
    ...defaultUserPreferences,
    city: settings.defaultCity || defaultUserPreferences.city,
    ...readStorage(preferenceStorageKey, {}),
  }), [settings.defaultCity]);
  const [selectedServices, setSelectedServices] = useState(() => csvToArray(stored.categories));
  const [selectedSubcategories, setSelectedSubcategories] = useState(() => csvToArray(stored.subcategories));
  const [selectedCuisines, setSelectedCuisines] = useState(() => csvToArray(stored.foodCuisines));
  const [location, setLocation] = useState(stored.location || 'Gulberg');
  const [city, setCity] = useState(stored.city || settings.defaultCity || 'Lahore');
  const [radius, setRadius] = useState(stored.radius || settings.defaultMapRadius || 5);
  const [openNow, setOpenNow] = useState(!!stored.openNow);
  const [minRating, setMinRating] = useState(stored.minRating || 4);

  if (!session) return <Navigate to="/sign-in" replace />;
  if (session.role !== 'user') return <Navigate to="/" replace />;

  const wantsFood = selectedServices.includes('Food');
  const visibleSubcategoriesByCategory = selectedServices.map(service => ({
    service,
    subcategories: categorySubcategoryOptions[service] || [],
  })).filter(group => group.subcategories.length);
  const visibleSubcategories = visibleSubcategoriesByCategory.flatMap(group => group.subcategories);
  const selectedVisibleSubcategories = selectedSubcategories.filter(item => visibleSubcategories.includes(item));

  const toggleService = service => {
    if (!selectedServices.includes(service) && selectedServices.length >= maxMainCategories) {
      showToast(`You can select maximum ${maxMainCategories} main categories.`, 'error');
      return;
    }
    const nextServices = toggleValue(selectedServices, service);
    const allowedSubcategories = nextServices.flatMap(item => categorySubcategoryOptions[item] || []);
    setSelectedServices(nextServices);
    setSelectedSubcategories(items => items.filter(item => allowedSubcategories.includes(item)));
  };

  const toggleSubcategory = subcategory => {
    const parentCategory = visibleSubcategoriesByCategory.find(group => group.subcategories.includes(subcategory));
    const categorySubcategories = parentCategory?.subcategories || [];
    const nextSubcategories = toggleValue(selectedSubcategories, subcategory);
    const nextForCategory = nextSubcategories.filter(item => categorySubcategories.includes(item));
    if (nextForCategory.length > maxSubcategoriesPerCategory) {
      showToast(`You can select maximum ${maxSubcategoriesPerCategory} subcategories for ${parentCategory?.service || 'this category'}.`, 'error');
      return;
    }
    setSelectedSubcategories(nextSubcategories);
  };

  const save = event => {
    event.preventDefault();
    if (!selectedServices.length) {
      showToast('Select at least one service preference.', 'error');
      return;
    }
    if (wantsFood && !selectedCuisines.length) {
      showToast('Select at least one preferred food category.', 'error');
      return;
    }

    const savedSubcategories = selectedVisibleSubcategories;
    const nextPrefs = {
      ...stored,
      city,
      location,
      radius: Number(radius),
      categories: selectedServices.join(', '),
      subcategories: savedSubcategories.join(', '),
      foodCuisines: wantsFood ? selectedCuisines.join(', ') : '',
      openNow,
      minRating: Number(minRating),
      onboardingComplete: true,
    };
    const nextSession = {
      ...session,
      city,
      preferredLocation: location,
      preferredCategories: selectedServices,
      preferredSubcategories: savedSubcategories,
      preferredFoodCuisines: selectedCuisines,
      onboardingComplete: true,
    };
    writeStorage(preferenceStorageKey, nextPrefs);
    setUsers(users.map(user => (user.id === session.id ? {
      ...user,
      ...nextSession,
    } : user)));
    setSession(nextSession);
    showToast('Preferences saved. Recommendations updated for your location.', 'success');
    navigate('/user/dashboard');
  };

  return (
    <main className={styles.page}>
      <form className={styles.card} onSubmit={save}>
        <header>
          <span><FiSliders /> Personalize Jaiza</span>
          <h1>Set Your Preferences</h1>
          <p>Choose the services you care about, your current area, and food categories you prefer.</p>
        </header>

        <section className={styles.mainCategorySection}>
          <span className={styles.sectionLabel}>Step 1 · Main Categories</span>
          <h2>Main Categories</h2>
          <p>Select up to {maxMainCategories} main categories.</p>
          <div className={styles.mainCategoryGrid}>
            {servicePreferenceOptions.map(option => (
              <button type="button" key={option} className={selectedServices.includes(option) ? styles.activeChip : ''} onClick={() => toggleService(option)}>
                {option}
              </button>
            ))}
          </div>
        </section>

        {wantsFood && (
          <section className={styles.foodCuisineSection}>
            <span className={styles.sectionLabel}>Food Only · Cuisine Preferences</span>
            <h2>Food Categories / Cuisines</h2>
            <p>These are food styles such as Arabian, Spanish, Chinese or Italian. They are separate from business subcategories.</p>
            <div className={styles.chipGrid}>
              {foodCuisineOptions.map(option => (
                <button type="button" key={option} className={selectedCuisines.includes(option) ? styles.activeChip : ''} onClick={() => setSelectedCuisines(toggleValue(selectedCuisines, option))}>
                  {option}
                </button>
              ))}
            </div>
          </section>
        )}

        {visibleSubcategories.length > 0 && (
          <section className={styles.subcategorySection}>
            <span className={styles.sectionLabel}>Step 2 · Detailed Subcategories</span>
            <h2>Subcategories By Main Category</h2>
            <p>Choose up to {maxSubcategoriesPerCategory} specific business types inside each main category.</p>
            <div className={styles.subcategoryGroups}>
              {visibleSubcategoriesByCategory.map(group => (
                <article key={group.service}>
                  <h3>{group.service}</h3>
                  <p className={styles.groupCounter}>{selectedSubcategories.filter(item => group.subcategories.includes(item)).length}/{maxSubcategoriesPerCategory} selected</p>
                  <div className={styles.chipGrid}>
                    {group.subcategories.map(option => (
                      <button type="button" key={option} className={selectedSubcategories.includes(option) ? styles.activeChip : ''} onClick={() => toggleSubcategory(option)}>
                        {option}
                      </button>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2><FiMapPin /> Current Location</h2>
          <div className={styles.formGrid}>
            <label>City<select value={city} onChange={event => setCity(event.target.value)}>
              <option>Lahore</option>
              <option>Karachi</option>
              <option>Islamabad</option>
              <option>Rawalpindi</option>
              <option>Faisalabad</option>
            </select></label>
            <label>Area or location<input value={location} onChange={event => setLocation(event.target.value)} placeholder="Gulberg, DHA, Model Town..." /></label>
            <label>Recommendation radius<input type="number" min="1" max="25" value={radius} onChange={event => setRadius(event.target.value)} /></label>
            <label>Minimum rating<input type="number" min="1" max="5" step="0.1" value={minRating} onChange={event => setMinRating(event.target.value)} /></label>
            <label className={styles.inlineCheck}><input type="checkbox" checked={openNow} onChange={event => setOpenNow(event.target.checked)} /> Prefer open businesses</label>
          </div>
        </section>

        <div className={styles.actions}>
          <Button type="button" variant="outline" onClick={() => navigate('/user/dashboard')}>Skip for now</Button>
          <Button type="submit"><FiSave /> Save Preferences</Button>
        </div>
      </form>
    </main>
  );
}
