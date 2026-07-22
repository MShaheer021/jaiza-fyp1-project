import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiEye, FiEyeOff, FiLock, FiShield } from 'react-icons/fi';
import { useApp } from '../context/AppContext';
import FormField from '../components/forms/FormField';
import Button from '../components/common/Button';
import Logo from '../components/common/Logo';
import { t } from '../i18n';
import styles from './AuthPage.module.css';

const loginStorageKey = 'jaiza_login_security';
const strongPassword = value => /[A-Z]/.test(value) && /[a-z]/.test(value) && /\d/.test(value) && /[^A-Za-z0-9]/.test(value);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isExpiredLock = user => user?.lockedUntil && new Date(user.lockedUntil).getTime() <= Date.now();

function securityState() {
  try {
    return JSON.parse(localStorage.getItem(loginStorageKey)) || {};
  } catch {
    return {};
  }
}

function saveSecurityState(value) {
  localStorage.setItem(loginStorageKey, JSON.stringify(value));
}

export default function AuthPage({ mode }) {
  const signup = mode === 'signup';
  const {
    users,
    setUsers,
    setSession,
    language,
    settings,
    showToast,
  } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    city: settings.defaultCity || 'Lahore',
    password: '',
    confirm: '',
    remember: false,
    rememberDevice: false,
    terms: false,
  });
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [twoFactor, setTwoFactor] = useState(false);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [pendingUser, setPendingUser] = useState(null);

  const change = event => setForm({
    ...form,
    [event.target.name]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
  });

  const routeFor = user => {
    if (user.role === 'admin') return '/admin/dashboard';
    if (user.role === 'owner') return '/owner/dashboard';
    return user.onboardingComplete === false ? '/user/preferences' : '/user/dashboard';
  };

  const finishLogin = (user, userList = users) => {
    const updatedUser = {
      ...user,
      failedLoginAttempts: 0,
      lastLoginAt: new Date().toISOString(),
      rememberedDevice: form.rememberDevice,
      emailReminderSeen: user.verified ? true : user.emailReminderSeen,
    };
    setUsers(userList.map(item => (item.id === user.id ? updatedUser : item)));
    setSession({
      ...updatedUser,
      password: undefined,
      expiresAt: new Date(Date.now() + settings.sessionDuration * 60 * 60 * 1000).toISOString(),
      remember: form.remember,
    });
    if (form.remember || form.rememberDevice) {
      saveSecurityState({
        ...securityState(),
        rememberedEmail: user.email,
        rememberedDevice: form.rememberDevice,
        lastLoginAt: updatedUser.lastLoginAt,
      });
    }
    showToast('Signed in successfully.', 'success');
    navigate(routeFor(user));
  };

  const validate = () => {
    const nextErrors = {};
    if (signup && !form.name.trim()) nextErrors.name = `${t(language, 'fullName')} is required.`;
    if (!form.email.trim()) nextErrors.email = `${t(language, 'emailAddress')} is required.`;
    else if (!emailPattern.test(form.email)) nextErrors.email = `${t(language, 'emailAddress')} is invalid.`;
    if (!form.password) nextErrors.password = `${t(language, 'password')} is required.`;
    else if (form.password.length < settings.minPasswordLength) nextErrors.password = `${t(language, 'password')} must be at least ${settings.minPasswordLength} characters.`;
    if (signup && settings.requireStrongPasswords && form.password && !strongPassword(form.password)) nextErrors.password = 'Use uppercase, lowercase, number, and symbol characters.';
    if (signup && form.confirm !== form.password) nextErrors.confirm = `${t(language, 'confirmPassword')} does not match.`;
    if (signup && !form.terms) nextErrors.terms = t(language, 'agreeTerms');
    return nextErrors;
  };

  const submit = event => {
    event.preventDefault();
    setMessage('');
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    window.setTimeout(() => {
      if (signup) {
        if (users.some(user => user.email === form.email)) {
          setErrors({ email: 'An account with this email already exists.' });
          showToast('Signup failed. Email already exists.', 'error');
          setLoading(false);
          return;
        }
        const user = {
          id: Date.now().toString(),
          name: form.name,
          email: form.email,
          password: form.password,
          role: 'user',
          phone: form.phone,
          city: form.city,
          status: 'active',
          verified: !settings.emailVerificationSimulation,
          trustScore: settings.defaultTrustScore,
          onboardingComplete: false,
          createdAt: new Date().toISOString(),
          lastLoginAt: new Date().toISOString(),
        };
        const nextUsers = [...users, user];
        setUsers(nextUsers);
        setLoading(false);
        showToast('Account created successfully.', 'success');
        finishLogin(user, nextUsers);
        return;
      }

      const foundUser = users.find(item => item.email === form.email);
      const user = isExpiredLock(foundUser)
        ? { ...foundUser, status: 'active', failedLoginAttempts: 0, lockedUntil: '' }
        : foundUser;
      const activeUsers = foundUser && user !== foundUser
        ? users.map(item => (item.id === user.id ? user : item))
        : users;
      if (foundUser && user !== foundUser) setUsers(activeUsers);

      if (!user || user.password !== form.password) {
        const nextUsers = activeUsers.map(item => {
          if (item.email !== form.email) return item;
          const failedLoginAttempts = (item.failedLoginAttempts || 0) + 1;
          return {
            ...item,
            failedLoginAttempts,
            lockedUntil: settings.temporarySuspension && failedLoginAttempts >= settings.maxFailedLoginAttempts
              ? new Date(Date.now() + 15 * 60 * 1000).toISOString()
              : item.lockedUntil,
          };
        });
        setUsers(nextUsers);
        setMessage(t(language, 'invalidCredentials'));
        showToast('Invalid credentials. Please try again.', 'error');
        setLoading(false);
        return;
      }

      if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
        setMessage(`Too many login attempts. Try again after ${new Date(user.lockedUntil).toLocaleTimeString()}.`);
        showToast('Login failed. Account is temporarily locked.', 'error');
        setLoading(false);
        return;
      }

      if (user.status === 'suspended' || user.status === 'deactivated') {
        setMessage('This account is temporarily locked or inactive. Try later or contact support.');
        showToast('Login failed. Account is locked or inactive.', 'error');
        setLoading(false);
        return;
      }

      if (form.rememberDevice && !securityState().rememberedDevice) {
        setPendingUser(user);
        setTwoFactor(true);
        setMessage('Simulated two-factor code: 123456');
        showToast('Two-factor verification required.', 'success');
        setLoading(false);
        return;
      }

      setLoading(false);
      finishLogin(user);
    }, 650);
  };

  const verifyTwoFactor = event => {
    event.preventDefault();
    if (twoFactorCode !== '123456') {
      setErrors({ twoFactor: 'Invalid two-factor code.' });
      showToast('Two-factor verification failed.', 'error');
      return;
    }
    finishLogin(pendingUser);
  };

  const resetDemoLogin = () => {
    saveSecurityState({});
    setTwoFactor(false);
    setTwoFactorCode('');
    setPendingUser(null);
    setUsers(users.map(user => ({
      ...user,
      failedLoginAttempts: 0,
      lockedUntil: '',
      status: user.status === 'suspended' ? 'active' : user.status,
    })));
    setMessage('Demo login locks and remembered-device data cleared.');
    showToast('Demo login security reset.', 'success');
  };

  const socialDemo = provider => {
    setMessage(`${provider} login is simulated for this frontend demo. Use demo email/password credentials.`);
    showToast(`${provider} login is simulated in this demo.`, 'success');
  };

  const forgotPassword = () => {
    setForgot(true);
    setMessage(form.email && emailPattern.test(form.email)
      ? `Password reset demo link sent to ${form.email}.`
      : 'Enter your account email first, then click forgot password.');
    showToast(form.email && emailPattern.test(form.email) ? 'Password reset demo link sent.' : 'Enter a valid email first.', form.email && emailPattern.test(form.email) ? 'success' : 'error');
  };

  return (
    <div className={styles.page}>
      <aside>
        <Logo />
        <div>
          <h2>{signup ? t(language, 'joinFree') : t(language, 'howItWorks')}</h2>
          <p>{signup ? t(language, 'freeForever') : t(language, 'signInContinue')}</p>
          <h3>Role-aware access</h3>
          <p>Users, owners, and admins use the same secure form. The stored account role decides the dashboard.</p>
          <h3>Demo credentials</h3>
          <p>user@jaiza.pk, owner@jaiza.pk, admin@jaiza.pk</p>
        </div>
        <small>{language === 'ur' ? '© 2026 جائزہ · سب حقوق محفوظ ہیں' : '© 2026 Jaiza · All rights reserved'}</small>
      </aside>

      <main>
        <form onSubmit={twoFactor ? verifyTwoFactor : submit} noValidate>
          <h1>{signup ? t(language, 'createAccount') : t(language, 'welcomeBack')}</h1>
          <p>{signup ? t(language, 'freeForever') : 'Sign in with email and password. Role is detected automatically.'}</p>

          {!signup && (
            <div className={styles.securityBanner}>
              <FiShield />
              <span>Email verification reminders, login limits, remember-device, and demo 2FA are simulated with Local Storage.</span>
            </div>
          )}

          <div className={styles.social}>
            <Button type="button" variant="outline" onClick={() => socialDemo('Google')}>Continue with Google Demo</Button>
            <Button type="button" variant="outline" onClick={() => socialDemo('Facebook')}>Continue with Facebook Demo</Button>
          </div>

          {signup && (
            <FormField id="name" name="name" label={t(language, 'fullName')} value={form.name} onChange={change} error={errors.name} required />
          )}
          <FormField id="email" name="email" type="email" label={t(language, 'emailAddress')} value={form.email} onChange={change} error={errors.email} required />
          {signup && (
            <div className={styles.row}>
              <FormField id="phone" name="phone" label={t(language, 'phoneNumber')} value={form.phone} onChange={change} />
              <FormField id="city" name="city" as="select" label={t(language, 'city')} value={form.city} onChange={change}>
                <option>Lahore</option>
                <option>Karachi</option>
                <option>Islamabad</option>
              </FormField>
            </div>
          )}

          <div className={styles.passwordField}>
            <FormField id="password" name="password" type={showPassword ? 'text' : 'password'} label={t(language, 'password')} value={form.password} onChange={change} error={errors.password} required />
            <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? <FiEyeOff /> : <FiEye />}
            </button>
          </div>

          {signup && (
            <FormField id="confirm" name="confirm" type={showPassword ? 'text' : 'password'} label={t(language, 'confirmPassword')} value={form.confirm} onChange={change} error={errors.confirm} required />
          )}

          {!signup && !twoFactor && (
            <div className={styles.loginOptions}>
              <label><input type="checkbox" name="remember" checked={form.remember} onChange={change} /> Remember me</label>
              <label><input type="checkbox" name="rememberDevice" checked={form.rememberDevice} onChange={change} /> Remember this device</label>
              <button type="button" onClick={forgotPassword}>Forgot password?</button>
            </div>
          )}

          {twoFactor && (
            <FormField id="twoFactorCode" name="twoFactorCode" label="Two-factor verification code" value={twoFactorCode} onChange={event => setTwoFactorCode(event.target.value)} error={errors.twoFactor} required />
          )}

          {signup && <label className={styles.check}><input type="checkbox" name="terms" checked={form.terms} onChange={change} /> {t(language, 'agreeTerms')}</label>}
          {forgot && <small className={styles.muted}>Forgot-password flow is simulated for this static frontend.</small>}
          {errors.terms && <small className={styles.error}>{errors.terms}</small>}
          {message && <div className={styles.error}>{message}</div>}

          <Button className={styles.submit} type="submit" disabled={loading}>
            {loading ? 'Signing in...' : twoFactor ? 'Verify and continue' : signup ? t(language, 'createAccountButton') : t(language, 'signInArrow')}
          </Button>

          {!signup && (
            <div className={styles.securityActions}>
              <button className={styles.logoutDevices} type="button" onClick={() => setMessage('Other-device sessions cleared in demo mode.')}><FiLock /> Logout from other devices</button>
              <button className={styles.logoutDevices} type="button" onClick={resetDemoLogin}>Reset demo login</button>
            </div>
          )}
          <p className={styles.switch}>{signup ? t(language, 'alreadyHaveAccount') : t(language, 'dontHaveAccount')} <Link to={signup ? '/sign-in' : '/sign-up'}>{signup ? t(language, 'signIn') : t(language, 'createOneFree')}</Link></p>
        </form>
      </main>
    </div>
  );
}
