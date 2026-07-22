import { Link } from 'react-router-dom';
import logo from '../../assets/icons/logo.png';
import styles from './Logo.module.css';
export default function Logo({
  admin = false
}) {
  return <Link to="/" className={styles.logo} aria-label="Jaiza home">
      <img src={logo} alt="Jaiza logo" className={styles.logoImage} />
      <span>
        <strong>Jaiza</strong>
        {admin && <small>ADMIN CONSOLE</small>}
      </span>
    </Link>;
}
