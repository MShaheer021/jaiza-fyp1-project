import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { FiAlertCircle, FiBarChart2, FiBell, FiBriefcase, FiClock, FiDownload, FiEdit3, FiEye, FiFileText, FiFlag, FiHeart, FiLock, FiMessageSquare, FiPhone, FiPlus, FiPrinter, FiRefreshCw, FiSave, FiShield, FiTag, FiTrash2 } from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import { t, tx } from '../i18n';
import { readStorage, writeStorage } from '../utils/storage';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import {
  categorySubcategoryOptions,
  defaultUserPreferences,
  foodCuisineOptions,
  preferenceStorageKey,
  servicePreferenceOptions,
} from '../config/userPreferenceOptions';
import styles from './DashboardPage.module.css';
const ownerStorageKey = 'jaiza_owner_dashboard';
const ownerTabs = [['overview', 'Overview', FiBarChart2], ['profile', 'Profile', FiEdit3], ['hours', 'Hours', FiClock], ['reviews', 'Reviews', FiMessageSquare], ['analytics', 'Analytics', FiEye], ['verification', 'Verification', FiShield], ['services', 'Services', FiBriefcase], ['promotions', 'Promotions', FiTag], ['enquiries', 'Enquiries', FiPhone], ['reports', 'Reports', FiFileText], ['account', 'Account', FiLock], ['support', 'Support', FiFlag]];
const defaultOwnerData = {
  profile: {
    website: 'https://alkareem.example.pk',
    logo: '',
    coverImage: '',
    gallery: 'Dining hall, Signature nihari, Family area',
    services: 'Dine-in, Takeaway, Catering',
    facilities: 'Family seating, Parking, Card payments',
    highlights: 'Authentic Lahori cuisine, Verified hygiene, Fast service',
    facebook: '',
    instagram: '',
    approvalStatus: 'Published',
    draftSavedAt: ''
  },
  hours: {
    openNow: true,
    temporaryClosure: '',
    reopenDate: '',
    specialEventTiming: '',
    days: [['Monday', '11:00', '23:00', false, '16:00-17:00'], ['Tuesday', '11:00', '23:00', false, '16:00-17:00'], ['Wednesday', '11:00', '23:00', false, '16:00-17:00'], ['Thursday', '11:00', '23:00', false, '16:00-17:00'], ['Friday', '13:00', '00:00', false, ''], ['Saturday', '12:00', '00:00', false, ''], ['Sunday', '', '', true, '']]
  },
  replies: {},
  alerts: [{
    id: 'a1',
    type: 'New review',
    text: 'Sara Ahmed left a 4-star review.',
    read: false
  }, {
    id: 'a2',
    type: 'Reply reminder',
    text: '2 reviews are still unanswered.',
    read: false
  }, {
    id: 'a3',
    type: 'Profile completion',
    text: 'Add a logo to complete your profile.',
    read: true
  }],
  services: [{
    id: 's1',
    name: 'Family Dinner Platter',
    description: 'Mixed karahi, naan, rice and drinks.',
    price: 'Rs 3,200',
    duration: '45 min',
    availability: 'Daily',
    featured: true
  }, {
    id: 's2',
    name: 'Catering Package',
    description: 'Bulk orders for small events.',
    price: 'From Rs 900/person',
    duration: 'Pre-book',
    availability: 'Weekdays',
    featured: false
  }],
  promotions: [{
    id: 'p1',
    title: 'Weekday Lunch Deal',
    description: '10% off between 1 PM and 4 PM.',
    start: '2026-07-01',
    end: '2026-07-31',
    discount: '10%',
    terms: 'Dine-in only',
    status: 'Active'
  }],
  enquiries: [{
    id: 'e1',
    name: 'Hina Malik',
    contact: '+92 300 7654321',
    message: 'Do you take catering orders for 25 people?',
    date: '2026-07-12',
    service: 'Catering',
    status: 'New',
    note: ''
  }],
  staff: [{
    id: 't1',
    name: 'Business Owner',
    role: 'Owner',
    activity: 'Updated profile',
    active: true
  }, {
    id: 't2',
    name: 'Ali Raza',
    role: 'Review responder',
    activity: 'Replied to review',
    active: true
  }],
  tickets: [{
    id: 'tk1',
    topic: 'Incorrect review',
    status: 'Open',
    detail: 'Request review audit for suspicious comment.'
  }],
  account: {
    phone: '+92 300 1112233',
    twoFactor: false,
    loginHistory: 'Lahore · 2026-07-17 09:20',
    ownerEmail: 'owner@jaiza.pk'
  }
};
export default function DashboardPage({
  role = 'user'
}) {
  const {
    session,
    reviews,
    businesses,
    favourites,
    language,
    setFavourites,
    setReviews,
    setLanguage,
    setTheme,
    settings,
    setBusinesses,
    showToast
  } = useApp();
  if (!session) return <Navigate to="/sign-in" replace />;
  if (role !== session.role && session.role !== 'admin') return <Navigate to="/" replace />;
  const ownReviews = reviews.filter(review => review.reviewer === session.name);
  const saved = businesses.filter(business => favourites.includes(business.id));
  if (role === 'owner') return <OwnerDashboard businesses={businesses} setBusinesses={setBusinesses} reviews={reviews} session={session} language={language} showToast={showToast} />;
  return <UserDashboard session={session} reviews={reviews} setReviews={setReviews} businesses={businesses} favourites={favourites} setFavourites={setFavourites} saved={saved} ownReviews={ownReviews} language={language} setLanguage={setLanguage} setTheme={setTheme} settings={settings} showToast={showToast} />;
}

const userPrefsKey = preferenceStorageKey;
const userProfileKey = 'jaiza_user_profile';
const userPrivacyKey = 'jaiza_user_privacy';
const userRecentKey = 'jaiza_recent_views';
const userNotificationsKey = 'jaiza_user_notifications';
const userReportsKey = 'jaiza_user_reports';

const defaultUserPrefs = defaultUserPreferences;
const defaultPrivacy = {
  showPhoto: true,
  firstNameOnly: false,
  locationRecommendations: true,
  saveSearchHistory: true,
  saveViewed: true,
  promotions: false
};
const defaultNotifications = [{
  id: 'n1',
  type: 'Review published',
  text: 'Your restaurant review was published.',
  read: false
}, {
  id: 'n2',
  type: 'Recommendation',
  text: 'A highly rated pharmacy is trending near Gulberg.',
  read: false
}, {
  id: 'n3',
  type: 'Security',
  text: 'Password/security settings were checked in demo mode.',
  read: true
}];
const defaultReports = [{
  id: 'rp1',
  target: 'Review',
  reason: 'Suspicious content',
  submittedAt: '2026-07-10',
  status: 'In progress',
  response: 'Admin moderation team is reviewing this report.'
}];
const csvList = value => String(value || '').split(',').map(item => item.trim()).filter(Boolean);
const toggleValue = (items, value) => (items.includes(value) ? items.filter(item => item !== value) : [...items, value]);
const maxMainCategories = 3;
const maxSubcategoriesPerCategory = 6;
const lowerIncludes = (value, term) => String(value || '').toLowerCase().includes(String(term || '').toLowerCase());
const businessMatchesLocation = (business, prefs) => {
  const location = prefs.location || prefs.city;
  return [business.area, business.address, business.city].filter(Boolean).some(value => lowerIncludes(value, location));
};
const businessMatchesCuisine = (business, cuisines) => {
  if (business.category !== 'Food') return false;
  const values = [
    ...(Array.isArray(business.cuisine) ? business.cuisine : []),
    business.type,
    business.description,
    business.name,
  ];
  return cuisines.some(cuisine => values.some(value => lowerIncludes(value, cuisine)));
};
const businessMatchesSubcategory = (business, subcategories) => {
  const values = [business.type, business.name, business.description, business.category];
  return subcategories.some(subcategory => values.some(value => lowerIncludes(value, subcategory)));
};
const recommendationReason = (business, prefs, categories, cuisines) => {
  const reasons = [];
  if (categories.includes(business.category)) reasons.push(business.category);
  const subcategories = csvList(prefs.subcategories);
  if (businessMatchesSubcategory(business, subcategories)) reasons.push('subcategory match');
  if (businessMatchesCuisine(business, cuisines)) reasons.push('food preference');
  if (businessMatchesLocation(business, prefs)) reasons.push(`near ${prefs.location || prefs.city}`);
  if ((business.rating || 0) >= Number(prefs.minRating || 0)) reasons.push(`${business.rating} rating`);
  if (prefs.openNow && business.open) reasons.push('open now');
  return reasons.slice(0, 3).join(' · ') || 'Popular nearby';
};
const userTabs = [
  ['overview', 'Overview', FiBarChart2],
  ['reviews', 'My Reviews', FiMessageSquare],
  ['saved', 'Saved Businesses', FiHeart],
  ['recent', 'Recently Viewed', FiEye],
  ['recommendations', 'Recommendations', FiShield],
  ['preferences', 'Search Preferences', FiFileText],
  ['contribution', 'Contribution Profile', FiBarChart2],
  ['reported', 'Reported Content', FiFlag],
  ['profile', 'Profile Management', FiEdit3],
  ['privacy', 'Privacy & Appearance', FiLock],
  ['support', 'Help & Support', FiPhone],
];

function UserDashboard({
  session,
  reviews,
  setReviews,
  businesses,
  favourites,
  setFavourites,
  saved,
  ownReviews,
  language,
  setLanguage,
  setTheme,
  settings,
  showToast
}) {
  const L = text => tx(language, text);
  const [reviewFilter, setReviewFilter] = useState('all');
  const [savedCategory, setSavedCategory] = useState('All');
  const [savedSort, setSavedSort] = useState('rating');
  const [compareIds, setCompareIds] = useState([]);
  const [activeUserTab, setActiveUserTab] = useState('overview');
  const [prefs, setPrefs] = useState(() => ({ ...defaultUserPrefs, ...readStorage(userPrefsKey, {}) }));
  const [profile, setProfile] = useState(() => ({
    fullName: session.name,
    photo: '',
    phone: session.phone || '',
    dob: '',
    city: session.city || settings.defaultCity || 'Lahore',
    location: 'Gulberg',
    bio: '',
    categories: 'Food, Shopping',
    language,
    ...readStorage(userProfileKey, {})
  }));
  const [privacy, setPrivacy] = useState(() => ({ ...defaultPrivacy, ...readStorage(userPrivacyKey, {}) }));
  const [recent, setRecent] = useState(() => {
    const stored = readStorage(userRecentKey, null);
    if (Array.isArray(stored)) return stored;
    return businesses.slice(0, 4).map((business, index) => ({
    id: business.id,
    viewedAt: new Date(Date.now() - (index + 1) * 3600000).toISOString()
    }));
  });
  const [notifications, setNotifications] = useState(() => {
    const stored = readStorage(userNotificationsKey, defaultNotifications);
    return Array.isArray(stored) ? stored : defaultNotifications;
  });
  const [reports, setReports] = useState(() => {
    const stored = readStorage(userReportsKey, defaultReports);
    return Array.isArray(stored) ? stored : defaultReports;
  });
  const [notice, setNotice] = useState('');
  const helpfulVotes = ownReviews.reduce((sum, review) => sum + (review.helpful || 0), 0);
  const publishedReviews = ownReviews.filter(review => review.status === 'approved');
  const flaggedReviews = ownReviews.filter(review => review.aiFlag && review.aiFlag !== 'Safe');
  const uploadedPhotos = ownReviews.filter(review => review.photo).length;
  const profileCompletion = Math.round(['fullName', 'phone', 'dob', 'city', 'location', 'bio', 'categories'].filter(key => String(profile[key] || '').trim()).length / 7 * 100);
  const accountAge = session.createdAt ? Math.max(1, Math.round((Date.now() - new Date(session.createdAt).getTime()) / 86400000)) : 1;
  const badges = ['New Reviewer', publishedReviews.length >= 3 && 'Local Explorer', helpfulVotes >= 5 && 'Helpful Contributor', (session.trustScore || 0) >= 80 && 'Trusted Reviewer', uploadedPhotos > 0 && 'Photo Contributor', saved.length >= 3 && 'Area Expert'].filter(Boolean);
  const businessById = useMemo(() => Object.fromEntries(businesses.map(business => [business.id, business])), [businesses]);
  const filteredReviews = ownReviews.filter(review => reviewFilter === 'all' || review.status === reviewFilter || (reviewFilter === 'flagged' && review.aiFlag && review.aiFlag !== 'Safe'));
  const savedCategories = ['All', ...Array.from(new Set(saved.map(business => business.category)))];
  const savedList = saved.filter(business => savedCategory === 'All' || business.category === savedCategory).sort((a, b) => savedSort === 'distance' ? a.distance - b.distance : b.rating - a.rating);
  const recentBusinesses = recent.map(item => ({ ...item, business: businessById[item.id] })).filter(item => item.business);
  const preferredCategories = csvList(prefs.categories);
  const preferredSubcategories = csvList(prefs.subcategories);
  const availableSubcategories = preferredCategories.flatMap(category => categorySubcategoryOptions[category] || []);
  const visiblePreferredSubcategories = preferredSubcategories.filter(item => availableSubcategories.includes(item));
  const preferredCuisines = csvList(prefs.foodCuisines);
  const recommendations = businesses
    .filter(business => !favourites.includes(business.id))
    .map(business => {
      let score = 0;
      if (preferredCategories.includes(business.category)) score += 40;
      if (businessMatchesSubcategory(business, preferredSubcategories)) score += 32;
      if (businessMatchesCuisine(business, preferredCuisines)) score += 28;
      if (businessMatchesLocation(business, prefs)) score += 20;
      if ((business.distance || 99) <= Number(prefs.radius || 5)) score += 12;
      if ((business.rating || 0) >= Number(prefs.minRating || 0)) score += 10;
      if (prefs.openNow && business.open) score += 8;
      return {
        ...business,
        recommendationScore: score,
        recommendationReason: recommendationReason(business, prefs, preferredCategories, preferredCuisines),
      };
    })
    .filter(business => business.recommendationScore > 0)
    .sort((a, b) => b.recommendationScore - a.recommendationScore || (b.rating || 0) - (a.rating || 0))
    .slice(0, 6);
  const displayName = String(profile.fullName || session.name || 'User');

  const persistPrefs = next => {
    setPrefs(next);
    writeStorage(userPrefsKey, next);
  };
  const persistProfile = next => {
    setProfile(next);
    writeStorage(userProfileKey, next);
  };
  const persistPrivacy = next => {
    setPrivacy(next);
    writeStorage(userPrivacyKey, next);
  };
  const persistNotifications = next => {
    setNotifications(next);
    writeStorage(userNotificationsKey, next);
  };
  const persistReports = next => {
    setReports(next);
    writeStorage(userReportsKey, next);
  };
  const persistRecent = next => {
    setRecent(next);
    writeStorage(userRecentKey, next);
  };
  const removeReview = id => {
    setReviews(reviews.filter(review => review.id !== id));
    showToast('Review deleted successfully.', 'success');
  };
  const editReview = review => {
    setReviews(reviews.map(item => item.id === review.id ? { ...item, text: `${item.text} (edited)`, status: item.status === 'pending' ? 'pending' : item.status } : item));
    showToast('Review updated successfully.', 'success');
  };
  const resubmitReview = review => {
    setReviews(reviews.map(item => item.id === review.id ? { ...item, status: 'pending', aiFlag: 'Safe', rejectionReason: '' } : item));
    showToast('Review resubmitted for moderation.', 'success');
  };
  const removeSaved = id => {
    setFavourites(favourites.filter(item => item !== id));
    showToast('Business removed from saved list.', 'success');
  };
  const saveBusiness = id => {
    if (!favourites.includes(id)) {
      setFavourites([...favourites, id]);
      showToast('Business saved successfully.', 'success');
    } else {
      showToast('Business is already saved.', 'error');
    }
  };
  const clearSaved = () => {
    setFavourites([]);
    showToast('Saved businesses cleared.', 'success');
  };
  const clearRecent = () => {
    persistRecent([]);
    showToast('Recently viewed history cleared.', 'success');
  };
  const markAllNotifications = () => {
    persistNotifications(notifications.map(item => ({ ...item, read: true })));
    showToast('Notifications marked as read.', 'success');
  };
  const deleteNotification = id => {
    persistNotifications(notifications.filter(item => item.id !== id));
    showToast('Notification deleted.', 'success');
  };
  const clearReports = () => {
    persistReports([]);
    showToast('Reported-content list cleared.', 'success');
  };
  const notify = text => {
    setNotice(text);
    showToast(text, 'success');
    window.clearTimeout(window.userDashboardNoticeTimer);
    window.userDashboardNoticeTimer = window.setTimeout(() => setNotice(''), 2600);
  };
  return <div className={styles.page}>
    <header>
      <div className={styles.userIntro}>
        <div className={styles.avatar}>{profile.photo ? <img src={profile.photo} alt="" /> : displayName.slice(0, 1)}</div>
        <div>
          <small>{t(language, 'myJaiza')}</small>
          <h1>{t(language, 'welcome')}, {privacy.firstNameOnly ? displayName.split(' ')[0] : displayName}</h1>
          <p>{profile.city} · {session.verified ? 'Verified account' : 'Email verification reminder'} · Trust {session.trustScore || settings.defaultTrustScore}</p>
        </div>
      </div>
      <Link to="/"><Button>{t(language, 'discoverBusinesses')}</Button></Link>
    </header>
    {notice && <div className={styles.ownerNotice}>{notice}</div>}

    <div className={styles.userWorkspace}>
      <nav className={styles.userSideMenu} aria-label="User dashboard menu">
        {userTabs.map(([key, label, Icon]) => (
          <button type="button" key={key} className={activeUserTab === key ? styles.activeUserMenu : ''} onClick={() => setActiveUserTab(key)}>
            <Icon /> {L(label)}
          </button>
        ))}
      </nav>

      <main className={styles.userContent}>
        <section className={styles.userOverview} hidden={activeUserTab !== 'overview'}>
          <div className={styles.sectionHead}>
            <div>
              <h2>{L('Personalized Overview')}</h2>
              <p>{L('Account status, saved activity, review contribution, and recent business activity.')}</p>
            </div>
          </div>
          <section className={styles.stats}>
            {[
              ['My Reviews', ownReviews.length],
              ['Saved Businesses', saved.length],
              ['Helpful Votes', helpfulVotes],
              ['Flagged Reviews', flaggedReviews.length],
              ['Profile Completion', `${profileCompletion}%`],
              ['Recently Viewed', recentBusinesses.length],
            ].map(([label, value]) => <article key={label}><strong>{value}</strong><span>{L(label)}</span></article>)}
          </section>
        </section>

        <div className={styles.userDashboardGrid}>
      <section className={styles.panel} hidden={activeUserTab !== 'reviews'}>
        <div className={styles.sectionHead}>
          <div><h2>{L('My Reviews')}</h2><p>{L('Filter, edit pending reviews, delete, resubmit, and inspect AI status.')}</p></div>
          <select value={reviewFilter} onChange={event => setReviewFilter(event.target.value)}>
            <option value="all">All</option>
            <option value="approved">Published</option>
            <option value="pending">Pending</option>
            <option value="flagged">Flagged</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
        {filteredReviews.length ? filteredReviews.map(review => {
          const business = businessById[review.businessId];
          return <article key={review.id}>
            <strong>{business?.name || 'Open map listing'}</strong>
            <span>{'★'.repeat(review.rating)}</span>
            <p>{review.text}</p>
            <small>Status: {review.status} · AI: {review.aiFlag || 'Safe'} · Helpful: {review.helpful || 0} · Owner reply: {review.ownerReply || 'No reply yet'}</small>
            {review.rejectionReason && <p>Admin reason: {review.rejectionReason}</p>}
            <div className={styles.actionRow}>
              <Button type="button" variant="outline" onClick={() => editReview(review)}><FiEdit3 /> Edit</Button>
              <Button type="button" variant="outline" onClick={() => resubmitReview(review)}><FiRefreshCw /> Resubmit</Button>
              <Button type="button" variant="danger" onClick={() => removeReview(review.id)}><FiTrash2 /> Delete</Button>
            </div>
          </article>;
        }) : <EmptyState title="No matching reviews" />}
      </section>

      <section className={styles.panel} hidden={activeUserTab !== 'saved'}>
        <div className={styles.sectionHead}>
          <div><h2>{L('Saved Businesses')}</h2><p>{L('Filter, sort, compare, open, or remove saved businesses.')}</p></div>
          <div>
            <select value={savedCategory} onChange={event => setSavedCategory(event.target.value)}>{savedCategories.map(category => <option key={category}>{category}</option>)}</select>
            <select value={savedSort} onChange={event => setSavedSort(event.target.value)}><option value="rating">Rating</option><option value="distance">Distance</option></select>
          </div>
        </div>
        {savedList.length ? savedList.map(business => <article key={business.id}>
          <strong>{business.name}</strong><p>{business.category} · {business.rating} rating · {business.distance} km · {business.open ? 'Open' : 'Closed'}</p>
          <div className={styles.actionRow}>
            <Link to={`/business/${business.id}`}><Button type="button" variant="outline">Open profile</Button></Link>
            <Button type="button" variant="outline" onClick={() => setCompareIds(compareIds.includes(business.id) ? compareIds.filter(id => id !== business.id) : [...compareIds, business.id])}>Compare</Button>
            <Button type="button" variant="ghost" onClick={() => removeSaved(business.id)}>Unsave</Button>
          </div>
        </article>) : <EmptyState title="No saved businesses" />}
        <Button type="button" variant="outline" onClick={clearSaved}>Remove all saved items</Button>
        {compareIds.length > 1 && <p className={styles.ownerNotice}>Comparing: {compareIds.map(id => businessById[id]?.name).filter(Boolean).join(' vs ')}</p>}
      </section>

      <section className={styles.panel} hidden={activeUserTab !== 'recent'}>
        <h2>{L('Recently Viewed Businesses')}</h2>
        {recentBusinesses.length ? recentBusinesses.map(item => <article key={item.id}>
          <strong>{item.business.name}</strong><p>{item.business.category} · {item.business.rating} · {item.business.distance} km · {item.business.verified ? 'Verified' : 'Unverified'}</p>
          <small>Last viewed: {new Date(item.viewedAt).toLocaleString()}</small>
          <div className={styles.actionRow}>
            <Link to={`/business/${item.business.id}`}><Button type="button" variant="outline"><FiEye /> Open again</Button></Link>
            <Button type="button" variant="outline" onClick={() => saveBusiness(item.business.id)}><FiHeart /> Save</Button>
          </div>
        </article>) : <EmptyState title="No recent views" />}
        <Button type="button" variant="outline" onClick={clearRecent}>Clear history</Button>
      </section>

      <section className={styles.panel} hidden={activeUserTab !== 'recommendations'}>
        <div className={styles.sectionHead}>
          <div>
            <h2>{L('Recommendations')}</h2>
            <p>Based on {prefs.location}, {prefs.radius} km radius, preferred services, and food categories.</p>
          </div>
          <Button type="button" variant="outline" onClick={() => setActiveUserTab('preferences')}>{L('Edit Preferences')}</Button>
        </div>
        {recommendations.length ? recommendations.map(business => <article key={business.id}>
          <strong>{business.name}</strong>
          <p>{business.category} · {business.recommendationReason} · {business.rating} stars</p>
          <small>Score: {business.recommendationScore} · {business.distance} km · {business.open ? 'Open now' : 'Closed'}</small>
          <div className={styles.actionRow}>
            <Link to={`/business/${business.id}`}><Button type="button" variant="outline">Open recommendation</Button></Link>
            <Button type="button" variant="ghost" onClick={() => saveBusiness(business.id)}><FiHeart /> Save</Button>
          </div>
        </article>) : <EmptyState title="No recommendations yet" message="Update your preferences to get better suggestions." />}
      </section>

      <section className={`${styles.panel} ${styles.preferencePanel}`} hidden={activeUserTab !== 'preferences'}>
        <h2>{L('Search Preferences')}</h2>
        <p>{L('Main categories and subcategories are separate. Food cuisines are handled separately from Food business types.')}</p>
        <div className={styles.preferenceSections}>
          <section className={styles.preferenceBlock}>
            <h3>{L('Location')}</h3>
            <div className={styles.preferenceControlGrid}>
              <label className={styles.preferenceField}><span>{L('Default city')}</span><input value={prefs.city} onChange={event => persistPrefs({ ...prefs, city: event.target.value })} /></label>
              <label className={styles.preferenceField}><span>{L('Preferred location')}</span><input value={prefs.location} onChange={event => persistPrefs({ ...prefs, location: event.target.value })} /></label>
              <label className={styles.preferenceField}><span>{L('Search radius')}</span><input type="number" value={prefs.radius} onChange={event => persistPrefs({ ...prefs, radius: event.target.value })} /></label>
            </div>
          </section>
          <section className={styles.preferenceBlock}>
            <h3>{L('Categories')}</h3>
            <div className={styles.preferenceControlGrid}>
              <label className={styles.preferenceField}><span>{L('Main categories')}</span><select value="" onChange={event => {
                if (!event.target.value) return;
                const next = csvList(prefs.categories);
                if (!next.includes(event.target.value) && next.length >= maxMainCategories) {
                  showToast(`You can select maximum ${maxMainCategories} main categories.`, 'error');
                  event.target.value = '';
                  return;
                }
                const nextCategories = toggleValue(next, event.target.value);
                const allowedSubcategories = nextCategories.flatMap(category => categorySubcategoryOptions[category] || []);
                persistPrefs({
                  ...prefs,
                  categories: nextCategories.join(', '),
                  subcategories: visiblePreferredSubcategories.filter(item => allowedSubcategories.includes(item)).join(', '),
                });
                event.target.value = '';
              }}><option value="">Add or remove service</option>{servicePreferenceOptions.map(option => <option key={option}>{option}</option>)}</select></label>
              <label className={styles.preferenceField}><span>{L('Detailed subcategories')}</span><select value="" onChange={event => {
                if (!event.target.value) return;
                const next = csvList(prefs.subcategories);
                const parentCategory = preferredCategories.find(category => (categorySubcategoryOptions[category] || []).includes(event.target.value));
                const parentSubcategories = categorySubcategoryOptions[parentCategory] || [];
                const nextSubcategories = toggleValue(next, event.target.value);
                const nextForCategory = nextSubcategories.filter(item => parentSubcategories.includes(item));
                if (nextForCategory.length > maxSubcategoriesPerCategory) {
                  showToast(`You can select maximum ${maxSubcategoriesPerCategory} subcategories for ${parentCategory}.`, 'error');
                  event.target.value = '';
                  return;
                }
                persistPrefs({ ...prefs, subcategories: nextSubcategories.join(', ') });
                event.target.value = '';
              }}><option value="">Add or remove subcategory</option>{availableSubcategories.map(option => <option key={option}>{option}</option>)}</select></label>
              <label className={styles.preferenceField}><span>{L('Food categories')}</span><select value="" onChange={event => {
                if (!event.target.value) return;
                const next = csvList(prefs.foodCuisines);
                persistPrefs({ ...prefs, foodCuisines: toggleValue(next, event.target.value).join(', ') });
              }}><option value="">Add or remove food type</option>{foodCuisineOptions.map(option => <option key={option}>{option}</option>)}</select></label>
            </div>
          </section>
          <section className={styles.preferenceBlock}>
            <h3>{L('Sorting')}</h3>
            <div className={styles.preferenceControlGrid}>
              <label className={styles.preferenceField}><span>{L('Sort preference')}</span><select value={prefs.sort} onChange={event => persistPrefs({ ...prefs, sort: event.target.value })}><option>rating</option><option>distance</option><option>newly verified</option></select></label>
              <label className={styles.preferenceField}><span>{L('Minimum rating')}</span><input type="number" value={prefs.minRating} onChange={event => persistPrefs({ ...prefs, minRating: event.target.value })} /></label>
              <label className={`${styles.preferenceField} ${styles.preferenceCheck}`}><input type="checkbox" checked={prefs.openNow} onChange={event => persistPrefs({ ...prefs, openNow: event.target.checked })} /><span>{L('Open-now preference')}</span></label>
            </div>
          </section>
        </div>
        <div className={styles.preferenceSummary}>
          <article>
            <strong>{L('Main Categories')}</strong>
            <div className={styles.badges}>{preferredCategories.map(item => <span key={item}>{item}</span>)}</div>
          </article>
          <article>
            <strong>{L('Food Categories / Cuisines')}</strong>
            <div className={styles.badges}>{preferredCuisines.length ? preferredCuisines.map(item => <span key={item}>Food: {item}</span>) : <span>None selected</span>}</div>
          </article>
        </div>
        <p>Each main category can have up to {maxSubcategoriesPerCategory} selected subcategories.</p>
        {preferredCategories.length > 0 && <div className={styles.preferenceGroups}>
          {preferredCategories.map(category => {
            const selectedForCategory = visiblePreferredSubcategories.filter(item => (categorySubcategoryOptions[category] || []).includes(item));
            return <article key={category}>
              <strong>{category} · {selectedForCategory.length}/{maxSubcategoriesPerCategory}</strong>
              <div className={styles.badges}>
                {selectedForCategory.length ? selectedForCategory.map(item => <span key={item}>Type: {item}</span>) : <span>No subcategory selected</span>}
              </div>
            </article>;
          })}
        </div>}
      </section>

      <section className={`${styles.panel} ${styles.contributionPanel}`} hidden={activeUserTab !== 'contribution'}>
        <h2>{L('Review Contribution Profile')}</h2>
        <div className={styles.reputationGrid}>
          <article><strong>{publishedReviews.length}</strong><span>{L('Published reviews')}</span></article>
          <article><strong>{helpfulVotes}</strong><span>{L('Helpful votes')}</span></article>
          <article><strong>{uploadedPhotos}</strong><span>{L('Uploaded photos')}</span></article>
          <article><strong>{accountAge}d</strong><span>{L('Account age')}</span></article>
        </div>
        <div className={styles.contributionLevel}>
          <span>{L('Contributor level')}</span>
          <strong>{publishedReviews.length >= 5 ? 'Trusted Reviewer' : publishedReviews.length >= 2 ? 'Local Explorer' : 'New Reviewer'}</strong>
        </div>
        <div className={styles.badges}>{badges.map(badge => <span key={badge}>{badge}</span>)}</div>
      </section>

      <section className={styles.panel} hidden={activeUserTab !== 'notifications'}>
        <div className={styles.sectionHead}>
          <div><h2>Notifications</h2><p>Review, saved-business, recommendation, and security alerts.</p></div>
          <Button type="button" variant="outline" onClick={markAllNotifications}><FiBell /> Mark all read</Button>
        </div>
        {notifications.map(item => <article key={item.id} className={item.read ? styles.readItem : ''}><strong>{item.type}</strong><p>{item.text}</p><Button type="button" variant="ghost" onClick={() => deleteNotification(item.id)}>Delete</Button></article>)}
      </section>

      <section className={styles.panel} hidden={activeUserTab !== 'reported'}>
        <h2>Reported Content</h2>
        {reports.map(report => <article key={report.id}><strong>{report.target}</strong><p>{report.reason} · {report.submittedAt} · {report.status}</p><small>{report.response}</small></article>)}
        <Button type="button" variant="outline" onClick={clearReports}>Clear reported-content demo list</Button>
      </section>

      <section className={styles.panel} hidden={activeUserTab !== 'profile'}>
        <h2>Profile Management</h2>
        <p>Profile completion: {profileCompletion}%</p>
        <div className={styles.formGrid}>
          <label>Full name<input value={profile.fullName} onChange={event => persistProfile({ ...profile, fullName: event.target.value })} /></label>
          <label>Profile picture<input value={profile.photo} onChange={event => persistProfile({ ...profile, photo: event.target.value })} placeholder="Image URL" /></label>
          <label>Phone<input value={profile.phone} onChange={event => persistProfile({ ...profile, phone: event.target.value })} /></label>
          <label>Date of birth<input type="date" value={profile.dob} onChange={event => persistProfile({ ...profile, dob: event.target.value })} /></label>
          <label>City<input value={profile.city} onChange={event => persistProfile({ ...profile, city: event.target.value })} /></label>
          <label>Location<input value={profile.location} onChange={event => persistProfile({ ...profile, location: event.target.value })} /></label>
          <label>Preferred language<select value={profile.language} onChange={event => { persistProfile({ ...profile, language: event.target.value }); setLanguage(event.target.value); }}><option value="en">English</option><option value="ur">Urdu</option></select></label>
          <label>Favourite categories<input value={profile.categories} onChange={event => persistProfile({ ...profile, categories: event.target.value })} /></label>
        </div>
        <label className={styles.fullField}>Bio<textarea value={profile.bio} onChange={event => persistProfile({ ...profile, bio: event.target.value })} /></label>
      </section>

      <section className={styles.panel} hidden={activeUserTab !== 'privacy'}>
        <div className={styles.sectionHead}>
          <div>
            <h2>Privacy, Language and Appearance</h2>
            <p>Control profile visibility, saved activity, theme, and dashboard density.</p>
          </div>
        </div>
        <div className={styles.privacyGrid}>
          {Object.entries(privacy).map(([key, value]) => (
            <label className={styles.privacyOption} key={key}>
              <input type="checkbox" checked={value} onChange={event => persistPrivacy({ ...privacy, [key]: event.target.checked })} />
              <span>{key.replace(/([A-Z])/g, ' $1')}</span>
            </label>
          ))}
          <label className={styles.privacySelect}>Theme<select value={prefs.appearance} onChange={event => { persistPrefs({ ...prefs, appearance: event.target.value }); if (event.target.value !== 'system') setTheme(event.target.value); }}><option>light</option><option>dark</option><option>system</option></select></label>
          <label className={styles.privacySelect}>Layout<select value={prefs.layout} onChange={event => persistPrefs({ ...prefs, layout: event.target.value })}><option>comfortable</option><option>compact</option></select></label>
        </div>
        <div className={`${styles.actionRow} ${styles.privacyActions}`}>
          <Button type="button" variant="outline" onClick={clearRecent}>Delete browsing history</Button>
          <Button type="button" variant="outline" onClick={() => notify('Account data download simulated.') }><FiDownload /> Download data</Button>
          <Button type="button" variant="danger" onClick={() => notify('Deactivate/delete account simulated for FYP frontend.')}>Deactivate/Delete Account</Button>
        </div>
      </section>

      <section className={styles.panel} hidden={activeUserTab !== 'support'}>
        <h2>Help and Support</h2>
        <div className={styles.supportLinks}>
          {['Frequently asked questions', 'Contact support', 'Report technical problem', 'Report incorrect business information', 'Review guidelines', 'Community standards', 'Privacy policy', 'Terms of service'].map(item => <span key={item}>{item}</span>)}
        </div>
      </section>
        </div>
      </main>
    </div>
  </div>;
}

function OwnerDashboard({
  businesses,
  setBusinesses,
  reviews,
  session,
  language,
  showToast
}) {
  const L = text => tx(language, text);
  const baseBusiness = businesses.find(business => business.id === 'al-kareem') || businesses[0];
  const [data, setData] = useState(() => ({
    ...defaultOwnerData,
    ...readStorage(ownerStorageKey, {})
  }));
  const [activeTab, setActiveTab] = useState('overview');
  const [reviewFilter, setReviewFilter] = useState('all');
  const [alertFilter, setAlertFilter] = useState('all');
  const [reportRange, setReportRange] = useState('This month');
  const [notice, setNotice] = useState('');
  const businessReviews = reviews.filter(review => review.businessId === baseBusiness.id);
  const replies = data.replies || {};
  const respondedCount = businessReviews.filter(review => replies[review.id]).length;
  const ownerMetrics = {
    monthlyViews: 3842,
    searchAppearances: 1270,
    mapClicks: 314,
    calls: 186,
    directions: 241,
    websiteClicks: 73,
    savedCount: 128,
    responseRate: businessReviews.length ? Math.round(respondedCount / businessReviews.length * 100) : 94,
    profileCompletion: profileCompletion(baseBusiness, data.profile),
    newReviews: businessReviews.filter(review => review.createdAt && Date.now() - new Date(review.createdAt).getTime() <= 30 * 24 * 60 * 60 * 1000).length,
    averageResponseTime: respondedCount ? '5h 20m' : 'Not started'
  };
  const persist = next => {
    setData(next);
    writeStorage(ownerStorageKey, next);
  };
  const updateData = (section, value) => persist({
    ...data,
    [section]: value
  });
  const updateBusiness = patch => setBusinesses(businesses.map(business => business.id === baseBusiness.id ? {
    ...business,
    ...patch
  } : business));
  const addItem = (section, item) => updateData(section, [...data[section], {
    id: `${section}-${Date.now()}`,
    ...item
  }]);
  const updateItem = (section, id, patch) => updateData(section, data[section].map(item => item.id === id ? {
    ...item,
    ...patch
  } : item));
  const notify = text => {
    setNotice(text);
    showToast(text, 'success');
    window.clearTimeout(window.ownerDashboardNoticeTimer);
    window.ownerDashboardNoticeTimer = window.setTimeout(() => setNotice(''), 2800);
  };
  const downloadTextFile = (filename, content) => {
    const blob = new Blob([content], {
      type: 'text/plain'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  };
  const flagReviewForAdmin = review => {
    persist({
      ...data,
      tickets: [...data.tickets, {
        id: `tickets-${Date.now()}`,
        topic: 'Incorrect review',
        detail: `Owner flagged review ${review.id} by ${review.reviewer}: ${review.text}`,
        status: 'Open'
      }],
      alerts: [...data.alerts, {
        id: `alerts-${Date.now()}`,
        type: 'Review flagged',
        text: `Review by ${review.reviewer} was sent to Jaiza support.`,
        read: false
      }]
    });
    notify('Review sent to admin attention.');
  };
  const downloadVerificationBadge = () => {
    downloadTextFile('jaiza-verification-badge.txt', `Jaiza Verified Business\n${baseBusiness.name}\nTrust score: ${baseBusiness.trust}\nStatus: ${baseBusiness.verified ? 'Approved' : 'Under review'}`);
    notify('Verification badge downloaded.');
  };
  const resubmitDocuments = () => {
    persist({
      ...data,
      profile: {
        ...data.profile,
        approvalStatus: 'Verification resubmitted'
      },
      alerts: [...data.alerts, {
        id: `alerts-${Date.now()}`,
        type: 'Verification resubmitted',
        text: 'Your verification documents were resubmitted for admin review.',
        read: false
      }]
    });
    notify('Documents resubmitted for admin review.');
  };
  const requestAccountAction = action => {
    updateData('account', {
      ...data.account,
      ...action
    });
    notify(action.notice || 'Account settings updated.');
  };
  const activeLabel = activeTab === 'alerts' ? L('Alerts') : L(ownerTabs.find(([key]) => key === activeTab)?.[1] || 'Owner Dashboard');
  return <div className={styles.ownerPage}>
      <header className={styles.ownerHeader}>
        <div>
          <small>{L('Business Owner Portal')}</small>
          <h1>{baseBusiness.name}</h1>
          <p>{baseBusiness.verified ? L('Verified') : L('Not verified')} · {L('Trust')} {baseBusiness.trust} · {baseBusiness.area} · {baseBusiness.open ? L('Open now') : L('Closed')}</p>
        </div>
        <div className={styles.ownerHeaderActions}>
          <Link to={`/business/${baseBusiness.id}?preview=owner`}><Button variant="outline"><FiEye /> {L('Preview Public Profile')}</Button></Link>
          <Button onClick={() => setActiveTab('alerts')}><FiBell /> {data.alerts.filter(alert => !alert.read).length} {L('Alerts')}</Button>
        </div>
      </header>
      {notice && <div className={styles.ownerNotice}>{notice}</div>}

      <div className={styles.ownerWorkspace}>
        <nav className={styles.ownerSideMenu}>
          {ownerTabs.map(([key, label, Icon]) => <button type="button" key={key} className={activeTab === key ? styles.activeOwnerMenu : ''} onClick={() => setActiveTab(key)}><Icon /> {L(label)}</button>)}
        </nav>

        <main className={styles.ownerContent}>
          {activeTab !== 'overview' && <div className={styles.ownerSectionBar}><div><span>{L('Current section')}</span><strong>{activeLabel}</strong></div><Button variant="outline" onClick={() => setActiveTab('overview')}>{L('Back to Overview')}</Button></div>}
          {activeTab === 'overview' && <OverviewTab business={baseBusiness} metrics={ownerMetrics} reviews={businessReviews} alerts={data.alerts} />}
          {activeTab === 'profile' && <ProfileTab business={baseBusiness} profile={data.profile} notify={notify} updateBusiness={patch => {
          updateBusiness(patch);
          notify('Business profile updated.');
        }} updateProfile={patch => updateData('profile', {
          ...data.profile,
          ...patch
        })} metrics={ownerMetrics} />}
          {activeTab === 'hours' && <HoursTab hours={data.hours} updateHours={patch => {
          updateData('hours', {
            ...data.hours,
            ...patch
          });
          notify('Operating hours updated.');
        }} />}
          {activeTab === 'reviews' && <ReviewsTab reviews={businessReviews} replies={replies} filter={reviewFilter} setFilter={setReviewFilter} saveReply={(id, text) => {
          updateData('replies', {
            ...replies,
            [id]: text
          });
          notify('Reply saved.');
        }} deleteReply={id => {
          const next = {
            ...replies
          };
          delete next[id];
          updateData('replies', next);
          notify('Reply deleted.');
        }} flagReview={flagReviewForAdmin} />}
          {activeTab === 'analytics' && <AnalyticsTab metrics={ownerMetrics} reviews={businessReviews} />}
          {activeTab === 'verification' && <VerificationTab business={baseBusiness} onDownloadBadge={downloadVerificationBadge} onResubmitDocuments={resubmitDocuments} notify={notify} />}
          {activeTab === 'alerts' && <AlertsTab alerts={data.alerts} filter={alertFilter} setFilter={setAlertFilter} updateAlert={(id, patch) => {
          updateItem('alerts', id, patch);
          notify('Alert updated.');
        }} clearAlerts={() => {
          updateData('alerts', []);
          notify('Notifications cleared.');
        }} />}
          {activeTab === 'services' && <CollectionTab title="Services and Offerings" items={data.services} fields={['name', 'description', 'price', 'duration', 'availability']} addLabel="Add Service" addItem={item => {
          addItem('services', {
            ...item,
            featured: false
          });
          notify('Service added.');
        }} updateItem={(id, patch) => updateItem('services', id, patch)} />}
          {activeTab === 'promotions' && <CollectionTab title="Promotions and Special Offers" items={data.promotions} fields={['title', 'description', 'start', 'end', 'discount', 'terms', 'status']} addLabel="Add Offer" addItem={item => {
          addItem('promotions', item);
          notify('Offer added.');
        }} updateItem={(id, patch) => updateItem('promotions', id, patch)} />}
          {activeTab === 'enquiries' && <EnquiriesTab enquiries={data.enquiries} update={(id, patch) => {
          updateItem('enquiries', id, patch);
          notify('Enquiry updated.');
        }} notify={notify} />}
          {activeTab === 'reports' && <ReportsTab range={reportRange} setRange={setReportRange} metrics={ownerMetrics} reviews={businessReviews} notify={notify} />}
          {activeTab === 'team' && <CollectionTab title="Team and Staff Management" items={data.staff} fields={['name', 'role', 'activity']} addLabel="Add Staff" addItem={item => {
          addItem('staff', {
            ...item,
            active: true
          });
          notify('Staff member added.');
        }} updateItem={(id, patch) => updateItem('staff', id, patch)} />}
          {activeTab === 'account' && <AccountTab account={data.account} update={patch => updateData('account', {
          ...data.account,
          ...patch
        })} runAction={requestAccountAction} session={session} />}
          {activeTab === 'support' && <CollectionTab title="Support and Dispute Management" items={data.tickets} fields={['topic', 'detail', 'status']} addLabel="Open Ticket" addItem={item => {
          addItem('tickets', item);
          notify('Support ticket opened.');
        }} updateItem={(id, patch) => updateItem('tickets', id, patch)} />}
        </main>
      </div>
    </div>;
}
function OverviewTab({
  business,
  metrics,
  reviews,
  alerts
}) {
  const { language } = useApp();
  const L = text => tx(language, text);
  return <><section className={styles.ownerSummary}>{[['Monthly views', metrics.monthlyViews], ['Total reviews', business.reviews], ['Average rating', `${business.rating} ★`], ['Response rate', `${metrics.responseRate}%`], ['New reviews this month', metrics.newReviews], ['Search appearances', metrics.searchAppearances], ['Profile completion', `${metrics.profileCompletion}%`]].map(([label, value]) => <article key={label}><strong>{value}</strong><span>{L(label)}</span></article>)}</section><section className={styles.ownerGridWide}><div className={styles.ownerPanel}><h2>{L('Business Overview')}</h2><div className={styles.profileScore}><b style={{
          width: `${metrics.profileCompletion}%`
          }} /></div><p>{business.name} is {business.open ? 'currently open' : 'currently closed'} with {alerts.filter(alert => !alert.read).length} pending alerts and {metrics.savedCount} saved/favourite customers.</p><MiniList items={[`Trust score: ${business.trust}`, `Saved count: ${metrics.savedCount}`, `Pending alerts: ${alerts.filter(alert => !alert.read).length}`, `Average response time: ${metrics.averageResponseTime}`]} /></div><div className={styles.ownerPanel}><h2>{L('Recent Reviews')}</h2>{reviews.slice(0, 4).map(review => <article key={review.id}><strong>{review.reviewer}</strong><span>{'★'.repeat(review.rating)}</span><p>{review.text}</p></article>)}</div></section></>;
}
function ProfileTab({
  business,
  profile,
  updateBusiness,
  updateProfile,
  notify,
  metrics
}) {
  const { language } = useApp();
  const L = text => tx(language, text);
  return <section className={styles.ownerPanel}><div className={styles.sectionHead}><div><h2>{L('Business Profile Management')}</h2><p>Sensitive edits can be saved as draft and marked for admin approval.</p></div><div><Button variant="outline" onClick={() => updateProfile({
          draftSavedAt: new Date().toISOString(),
          approvalStatus: 'Draft saved'
        }) || notify?.('Draft saved.') }><FiSave /> {L('Save Draft')}</Button><Button onClick={() => updateProfile({
          approvalStatus: 'Pending admin approval'
        }) || notify?.('Changes sent for admin approval.')}>{L('Publish Changes')}</Button></div></div><div className={styles.completionLine}><span>{L('Profile completion')}</span><strong>{metrics.profileCompletion}%</strong><i><b style={{
          width: `${metrics.profileCompletion}%`
        }} /></i></div><div className={styles.formGrid}>{[['name', 'Business name', business.name, updateBusiness], ['urdu', 'Urdu business name', business.urdu, updateBusiness], ['description', 'Description', business.description, updateBusiness], ['category', 'Category', business.category, updateBusiness], ['address', 'Address and location', business.address, updateBusiness], ['phone', 'Phone number', business.phone, updateBusiness], ['email', 'Email', profile.email || '', updateProfile], ['website', 'Website', profile.website, updateProfile], ['price', 'Price range', business.price, updateBusiness], ['coverImage', 'Cover image URL', profile.coverImage, updateProfile], ['logo', 'Logo URL', profile.logo, updateProfile], ['gallery', 'Gallery images', profile.gallery, updateProfile], ['services', 'Services offered', profile.services, updateProfile], ['facilities', 'Facilities', profile.facilities, updateProfile], ['facebook', 'Facebook', profile.facebook, updateProfile], ['instagram', 'Instagram', profile.instagram, updateProfile], ['highlights', 'Business highlights', profile.highlights, updateProfile]].map(([key, label, value, updater]) => <label key={key}><span>{L(label)}</span><input value={value || ''} onChange={event => updater({
          [key]: event.target.value
        })} /></label>)}</div><p className={styles.approvalStatus}>Approval status: <strong>{profile.approvalStatus}</strong></p></section>;
}
function HoursTab({
  hours,
  updateHours
}) {
  const { language } = useApp();
  const L = text => tx(language, text);
  const updateDay = (index, nextDay) => updateHours({
    days: hours.days.map((day, i) => i === index ? nextDay : day)
  });
  return <section className={styles.ownerPanel}><div className={styles.sectionHead}><div><h2>{L('Operating Hours')}</h2><p>Configure weekly hours, breaks, temporary closures, holidays, and future changes.</p></div><label className={styles.inlineCheck}><input type="checkbox" checked={hours.openNow} onChange={event => updateHours({
          openNow: event.target.checked
        })} /> Open now</label></div><div className={styles.hoursList}>{hours.days.map((day, index) => <div key={day[0]}><strong>{day[0]}</strong><label><input type="checkbox" checked={day[3]} onChange={event => updateDay(index, [day[0], day[1], day[2], event.target.checked, day[4]])} /> Closed</label><input type="time" value={day[1]} onChange={event => updateDay(index, [day[0], event.target.value, day[2], day[3], day[4]])} /><input type="time" value={day[2]} onChange={event => updateDay(index, [day[0], day[1], event.target.value, day[3], day[4]])} /><input placeholder="Break time" value={day[4]} onChange={event => updateDay(index, [day[0], day[1], day[2], day[3], event.target.value])} /></div>)}</div><div className={styles.formGrid}>{['temporaryClosure', 'reopenDate', 'specialEventTiming'].map(key => <label key={key}><span>{key === 'temporaryClosure' ? 'Temporary closure reason' : key === 'reopenDate' ? 'Reopen date' : 'Special event timing'}</span><input value={hours[key] || ''} onChange={event => updateHours({
          [key]: event.target.value
        })} placeholder={key === 'temporaryClosure' ? 'Closed for Eid holidays / renovation' : ''} /></label>)}</div></section>;
}
function ReviewsTab({
  reviews,
  replies,
  filter,
  setFilter,
  saveReply,
  deleteReply,
  flagReview
}) {
  const { language } = useApp();
  const L = text => tx(language, text);
  const [drafts, setDrafts] = useState({});
  const templates = {
    thanks: 'Thank you for your kind review. We are glad you enjoyed your visit.',
    apology: 'We are sorry your experience did not meet expectations. Please contact management so we can make this right.',
    details: 'Thank you for sharing this. Could you send us more details so we can investigate?',
    contact: 'Please contact our management team directly so we can assist you further.'
  };
  const filtered = reviews.filter(review => {
    if (filter === 'all') return true;
    if (filter === 'positive') return review.rating >= 4;
    if (filter === 'neutral') return review.rating === 3;
    if (filter === 'negative') return review.rating <= 2;
    if (filter === 'flagged') return review.aiFlag && review.aiFlag !== 'Safe';
    if (filter === 'pending') return review.status === 'pending';
    if (filter === 'responded') return Boolean(replies[review.id]);
    if (filter === 'unanswered') return !replies[review.id];
    return true;
  });
  return <section className={styles.ownerPanel}><div className={styles.sectionHead}><div><h2>{L('Review Management')}</h2><p>Filter, respond, edit replies, and flag reviews for admin attention.</p></div><strong>Avg response time: 5h 20m</strong></div><div className={styles.filterChips}>{['all', 'positive', 'neutral', 'negative', 'flagged', 'pending', 'responded', 'unanswered'].map(key => <button className={filter === key ? styles.activeChip : ''} onClick={() => setFilter(key)} key={key}>{L(key)}</button>)}</div><div className={styles.reviewStack}>{filtered.map(review => <article key={review.id}><div><strong>{review.reviewer}</strong><span>{review.rating}★ · Helpful {review.helpful || 0} · {L(review.aiFlag || 'Safe')} · {L(review.status)}</span></div><p>{review.text}</p>{replies[review.id] && <blockquote>{replies[review.id]}</blockquote>}<div className={styles.templateRow}>{Object.entries(templates).map(([key, text]) => <button key={key} onClick={() => setDrafts({
            ...drafts,
            [review.id]: text
          })}>{key}</button>)}</div><textarea value={drafts[review.id] ?? replies[review.id] ?? ''} onChange={event => setDrafts({
          ...drafts,
          [review.id]: event.target.value
        })} placeholder="Write owner reply" /><div><Button onClick={() => saveReply(review.id, drafts[review.id] ?? replies[review.id] ?? '')}>{L('Save Reply')}</Button><Button variant="outline" onClick={() => deleteReply(review.id)}>{L('Delete Reply')}</Button><Button variant="danger" onClick={() => flagReview(review)}>{L('Flag for Admin')}</Button></div></article>)}</div></section>;
}
function AnalyticsTab({
  metrics,
  reviews
}) {
  const distribution = [5, 4, 3, 2, 1].map(rating => [rating, reviews.filter(review => review.rating === rating).length]);
  return <section className={styles.analyticsGrid}><ChartPanel title="Six-month Rating Trend" values={[4.2, 4.4, 4.3, 4.6, 4.7, 4.7]} suffix="★" /><ChartPanel title="Monthly Profile Views" values={[2200, 2480, 2710, 3100, 3460, metrics.monthlyViews]} /><ChartPanel title="User Actions" values={[metrics.calls, metrics.directions, metrics.websiteClicks, metrics.mapClicks]} labels={['Calls', 'Directions', 'Website', 'Map']} /><section className={styles.ownerPanel}><h2>Review Distribution</h2>{distribution.map(([rating, count]) => <div className={styles.progressLine} key={rating}><span>{rating}★</span><i><b style={{
            width: `${Math.max(8, count * 22)}%`
          }} /></i><strong>{count}</strong></div>)}</section><section className={styles.ownerPanel}><h2>Audience Insights</h2><MiniList items={['Most active search area: Gulberg', 'Most selected radius: 2 km', 'Popular visiting days: Friday, Saturday', 'Popular visiting time: 7 PM - 10 PM', 'Top user locations: Gulberg, Model Town, DHA']} /></section><section className={styles.ownerPanel}><h2>Common Review Topics</h2><MiniList items={['Food quality', 'Family seating', 'Service speed', 'Parking', 'Value for money']} /></section></section>;
}
function VerificationTab({
  business,
  onDownloadBadge,
  onResubmitDocuments,
  notify
}) {
  return <section className={styles.verificationPanel}>
      <div className={styles.sectionHead}>
        <div>
          <h2>Verification Centre</h2>
          <p>Track verification, documents, claim history, and badge status.</p>
        </div>
        <Button onClick={onDownloadBadge}><FiDownload /> Download Badge</Button>
      </div>
      <div className={styles.verificationStatus}>
        <FiShield />
        <div>
          <strong>{business.verified ? 'Approved' : 'Under review'}</strong>
          <span>Current verification status</span>
        </div>
      </div>
      <section className={styles.verificationGrid}>
        {[['Submitted documents', 'CNIC, utility bill'], ['Submission date', '2026-07-07'], ['Admin notes', 'Verified local listing'], ['Rejection reason', 'None'], ['Verification expiry', '2027-07-07'], ['Claim history', 'Initial claim approved']].map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}
      </section>
      <div className={styles.actionRow}>
        <Button variant="outline" onClick={onResubmitDocuments}><FiRefreshCw /> Resubmit Documents</Button>
        <Button variant="outline" onClick={() => notify('Claim history: Initial claim approved on 2026-07-07. No rejection history.')}>View Claim History</Button>
      </div>
    </section>;
}
function AlertsTab({
  alerts,
  filter,
  setFilter,
  updateAlert,
  clearAlerts
}) {
  const filtered = alerts.filter(alert => filter === 'all' || (filter === 'unread' ? !alert.read : alert.type === filter));
  return <section className={styles.ownerPanel}><div className={styles.sectionHead}><h2>Business Alerts and Notifications</h2><Button variant="outline" onClick={clearAlerts}>Clear Notifications</Button></div><div className={styles.filterChips}>{['all', 'unread', ...Array.from(new Set(alerts.map(alert => alert.type)))].map(key => <button className={filter === key ? styles.activeChip : ''} onClick={() => setFilter(key)} key={key}>{key}</button>)}</div><div className={styles.alertList}>{filtered.map(alert => <article key={alert.id}><FiAlertCircle /><div><strong>{alert.type}</strong><p>{alert.text}</p></div><Button variant="outline" onClick={() => updateAlert(alert.id, {
          read: true
        })}>Mark Read</Button></article>)}</div></section>;
}
function CollectionTab({
  title,
  items,
  fields,
  addLabel,
  addItem,
  updateItem
}) {
  const [draft, setDraft] = useState({});
  return <section className={styles.ownerPanel}><div className={styles.sectionHead}><h2>{title}</h2><Button onClick={() => {
        addItem(draft);
        setDraft({});
      }}><FiPlus /> {addLabel}</Button></div><div className={styles.formGrid}>{fields.map(field => <label key={field}><span>{field}</span><input value={draft[field] || ''} onChange={event => setDraft({
          ...draft,
          [field]: event.target.value
        })} /></label>)}</div><div className={styles.collectionGrid}>{items.map(item => <article key={item.id}>{fields.map(field => <label key={field}><span>{field}</span><input value={item[field] || ''} onChange={event => updateItem(item.id, {
            [field]: event.target.value
          })} /></label>)}</article>)}</div></section>;
}
function EnquiriesTab({
  enquiries,
  update,
  notify
}) {
  const copyContact = contact => {
    if (navigator.clipboard) navigator.clipboard.writeText(contact);
    notify?.('Contact copied.');
  };
  return <section className={styles.ownerPanel}><h2>Customer Enquiries</h2><div className={styles.collectionGrid}>{enquiries.map(enquiry => <article key={enquiry.id}><strong>{enquiry.name}</strong><p>{enquiry.message}</p><small>{enquiry.contact} · {enquiry.service} · {enquiry.date}</small><select value={enquiry.status} onChange={event => update(enquiry.id, {
          status: event.target.value
        })}>{['New', 'Contacted', 'Resolved', 'Closed'].map(status => <option key={status}>{status}</option>)}</select><input value={enquiry.note} onChange={event => update(enquiry.id, {
          note: event.target.value
        })} placeholder="Add note" /><Button variant="outline" onClick={() => copyContact(enquiry.contact)}>Copy Contact</Button></article>)}</div></section>;
}
function ReportsTab({
  range,
  setRange,
  metrics,
  reviews,
  notify
}) {
  const exportCsv = () => {
    const rows = [['Metric', 'Value'], ['Range', range], ['Monthly views', metrics.monthlyViews], ['Calls', metrics.calls], ['Directions', metrics.directions], ['Review activity', reviews.length], ['Response rate', `${metrics.responseRate}%`]];
    const blob = new Blob([rows.map(row => row.join(',')).join('\n')], {
      type: 'text/csv'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'owner-business-report.csv';
    link.click();
    URL.revokeObjectURL(url);
    notify?.('Report exported.');
  };
  return <section className={styles.reportPanel}>
      <div className={styles.sectionHead}>
        <div>
          <h2>Business Reports</h2>
          <p>Generate reports for views, calls, review activity, rating performance, and engagement.</p>
        </div>
        <div>
          <select value={range} onChange={event => setRange(event.target.value)}><option>This month</option><option>Previous month</option><option>Last 90 days</option></select>
          <Button onClick={exportCsv}><FiDownload /> Export CSV</Button>
          <Button variant="outline" onClick={() => window.print()}><FiPrinter /> Print</Button>
        </div>
      </div>
      <section className={styles.reportCards}>
        {[['Monthly views', metrics.monthlyViews], ['Calls and directions', metrics.calls + metrics.directions], ['Review activity', reviews.length], ['Rating performance', '4.7 ★'], ['Response rate', `${metrics.responseRate}%`], ['Top services', 'Dinner platter']].map(([label, value]) => <article key={label}><span>{label}</span><strong>{value}</strong></article>)}
      </section>
      <div className={styles.reportBreakdown}>
        <ChartPanel title="Current vs Previous Month" values={[metrics.monthlyViews - 420, metrics.monthlyViews]} labels={['Previous', 'Current']} />
        <ChartPanel title="Customer Engagement" values={[metrics.calls, metrics.directions, metrics.websiteClicks, metrics.savedCount]} labels={['Calls', 'Directions', 'Website', 'Saved']} />
      </div>
    </section>;
}
function AccountTab({
  account,
  update,
  runAction,
  session
}) {
  return <section className={styles.ownerPanel}><h2>Account and Security</h2><div className={styles.formGrid}>{[['ownerEmail', 'Email'], ['phone', 'Phone number'], ['loginHistory', 'Login history']].map(([key, label]) => <label key={key}><span>{label}</span><input value={account[key] || session[key] || ''} onChange={event => update({
          [key]: event.target.value
        })} /></label>)}<label className={styles.inlineCheck}><input type="checkbox" checked={account.twoFactor} onChange={event => update({
          twoFactor: event.target.checked
        })} /> Simulated two-factor authentication</label></div><div className={styles.actionRow}><Button variant="outline" onClick={() => runAction({
        passwordChangeRequestedAt: new Date().toISOString(),
        notice: 'Password change request saved.'
      })}>Change Password</Button><Button variant="outline" onClick={() => runAction({
        devicesLoggedOutAt: new Date().toISOString(),
        notice: 'All device sessions marked logged out.'
      })}>Log Out All Devices</Button><Button variant="danger" onClick={() => runAction({
        ownershipTransferStatus: 'Requested',
        notice: 'Ownership transfer/delete request recorded.'
      })}>Transfer / Delete Account</Button></div></section>;
}
function ChartPanel({
  title,
  values,
  labels,
  suffix = ''
}) {
  const max = Math.max(...values, 1);
  return <section className={styles.ownerPanel}><h2>{title}</h2>{values.map((value, index) => <div className={styles.progressLine} key={index}><span>{labels?.[index] || `M${index + 1}`}</span><i><b style={{
          width: `${Math.max(8, value / max * 100)}%`
        }} /></i><strong>{value}{suffix}</strong></div>)}</section>;
}
function MiniList({
  items
}) {
  return <div className={styles.miniList}>{items.map(item => <span key={item}>{item}</span>)}</div>;
}
function profileCompletion(business, profile) {
  const fields = [business.name, business.urdu, business.description, business.category, business.address, business.phone, business.price, profile.website, profile.logo, profile.coverImage, profile.gallery, profile.services, profile.facilities, profile.highlights];
  return Math.round(fields.filter(Boolean).length / fields.length * 100);
}
