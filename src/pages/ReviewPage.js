import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { STORAGE_KEYS } from '../constants/storageKeys';
import { analyseReview } from '../services/aiSimulation';
import FormField from '../components/forms/FormField';
import Button from '../components/common/Button';
import { t } from '../i18n';
import { readStorage } from '../utils/storage';
import styles from './FormPage.module.css';
export default function ReviewPage() {
  const {
    businesses,
    reviews,
    setReviews,
    session,
    language,
    settings,
    showToast
  } = useApp();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const openPlaces = readStorage(STORAGE_KEYS.OPEN_PLACES, []);
  const reviewTargets = useMemo(() => {
    const seen = new Set();
    return [...businesses, ...openPlaces].filter((business) => {
      if (!business?.id || seen.has(business.id)) return false;
      seen.add(business.id);
      return true;
    });
  }, [businesses, openPlaces]);
  const [form, setForm] = useState({
    businessId: params.get('business') || reviewTargets[0]?.id || '',
    rating: 0,
    food: 0,
    service: 0,
    ambience: 0,
    text: '',
    photo: ''
  });
  const [errors, setErrors] = useState({});
  const [step, setStep] = useState(1);
  const selected = useMemo(() => reviewTargets.find(business => business.id === form.businessId), [reviewTargets, form.businessId]);
  const submit = event => {
    event.preventDefault();
    const er = {};
    const textLength = form.text.trim().length;
    const reviewerName = session?.name || 'Guest User';
    const today = new Date().toISOString().split('T')[0];
    const reviewsToday = reviews.filter(review => review.reviewer === reviewerName && (review.createdAt || '').startsWith(today)).length;
    if (!settings.allowAnonymousBrowsing && !session) er.text = 'Please sign in before writing a review.';
    if (!form.businessId) er.businessId = t(language, 'selectBusiness');
    if (!form.rating) er.rating = t(language, 'overallRating');
    if (textLength < settings.minimumReviewLength) er.text = `Review must be at least ${settings.minimumReviewLength} characters.`;
    if (textLength > settings.maximumReviewLength) er.text = `Review must be ${settings.maximumReviewLength} characters or fewer.`;
    if (reviewsToday >= settings.maxReviewsPerUserPerDay) er.text = `Maximum ${settings.maxReviewsPerUserPerDay} reviews per user per day reached.`;
    setErrors(er);
    if (Object.keys(er).length) {
      showToast('Review could not be submitted. Please fix the highlighted fields.', 'error');
      return;
    }
    const ai = analyseReview(form.text, settings);
    const duplicateRisk = ai.score >= Number(settings.duplicateReviewThreshold ?? 70);
    const flagged = ai.flag !== 'Safe' || duplicateRisk;
    let status = ai.status;
    if (flagged && settings.autoQuarantineHighRisk) status = 'quarantined';else if (flagged && (settings.adminApprovalForFlagged || settings.suspiciousReviewsToModeration)) status = 'pending';else if (!flagged && settings.autoPublishSafeReviews) status = 'approved';else status = 'pending';
    setReviews([...reviews, {
      id: `r${Date.now()}`,
      businessId: form.businessId,
      reviewer: reviewerName,
      rating: form.rating,
      text: form.text,
      photo: settings.allowReviewPhotos ? form.photo : '',
      status,
      aiFlag: duplicateRisk && ai.flag === 'Safe' ? 'Duplicate Risk' : ai.flag,
      duplicateScore: ai.score,
      helpful: settings.enableHelpfulVotes ? 0 : undefined,
      reported: settings.enableReviewReporting ? false : undefined,
      createdAt: new Date().toISOString()
    }]);
    showToast(`Review submitted successfully as ${status}.`, 'success');
    setStep(2);
  };
  if (step === 2) return <div className={styles.success}><h1>{t(language, 'reviewSubmitted')}</h1><p>{language === 'ur' ? 'آپ کے ریویو کا تجزیہ کیا گیا اور اسٹور کر دیا گیا۔' : 'Your review was analysed and stored as'} <strong>{reviews.at(-1)?.status || t(language, 'submitted')}</strong>.</p><Button onClick={() => navigate(`/business/${form.businessId}`)}>{t(language, 'returnBusiness')}</Button></div>;
  return <div className={styles.page}><form className={styles.card} onSubmit={submit}><div className={styles.title}><div><h1>{t(language, 'yourExperience')}</h1><span>{t(language, 'step')} 1/2</span></div></div><FormField id="businessId" name="businessId" as="select" label={t(language, 'selectBusiness')} value={form.businessId} onChange={event => setForm({
        ...form,
        businessId: event.target.value
      })} error={errors.businessId} required>{reviewTargets.map(business => <option value={business.id} key={business.id}>{business.source === 'OpenStreetMap' ? `${business.name} (OpenStreetMap)` : language === 'ur' ? business.urdu : business.name}</option>)}</FormField>{selected && <p className={styles.muted}>{selected.address}</p>}<div><strong>{t(language, 'overallRating')}</strong><div className={styles.stars}>{[1, 2, 3, 4, 5].map(n => <button type="button" key={n} onClick={() => setForm({
            ...form,
            rating: n
          })} className={n <= form.rating ? styles.on : ''}>★</button>)}</div>{errors.rating && <small className={styles.error}>{errors.rating}</small>}</div><div className={styles.aspect}><strong>{t(language, 'rateSpecificAspects')}</strong>{['food', 'service', 'ambience'].map(key => <label key={key}><span>{key === 'food' ? t(language, 'foodQuality') : t(language, key)}</span><select value={form[key]} onChange={event => setForm({
            ...form,
            [key]: Number(event.target.value)
          })}><option value="0">{language === 'ur' ? 'نامعلوم' : 'Not rated'}</option>{[1, 2, 3, 4, 5].map(n => <option key={n}>{n}</option>)}</select></label>)}</div><FormField id="text" name="text" as="textarea" label={t(language, 'yourExperience')} placeholder={language === 'ur' ? 'معیار، سروس اور قیمت کے بارے میں مفید تفصیلات لکھیں...' : `Share useful details. ${settings.minimumReviewLength}-${settings.maximumReviewLength} characters.`} value={form.text} onChange={event => setForm({
        ...form,
        text: event.target.value
      })} error={errors.text} required />{settings.allowReviewPhotos && <FormField id="photo" name="photo" type="file" label={t(language, 'supportingPhoto')} accept="image/png,image/jpeg" onChange={event => setForm({
        ...form,
        photo: event.target.files[0]?.name || ''
      })} />}<Button type="submit">{t(language, 'continueArrow')}</Button></form></div>;
}
