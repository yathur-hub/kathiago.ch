import type {
  ProfessionalSituation,
  ExistingQualification,
  AdvisoryTopic,
  PrimaryMotivation,
  DesiredStart,
  PreferredFormat,
  FinancingContext
} from './types';

/**
 * Question metadata conforming to Section 4:
 * 1 professional_situation
 * 2 existing_qualification
 * 3 current_advisory_topics
 * 4 primary_motivation
 * 5 desired_start
 * 6 preferred_format
 * 7 financing_context
 */
export interface QuestionMeta {
  number: number;
  id: string;
  name: string;
}

export const QUESTIONS_META: Record<number, QuestionMeta> = {
  1: { number: 1, id: 'professional_situation', name: 'Berufliche Ausgangslage' },
  2: { number: 2, id: 'existing_qualification', name: 'Bisherige Qualifikation' },
  3: { number: 3, id: 'current_advisory_topics', name: 'Aktuelle Beratungsthemen' },
  4: { number: 4, id: 'primary_motivation', name: 'Primäre Motivation' },
  5: { number: 5, id: 'desired_start', name: 'Gewünschter Start' },
  6: { number: 6, id: 'preferred_format', name: 'Bevorzugtes Lernformat' },
  7: { number: 7, id: 'financing_context', name: 'Finanzierungskontext' }
};

/**
 * FRAGE 1: professional_situation
 * Codes: insurance_advisor, pension_advisor, bank_advisor, financial_advisor,
 *        self_employed_finance, student_entry, other
 */
export const PROFESSIONAL_SITUATION_CODES: Record<ProfessionalSituation, string> = {
  'Versicherungsberater/in': 'insurance_advisor',
  'Vorsorgeberater/in': 'pension_advisor',
  'Bank-/Kundenberater/in': 'bank_advisor',
  'Finanzberater/in': 'financial_advisor',
  'Selbstständig in der Finanzbranche': 'self_employed_finance',
  'In Ausbildung / Berufseinstieg': 'student_entry',
  'Andere Tätigkeit': 'other'
};

/**
 * FRAGE 2: existing_qualification
 * Codes: vbv_completed, vbv_in_progress, other_finance_qualification,
 *        no_qualification, unsure
 */
export const EXISTING_QUALIFICATION_CODES: Record<ExistingQualification, string> = {
  'VBV abgeschlossen': 'vbv_completed',
  'VBV aktuell in Ausbildung': 'vbv_in_progress',
  'Andere finanzspezifische Weiterbildung': 'other_finance_qualification',
  'Noch keine entsprechende Qualifikation': 'no_qualification',
  'Ich bin mir nicht sicher': 'unsure'
};

/**
 * FRAGE 3: current_advisory_topics (Multiple Choice)
 * Codes: insurance, pension, investments, tax, real_estate_financing,
 *        financial_planning, no_advisory_activity
 */
export const ADVISORY_TOPIC_CODES: Record<AdvisoryTopic, string> = {
  'Versicherungen': 'insurance',
  'Vorsorge': 'pension',
  'Vermögen / Anlagen': 'investments',
  'Steuern': 'tax',
  'Immobilien / Finanzierung': 'real_estate_financing',
  'Finanzplanung': 'financial_planning',
  'Noch keine Beratungstätigkeit': 'no_advisory_activity'
};

/**
 * FRAGE 4: primary_motivation
 * Codes: holistic_advice, expand_expertise, obtain_iaf, career_development,
 *        prepare_financial_planner, expand_own_business, orientation
 */
export const PRIMARY_MOTIVATION_CODES: Record<PrimaryMotivation, string> = {
  'Meine Kunden ganzheitlicher beraten': 'holistic_advice',
  'Meine fachliche Kompetenz erweitern': 'expand_expertise',
  'Den IAF-Abschluss erwerben': 'obtain_iaf',
  'Mich beruflich weiterentwickeln': 'career_development',
  'Mich auf den eidg. Finanzplaner vorbereiten': 'prepare_financial_planner',
  'Mein eigenes Beratungsangebot ausbauen': 'expand_own_business',
  'Ich orientiere mich aktuell noch': 'orientation'
};

/**
 * FRAGE 5: desired_start
 * Codes: asap, within_3_months, 3_to_6_months, later_than_6_months, information_only
 */
export const DESIRED_START_CODES: Record<DesiredStart, string> = {
  'So bald wie möglich': 'asap',
  'Innerhalb der nächsten 3 Monate': 'within_3_months',
  'Innerhalb von 3–6 Monaten': '3_to_6_months',
  'Später als 6 Monate': 'later_than_6_months',
  'Ich informiere mich aktuell erst': 'information_only'
};

/**
 * FRAGE 6: preferred_format
 * Codes: presence, hybrid, both, unsure
 */
export const PREFERRED_FORMAT_CODES: Record<PreferredFormat, string> = {
  'Präsenz': 'presence',
  'Hybrid': 'hybrid',
  'Beide Optionen sind möglich': 'both',
  'Noch unsicher': 'unsure'
};

/**
 * FRAGE 7: financing_context
 * Codes: self_funded, employer_contribution, employer_likely_full,
 *        need_employer_clarification, open
 */
export const FINANCING_CONTEXT_CODES: Record<FinancingContext, string> = {
  'Ich finanziere sie selbst': 'self_funded',
  'Mein Arbeitgeber beteiligt sich': 'employer_contribution',
  'Mein Arbeitgeber übernimmt sie voraussichtlich': 'employer_likely_full',
  'Ich möchte das zuerst mit meinem Arbeitgeber klären': 'need_employer_clarification',
  'Noch offen': 'open'
};

/**
 * Helpers to get normalized answer code or string for each question
 */
export function getProfessionalSituationCode(val: string): string {
  return PROFESSIONAL_SITUATION_CODES[val as ProfessionalSituation] || 'other';
}

export function getExistingQualificationCode(val: string): string {
  return EXISTING_QUALIFICATION_CODES[val as ExistingQualification] || 'unsure';
}

export function getAdvisoryTopicCodes(topics: AdvisoryTopic[]): string[] {
  return topics.map((t) => ADVISORY_TOPIC_CODES[t] || 'no_advisory_activity');
}

export function getPrimaryMotivationCode(val: string): string {
  return PRIMARY_MOTIVATION_CODES[val as PrimaryMotivation] || 'orientation';
}

export function getDesiredStartCode(val: string): string {
  return DESIRED_START_CODES[val as DesiredStart] || 'information_only';
}

export function getPreferredFormatCode(val: string): string {
  return PREFERRED_FORMAT_CODES[val as PreferredFormat] || 'unsure';
}

export function getFinancingContextCode(val: string): string {
  return FINANCING_CONTEXT_CODES[val as FinancingContext] || 'open';
}
