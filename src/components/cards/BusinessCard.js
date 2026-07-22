import { Link } from 'react-router-dom';
import { FiMapPin, FiShield } from 'react-icons/fi';
import { useApp } from '../../context/AppContext';
import { t } from '../../i18n';
import styles from './BusinessCard.module.css';
export default function BusinessCard({
  business,
  index
}) {
  const {
    language
  } = useApp();
  return <article className={styles.card}><div className={styles.image}><img src={business.image} alt={`${business.name} placeholder`} /><span className={styles.verified}><FiShield /> {t(language, 'verified')}</span><span className={business.open ? styles.open : styles.closed}>{business.open ? t(language, 'openNow') : t(language, 'closed')}</span><b>{index + 1}</b></div><div className={styles.body}><Link to={`/business/${business.id}`}><h3>{language === 'ur' ? business.urdu : business.name}</h3></Link><span className={styles.urdu}>{business.urdu}</span><div><span className={styles.type}>{business.type}</span> <span className={styles.muted}><FiMapPin /> {business.distance} km</span></div><p className={styles.rating}>★★★★★ <strong>{business.rating}</strong> <span>({business.reviews})</span></p><p className={styles.muted}>{business.address}</p></div></article>;
}
