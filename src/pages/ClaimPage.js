import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { STORAGE_KEYS } from '../constants/storageKeys';
import Button from '../components/common/Button';
import EmptyState from '../components/common/EmptyState';
import FormField from '../components/forms/FormField';
import { t } from '../i18n';
import { readStorage } from '../utils/storage';
import styles from './ClaimPage.module.css';

function businessCity(business) {
  if (business.city) return business.city;
  const parts = String(business.address || '').split(',').map(part => part.trim()).filter(Boolean);
  return parts.at(-1) || 'Lahore';
}

export default function ClaimPage() {
  const { businessId } = useParams();
  const {
    businesses,
    claims,
    setClaims,
    language,
    settings,
    session,
    showToast,
  } = useApp();
  const openPlaces = readStorage(STORAGE_KEYS.OPEN_PLACES, []);
  const business = businesses.find(item => item.id === businessId) || openPlaces.find(item => item.id === businessId);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState({});
  const [form, setForm] = useState({
    owner: session?.name || '',
    email: session?.email || '',
    phone: '',
    cnic: '',
    role: 'Owner',
    document: '',
    videoProof: '',
    notes: '',
    terms: false,
  });

  if (!business) {
    return <EmptyState title={language === 'ur' ? 'کاروبار نہیں ملا' : 'Business not found'} />;
  }

  const change = event => {
    const { name, type, checked, value } = event.target;
    setForm(current => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleDocument = event => {
    const file = event.target.files[0];
    if (file && file.size > settings.maxUploadSize * 1024 * 1024) {
      setErrors(current => ({
        ...current,
        document: `Maximum upload size is ${settings.maxUploadSize} MB.`,
      }));
      showToast(`Document upload failed. Maximum size is ${settings.maxUploadSize} MB.`, 'error');
      return;
    }

    setErrors(current => ({
      ...current,
      document: '',
    }));
    setForm(current => ({
      ...current,
      document: file?.name || '',
    }));
  };

  const handleVideoProof = event => {
    const file = event.target.files[0];
    if (file && !file.type.startsWith('video/')) {
      setErrors(current => ({
        ...current,
        videoProof: 'Upload a valid video file.',
      }));
      showToast('Video proof upload failed. Please select a valid video file.', 'error');
      return;
    }

    if (file && file.size > settings.maxUploadSize * 1024 * 1024) {
      setErrors(current => ({
        ...current,
        videoProof: `Maximum upload size is ${settings.maxUploadSize} MB.`,
      }));
      showToast(`Video proof upload failed. Maximum size is ${settings.maxUploadSize} MB.`, 'error');
      return;
    }

    setErrors(current => ({
      ...current,
      videoProof: '',
    }));
    setForm(current => ({
      ...current,
      videoProof: file?.name || '',
    }));
  };

  const submit = event => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.owner.trim()) nextErrors.owner = `${t(language, 'legalOwnerName')} ${t(language, 'isRequired')}`;
    if (!form.email.trim()) nextErrors.email = `${t(language, 'emailAddress')} ${t(language, 'isRequired')}`;
    if (!form.phone.trim()) nextErrors.phone = `${t(language, 'phoneNumber')} ${t(language, 'isRequired')}`;
    if (!/^\d{5}-\d{7}-\d$/.test(form.cnic)) nextErrors.cnic = `${t(language, 'cnicNumber')} ${t(language, 'useCnicFormat')}`;
    if (settings.requireOwnershipDocuments && !form.document) nextErrors.document = t(language, 'utilityBill');
    if (!form.terms) nextErrors.terms = t(language, 'confirmInformation');

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      showToast('Claim could not be submitted. Please fix the highlighted fields.', 'error');
      return;
    }

    const submittedAt = new Date().toISOString();
    setClaims([...claims, {
      id: `claim-${Date.now()}`,
      businessId: business.id,
      source: business.source || 'Jaiza',
      name: business.name,
      category: business.category,
      city: businessCity(business),
      area: business.area || '',
      address: business.address || '',
      phone: business.phone || form.phone,
      email: form.email,
      owner: form.owner,
      ownerRole: form.role,
      cnic: form.cnic,
      document: form.document,
      videoProof: form.videoProof,
      notes: form.notes,
      status: settings.autoApproveVerifiedOwners && session?.verified ? 'approved' : 'pending',
      expiresAt: new Date(Date.now() + settings.claimExpiryPeriod * 24 * 60 * 60 * 1000).toISOString(),
      submittedAt,
    }]);
    setDone(true);
    showToast('Business claim submitted successfully.', 'success');
  };

  if (done) {
    return (
      <div className={styles.done}>
        <h1>Claim submitted</h1>
        <p>Your ownership claim for <strong>{business.name}</strong> has been sent to the admin verification queue.</p>
        <Link to={`/business/${business.id}`}><Button>{t(language, 'returnBusiness')}</Button></Link>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <form className={styles.card} onSubmit={submit}>
        <div className={styles.title}>
          <span>Ownership claim</span>
          <h1>{t(language, 'claimTitle')}</h1>
          <p>The business name is locked for claims. Submit owner details and documents for admin verification.</p>
        </div>

        <FormField
          id="claim-business-name"
          name="name"
          label={t(language, 'businessName')}
          value={business.name}
          disabled
          readOnly
        />

        <div className={styles.lockedDetails}>
          <span>{business.category}</span>
          <span>{business.address || 'Address not listed'}</span>
          <span>{business.source === 'OpenStreetMap' ? 'OpenStreetMap listing' : 'Jaiza listing'}</span>
        </div>

        <div className={styles.row}>
          <FormField id="owner" name="owner" label={t(language, 'legalOwnerName')} value={form.owner} onChange={change} error={errors.owner} required />
          <FormField id="role" name="role" as="select" label="Your role" value={form.role} onChange={change}>
            <option>Owner</option>
            <option>Manager</option>
            <option>Authorized representative</option>
          </FormField>
        </div>

        <div className={styles.row}>
          <FormField id="email" name="email" type="email" label={t(language, 'emailAddress')} value={form.email} onChange={change} error={errors.email} required />
          <FormField id="phone" name="phone" label={t(language, 'phoneNumber')} value={form.phone} onChange={change} error={errors.phone} required />
        </div>

        <FormField id="cnic" name="cnic" label={t(language, 'cnicNumber')} placeholder="35202-1234567-1" value={form.cnic} onChange={change} error={errors.cnic} required />
        <FormField
          id="document"
          name="document"
          type="file"
          label={t(language, 'utilityBill')}
          accept={settings.allowedDocumentTypes.split(',').map(type => `.${type.trim().toLowerCase()}`).join(',')}
          onChange={handleDocument}
          error={errors.document}
          required={settings.requireOwnershipDocuments}
        />
        <div className={styles.videoProof}>
          <FormField
            id="videoProof"
            name="videoProof"
            type="file"
            label="Video testimonial proof"
            accept="video/mp4,video/webm,video/quicktime,video/*"
            onChange={handleVideoProof}
            error={errors.videoProof}
          />
          <p>Optional: upload a short video showing storefront access, owner introduction, or business documents.</p>
        </div>
        <FormField id="notes" name="notes" as="textarea" label="Admin notes" value={form.notes} onChange={change} placeholder="Add any proof details, branch information, or contact instructions for admins." />

        <label className={styles.check}>
          <input type="checkbox" name="terms" checked={form.terms} onChange={change} /> {t(language, 'confirmInformation')}
        </label>
        {errors.terms && <small className={styles.error}>{errors.terms}</small>}

        <div className={styles.buttons}>
          <Link to={`/business/${business.id}`}><Button type="button" variant="outline">{t(language, 'back')}</Button></Link>
          <Button type="submit">{t(language, 'submitVerification')}</Button>
        </div>
      </form>
    </div>
  );
}
