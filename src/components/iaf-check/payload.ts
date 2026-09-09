import type { IafCheckAnswers, IafContactData, IafEvaluationResult } from './types';
import {
  getProfessionalSituationCode,
  getExistingQualificationCode,
  getAdvisoryTopicCodes,
  getPrimaryMotivationCode,
  getDesiredStartCode,
  getPreferredFormatCode,
  getFinancingContextCode
} from './codes';
import { getMarketingParams } from './marketing';

export interface N8nLeadPayload {
  event: 'iaf_lead_submission';
  meta: {
    check_session_id: string;
    program: string;
    program_code: 'finanzberater_iaf';
    source_page: string;
    submitted_at: string;
  };
  qualification: {
    professional_situation: string;
    existing_qualification: string;
    current_advisory_topics: string[];
    primary_motivation: string;
    desired_start: string;
    preferred_format: string;
    financing_context: string;
  };
  qualification_labels: {
    professional_situation: string;
    existing_qualification: string;
    current_advisory_topics: string[];
    primary_motivation: string;
    desired_start: string;
    preferred_format: string;
    financing_context: string;
  };
  result: {
    result_category: string;
    lead_category: 'hot' | 'warm' | 'nurture';
    score?: number;
  };
  contact: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    preferred_contact_time: string;
  };
  marketing: {
    utm_source: string;
    utm_medium: string;
    utm_campaign: string;
    utm_content: string;
    utm_term: string;
    gclid: string;
    fbclid: string;
  };
}

export function buildN8nLeadPayload(
  sessionId: string,
  answers: IafCheckAnswers,
  contact: IafContactData,
  evaluation: IafEvaluationResult
): N8nLeadPayload {
  const marketing = getMarketingParams();
  const now = new Date().toISOString();
  const sourcePage = typeof window !== 'undefined' ? window.location.href : 'https://kathiago.ch/programme/finanzberater-iaf/';

  const leadCategory = (evaluation.leadCategory?.toLowerCase() || 'warm') as 'hot' | 'warm' | 'nurture';

  return {
    event: 'iaf_lead_submission',
    meta: {
      check_session_id: sessionId,
      program: 'Dipl. Finanzberater/in IAF',
      program_code: 'finanzberater_iaf',
      source_page: sourcePage,
      submitted_at: now
    },
    qualification: {
      professional_situation: getProfessionalSituationCode(answers.current_professional_situation),
      existing_qualification: getExistingQualificationCode(answers.existing_qualification),
      current_advisory_topics: getAdvisoryTopicCodes(answers.current_advisory_topics),
      primary_motivation: getPrimaryMotivationCode(answers.primary_motivation),
      desired_start: getDesiredStartCode(answers.desired_start),
      preferred_format: getPreferredFormatCode(answers.preferred_format),
      financing_context: getFinancingContextCode(answers.financing_context)
    },
    qualification_labels: {
      professional_situation: answers.current_professional_situation,
      existing_qualification: answers.existing_qualification,
      current_advisory_topics: answers.current_advisory_topics,
      primary_motivation: answers.primary_motivation,
      desired_start: answers.desired_start,
      preferred_format: answers.preferred_format,
      financing_context: answers.financing_context
    },
    result: {
      result_category: evaluation.category,
      lead_category: leadCategory,
      score: evaluation.score
    },
    contact: {
      first_name: contact.first_name.trim(),
      last_name: contact.last_name.trim(),
      email: contact.email.trim(),
      phone: contact.phone.trim(),
      preferred_contact_time: contact.preferred_contact_time
    },
    marketing: {
      utm_source: marketing.utm_source,
      utm_medium: marketing.utm_medium,
      utm_campaign: marketing.utm_campaign,
      utm_content: marketing.utm_content,
      utm_term: marketing.utm_term,
      gclid: marketing.gclid,
      fbclid: marketing.fbclid
    }
  };
}
