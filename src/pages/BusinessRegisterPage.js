import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { categories } from '../data/businesses';
import FormField from '../components/forms/FormField';
import Button from '../components/common/Button';
import { t } from '../i18n';
import styles from './RegisterBusiness.module.css';
const initial = {
  name: '',
  category: 'Food',
  price: 'RsRs',
  city: 'Lahore',
  area: '',
  address: '',
  phone: '',
  email: '',
  owner: '',
  cnic: '',
  document: '',
  terms: false
};
export default function BusinessRegisterPage() {
  const {
    claims,
    setClaims,
    language,
    settings,
    session,
    showToast
  } = useApp();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    ...initial,
    city: settings.defaultCity || initial.city
  });
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState(false);
  const change = e => setForm({
    ...form,
    [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value
  });
  const next = () => {
    const er = {};
    if (step === 1) {
      ['name', 'area', 'address', 'phone'].forEach(k => {
        if (!form[k].trim()) er[k] = `${t(language, 'businessName')} ${t(language, 'isRequired')}`;
      });
    }
    if (step === 2) {
      if (!form.owner.trim()) er.owner = `${t(language, 'legalOwnerName')} ${t(language, 'isRequired')}`;
      if (!/^\d{5}-\d{7}-\d$/.test(form.cnic)) er.cnic = `${t(language, 'cnicNumber')} ${t(language, 'useCnicFormat')}`;
      if (settings.requireOwnershipDocuments && !form.document) er.document = t(language, 'utilityBill');
    }
    setErrors(er);
    if (!Object.keys(er).length) {
      setStep(s => s + 1);
      showToast('Step saved. Continue to the next section.', 'success');
    } else {
      showToast('Please fix the highlighted business details.', 'error');
    }
  };
  const submit = e => {
    e.preventDefault();
    if (!form.terms) {
      setErrors({
        terms: t(language, 'confirmInformation')
      });
      showToast('Please confirm the information before submitting.', 'error');
      return;
    }
    const status = settings.autoApproveVerifiedOwners && session?.verified ? 'approved' : 'pending';
    setClaims([...claims, {
      ...form,
      id: `c${Date.now()}`,
      status,
      expiresAt: new Date(Date.now() + settings.claimExpiryPeriod * 24 * 60 * 60 * 1000).toISOString(),
      submittedAt: new Date().toISOString()
    }]);
    setDone(true);
    showToast(`Business registration submitted ${status === 'approved' ? 'and approved' : 'for verification'}.`, 'success');
  };
  if (!settings.businessRegistration) return <div className={styles.done}><h1>Business registration is closed</h1><p>New business registrations are temporarily disabled by the platform settings.</p></div>;
  if (done) return <div className={styles.done}><h1>{t(language, 'submittedForVerification')}</h1><p>{t(language, 'submittedVerificationBody')}</p></div>;
  return <div className={styles.page}>
      <div className={styles.steps}>
        {[t(language, 'businessInfo'), t(language, 'ownership'), t(language, 'reviewSubmit')].map((s, i) => <div className={step === i + 1 ? styles.active : ''} key={s}>
            <b>{i + 1}</b>
            <span>{s}</span>
          </div>)}
      </div>
      <form className={styles.card} onSubmit={submit}>
        <h1>{t(language, 'registerBusiness')}</h1>
        {step === 1 && <>
          <FormField id="name" name="name" label={t(language, 'businessName')} value={form.name} onChange={change} error={errors.name} required />
          <div className={styles.row}>
            <FormField id="category" name="category" as="select" label={t(language, 'category')} value={form.category} onChange={change}>
              {categories.filter(c => c !== 'All').map(c => <option key={c}>{c}</option>)}
            </FormField>
            <FormField id="price" name="price" as="select" label={t(language, 'priceRange')} value={form.price} onChange={change}>
              <option>Rs</option>
              <option>RsRs</option>
              <option>RsRsRs</option>
            </FormField>
          </div>
          <div className={styles.row}>
            <FormField id="city" name="city" as="select" label={t(language, 'city')} value={form.city} onChange={change}>
              <option>Lahore</option>
              <option>Karachi</option>
              <option>Islamabad</option>
            </FormField>
            <FormField id="area" name="area" label={t(language, 'areaLocality')} value={form.area} onChange={change} error={errors.area} required />
          </div>
          <FormField id="address" name="address" label={t(language, 'fullAddress')} value={form.address} onChange={change} error={errors.address} required />
          <div className={styles.row}>
            <FormField id="phone" name="phone" label={t(language, 'phoneNumber')} value={form.phone} onChange={change} error={errors.phone} required />
            <FormField id="email" name="email" type="email" label={t(language, 'emailAddress')} value={form.email} onChange={change} />
          </div>
        </>}
        {step === 2 && <>
          <FormField id="owner" name="owner" label={t(language, 'legalOwnerName')} value={form.owner} onChange={change} error={errors.owner} required />
          <FormField id="cnic" name="cnic" label={t(language, 'cnicNumber')} placeholder="35202-1234567-1" value={form.cnic} onChange={change} error={errors.cnic} required />
          <FormField id="document" name="document" type="file" label={t(language, 'utilityBill')} accept={settings.allowedDocumentTypes.split(',').map(type => `.${type.trim().toLowerCase()}`).join(',')} onChange={e => {
          const file = e.target.files[0];
          if (file && file.size > settings.maxUploadSize * 1024 * 1024) {
            setErrors({
              ...errors,
              document: `Maximum upload size is ${settings.maxUploadSize} MB.`
            });
            showToast(`Document upload failed. Maximum size is ${settings.maxUploadSize} MB.`, 'error');
            return;
          }
          setErrors({
            ...errors,
            document: ''
          });
          setForm({
            ...form,
            document: file?.name || ''
          });
        }} error={errors.document} required={settings.requireOwnershipDocuments} />
        </>}
        {step === 3 && <>
          <div className={styles.summary}>
            <h2>{t(language, 'reviewSubmission')}</h2>
            {Object.entries(form).filter(([k]) => !['terms'].includes(k)).map(([k, v]) => <p key={k}><strong>{k}:</strong> {String(v) || '—'}</p>)}
          </div>
          <label>
            <input type="checkbox" name="terms" checked={form.terms} onChange={change} /> {t(language, 'confirmInformation')}
          </label>
          {errors.terms && <small className={styles.error}>{errors.terms}</small>}
        </>}
        <div className={styles.buttons}>
          {step > 1 && <Button type="button" variant="outline" onClick={() => setStep(s => s - 1)}>{t(language, 'back')}</Button>}
          {step < 3 ? <Button type="button" onClick={next}>{t(language, 'continue')}</Button> : <Button type="submit">{t(language, 'submitVerification')}</Button>}
        </div>
      </form>
    </div>;
}
