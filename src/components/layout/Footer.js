import Logo from '../common/Logo';
import { t } from '../../i18n';
import { useApp } from '../../context/AppContext';
import styles from './Footer.module.css';
export default function Footer() {
  const {
    language,
    settings
  } = useApp();
  return <footer className={styles.footer}><div><Logo /><p>{language === 'ur' ? 'مقامی دریافت کا معتبر ذریعہ، کمیونٹی ریویوز کی طاقت سے۔' : settings.footerText}</p></div><div><strong>{t(language, 'overview')}</strong><span>{t(language, 'discoverBusinesses')}</span><span>{language === 'ur' ? 'زمرہ جات' : 'Categories'}</span><span>{language === 'ur' ? 'تصدیق شدہ ریویوز' : 'Verified reviews'}</span></div><div><strong>{language === 'ur' ? 'کمپنی' : 'Company'}</strong><span>{settings.contactEmail}</span><span>{settings.supportPhone}</span><span>{t(language, 'navHelp')}</span></div><small>{language === 'ur' ? '© 2026 جائزہ۔ فائنل ایئر پروجیکٹ فرنٹ اینڈ پروٹوٹائپ۔' : '© 2026 Jaiza. Final Year Project frontend prototype.'}</small></footer>;
}
