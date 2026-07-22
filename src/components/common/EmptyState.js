import styles from './EmptyState.module.css';
export default function EmptyState({
  title = 'Nothing here yet',
  message = 'New information will appear here.'
}) {
  return <div className={styles.empty}><div>◎</div><h3>{title}</h3><p>{message}</p></div>;
}
