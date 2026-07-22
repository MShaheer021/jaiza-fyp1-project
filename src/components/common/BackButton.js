import { useLocation, useNavigate } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import styles from './BackButton.module.css';

export default function BackButton() {
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname;
  const showBackButton = [
    /^\/business\/[^/]+$/,
    /^\/business\/[^/]+\/claim$/,
    /^\/write-review$/,
    /^\/business\/register$/,
    /^\/user\/preferences$/,
    /^\/help$/,
  ].some(pattern => pattern.test(path));

  if (!showBackButton) return null;

  const goBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
      return;
    }
    navigate('/');
  };

  return (
    <button type="button" className={styles.backButton} onClick={goBack}>
      <span><FiArrowLeft /></span>
      <strong>Back</strong>
    </button>
  );
}
