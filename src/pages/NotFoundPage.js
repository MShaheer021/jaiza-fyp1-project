import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import Button from '../components/common/Button';
import { t } from '../i18n';
import styles from './SimplePage.module.css';
export default function NotFoundPage() {
  const {
    language
  } = useApp();
  return <div className={styles.page}><h1>{t(language, 'pageNotFound')}</h1><p>{t(language, 'pageMoved')}</p><Link to="/"><Button>{t(language, 'returnHome')}</Button></Link></div>;
}
