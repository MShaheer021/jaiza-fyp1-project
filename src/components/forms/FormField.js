import styles from './FormField.module.css';
export default function FormField({
  label,
  error,
  as = 'input',
  id,
  ...props
}) {
  const Comp = as;
  return <div className={styles.field}><label htmlFor={id}>{label}{props.required && <span> *</span>}</label><Comp id={id} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...props} />{error && <small id={`${id}-error`} role="alert">{error}</small>}</div>;
}
