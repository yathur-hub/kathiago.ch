import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type {
  IafCheckAnswers,
  IafContactData,
  ProfessionalSituation,
  ExistingQualification,
  AdvisoryTopic,
  PrimaryMotivation,
  DesiredStart,
  PreferredFormat,
  FinancingContext,
  PreferredContactTime
} from './types';
import { evaluateIafCheck } from './scoring';
import {
  getCheckSessionId,
  trackCheckStart,
  trackQuestionView,
  trackQuestionComplete,
  trackContactFormView,
  trackContactFormStart,
  trackFormValidationError,
  trackSubmissionAttempt,
  trackSubmissionError,
  trackContactSubmit,
  trackLeadGenerated,
  trackCheckResultView,
  type FormValidationFieldType,
  type SubmissionErrorType
} from './tracking';
import {
  QUESTIONS_META,
  getProfessionalSituationCode,
  getExistingQualificationCode,
  getAdvisoryTopicCodes,
  getPrimaryMotivationCode,
  getDesiredStartCode,
  getPreferredFormatCode,
  getFinancingContextCode
} from './codes';
import { getN8nWebhookUrl, N8N_WEBHOOK_TIMEOUT_MS } from './config';
import { buildN8nLeadPayload } from './payload';
import { getMarketingParams } from './marketing';

interface IafEignungscheckProps {
  isModal?: boolean;
  onClose?: () => void;
  id?: string;
}

const INITIAL_ANSWERS: IafCheckAnswers = {
  current_professional_situation: '',
  existing_qualification: '',
  current_advisory_topics: [],
  primary_motivation: '',
  desired_start: '',
  preferred_format: '',
  financing_context: ''
};

const INITIAL_CONTACT: IafContactData = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  preferred_contact_time: '',
  privacy_accepted: false,
  _gotcha: ''
};

export default function IafEignungscheck({ isModal = false, onClose, id }: IafEignungscheckProps) {
  // Step 1 to 7: questions; Step 8: Result & Contact Form; Step 9: Thank You
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [answers, setAnswers] = useState<IafCheckAnswers>(INITIAL_ANSWERS);
  const [contactData, setContactData] = useState<IafContactData>(INITIAL_CONTACT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [stepDirection, setStepDirection] = useState<'next' | 'prev'>('next');
  
  const containerRef = useRef<HTMLDivElement>(null);
  const autoAdvanceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, []);

  // Ensure check_session_id is generated and stored
  const [sessionId] = useState<string>(() => getCheckSessionId());

  // Restore state from sessionStorage if available
  useEffect(() => {
    try {
      const savedAnswers = sessionStorage.getItem('iaf_check_answers');
      const savedStep = sessionStorage.getItem('iaf_check_step');
      const savedContact = sessionStorage.getItem('iaf_contact_draft');
      if (savedAnswers) {
        setAnswers(JSON.parse(savedAnswers));
      }
      if (savedContact) {
        setContactData(JSON.parse(savedContact));
      }
      if (savedStep) {
        const stepNum = parseInt(savedStep, 10);
        if (stepNum >= 1 && stepNum <= 9) {
          setCurrentStep(stepNum);
        }
      }
    } catch (e) {
      console.warn('Could not restore check state:', e);
    }
  }, []);

  // Persist answers on changes
  const saveAnswers = (newAnswers: IafCheckAnswers) => {
    setAnswers(newAnswers);
    try {
      sessionStorage.setItem('iaf_check_answers', JSON.stringify(newAnswers));
    } catch (e) {
      // Fallback
    }
  };

  const saveStep = (newStep: number) => {
    setCurrentStep(newStep);
    try {
      sessionStorage.setItem('iaf_check_step', newStep.toString());
    } catch (e) {
      // Fallback
    }
  };

  // Start tracking when user actually begins or views the check
  const hasStartedRef = useRef(false);

  const startCheckIfReady = useCallback(() => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;
    trackCheckStart();

    if (currentStep >= 1 && currentStep <= 7) {
      const meta = QUESTIONS_META[currentStep];
      if (meta) {
        trackQuestionView(meta.number, meta.id);
      }
    }
  }, [currentStep]);

  useEffect(() => {
    // Capture marketing params early in session
    getMarketingParams();

    // If modal is open or restored step > 1, start immediately
    if (isModal || currentStep > 1) {
      startCheckIfReady();
      return;
    }

    // When embedded, start on viewport entry
    if (typeof window !== 'undefined' && 'IntersectionObserver' in window && containerRef.current) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              startCheckIfReady();
              observer.disconnect();
            }
          });
        },
        { threshold: 0.2 }
      );
      observer.observe(containerRef.current);
      return () => observer.disconnect();
    }
  }, [isModal, currentStep, startCheckIfReady]);

  // Track question views and contact/result step views
  useEffect(() => {
    if (!hasStartedRef.current) return;

    if (currentStep >= 1 && currentStep <= 7) {
      const meta = QUESTIONS_META[currentStep];
      if (meta) {
        trackQuestionView(meta.number, meta.id);
      }
    } else if (currentStep === 8) {
      trackContactFormView();
    } else if (currentStep === 9) {
      const evaluation = evaluateIafCheck(answers);
      trackCheckResultView(evaluation.category, evaluation.leadCategory);
    }
  }, [currentStep, answers]);

  // Scroll to top of card when changing steps
  const scrollCardIntoView = () => {
    if (isModal) {
      if (containerRef.current) {
        const modalScrollParent = containerRef.current.closest('.overflow-y-auto');
        if (modalScrollParent) {
          modalScrollParent.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
      }
    }
    if (containerRef.current) {
      containerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Helper to extract answer code for step
  const getAnswerCodeForStep = (step: number, currentAnswers: IafCheckAnswers): string => {
    switch (step) {
      case 1:
        return getProfessionalSituationCode(currentAnswers.current_professional_situation);
      case 2:
        return getExistingQualificationCode(currentAnswers.existing_qualification);
      case 3:
        return getAdvisoryTopicCodes(currentAnswers.current_advisory_topics).join('|');
      case 4:
        return getPrimaryMotivationCode(currentAnswers.primary_motivation);
      case 5:
        return getDesiredStartCode(currentAnswers.desired_start);
      case 6:
        return getPreferredFormatCode(currentAnswers.preferred_format);
      case 7:
        return getFinancingContextCode(currentAnswers.financing_context);
      default:
        return '';
    }
  };

  // Helper to advance to next step smoothly
  const advanceToStep = (nextStep: number, currentAnswers: IafCheckAnswers) => {
    // Fire complete event for current question
    if (currentStep >= 1 && currentStep <= 7) {
      const meta = QUESTIONS_META[currentStep];
      const answerCode = getAnswerCodeForStep(currentStep, currentAnswers);
      if (meta) {
        trackQuestionComplete(meta.number, meta.id, answerCode);
      }
    }

    setStepDirection('next');
    saveStep(nextStep);
    scrollCardIntoView();
  };

  // Auto-advance helper with a short delay for single-choice questions
  const triggerAutoAdvance = (updatedAnswers: IafCheckAnswers, targetStep: number) => {
    saveAnswers(updatedAnswers);
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
    }
    autoAdvanceTimerRef.current = setTimeout(() => {
      advanceToStep(targetStep, updatedAnswers);
    }, 220);
  };

  // Step 1 Handlers
  const handleSelectSituation = (val: ProfessionalSituation) => {
    startCheckIfReady();
    const updated = { ...answers, current_professional_situation: val };
    triggerAutoAdvance(updated, 2);
  };

  // Step 2 Handlers
  const handleSelectQualification = (val: ExistingQualification) => {
    const updated = { ...answers, existing_qualification: val };
    triggerAutoAdvance(updated, 3);
  };

  // Step 3 Handlers (Multiple Choice)
  const handleToggleTopic = (topic: AdvisoryTopic) => {
    let updated = [...answers.current_advisory_topics];
    if (topic === 'Noch keine Beratungstätigkeit') {
      if (updated.includes('Noch keine Beratungstätigkeit')) {
        updated = [];
      } else {
        updated = ['Noch keine Beratungstätigkeit'];
      }
    } else {
      updated = updated.filter((t) => t !== 'Noch keine Beratungstätigkeit');
      if (updated.includes(topic)) {
        updated = updated.filter((t) => t !== topic);
      } else {
        updated.push(topic);
      }
    }
    saveAnswers({ ...answers, current_advisory_topics: updated });
  };

  // Step 4 Handlers
  const handleSelectMotivation = (val: PrimaryMotivation) => {
    const updated = { ...answers, primary_motivation: val };
    triggerAutoAdvance(updated, 5);
  };

  // Step 5 Handlers
  const handleSelectDesiredStart = (val: DesiredStart) => {
    const updated = { ...answers, desired_start: val };
    triggerAutoAdvance(updated, 6);
  };

  // Step 6 Handlers
  const handleSelectPreferredFormat = (val: PreferredFormat) => {
    const updated = { ...answers, preferred_format: val };
    triggerAutoAdvance(updated, 7);
  };

  // Step 7 Handlers
  const handleSelectFinancing = (val: FinancingContext) => {
    const updated = { ...answers, financing_context: val };
    triggerAutoAdvance(updated, 8);
  };

  // Check if current step can proceed
  const canProceed = (): boolean => {
    switch (currentStep) {
      case 1:
        return Boolean(answers.current_professional_situation);
      case 2:
        return Boolean(answers.existing_qualification);
      case 3:
        return answers.current_advisory_topics.length > 0;
      case 4:
        return Boolean(answers.primary_motivation);
      case 5:
        return Boolean(answers.desired_start);
      case 6:
        return Boolean(answers.preferred_format);
      case 7:
        return Boolean(answers.financing_context);
      default:
        return true;
    }
  };

  // Navigation: Next step (manual button fallback / Step 3 multi-select)
  const handleNext = () => {
    if (!canProceed()) return;
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
    }
    advanceToStep(currentStep + 1, answers);
  };

  // Navigation: Previous step
  const handlePrev = () => {
    if (currentStep <= 1) return;
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
    }
    setStepDirection('prev');
    saveStep(currentStep - 1);
    scrollCardIntoView();
  };

  // Contact Form Inputs & Interaction Tracking
  const handleContactInteraction = () => {
    trackContactFormStart();
  };

  const saveContactData = (newContact: IafContactData) => {
    setContactData(newContact);
    try {
      sessionStorage.setItem('iaf_contact_draft', JSON.stringify(newContact));
    } catch (e) {
      // Fallback
    }
  };

  const handleContactChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    trackContactFormStart();

    const { name, value, type } = e.target;
    let updated: IafContactData;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      updated = { ...contactData, [name]: checked };
    } else {
      updated = { ...contactData, [name]: value };
    }

    saveContactData(updated);

    if (errors[name]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[name];
        return copy;
      });
    }
  };

  const handleSelectContactTime = (time: PreferredContactTime) => {
    trackContactFormStart();
    const updated = { ...contactData, preferred_contact_time: time };
    saveContactData(updated);

    if (errors.preferred_contact_time) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.preferred_contact_time;
        return copy;
      });
    }
  };

  const validateContact = (): boolean => {
    const newErrors: Record<string, string> = {};
    const validationErrors: FormValidationFieldType[] = [];

    if (!contactData.first_name.trim()) {
      newErrors.first_name = 'Bitte gib deinen Vornamen ein.';
      validationErrors.push('first_name');
    }
    if (!contactData.last_name.trim()) {
      newErrors.last_name = 'Bitte gib deinen Nachnamen ein.';
      validationErrors.push('last_name');
    }
    if (!contactData.email.trim()) {
      newErrors.email = 'Bitte gib deine E-Mail-Adresse ein.';
      validationErrors.push('email');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactData.email.trim())) {
      newErrors.email = 'Bitte gib eine gültige E-Mail-Adresse ein.';
      validationErrors.push('email');
    }
    if (!contactData.phone.trim()) {
      newErrors.phone = 'Bitte gib deine Telefonnummer ein.';
      validationErrors.push('phone');
    } else if (contactData.phone.trim().length < 6) {
      newErrors.phone = 'Bitte gib eine gültige Telefonnummer ein.';
      validationErrors.push('phone');
    }
    if (!contactData.preferred_contact_time) {
      newErrors.preferred_contact_time = 'Bitte wähle deinen bevorzugten Kontaktzeitraum.';
      validationErrors.push('preferred_contact_time');
    }
    if (!contactData.privacy_accepted) {
      newErrors.privacy_accepted = 'Bitte bestätige die Datenschutzerklärung.';
      validationErrors.push('privacy_consent');
    }

    setErrors(newErrors);

    if (validationErrors.length > 0) {
      validationErrors.forEach((fieldType) => {
        trackFormValidationError(fieldType);
      });
      return false;
    }

    return true;
  };

  // Submit contact data along with all qualification answers & scoring to n8n webhook
  const handleSubmitContact = async (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault();
    }

    // Honeypot check for spam bots
    if (contactData._gotcha) {
      saveStep(9);
      scrollCardIntoView();
      return;
    }

    if (isSubmitting) {
      return;
    }

    if (!validateContact()) {
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    const evaluation = evaluateIafCheck(answers);

    // 1. Track submission attempt before network call
    trackSubmissionAttempt(evaluation.leadCategory);

    // 2. Build full standardized n8n lead payload
    const n8nPayload = buildN8nLeadPayload(sessionId, answers, contactData, evaluation);
    const webhookUrl = getN8nWebhookUrl();

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, N8N_WEBHOOK_TIMEOUT_MS);

    try {
      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify(n8nPayload),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP_${response.status}`);
      }

      // Check optional JSON response if returned by n8n
      const resJson = await response.json().catch(() => null);
      if (resJson && resJson.success === false) {
        throw new Error(resJson.message || 'n8n webhook error');
      }

      // 3. Track submission success events
      trackContactSubmit(evaluation.leadCategory);
      trackLeadGenerated(evaluation.leadCategory);

      // 4. Advance to result view
      saveStep(9);
      scrollCardIntoView();
    } catch (err: any) {
      clearTimeout(timeoutId);
      console.error('IAF Check n8n submission failed:', err);

      let errorType: SubmissionErrorType = 'unknown';
      if (err.name === 'AbortError') {
        errorType = 'timeout';
      } else if (err.message && err.message.startsWith('HTTP_')) {
        errorType = 'http_error';
      } else if (err instanceof TypeError) {
        errorType = 'network';
      }

      trackSubmissionError(errorType);

      setSubmitError(
        'Die Übermittlung hat leider nicht funktioniert. Bitte versuche es nochmals – deine bisherigen Angaben bleiben erhalten.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const evaluation = evaluateIafCheck(answers);

  return (
    <div
      ref={containerRef}
      id={id || 'iaf-eignungscheck-card'}
      className={`relative w-full mx-auto bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-xl overflow-hidden font-sans ${
        isModal ? 'max-w-4xl' : 'max-w-4xl my-4 sm:my-8'
      }`}
    >
      {/* Top Header with Progress Bar */}
      <div className="border-b border-slate-100 bg-slate-50/80 p-3.5 sm:p-5">
        <div className="flex items-center justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wider bg-accent/10 text-accent">
              IAF-Eignungscheck
            </span>
            {currentStep <= 7 && (
              <span className="text-xs sm:text-sm font-semibold text-slate-500">
                Schritt {currentStep} von 7
              </span>
            )}
            {currentStep === 8 && (
              <span className="text-xs sm:text-sm font-semibold text-accent">
                Fast geschafft: Kontaktdaten
              </span>
            )}
            {currentStep === 9 && (
              <span className="text-xs sm:text-sm font-semibold text-emerald-600">
                Deine persönliche Einschätzung
              </span>
            )}
          </div>

          {isModal && onClose && (
            <button
              onClick={onClose}
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-navy hover:bg-slate-200/60 transition-colors"
              aria-label="Check schliessen"
            >
              <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Visual Progress Bar */}
        <div className="w-full bg-slate-200 h-1.5 sm:h-2 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-accent rounded-full"
            initial={false}
            animate={{
              width:
                currentStep <= 7
                  ? `${(currentStep / 8) * 85}%`
                  : currentStep === 8
                  ? '90%'
                  : '100%'
            }}
            transition={{ duration: 0.35, ease: 'easeInOut' }}
          />
        </div>
      </div>

      {/* Main Content Area */}
      <div className="p-4 sm:p-6 md:p-8">
        <AnimatePresence mode="wait">
          {/* STEP 1: BERUFLICHE AUSGANGSLAGE */}
          {currentStep === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: stepDirection === 'next' ? 16 : -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: stepDirection === 'next' ? -16 : 16 }}
              transition={{ duration: 0.2 }}
              className="space-y-4 sm:space-y-5"
            >
              <div>
                <h3 className="text-lg sm:text-2xl md:text-3xl font-bold text-navy tracking-tight mb-1 sm:mb-1.5">
                  Wo stehst du aktuell beruflich?
                </h3>
                <p className="text-slate-500 text-xs sm:text-sm leading-relaxed">
                  Wähle deine aktuelle Haupttätigkeit. Ein Klick wählt die Option und führt direkt zum nächsten Schritt.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:gap-2.5">
                {[
                  'Versicherungsberater/in',
                  'Vorsorgeberater/in',
                  'Bank-/Kundenberater/in',
                  'Finanzberater/in',
                  'Selbstständig in der Finanzbranche',
                  'In Ausbildung / Berufseinstieg',
                  'Andere Tätigkeit'
                ].map((role) => {
                  const isSelected = answers.current_professional_situation === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => handleSelectSituation(role as ProfessionalSituation)}
                      className={`w-full text-left py-2.5 px-3.5 sm:py-3.5 sm:px-4 rounded-xl border transition-all flex items-center justify-between group active:scale-[0.99] ${
                        isSelected
                          ? 'border-accent bg-accent/10 ring-1 sm:ring-2 ring-accent/30 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/80'
                      }`}
                    >
                      <span className={`font-semibold text-sm sm:text-base ${isSelected ? 'text-navy' : 'text-slate-700'}`}>
                        {role}
                      </span>
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors shrink-0 ml-2.5 ${
                          isSelected ? 'border-accent bg-accent text-white' : 'border-slate-300 bg-white group-hover:border-slate-400'
                        }`}
                      >
                        {isSelected && (
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 2: QUALIFIKATION */}
          {currentStep === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: stepDirection === 'next' ? 16 : -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: stepDirection === 'next' ? -16 : 16 }}
              transition={{ duration: 0.2 }}
              className="space-y-4 sm:space-y-5"
            >
              <div>
                <h3 className="text-lg sm:text-2xl md:text-3xl font-bold text-navy tracking-tight mb-1 sm:mb-1.5">
                  Welche Qualifikation bringst du bereits mit?
                </h3>
                <p className="text-slate-500 text-xs sm:text-sm leading-relaxed">
                  Auch ohne bisherige VBV-Qualifikation kannst du den Check durchführen.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:gap-2.5">
                {[
                  'VBV abgeschlossen',
                  'VBV aktuell in Ausbildung',
                  'Andere finanzspezifische Weiterbildung',
                  'Noch keine entsprechende Qualifikation',
                  'Ich bin mir nicht sicher'
                ].map((qual) => {
                  const isSelected = answers.existing_qualification === qual;
                  return (
                    <button
                      key={qual}
                      type="button"
                      onClick={() => handleSelectQualification(qual as ExistingQualification)}
                      className={`w-full text-left py-2.5 px-3.5 sm:py-3.5 sm:px-4 rounded-xl border transition-all flex items-center justify-between group active:scale-[0.99] ${
                        isSelected
                          ? 'border-accent bg-accent/10 ring-1 sm:ring-2 ring-accent/30 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/80'
                      }`}
                    >
                      <span className={`font-semibold text-sm sm:text-base ${isSelected ? 'text-navy' : 'text-slate-700'}`}>
                        {qual}
                      </span>
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors shrink-0 ml-2.5 ${
                          isSelected ? 'border-accent bg-accent text-white' : 'border-slate-300 bg-white group-hover:border-slate-400'
                        }`}
                      >
                        {isSelected && (
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 3: HEUTIGER BERATUNGSSCHWERPUNKT (Mehrfachauswahl) */}
          {currentStep === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: stepDirection === 'next' ? 16 : -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: stepDirection === 'next' ? -16 : 16 }}
              transition={{ duration: 0.2 }}
              className="space-y-4 sm:space-y-5"
            >
              <div>
                <h3 className="text-lg sm:text-2xl md:text-3xl font-bold text-navy tracking-tight mb-1 sm:mb-1.5">
                  Welche Themen gehören heute bereits zu deiner Beratung?
                </h3>
                <p className="text-slate-500 text-xs sm:text-sm leading-relaxed">
                  Mehrfachauswahl möglich. Wähle alle zutreffenden Themen und tippe anschliessend auf «Weiter».
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:gap-2.5">
                {[
                  'Versicherungen',
                  'Vorsorge',
                  'Vermögen / Anlagen',
                  'Steuern',
                  'Immobilien / Finanzierung',
                  'Finanzplanung',
                  'Noch keine Beratungstätigkeit'
                ].map((topic) => {
                  const isSelected = answers.current_advisory_topics.includes(topic as AdvisoryTopic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => handleToggleTopic(topic as AdvisoryTopic)}
                      className={`w-full text-left py-2.5 px-3.5 sm:py-3.5 sm:px-4 rounded-xl border transition-all flex items-center justify-between group active:scale-[0.99] ${
                        isSelected
                          ? 'border-accent bg-accent/10 ring-1 sm:ring-2 ring-accent/30 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/80'
                      }`}
                    >
                      <span className={`font-semibold text-sm sm:text-base ${isSelected ? 'text-navy' : 'text-slate-700'}`}>
                        {topic}
                      </span>
                      <div
                        className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors shrink-0 ml-2.5 ${
                          isSelected ? 'border-accent bg-accent text-white' : 'border-slate-300 bg-white group-hover:border-slate-400'
                        }`}
                      >
                        {isSelected && (
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 4: ZIEL / MOTIVATION */}
          {currentStep === 4 && (
            <motion.div
              key="step-4"
              initial={{ opacity: 0, x: stepDirection === 'next' ? 16 : -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: stepDirection === 'next' ? -16 : 16 }}
              transition={{ duration: 0.2 }}
              className="space-y-4 sm:space-y-5"
            >
              <div>
                <h3 className="text-lg sm:text-2xl md:text-3xl font-bold text-navy tracking-tight mb-1 sm:mb-1.5">
                  Was möchtest du mit der Weiterbildung erreichen?
                </h3>
                <p className="text-slate-500 text-xs sm:text-sm leading-relaxed">
                  Wähle dein wichtigstes Entwicklungsziel. Ein Klick führt direkt weiter.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:gap-2.5">
                {[
                  'Meine Kunden ganzheitlicher beraten',
                  'Meine fachliche Kompetenz erweitern',
                  'Den IAF-Abschluss erwerben',
                  'Mich beruflich weiterentwickeln',
                  'Mich auf den eidg. Finanzplaner vorbereiten',
                  'Mein eigenes Beratungsangebot ausbauen',
                  'Ich orientiere mich aktuell noch'
                ].map((motivation) => {
                  const isSelected = answers.primary_motivation === motivation;
                  return (
                    <button
                      key={motivation}
                      type="button"
                      onClick={() => handleSelectMotivation(motivation as PrimaryMotivation)}
                      className={`w-full text-left py-2.5 px-3.5 sm:py-3.5 sm:px-4 rounded-xl border transition-all flex items-center justify-between group active:scale-[0.99] ${
                        isSelected
                          ? 'border-accent bg-accent/10 ring-1 sm:ring-2 ring-accent/30 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/80'
                      }`}
                    >
                      <span className={`font-semibold text-sm sm:text-base ${isSelected ? 'text-navy' : 'text-slate-700'}`}>
                        {motivation}
                      </span>
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors shrink-0 ml-2.5 ${
                          isSelected ? 'border-accent bg-accent text-white' : 'border-slate-300 bg-white group-hover:border-slate-400'
                        }`}
                      >
                        {isSelected && (
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 5: STARTZEITPUNKT */}
          {currentStep === 5 && (
            <motion.div
              key="step-5"
              initial={{ opacity: 0, x: stepDirection === 'next' ? 16 : -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: stepDirection === 'next' ? -16 : 16 }}
              transition={{ duration: 0.2 }}
              className="space-y-4 sm:space-y-5"
            >
              <div>
                <h3 className="text-lg sm:text-2xl md:text-3xl font-bold text-navy tracking-tight mb-1 sm:mb-1.5">
                  Wann möchtest du deine Weiterbildung starten?
                </h3>
                <p className="text-slate-500 text-xs sm:text-sm leading-relaxed">
                  Hilft uns einzuschätzen, welche Starttermine für dich in Frage kommen.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:gap-2.5">
                {[
                  'So bald wie möglich',
                  'Innerhalb der nächsten 3 Monate',
                  'Innerhalb von 3–6 Monaten',
                  'Später als 6 Monate',
                  'Ich informiere mich aktuell erst'
                ].map((start) => {
                  const isSelected = answers.desired_start === start;
                  return (
                    <button
                      key={start}
                      type="button"
                      onClick={() => handleSelectDesiredStart(start as DesiredStart)}
                      className={`w-full text-left py-2.5 px-3.5 sm:py-3.5 sm:px-4 rounded-xl border transition-all flex items-center justify-between group active:scale-[0.99] ${
                        isSelected
                          ? 'border-accent bg-accent/10 ring-1 sm:ring-2 ring-accent/30 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/80'
                      }`}
                    >
                      <span className={`font-semibold text-sm sm:text-base ${isSelected ? 'text-navy' : 'text-slate-700'}`}>
                        {start}
                      </span>
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors shrink-0 ml-2.5 ${
                          isSelected ? 'border-accent bg-accent text-white' : 'border-slate-300 bg-white group-hover:border-slate-400'
                        }`}
                      >
                        {isSelected && (
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 6: LERNFORMAT */}
          {currentStep === 6 && (
            <motion.div
              key="step-6"
              initial={{ opacity: 0, x: stepDirection === 'next' ? 16 : -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: stepDirection === 'next' ? -16 : 16 }}
              transition={{ duration: 0.2 }}
              className="space-y-4 sm:space-y-5"
            >
              <div>
                <h3 className="text-lg sm:text-2xl md:text-3xl font-bold text-navy tracking-tight mb-1 sm:mb-1.5">
                  Welches Format passt aktuell besser zu dir?
                </h3>
                <p className="text-slate-500 text-xs sm:text-sm leading-relaxed">
                  Wir bieten sowohl interaktive Präsenz-Module als auch flexible Hybrid-Modelle.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:gap-2.5">
                {[
                  'Präsenz',
                  'Hybrid',
                  'Beide Optionen sind möglich',
                  'Noch unsicher'
                ].map((format) => {
                  const isSelected = answers.preferred_format === format;
                  return (
                    <button
                      key={format}
                      type="button"
                      onClick={() => handleSelectPreferredFormat(format as PreferredFormat)}
                      className={`w-full text-left py-2.5 px-3.5 sm:py-3.5 sm:px-4 rounded-xl border transition-all flex items-center justify-between group active:scale-[0.99] ${
                        isSelected
                          ? 'border-accent bg-accent/10 ring-1 sm:ring-2 ring-accent/30 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/80'
                      }`}
                    >
                      <span className={`font-semibold text-sm sm:text-base ${isSelected ? 'text-navy' : 'text-slate-700'}`}>
                        {format}
                      </span>
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors shrink-0 ml-2.5 ${
                          isSelected ? 'border-accent bg-accent text-white' : 'border-slate-300 bg-white group-hover:border-slate-400'
                        }`}
                      >
                        {isSelected && (
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 7: FINANZIERUNG */}
          {currentStep === 7 && (
            <motion.div
              key="step-7"
              initial={{ opacity: 0, x: stepDirection === 'next' ? 16 : -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: stepDirection === 'next' ? -16 : 16 }}
              transition={{ duration: 0.2 }}
              className="space-y-4 sm:space-y-5"
            >
              <div>
                <h3 className="text-lg sm:text-2xl md:text-3xl font-bold text-navy tracking-tight mb-1 sm:mb-1.5">
                  Wie planst du die Weiterbildung aktuell?
                </h3>
                <p className="text-slate-500 text-xs sm:text-sm leading-relaxed">
                  Reine Orientierung zur Vorbereitung für eventuelle Arbeitgeber- oder Bundesbeitrags-Optionen.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:gap-2.5">
                {[
                  'Ich finanziere sie selbst',
                  'Mein Arbeitgeber beteiligt sich',
                  'Mein Arbeitgeber übernimmt sie voraussichtlich',
                  'Ich möchte das zuerst mit meinem Arbeitgeber klären',
                  'Noch offen'
                ].map((fin) => {
                  const isSelected = answers.financing_context === fin;
                  return (
                    <button
                      key={fin}
                      type="button"
                      onClick={() => handleSelectFinancing(fin as FinancingContext)}
                      className={`w-full text-left py-2.5 px-3.5 sm:py-3.5 sm:px-4 rounded-xl border transition-all flex items-center justify-between group active:scale-[0.99] ${
                        isSelected
                          ? 'border-accent bg-accent/10 ring-1 sm:ring-2 ring-accent/30 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/80'
                      }`}
                    >
                      <span className={`font-semibold text-sm sm:text-base ${isSelected ? 'text-navy' : 'text-slate-700'}`}>
                        {fin}
                      </span>
                      <div
                        className={`w-5 h-5 rounded-full border flex items-center justify-center transition-colors shrink-0 ml-2.5 ${
                          isSelected ? 'border-accent bg-accent text-white' : 'border-slate-300 bg-white group-hover:border-slate-400'
                        }`}
                      >
                        {isSelected && (
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* STEP 8: KONTAKTFORMULAR DIREKT NACH DEN 7 QUALIFIZIERUNGSFRAGEN */}
          {currentStep === 8 && (
            <motion.div
              key="step-8"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="space-y-4 sm:space-y-5"
            >
              {/* Übergangs-Header nach Frage 7 */}
              <div className="bg-slate-50 border border-slate-200/90 rounded-2xl p-4 sm:p-5">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs font-semibold mb-2">
                  <svg className="w-3.5 h-3.5 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                  <span>7 von 7 Qualifizierungsfragen beantwortet</span>
                </div>
                <h3 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-navy tracking-tight leading-tight font-sans">
                  Fast geschafft – jetzt können wir deine Einschätzung vervollständigen.
                </h3>
              </div>

              {/* Fehlermeldung bei Übermittlungsproblemen */}
              {submitError && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 text-red-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <span className="font-medium">{submitError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSubmitContact}
                    disabled={isSubmitting}
                    className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-xs shrink-0 transition-colors shadow-xs"
                  >
                    Erneut versuchen
                  </button>
                </div>
              )}

              {/* Formular-Container */}
              <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-6 shadow-xs">
                <form onSubmit={handleSubmitContact} className="space-y-4">
                  {/* Honeypot field for bot protection */}
                  <div className="hidden" aria-hidden="true">
                    <input
                      type="text"
                      name="_gotcha"
                      tabIndex={-1}
                      autoComplete="off"
                      value={contactData._gotcha}
                      onChange={handleContactChange}
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    {/* Vorname */}
                    <div>
                      <label htmlFor="iaf_first_name" className="block text-xs font-bold text-navy uppercase tracking-wider mb-1">
                        Vorname <span className="text-accent">*</span>
                      </label>
                      <input
                        type="text"
                        id="iaf_first_name"
                        name="first_name"
                        value={contactData.first_name}
                        onChange={handleContactChange}
                        onFocus={handleContactInteraction}
                        placeholder="z.B. Marco"
                        className={`w-full px-3.5 py-2.5 rounded-xl border font-sans text-xs sm:text-sm transition-colors focus:outline-none ${
                          errors.first_name
                            ? 'border-red-500 bg-red-50/20'
                            : 'border-slate-300 focus:border-accent focus:ring-1 focus:ring-accent'
                        }`}
                      />
                      {errors.first_name && (
                        <p className="text-[11px] text-red-500 mt-1">{errors.first_name}</p>
                      )}
                    </div>

                    {/* Nachname */}
                    <div>
                      <label htmlFor="iaf_last_name" className="block text-xs font-bold text-navy uppercase tracking-wider mb-1">
                        Nachname <span className="text-accent">*</span>
                      </label>
                      <input
                        type="text"
                        id="iaf_last_name"
                        name="last_name"
                        value={contactData.last_name}
                        onChange={handleContactChange}
                        onFocus={handleContactInteraction}
                        placeholder="z.B. Bernasconi"
                        className={`w-full px-3.5 py-2.5 rounded-xl border font-sans text-xs sm:text-sm transition-colors focus:outline-none ${
                          errors.last_name
                            ? 'border-red-500 bg-red-50/20'
                            : 'border-slate-300 focus:border-accent focus:ring-1 focus:ring-accent'
                        }`}
                      />
                      {errors.last_name && (
                        <p className="text-[11px] text-red-500 mt-1">{errors.last_name}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    {/* E-Mail */}
                    <div>
                      <label htmlFor="iaf_email" className="block text-xs font-bold text-navy uppercase tracking-wider mb-1">
                        E-Mail <span className="text-accent">*</span>
                      </label>
                      <input
                        type="email"
                        id="iaf_email"
                        name="email"
                        value={contactData.email}
                        onChange={handleContactChange}
                        onFocus={handleContactInteraction}
                        placeholder="m.bernasconi@beispiel.ch"
                        className={`w-full px-3.5 py-2.5 rounded-xl border font-sans text-xs sm:text-sm transition-colors focus:outline-none ${
                          errors.email
                            ? 'border-red-500 bg-red-50/20'
                            : 'border-slate-300 focus:border-accent focus:ring-1 focus:ring-accent'
                        }`}
                      />
                      {errors.email && (
                        <p className="text-[11px] text-red-500 mt-1">{errors.email}</p>
                      )}
                    </div>

                    {/* Telefonnummer */}
                    <div>
                      <label htmlFor="iaf_phone" className="block text-xs font-bold text-navy uppercase tracking-wider mb-1">
                        Telefonnummer <span className="text-accent">*</span>
                      </label>
                      <input
                        type="tel"
                        id="iaf_phone"
                        name="phone"
                        value={contactData.phone}
                        onChange={handleContactChange}
                        onFocus={handleContactInteraction}
                        placeholder="+41 79 123 45 67"
                        className={`w-full px-3.5 py-2.5 rounded-xl border font-sans text-xs sm:text-sm transition-colors focus:outline-none ${
                          errors.phone
                            ? 'border-red-500 bg-red-50/20'
                            : 'border-slate-300 focus:border-accent focus:ring-1 focus:ring-accent'
                        }`}
                      />
                      {errors.phone && (
                        <p className="text-[11px] text-red-500 mt-1">{errors.phone}</p>
                      )}
                    </div>
                  </div>

                  {/* Kontaktpräferenz */}
                  <div>
                    <label className="block text-xs font-bold text-navy uppercase tracking-wider mb-1.5">
                      Wann können wir dich am besten erreichen? <span className="text-accent">*</span>
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {(['Morgens', 'Mittags', 'Nachmittags', 'Abends', 'Flexibel'] as PreferredContactTime[]).map((time) => {
                        const isSelected = contactData.preferred_contact_time === time;
                        return (
                          <button
                            key={time}
                            type="button"
                            onClick={() => handleSelectContactTime(time)}
                            onPointerDown={handleContactInteraction}
                            className={`py-2 px-2 rounded-xl text-xs font-semibold border transition-all text-center ${
                              isSelected
                                ? 'bg-navy text-white border-navy shadow-sm'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 hover:border-slate-300'
                            }`}
                          >
                            {time}
                          </button>
                        );
                      })}
                    </div>
                    {errors.preferred_contact_time && (
                      <p className="text-[11px] text-red-500 mt-1">{errors.preferred_contact_time}</p>
                    )}
                  </div>

                  {/* Datenschutz Checkbox */}
                  <div className="pt-1">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        name="privacy_accepted"
                        checked={contactData.privacy_accepted}
                        onChange={handleContactChange}
                        onFocus={handleContactInteraction}
                        className="w-4 h-4 mt-0.5 rounded border-slate-300 text-accent focus:ring-accent shrink-0"
                      />
                      <span className="text-xs text-slate-600 leading-snug">
                        Ich stimme zu, dass Kathiago meine Angaben zur Kontaktaufnahme und Beratung gemäss der{' '}
                        <a href="/datenschutz/" target="_blank" rel="noopener noreferrer" className="text-navy font-semibold underline hover:text-accent">
                          Datenschutzerklärung
                        </a>{' '}
                        verarbeitet. <span className="text-accent">*</span>
                      </span>
                    </label>
                    {errors.privacy_accepted && (
                      <p className="text-[11px] text-red-500 mt-1">{errors.privacy_accepted}</p>
                    )}
                  </div>

                  {/* CTA & Microcopy */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-3.5 sm:py-4 px-6 rounded-xl bg-accent hover:bg-amber-600 text-white font-bold text-sm sm:text-base shadow-md shadow-accent/20 transition-all flex items-center justify-center gap-2 group disabled:opacity-60"
                    >
                      {isSubmitting ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          <span>Einschätzung wird vorbereitet …</span>
                        </>
                      ) : (
                        <>
                          <span>Persönliche Einschätzung anzeigen</span>
                          <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                          </svg>
                        </>
                      )}
                    </button>
                    <p className="text-center text-[11px] sm:text-xs text-slate-500 mt-2 font-medium">
                      Deine Angaben werden an Kathiago übermittelt. Direkt danach siehst du deine persönliche Einschätzung.
                    </p>
                  </div>

                  {/* Navigation zurück zu Frage 7 */}
                  <div className="pt-2 flex justify-start">
                    <button
                      type="button"
                      onClick={handlePrev}
                      className="text-xs text-slate-500 hover:text-navy flex items-center gap-1.5 font-semibold transition-colors py-1 px-2 rounded-lg hover:bg-slate-100"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                      </svg>
                      <span>Zurück zu Frage 7</span>
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          )}

          {/* STEP 9: ERST NACH ERFOLGREICHER SUBMISSION AUSWERTUNG ANZEIGEN */}
          {currentStep === 9 && (
            <motion.div
              key="step-9"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-5 sm:space-y-6"
            >
              {/* 11. Thank-You Bestätigung integriert in die Auswertung */}
              <div className="bg-emerald-50/90 border border-emerald-200/90 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 shadow-xs">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-emerald-600 text-white rounded-xl flex items-center justify-center shrink-0 shadow-sm">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h4 className="text-base sm:text-lg font-bold text-navy leading-snug">
                    Danke, {contactData.first_name || 'für deine Anfrage'}. Deine Angaben wurden erfolgreich an Kathiago übermittelt.
                  </h4>
                  <p className="text-xs sm:text-sm text-emerald-800 font-medium mt-0.5">
                    Wir melden uns zu deinem bevorzugten Zeitpunkt bei dir ({contactData.preferred_contact_time || 'wie gewünscht'}).
                  </p>
                </div>
              </div>

              {/* Kompakte Zusammenfassung der ausgewählten Eckdaten */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-sans">
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 sm:p-3">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider mb-0.5">Gewünschter Start</span>
                  <span className="font-semibold text-navy text-xs sm:text-sm">{answers.desired_start || '–'}</span>
                </div>
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 sm:p-3">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider mb-0.5">Bevorzugtes Format</span>
                  <span className="font-semibold text-navy text-xs sm:text-sm">{answers.preferred_format || '–'}</span>
                </div>
                <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 sm:p-3">
                  <span className="text-slate-400 block text-[10px] font-bold uppercase tracking-wider mb-0.5">Kontaktzeitraum</span>
                  <span className="font-semibold text-navy text-xs sm:text-sm">{contactData.preferred_contact_time || '–'}</span>
                </div>
              </div>

              {/* 8. & 9. Persönliche Auswertung (Im regulären Seitenfluss eingebettet, kein blockierender Full-Screen) */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4 sm:space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-slate-100 pb-3 sm:pb-4">
                  <div>
                    <span className="text-[10px] sm:text-xs font-bold text-accent uppercase tracking-wider block mb-0.5">
                      Auswertung abgeschlossen
                    </span>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-navy tracking-tight font-sans">
                      Deine persönliche Einschätzung
                    </h3>
                  </div>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-accent/10 border border-accent/20 text-navy font-bold text-xs sm:text-sm shrink-0 self-start sm:self-auto">
                    <span className="w-2.5 h-2.5 rounded-full bg-accent animate-pulse shrink-0"></span>
                    <span>{evaluation.category}</span>
                  </div>
                </div>

                {/* 3 strukturierte Insight-Karten */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 font-sans">
                  {/* 1. Ausgangslage */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 sm:p-4 flex flex-col justify-between">
                    <div>
                      <div className="font-bold text-navy flex items-center gap-1.5 mb-2 text-xs uppercase tracking-wider text-slate-500">
                        <svg className="w-4 h-4 text-primary shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span>Ausgangslage</span>
                      </div>
                      <p className="text-slate-700 text-xs sm:text-[13px] leading-relaxed">
                        {evaluation.ausgangslageText}
                      </p>
                    </div>
                  </div>

                  {/* 2. Entwicklungspotenzial */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 sm:p-4 flex flex-col justify-between">
                    <div>
                      <div className="font-bold text-navy flex items-center gap-1.5 mb-2 text-xs uppercase tracking-wider text-slate-500">
                        <svg className="w-4 h-4 text-accent shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                        </svg>
                        <span>Entwicklungspotenzial</span>
                      </div>
                      <p className="text-slate-700 text-xs sm:text-[13px] leading-relaxed">
                        {evaluation.entwicklungspotenzialText}
                      </p>
                    </div>
                  </div>

                  {/* 3. Empfohlener Einstieg */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 sm:p-4 flex flex-col justify-between">
                    <div>
                      <div className="font-bold text-navy flex items-center gap-1.5 mb-2 text-xs uppercase tracking-wider text-slate-500">
                        <svg className="w-4 h-4 text-emerald-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>Empfohlener Einstieg</span>
                      </div>
                      <p className="text-slate-700 text-xs sm:text-[13px] leading-relaxed">
                        {evaluation.naechsterSchrittText}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed text-center sm:text-left pt-1">
                  * Unverbindliche Ersteinschätzung auf Basis deiner Angaben – keine verbindliche Zulassungsentscheidung.
                </p>
              </div>

              {/* 10. Nächster CTA nach der Auswertung */}
              <div className="bg-navy text-white rounded-2xl p-4 sm:p-6 shadow-md space-y-3.5">
                <div>
                  <span className="text-[10px] sm:text-xs font-bold text-accent uppercase tracking-wider block mb-1">
                    Nächster Schritt
                  </span>
                  <h4 className="text-lg sm:text-xl font-bold tracking-tight">
                    Wie geht es weiter?
                  </h4>
                  <p className="text-slate-300 text-xs sm:text-sm mt-1 leading-relaxed max-w-2xl">
                    Kathiago hat deine Angaben erhalten und kann deine Ausgangslage jetzt gezielt mit dir besprechen. Wir melden uns zu deinem bevorzugten Zeitpunkt bei dir.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 pt-1">
                  <a
                    href="#uebersicht"
                    onClick={() => {
                      if (isModal && onClose) {
                        onClose();
                      }
                      const el = document.getElementById('uebersicht') || document.querySelector('h1');
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth' });
                      }
                    }}
                    className="px-4 sm:px-5 py-2.5 rounded-xl bg-accent hover:bg-amber-600 text-white font-bold text-xs sm:text-sm shadow-md transition-all flex items-center gap-1.5"
                  >
                    <span>Lehrgang nochmals ansehen</span>
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </a>

                  <a
                    href="/kontakt/"
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs sm:text-sm transition-colors"
                  >
                    Weiterbildungsberatung anfragen
                  </a>

                  {isModal && onClose && (
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-3.5 py-2.5 rounded-xl border border-white/20 text-slate-300 hover:text-white hover:bg-white/10 font-semibold text-xs sm:text-sm transition-colors ml-auto"
                    >
                      Fenster schliessen
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation Controls (Steps 1–7) */}
        {currentStep <= 7 && (
          <div className="mt-4 pt-3 sm:mt-6 sm:pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            <div>
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={handlePrev}
                  className="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:text-navy hover:bg-slate-50 font-semibold text-xs sm:text-sm transition-colors flex items-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                  </svg>
                  <span>Zurück</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-3 ml-auto">
              {currentStep !== 3 && (
                <span className="text-[11px] text-slate-400 hidden sm:inline">
                  Tippe auf eine Option für Weiter
                </span>
              )}

              <button
                type="button"
                onClick={handleNext}
                disabled={!canProceed()}
                className="px-5 py-2.5 sm:px-6 sm:py-2.5 rounded-xl bg-accent hover:bg-amber-600 text-white font-bold text-xs sm:text-sm shadow-md shadow-accent/20 transition-all flex items-center gap-1.5 group disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>
                  {currentStep === 7
                    ? 'Einschätzung anzeigen'
                    : currentStep === 3 && answers.current_advisory_topics.length > 0
                    ? `Weiter (${answers.current_advisory_topics.length} gewählt)`
                    : 'Weiter'}
                </span>
                <svg className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
