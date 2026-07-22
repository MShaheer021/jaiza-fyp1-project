import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  FiAward,
  FiEdit3,
  FiExternalLink,
  FiFilm,
  FiGlobe,
  FiHeart,
  FiMapPin,
  FiNavigation,
  FiPhone,
} from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import { STORAGE_KEYS } from '../constants/storageKeys';
import { t } from '../i18n';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import { readStorage } from '../utils/storage';
import { publicUrl } from '../utils/publicUrl';
import styles from './BusinessProfilePage.module.css';

function openStreetMapUrl(business) {
  if (business.osmType && business.osmId) {
    return `https://www.openstreetmap.org/${business.osmType}/${business.osmId}`;
  }

  if (Array.isArray(business.coordinates)) {
    const [lat, lng] = business.coordinates;
    return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;
  }

  return 'https://www.openstreetmap.org';
}

function externalUrl(value) {
  if (!value) return '';
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

function averageRating(reviews) {
  if (!reviews.length) return 'N/A';
  return (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1);
}

export default function BusinessProfilePage() {
  const { businessId } = useParams();
  const [params] = useSearchParams();
  const {
    businesses,
    reviews,
    claims,
    favourites,
    setFavourites,
    language,
    showToast,
  } = useApp();
  const openPlaces = readStorage(STORAGE_KEYS.OPEN_PLACES, []);
  const business = businesses.find(item => item.id === businessId) || openPlaces.find(item => item.id === businessId);

  if (!business) {
    return <EmptyState title={language === 'ur' ? 'کاروبار نہیں ملا' : 'Business not found'} />;
  }

  const openMapPlace = business.source === 'OpenStreetMap';
  const approvedReviews = reviews.filter(review => review.businessId === business.id && review.status === 'approved');
  const businessClaims = claims
    .filter(claim => claim.businessId === business.id)
    .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));
  const claimsWithVideo = businessClaims.filter(claim => claim.videoProof);
  const latestClaim = businessClaims[0];
  const ownerPreview = params.get('preview') === 'owner';
  const saved = favourites.includes(business.id);
  const shownRating = openMapPlace && approvedReviews.length ? averageRating(approvedReviews) : business.rating || 'N/A';
  const reviewCount = openMapPlace ? approvedReviews.length : business.reviews || 0;
  const toggle = () => {
    setFavourites(saved
      ? favourites.filter(id => id !== business.id)
      : [...favourites, business.id]);
    showToast(saved ? 'Business removed from saved list.' : 'Business saved successfully.', 'success');
  };

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <img src={business.image || publicUrl('/assets/images/service-placeholder.svg')} alt={business.name} />
        <div className={styles.overlay}>
          <div>
            <span>{business.type}</span>
            <span>{openMapPlace ? 'OpenStreetMap' : `✓ ${t(language, 'verified')}`}</span>
            <span>{business.open ? t(language, 'openNow') : t(language, 'closed')}</span>
            <h1>{language === 'ur' && business.urdu ? business.urdu : business.name}</h1>
            <p>{business.urdu || business.category}</p>
          </div>
          <div className={styles.trust}>
            <FiAward />
            <strong>{business.trust || 70}</strong>
            <small>{language === 'ur' ? 'اعتماد' : 'TRUST'}</small>
          </div>
        </div>
      </section>

      <section className={styles.actions}>
        {business.phone ? (
          <a href={`tel:${business.phone}`}><Button><FiPhone /> {t(language, 'callBusiness')}</Button></a>
        ) : (
          <Button disabled><FiPhone /> No phone</Button>
        )}
        <a href={openStreetMapUrl(business)} target="_blank" rel="noreferrer">
          <Button variant="outline"><FiNavigation /> {t(language, 'directions')}</Button>
        </a>
        <Link to={`/write-review?business=${business.id}`}>
          <Button variant="outline"><FiEdit3 /> {t(language, 'writeReview')}</Button>
        </Link>
        {!ownerPreview && (
          <Link to={`/business/${business.id}/claim`}>
            <Button variant="outline"><FiAward /> {t(language, 'claimBusiness')}</Button>
          </Link>
        )}
        {business.website && (
          <a href={externalUrl(business.website)} target="_blank" rel="noreferrer">
            <Button variant="outline"><FiGlobe /> Website</Button>
          </a>
        )}
        <Button variant="ghost" onClick={toggle}><FiHeart /> {saved ? t(language, 'saved') : t(language, 'save')}</Button>
      </section>

      <div className={styles.content}>
        <section className={styles.about}>
          <h2>{t(language, 'about')}</h2>
          <p>{business.description || `${business.name} is listed from OpenStreetMap open place data.`}</p>
          {openMapPlace && (
            <p className={styles.notice}>
              This profile is generated from OpenStreetMap data. You can still add a Jaiza review or start a claim request for this listing.
            </p>
          )}

          <div className={styles.details}>
            <span><FiMapPin /> {business.address || 'Address not listed'}</span>
            <span><FiPhone /> {business.phone || 'Phone not listed'}</span>
            <span>{t(language, 'hours')}: {business.hours || 'Not listed'}</span>
            {business.website && <span><FiExternalLink /> {business.website}</span>}
            <span>Category: {business.category}</span>
            {Array.isArray(business.coordinates) && (
              <span>GPS: {business.coordinates[0].toFixed(5)}, {business.coordinates[1].toFixed(5)}</span>
            )}
          </div>

          <h2>Claim Testimonial Proof</h2>
          {businessClaims.length ? (
            <div className={styles.claimProof}>
              <div>
                <FiAward />
                <strong>Claim status: {latestClaim.status}</strong>
                <small>Submitted by {latestClaim.owner || 'Owner'} on {(latestClaim.submittedAt || '').slice(0, 10) || 'Unknown date'}</small>
              </div>
              {claimsWithVideo.length ? claimsWithVideo.map(claim => (
                <article key={claim.id}>
                  <FiFilm />
                  <div>
                    <strong>{claim.videoProof}</strong>
                    <span>Video testimonial proof submitted for admin verification.</span>
                  </div>
                </article>
              )) : (
                <p>No video testimonial proof has been submitted for this business yet.</p>
              )}
            </div>
          ) : (
            <div className={styles.claimProof}>
              <p>No ownership claim or video testimonial proof has been submitted yet.</p>
              <Link to={`/business/${business.id}/claim`}>
                <Button variant="outline"><FiFilm /> Submit video proof</Button>
              </Link>
            </div>
          )}

          <h2>{t(language, 'customerReviews')}</h2>
          {approvedReviews.length ? approvedReviews.map(review => (
            <article className={styles.review} key={review.id}>
              <div>
                <strong>{review.reviewer}</strong>
                <span>{'★'.repeat(review.rating)}</span>
              </div>
              <p>{review.text}</p>
            </article>
          )) : (
            <EmptyState
              title={openMapPlace ? 'No Jaiza reviews yet' : 'No reviews yet'}
              message={openMapPlace ? 'Be the first to review this open-map listing on Jaiza.' : ''}
            />
          )}
        </section>

        <aside className={styles.rating}>
          <h2>{t(language, 'ratingsOverview')}</h2>
          <strong>{shownRating}</strong>
          <div className={styles.stars}>{openMapPlace && !approvedReviews.length ? 'Open data' : '★★★★★'}</div>
          <p>{reviewCount} {t(language, 'reviewsLabel')}</p>
          {!openMapPlace && [5, 4, 3, 2, 1].map((rating, index) => (
            <div className={styles.bar} key={rating}>
              <span>{rating}★</span>
              <i><b style={{ width: `${[72, 18, 6, 2, 2][index]}%` }} /></i>
              <small>{[72, 18, 6, 2, 2][index]}%</small>
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
}
