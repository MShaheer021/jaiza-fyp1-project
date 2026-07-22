import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import AppRoutes from './routes/AppRoutes';
import { AppProvider } from './context/AppContext';
import ScrollToTop from './components/common/ScrollToTop';
import ToastCenter from './components/common/ToastCenter';
import BackButton from './components/common/BackButton';
import styles from './App.module.css';
import logoFavicon from './assets/icons/logo.png';
export default function App() {
  useEffect(() => {
    const head = document.querySelector('head');
    let link = document.querySelector("link[rel*='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      head.appendChild(link);
    }
    link.type = 'image/png';
    link.href = logoFavicon;
  }, []);
  return <BrowserRouter>
      <AppProvider>
        <div className={styles.app}>
          <ScrollToTop />
          <BackButton />
          <AppRoutes />
          <ToastCenter />
        </div>
      </AppProvider>
    </BrowserRouter>;
}
