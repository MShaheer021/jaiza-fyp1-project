import { useApp } from '../context/AppContext';
import { t } from '../i18n';
import styles from './SimplePage.module.css';
export default function HelpPage() {
  const {
    language
  } = useApp();
  return <div className={styles.page}><h1>{t(language, 'howCanWeHelp')}</h1><p>{t(language, 'helpDescription')}</p></div>;
}
