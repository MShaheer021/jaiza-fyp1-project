import { useMemo, useState } from 'react';
import { FiBell, FiBriefcase, FiCpu, FiGlobe, FiLock, FiRefreshCw, FiSave, FiSliders } from 'react-icons/fi';
import Button from '../components/common/Button';
import { useApp } from '../context/AppContext';
import { defaultSettings } from '../config/defaultSettings';
import { tx } from '../i18n';
import styles from './AdminPage.module.css';
const sections = [{
  title: 'General Settings',
  icon: FiGlobe,
  fields: [['contactEmail', 'Contact email', 'email'], ['supportPhone', 'Support phone number', 'text'], ['defaultCity', 'Default city', 'select', ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad']], ['defaultMapRadius', 'Default map radius', 'number', {
    suffix: 'km',
    min: 1,
    max: 25
  }], ['maintenanceMode', 'Maintenance mode', 'toggle'], ['footerText', 'Footer text', 'textarea'], ['facebookUrl', 'Facebook link', 'url'], ['instagramUrl', 'Instagram link', 'url'], ['linkedinUrl', 'LinkedIn link', 'url']]
}, {
  title: 'Review Settings',
  icon: FiSliders,
  fields: [['minimumReviewLength', 'Minimum review length', 'number', {
    suffix: 'chars',
    min: 5
  }], ['maximumReviewLength', 'Maximum review length', 'number', {
    suffix: 'chars',
    min: 50
  }], ['allowReviewPhotos', 'Allow review photo uploads', 'toggle'], ['allowAnonymousBrowsing', 'Allow anonymous browsing', 'toggle'], ['enableHelpfulVotes', 'Enable helpful votes', 'toggle'], ['enableReviewReporting', 'Enable review reporting', 'toggle'], ['autoPublishSafeReviews', 'Auto-publish safe reviews', 'toggle'], ['suspiciousReviewsToModeration', 'Send suspicious reviews to moderation', 'toggle']]
}, {
  title: 'AI Moderation Settings',
  icon: FiCpu,
  fields: [['fakeReviewRiskThreshold', 'Fake-review risk threshold', 'number', {
    suffix: '%',
    min: 0,
    max: 100
  }], ['duplicateReviewThreshold', 'Duplicate-review threshold', 'number', {
    suffix: '%',
    min: 0,
    max: 100
  }], ['suspiciousKeywordSensitivity', 'Suspicious keyword sensitivity', 'select', ['low', 'medium', 'high']], ['repeatedContentDetection', 'Repeated-content detection', 'toggle'], ['maxReviewsPerUserPerDay', 'Maximum reviews per user per day', 'number', {
    min: 1
  }], ['autoQuarantineHighRisk', 'Automatically quarantine high-risk reviews', 'toggle'], ['adminApprovalForFlagged', 'Require admin approval for flagged reviews', 'toggle']]
}, {
  title: 'Business Settings',
  icon: FiBriefcase,
  fields: [['businessRegistration', 'Enable business registration', 'toggle'], ['requireOwnershipDocuments', 'Require ownership documents', 'toggle'], ['allowedDocumentTypes', 'Allowed document types', 'text'], ['maxUploadSize', 'Maximum upload size', 'number', {
    suffix: 'MB',
    min: 1
  }], ['claimExpiryPeriod', 'Claim expiry period', 'number', {
    suffix: 'days',
    min: 1
  }], ['autoApproveVerifiedOwners', 'Auto-approve verified owners', 'toggle'], ['ownerReviewReplies', 'Allow owners to reply to reviews', 'toggle'], ['ownerBusinessHours', 'Allow owners to update business hours', 'toggle']]
}, {
  title: 'User and Security Settings',
  icon: FiLock,
  fields: [['minPasswordLength', 'Minimum password length', 'number', {
    min: 6
  }], ['requireStrongPasswords', 'Require strong passwords', 'toggle'], ['sessionDuration', 'Session duration', 'number', {
    suffix: 'hours',
    min: 1
  }], ['temporarySuspension', 'Enable temporary account suspension', 'toggle'], ['maxFailedLoginAttempts', 'Maximum failed login attempts', 'number', {
    min: 1
  }], ['emailVerificationSimulation', 'Enable email verification simulation', 'toggle'], ['defaultTrustScore', 'Default trust score for new users', 'number', {
    min: 0,
    max: 100
  }]]
}, {
  title: 'Notification Settings',
  icon: FiBell,
  fields: [['newReviewAlert', 'New review alert', 'toggle'], ['flaggedReviewAlert', 'Flagged review alert', 'toggle'], ['newBusinessClaimAlert', 'New business claim alert', 'toggle'], ['claimApprovalNotification', 'Claim approval notification', 'toggle'], ['claimRejectionNotification', 'Claim rejection notification', 'toggle'], ['suspiciousUserAlert', 'Suspicious-user alert', 'toggle']]
}];
export default function AdminSettings() {
  const {
    settings,
    setSettings,
    showToast,
    language
  } = useApp();
  const L = text => tx(language, text);
  const [savedAt, setSavedAt] = useState(null);
  const activeToggles = useMemo(() => Object.entries(settings).filter(([, value]) => value === true).length, [settings]);
  const update = (key, value) => {
    const next = {
      ...settings,
      [key]: value
    };
    setSettings(next);
    setSavedAt(new Date());
  };
  const reset = () => {
    setSettings(defaultSettings);
    setSavedAt(new Date());
    showToast('Settings reset to defaults.', 'success');
  };
  return <section className={styles.settingsPage}>
      <div className={styles.settingsHero}>
        <div>
          <p>{L('Platform-wide configuration stored in Local Storage for this frontend version.')}</p>
          <h2>{L('Settings')}</h2>
        </div>
        <div className={styles.settingsHeroStats}>
          <article><strong>{sections.length}</strong><span>{L('Sections')}</span></article>
          <article><strong>{activeToggles}</strong><span>{L('Enabled toggles')}</span></article>
          <article><strong>{savedAt ? savedAt.toLocaleTimeString() : 'Auto'}</strong><span>{L('Last saved')}</span></article>
        </div>
        <Button variant="outline" onClick={reset}><FiRefreshCw /> {L('Reset Defaults')}</Button>
      </div>

      <div className={styles.settingsGrid}>
        {sections.map(section => {
        const Icon = section.icon;
        return <section className={styles.settingsSection} key={section.title}>
              <header><Icon /><h3>{L(section.title)}</h3></header>
              <div className={styles.settingsFields}>
                {section.fields.map(([key, label, type, options]) => <SettingField key={key} label={L(label)} type={type} value={settings[key]} options={options} onChange={value => update(key, value)} />)}
              </div>
            </section>;
      })}
      </div>

      <div className={styles.settingsSaveBar}>
        <span><FiSave /> Changes save automatically to Local Storage.</span>
        <strong>{savedAt ? `Saved ${savedAt.toLocaleString()}` : 'No changes in this session'}</strong>
      </div>
    </section>;
}
function SettingField({
  label,
  type,
  value,
  options,
  onChange
}) {
  if (type === 'toggle') {
    return <label className={styles.settingToggle}>
        <span>{label}</span>
        <input type="checkbox" checked={!!value} onChange={event => onChange(event.target.checked)} />
        <i />
      </label>;
  }
  if (type === 'select') {
    return <label className={styles.settingField}>
        <span>{label}</span>
        <select value={value} onChange={event => onChange(event.target.value)}>
          {options.map(option => <option value={option} key={option}>{option}</option>)}
        </select>
      </label>;
  }
  if (type === 'textarea') {
    return <label className={styles.settingField}>
        <span>{label}</span>
        <textarea value={value} onChange={event => onChange(event.target.value)} />
      </label>;
  }
  const config = typeof options === 'object' && !Array.isArray(options) ? options : {};
  return <label className={styles.settingField}>
      <span>{label}</span>
      <div className={type === 'color' ? styles.colorField : ''}>
        <input type={type} value={value} min={config.min} max={config.max} onChange={event => onChange(type === 'number' ? Number(event.target.value) : event.target.value)} />
        {config.suffix && <small>{config.suffix}</small>}
      </div>
    </label>;
}
