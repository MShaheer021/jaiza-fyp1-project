import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { FiMenu, FiX, FiGlobe, FiMoon, FiSun, FiBell, FiTrash2 } from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';
import Logo from '../common/Logo';
import Button from '../common/Button';
import { useApp } from '../../context/AppContext';
import { t } from '../../i18n';
import { readStorage, writeStorage } from '../../utils/storage';
import styles from './Header.module.css';
const links = [['/', 'navDiscover'], ['/business/register', 'navForBusiness'], ['/help', 'navHelp']];
const userNotificationsKey = 'jaiza_user_notifications';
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
export default function Header() {
  const [open, setOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationButtonRef = useRef(null);
  const notificationPanelRef = useRef(null);
  const [notifications, setNotifications] = useState(() => {
    const stored = readStorage(userNotificationsKey, defaultNotifications);
    return Array.isArray(stored) ? stored : defaultNotifications;
  });
  const location = useLocation();
  const {
    session,
    setSession,
    language,
    setLanguage,
    theme,
    setTheme,
    showToast
  } = useApp();
  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    showToast(`${nextTheme === 'dark' ? 'Dark' : 'Light'} mode enabled.`, 'success');
  };
  const ownerPreview = new URLSearchParams(location.search).get('preview') === 'owner';
  const hideBusinessLink = location.pathname === '/owner/dashboard' || ownerPreview;
  const visibleLinks = hideBusinessLink ? links.filter(([to]) => to !== '/business/register') : links;
  const unreadNotifications = notifications.filter(item => !item.read).length;
  const persistNotifications = next => {
    setNotifications(next);
    writeStorage(userNotificationsKey, next);
  };
  const markAllRead = () => {
    persistNotifications(notifications.map(item => ({ ...item, read: true })));
    showToast('Notifications marked as read.', 'success');
  };
  const deleteNotification = id => {
    persistNotifications(notifications.filter(item => item.id !== id));
    showToast('Notification deleted.', 'success');
  };
  useEffect(() => {
    if (!notificationsOpen) return undefined;
    const closeOnOutsideClick = event => {
      if (event.target.closest('[data-notification-trigger="true"]')) return;
      if (notificationButtonRef.current?.contains(event.target)) return;
      if (notificationPanelRef.current?.contains(event.target)) return;
      setNotificationsOpen(false);
    };
    const closeOnEscape = event => {
      if (event.key === 'Escape') setNotificationsOpen(false);
    };
    document.addEventListener('mousedown', closeOnOutsideClick);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [notificationsOpen]);
  return <header className={styles.header}>
      <div className={styles.inner}>
        <Logo />
        <nav className={styles.desktop}>
          {visibleLinks.map(([to, labelKey]) => <NavLink key={to} to={to} className={({
          isActive
        }) => isActive ? styles.active : ''}>
              {t(language, labelKey)}
            </NavLink>)}
          <div className={styles.languageToggle}>
            <FiGlobe />
            <button type="button" className={language === 'en' ? styles.activeLang : ''} onClick={() => setLanguage('en')}>EN</button>
            <span className={styles.separator}>·</span>
            <button type="button" className={language === 'ur' ? styles.activeLang : ''} onClick={() => setLanguage('ur')}>اردو</button>
          </div>
          <button type="button" className={styles.themeButton} onClick={toggleTheme} aria-label={t(language, theme === 'dark' ? 'lightMode' : 'darkMode')}>
            {theme === 'dark' ? <FiSun /> : <FiMoon />}
          </button>
          {session?.role === 'user' && (
            <button ref={notificationButtonRef} data-notification-trigger="true" type="button" className={styles.iconButton} aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(value => !value)}>
              <FiBell />
              {unreadNotifications > 0 && <span>{unreadNotifications}</span>}
            </button>
          )}
          {session ? <>
              <Link to={session.role === 'admin' ? '/admin/reviews' : session.role === 'owner' ? '/owner/dashboard' : '/user/dashboard'}>{session.name}</Link>
              <button className={styles.signout} onClick={() => { setSession(null); showToast('Signed out successfully.', 'success'); }}>{t(language, 'signOut')}</button>
            </> : <>
              <Link to="/sign-in" className={styles.signin}>{t(language, 'signIn')}</Link>
              <Link to="/sign-up"><Button>{t(language, 'joinFree')}</Button></Link>
            </>}
        </nav>
        {session?.role === 'user' && notificationsOpen && (
          <div ref={notificationPanelRef} className={styles.notificationCenter}>
            <div className={styles.notificationHead}>
              <div>
                <strong>Notifications</strong>
                <span>{unreadNotifications} unread</span>
              </div>
              <button type="button" onClick={markAllRead}>Mark all read</button>
            </div>
            <div className={styles.notificationList}>
              {notifications.length ? notifications.map(item => (
                <article key={item.id} className={item.read ? styles.readNotification : ''}>
                  <div>
                    <strong>{item.type}</strong>
                    <p>{item.text}</p>
                  </div>
                  <button type="button" onClick={() => deleteNotification(item.id)} aria-label={`Delete ${item.type}`}>
                    <FiTrash2 />
                  </button>
                </article>
              )) : <p className={styles.emptyNotifications}>No notifications</p>}
            </div>
          </div>
        )}
        <div className={styles.mobileActions}>
          <button type="button" className={styles.themeButton} onClick={toggleTheme} aria-label={t(language, theme === 'dark' ? 'lightMode' : 'darkMode')}>
            {theme === 'dark' ? <FiSun /> : <FiMoon />}
          </button>
          {session?.role === 'user' && (
            <button data-notification-trigger="true" type="button" className={styles.iconButton} aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(value => !value)}>
              <FiBell />
              {unreadNotifications > 0 && <span>{unreadNotifications}</span>}
            </button>
          )}
          <button className={styles.menuBtn} onClick={() => setOpen(v => !v)} aria-expanded={open} aria-label="Toggle navigation">
            {open ? <FiX /> : <FiMenu />}
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && <motion.nav className={styles.mobile} initial={{
        height: 0,
        opacity: 0
      }} animate={{
        height: 'auto',
        opacity: 1
      }} exit={{
        height: 0,
        opacity: 0
      }}>
            {visibleLinks.map(([to, labelKey]) => <NavLink key={to} to={to} onClick={() => setOpen(false)}>{t(language, labelKey)}</NavLink>)}
            {session ? <>
              <Link to={session.role === 'admin' ? '/admin/reviews' : session.role === 'owner' ? '/owner/dashboard' : '/user/dashboard'} onClick={() => setOpen(false)}>{session.name}</Link>
              <button type="button" onClick={() => { setOpen(false); setSession(null); showToast('Signed out successfully.', 'success'); }}>{t(language, 'signOut')}</button>
            </> : <>
              <Link to="/sign-in" onClick={() => setOpen(false)}>{t(language, 'signIn')}</Link>
              <Link to="/sign-up" onClick={() => setOpen(false)}>{t(language, 'joinFree')}</Link>
            </>}
          </motion.nav>}
      </AnimatePresence>
    </header>;
}
