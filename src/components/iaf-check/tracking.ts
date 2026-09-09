/**
 * Safe dataLayer & analytics tracking for IAF-Eignungscheck
 * Strictly adheres to privacy constraints: NO PII (name, email, phone) to dataLayer / GTM / GA4 / Meta / LinkedIn.
 */

export type FormValidationFieldType =
  | 'first_name'
  | 'last_name'
  | 'email'
  | 'phone'
  | 'preferred_contact_time'
  | 'privacy_consent';

export type SubmissionErrorType = 'network' | 'timeout' | 'http_error' | 'unknown';

/**
 * Generate or retrieve check_session_id (e.g. iaf_8f42b97e) from sessionStorage
 */
export function getCheckSessionId(): string {
  if (typeof window === 'undefined') {
    return 'iaf_ssr';
  }

  try {
    let id = sessionStorage.getItem('iaf_check_session_id');
    if (!id) {
      // 8-character random hex string
      const rand = Math.floor(Math.random() * 0xffffffff)
        .toString(16)
        .padStart(8, '0');
      id = `iaf_${rand}`;
      sessionStorage.setItem('iaf_check_session_id', id);
    }
    return id;
  } catch (err) {
    return `iaf_${Math.random().toString(36).substring(2, 10)}`;
  }
}

/**
 * Core event dispatcher with strict PII filtering
 */
export function trackIafEvent(eventName: string, eventData: Record<string, any> = {}) {
  if (typeof window === 'undefined') return;

  try {
    (window as any).dataLayer = (window as any).dataLayer || [];

    const safeData: Record<string, any> = {
      event: eventName,
      timestamp: new Date().toISOString()
    };

    // Strikte Ausschlussliste für personenbezogene Daten
    const forbiddenFields = [
      'first_name',
      'last_name',
      'name',
      'email',
      'phone',
      'telephone',
      'mobile',
      'message',
      'contact_data',
      '_gotcha'
    ];

    Object.keys(eventData).forEach((key) => {
      if (!forbiddenFields.includes(key.toLowerCase())) {
        safeData[key] = eventData[key];
      }
    });

    (window as any).dataLayer.push(safeData);

    // Development logging
    if (typeof process !== 'undefined' && process.env?.NODE_ENV !== 'production') {
      console.log(`[IAF Tracking: ${eventName}]`, safeData);
    }

    // Dispatch DOM event for custom listeners / testing
    window.dispatchEvent(
      new CustomEvent('kathiago_tracking', {
        detail: safeData
      })
    );
  } catch (err) {
    console.warn('IAF Tracking push failed:', err);
  }
}

/**
 * 3. CHECK START TRACKEN
 * Fired when the check actually begins (not on mere page load)
 * Only once per session
 */
export function trackCheckStart() {
  if (typeof window === 'undefined') return;
  const sessionId = getCheckSessionId();
  const sessionKey = `iaf_check_start_fired_${sessionId}`;

  try {
    if (sessionStorage.getItem(sessionKey)) {
      return;
    }
    sessionStorage.setItem(sessionKey, '1');
  } catch (e) {
    // Ignore storage issues
  }

  trackIafEvent('iaf_check_start', {
    check_session_id: sessionId,
    program: 'finanzberater_iaf'
  });
}

/**
 * 4. VIEW EVENTS PRO FRAGE
 * Fired when a question becomes visible.
 * Only once per question and session (not repeated on Prev/Next).
 */
export function trackQuestionView(questionNumber: number, questionId: string) {
  if (typeof window === 'undefined') return;
  const sessionId = getCheckSessionId();
  const sessionKey = `iaf_qview_${sessionId}_${questionNumber}`;

  try {
    if (sessionStorage.getItem(sessionKey)) {
      return;
    }
    sessionStorage.setItem(sessionKey, '1');
  } catch (e) {
    // Ignore storage issues
  }

  trackIafEvent('iaf_question_view', {
    check_session_id: sessionId,
    question_number: questionNumber,
    question_id: questionId
  });
}

/**
 * 5. COMPLETE EVENTS PRO FRAGE
 * Fired when the user answers a question and proceeds.
 */
export function trackQuestionComplete(questionNumber: number, questionId: string, answerCode: string) {
  const sessionId = getCheckSessionId();
  trackIafEvent('iaf_question_complete', {
    check_session_id: sessionId,
    question_number: questionNumber,
    question_id: questionId,
    answer_code: answerCode
  });
}

/**
 * 8. KONTAKTFORMULAR VIEW
 * Fired when Step 8 (contact form) is shown.
 * Only once per session.
 */
export function trackContactFormView() {
  if (typeof window === 'undefined') return;
  const sessionId = getCheckSessionId();
  const sessionKey = `iaf_contact_form_view_fired_${sessionId}`;

  try {
    if (sessionStorage.getItem(sessionKey)) {
      return;
    }
    sessionStorage.setItem(sessionKey, '1');
  } catch (e) {
    // Ignore storage issues
  }

  trackIafEvent('iaf_contact_form_view', {
    check_session_id: sessionId,
    program: 'finanzberater_iaf'
  });
}

/**
 * 9. KONTAKTFORMULAR START
 * Fired once when user focuses/interacts with any contact field for the first time.
 * NO PII transmitted.
 */
export function trackContactFormStart() {
  if (typeof window === 'undefined') return;
  const sessionId = getCheckSessionId();
  const sessionKey = `iaf_contact_form_start_fired_${sessionId}`;

  try {
    if (sessionStorage.getItem(sessionKey)) {
      return;
    }
    sessionStorage.setItem(sessionKey, '1');
  } catch (e) {
    // Ignore storage issues
  }

  trackIafEvent('iaf_contact_form_start', {
    check_session_id: sessionId
  });
}

/**
 * 10. VALIDIERUNGSFEHLER TRACKEN
 * Fired per failing field type upon submission attempt.
 * Never passes entered values.
 */
export function trackFormValidationError(fieldType: FormValidationFieldType) {
  const sessionId = getCheckSessionId();
  trackIafEvent('iaf_form_validation_error', {
    check_session_id: sessionId,
    field_type: fieldType
  });
}

/**
 * 15. SUBMISSION ATTEMPT TRACKEN
 * Fired right before sending the lead payload to n8n.
 */
export function trackSubmissionAttempt(leadCategory: string) {
  const sessionId = getCheckSessionId();
  trackIafEvent('iaf_submission_attempt', {
    check_session_id: sessionId,
    program: 'finanzberater_iaf',
    lead_category: leadCategory.toLowerCase()
  });
}

/**
 * 16. SUBMISSION ERROR TRACKEN
 * Fired when n8n submission fails.
 * NO PII transmitted.
 */
export function trackSubmissionError(errorType: SubmissionErrorType) {
  const sessionId = getCheckSessionId();
  trackIafEvent('iaf_submission_error', {
    check_session_id: sessionId,
    error_type: errorType
  });
}

/**
 * 17. SUBMISSION ERFOLG TRACKEN
 * Fired upon successful n8n webhook response.
 */
export function trackContactSubmit(leadCategory: string) {
  const sessionId = getCheckSessionId();
  trackIafEvent('iaf_contact_submit', {
    check_session_id: sessionId,
    program: 'finanzberater_iaf',
    lead_category: leadCategory.toLowerCase()
  });
}

export function trackLeadGenerated(leadCategory: string) {
  const sessionId = getCheckSessionId();
  trackIafEvent('iaf_lead_generated', {
    check_session_id: sessionId,
    program: 'finanzberater_iaf',
    lead_category: leadCategory.toLowerCase()
  });
}

/**
 * 18. ERGEBNISANSICHT TRACKEN
 * Fired once when Step 9 (personal evaluation) is rendered.
 */
export function trackCheckResultView(resultCategory: string, leadCategory: string) {
  if (typeof window === 'undefined') return;
  const sessionId = getCheckSessionId();
  const sessionKey = `iaf_result_view_fired_${sessionId}`;

  try {
    if (sessionStorage.getItem(sessionKey)) {
      return;
    }
    sessionStorage.setItem(sessionKey, '1');
  } catch (e) {
    // Ignore storage issues
  }

  trackIafEvent('iaf_check_result_view', {
    check_session_id: sessionId,
    result_category: resultCategory,
    lead_category: leadCategory.toLowerCase()
  });
}
