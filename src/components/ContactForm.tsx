import React, { useState, useEffect } from 'react';

interface FormDataState {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  message: string;
  _gotcha: string; // Honeypot field for bot protection
}

interface ContactFormProps {
  formName?: string;
  onSuccess?: () => void;
}

export default function ContactForm({ formName = 'Kontaktformular', onSuccess }: ContactFormProps) {
  const [formData, setFormData] = useState<FormDataState>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    message: '',
    _gotcha: ''
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormDataState, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Fallback URL param extraction if session storage was not initialized yet
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const trackParams = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'];
      trackParams.forEach((param) => {
        const val = urlParams.get(param);
        if (val && !sessionStorage.getItem(`contact_${param}`)) {
          sessionStorage.setItem(`contact_${param}`, val);
        }
      });
      if (!sessionStorage.getItem('contact_landing_page')) {
        sessionStorage.setItem('contact_landing_page', window.location.href);
      }
      if (!sessionStorage.getItem('contact_referrer') && document.referrer) {
        sessionStorage.setItem('contact_referrer', document.referrer);
      }
    } catch (err) {
      console.warn('Tracking extraction error:', err);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));

    // Clear error for this field
    if (errors[name as keyof FormDataState]) {
      setErrors((prev) => ({
        ...prev,
        [name]: undefined
      }));
    }
  };

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof FormDataState, string>> = {};

    if (!formData.first_name.trim()) {
      newErrors.first_name = 'Bitte Vornamen eingeben.';
    }
    if (!formData.last_name.trim()) {
      newErrors.last_name = 'Bitte Nachnamen eingeben.';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Bitte E-Mail-Adresse eingeben.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = 'Bitte gib eine gültige E-Mail-Adresse ein.';
    }
    if (!formData.phone.trim()) {
      newErrors.phone = 'Bitte Telefonnummer eingeben.';
    }
    if (!formData.message.trim()) {
      newErrors.message = 'Bitte gib eine kurze Nachricht ein.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getTrackingData = () => {
    if (typeof window === 'undefined') {
      return {
        utm_source: '',
        utm_medium: '',
        utm_campaign: '',
        utm_term: '',
        utm_content: '',
        gclid: '',
        fbclid: '',
        referrer: '',
        page_path: '',
        page_url: '',
        current_url: '',
        page_title: '',
        landing_page: '',
        form_name: formName,
        submitted_at: '',
        timestamp: ''
      };
    }

    let utm_source = '';
    let utm_medium = '';
    let utm_campaign = '';
    let utm_term = '';
    let utm_content = '';
    let gclid = '';
    let fbclid = '';
    let landing_page = '';
    let referrer = '';

    try {
      const urlParams = new URLSearchParams(window.location.search);
      utm_source = sessionStorage.getItem('contact_utm_source') || urlParams.get('utm_source') || '';
      utm_medium = sessionStorage.getItem('contact_utm_medium') || urlParams.get('utm_medium') || '';
      utm_campaign = sessionStorage.getItem('contact_utm_campaign') || urlParams.get('utm_campaign') || '';
      utm_term = sessionStorage.getItem('contact_utm_term') || urlParams.get('utm_term') || '';
      utm_content = sessionStorage.getItem('contact_utm_content') || urlParams.get('utm_content') || '';
      gclid = sessionStorage.getItem('contact_gclid') || urlParams.get('gclid') || '';
      fbclid = sessionStorage.getItem('contact_fbclid') || urlParams.get('fbclid') || '';
      landing_page = sessionStorage.getItem('contact_landing_page') || window.location.href;
      referrer = sessionStorage.getItem('contact_referrer') || document.referrer || '';
    } catch (e) {
      console.warn('Could not read tracking data:', e);
    }

    const nowIso = new Date().toISOString();

    return {
      utm_source,
      utm_medium,
      utm_campaign,
      utm_term,
      utm_content,
      gclid,
      fbclid,
      referrer: referrer || document.referrer || '',
      page_path: window.location.pathname,
      page_url: window.location.href,
      current_url: window.location.href,
      page_title: document.title || '',
      landing_page: landing_page || window.location.href,
      form_name: formName,
      submitted_at: nowIso,
      timestamp: nowIso
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // If honeypot is filled, silent reject (bot detected)
    if (formData._gotcha) {
      setIsSuccess(true);
      return;
    }

    if (!validate()) {
      return;
    }
    setIsSubmitting(true);
    setSubmitError('');

    const trackingData = getTrackingData();
    const payload = {
      first_name: formData.first_name.trim(),
      last_name: formData.last_name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      message: formData.message.trim(),
      _gotcha: formData._gotcha,
      ...trackingData
    };

    try {
      const response = await fetch('https://formspree.io/f/xykrklkz', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Server-Fehler beim Senden.');
      }

      setIsSuccess(true);
      setFormData({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        message: '',
        _gotcha: ''
      });
      if (onSuccess) {
        onSuccess();
      }
    } catch (err: any) {
      console.error('Form submission failed:', err);
      setSubmitError(
        'Etwas ist schiefgelaufen. Bitte versuche es erneut oder kontaktiere uns direkt per E-Mail unter info@kathiago.ch.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="text-center py-10 px-4 transition-all duration-500 font-sans" aria-live="polite">
        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path>
          </svg>
        </div>
        <h3 className="text-2xl font-bold text-navy mb-3">Danke für die Nachricht.</h3>
        <p className="text-slate-600 max-w-sm mx-auto text-sm leading-relaxed mb-6">
          Die Angaben sind bei uns. Wir melden uns so schnell wie möglich.
        </p>
        <button
          type="button"
          onClick={() => setIsSuccess(false)}
          className="text-xs font-semibold text-primary hover:underline"
        >
          Weitere Nachricht senden
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 font-sans" noValidate>
      {/* Honeypot field for bot protection */}
      <input
        type="text"
        name="_gotcha"
        value={formData._gotcha}
        onChange={handleChange}
        style={{ display: 'none' }}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
        <div>
          <label htmlFor="first_name" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">
            Vorname *
          </label>
          <input
            type="text"
            id="first_name"
            name="first_name"
            autoComplete="given-name"
            aria-invalid={Boolean(errors.first_name)}
            aria-describedby={errors.first_name ? 'error-first_name' : undefined}
            required
            value={formData.first_name}
            onChange={handleChange}
            placeholder="Vorname"
            className={`w-full px-4 py-3 border rounded-xl focus:ring-2 outline-none transition-all text-base text-navy bg-white ${
              errors.first_name
                ? 'border-rose-400 focus:ring-rose-200 focus:border-rose-500'
                : 'border-slate-200 focus:ring-primary/20 focus:border-primary'
            }`}
          />
          {errors.first_name && (
            <p className="text-xs text-rose-600 mt-1.5" id="error-first_name">
              {errors.first_name}
            </p>
          )}
        </div>
        <div>
          <label htmlFor="last_name" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">
            Nachname *
          </label>
          <input
            type="text"
            id="last_name"
            name="last_name"
            autoComplete="family-name"
            aria-invalid={Boolean(errors.last_name)}
            aria-describedby={errors.last_name ? 'error-last_name' : undefined}
            required
            value={formData.last_name}
            onChange={handleChange}
            placeholder="Nachname"
            className={`w-full px-4 py-3 border rounded-xl focus:ring-2 outline-none transition-all text-base text-navy bg-white ${
              errors.last_name
                ? 'border-rose-400 focus:ring-rose-200 focus:border-rose-500'
                : 'border-slate-200 focus:ring-primary/20 focus:border-primary'
            }`}
          />
          {errors.last_name && (
            <p className="text-xs text-rose-600 mt-1.5" id="error-last_name">
              {errors.last_name}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
        <div>
          <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">
            E-Mail-Adresse *
          </label>
          <input
            type="email"
            id="email"
            name="email"
            autoComplete="email"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'error-email' : undefined}
            required
            value={formData.email}
            onChange={handleChange}
            placeholder="beispiel@domain.ch"
            className={`w-full px-4 py-3 border rounded-xl focus:ring-2 outline-none transition-all text-base text-navy bg-white ${
              errors.email
                ? 'border-rose-400 focus:ring-rose-200 focus:border-rose-500'
                : 'border-slate-200 focus:ring-primary/20 focus:border-primary'
            }`}
          />
          {errors.email && (
            <p className="text-xs text-rose-600 mt-1.5" id="error-email">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="phone" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">
            Telefon *
          </label>
          <input
            type="tel"
            id="phone"
            name="phone"
            autoComplete="tel"
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? 'error-phone' : undefined}
            required
            value={formData.phone}
            onChange={handleChange}
            placeholder="+41 78 900 88 10"
            className={`w-full px-4 py-3 border rounded-xl focus:ring-2 outline-none transition-all text-base text-navy bg-white ${
              errors.phone
                ? 'border-rose-400 focus:ring-rose-200 focus:border-rose-500'
                : 'border-slate-200 focus:ring-primary/20 focus:border-primary'
            }`}
          />
          {errors.phone && (
            <p className="text-xs text-rose-600 mt-1.5" id="error-phone">
              {errors.phone}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="message" className="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-2">
          Nachricht *
        </label>
        <textarea
          id="message"
          name="message"
          aria-invalid={Boolean(errors.message)}
          aria-describedby={errors.message ? 'error-message' : undefined}
          rows={4}
          required
          value={formData.message}
          onChange={handleChange}
          placeholder="Worum geht es? (z.B. Fragen zu Lehrgang, Zulassung oder Terminen)"
          className={`w-full px-4 py-3 border rounded-xl focus:ring-2 outline-none transition-all text-base text-navy resize-none bg-white ${
            errors.message
              ? 'border-rose-400 focus:ring-rose-200 focus:border-rose-500'
              : 'border-slate-200 focus:ring-primary/20 focus:border-primary'
          }`}
        ></textarea>
        {errors.message && (
          <p className="text-xs text-rose-600 mt-1.5" id="error-message">
            {errors.message}
          </p>
        )}
      </div>

      {submitError && (
        <div role="alert" className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 leading-relaxed">
          {submitError}
        </div>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="btn-primary w-full py-3.5 text-sm sm:text-base font-bold shadow-lg shadow-primary/20 hover:shadow-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
      >
        {isSubmitting ? (
          <>
            <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <span>Wird übermittelt...</span>
          </>
        ) : (
          <span>Nachricht senden</span>
        )}
      </button>

      <p className="text-xs text-slate-500 text-center leading-relaxed">
        Die Daten werden verschlüsselt übertragen und nur für diese Anfrage verwendet.
      </p>
    </form>
  );
}
