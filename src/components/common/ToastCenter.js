import { FiAlertCircle, FiCheckCircle, FiX } from 'react-icons/fi';
import { useApp } from '../../context/AppContext';
import styles from './ToastCenter.module.css';

export default function ToastCenter() {
  const {
    toasts,
    dismissToast
  } = useApp();

  if (!toasts.length) return null;

  return (
    <div className={styles.stack} role="status" aria-live="polite">
      {toasts.map(toast => {
        const Icon = toast.type === 'error' ? FiAlertCircle : FiCheckCircle;
        return (
          <article className={`${styles.toast} ${styles[toast.type] || styles.success}`} key={toast.id}>
            <Icon />
            <span>{toast.message}</span>
            <button type="button" onClick={() => dismissToast(toast.id)} aria-label="Dismiss notification">
              <FiX />
            </button>
          </article>
        );
      })}
    </div>
  );
}
