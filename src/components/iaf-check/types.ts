export type ProfessionalSituation =
  | 'Versicherungsberater/in'
  | 'Vorsorgeberater/in'
  | 'Bank-/Kundenberater/in'
  | 'Finanzberater/in'
  | 'Selbstständig in der Finanzbranche'
  | 'In Ausbildung / Berufseinstieg'
  | 'Andere Tätigkeit';

export type ExistingQualification =
  | 'VBV abgeschlossen'
  | 'VBV aktuell in Ausbildung'
  | 'Andere finanzspezifische Weiterbildung'
  | 'Noch keine entsprechende Qualifikation'
  | 'Ich bin mir nicht sicher';

export type AdvisoryTopic =
  | 'Versicherungen'
  | 'Vorsorge'
  | 'Vermögen / Anlagen'
  | 'Steuern'
  | 'Immobilien / Finanzierung'
  | 'Finanzplanung'
  | 'Noch keine Beratungstätigkeit';

export type PrimaryMotivation =
  | 'Meine Kunden ganzheitlicher beraten'
  | 'Meine fachliche Kompetenz erweitern'
  | 'Den IAF-Abschluss erwerben'
  | 'Mich beruflich weiterentwickeln'
  | 'Mich auf den eidg. Finanzplaner vorbereiten'
  | 'Mein eigenes Beratungsangebot ausbauen'
  | 'Ich orientiere mich aktuell noch';

export type DesiredStart =
  | 'So bald wie möglich'
  | 'Innerhalb der nächsten 3 Monate'
  | 'Innerhalb von 3–6 Monaten'
  | 'Später als 6 Monate'
  | 'Ich informiere mich aktuell erst';

export type PreferredFormat =
  | 'Präsenz'
  | 'Hybrid'
  | 'Beide Optionen sind möglich'
  | 'Noch unsicher';

export type FinancingContext =
  | 'Ich finanziere sie selbst'
  | 'Mein Arbeitgeber beteiligt sich'
  | 'Mein Arbeitgeber übernimmt sie voraussichtlich'
  | 'Ich möchte das zuerst mit meinem Arbeitgeber klären'
  | 'Noch offen';

export type PreferredContactTime =
  | 'Morgens'
  | 'Mittags'
  | 'Nachmittags'
  | 'Abends'
  | 'Flexibel';

export type ResultCategory =
  | 'Sehr gute Ausgangslage'
  | 'Gute Ausgangslage'
  | 'Grundsätzlich passend – persönliche Voraussetzungen prüfen'
  | 'Ein vorgelagerter Weiterbildungsschritt könnte sinnvoll sein';

export type LeadCategory = 'HOT' | 'WARM' | 'NURTURE';

export interface IafCheckAnswers {
  current_professional_situation: ProfessionalSituation | '';
  existing_qualification: ExistingQualification | '';
  current_advisory_topics: AdvisoryTopic[];
  primary_motivation: PrimaryMotivation | '';
  desired_start: DesiredStart | '';
  preferred_format: PreferredFormat | '';
  financing_context: FinancingContext | '';
}

export interface IafContactData {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  preferred_contact_time: PreferredContactTime | '';
  privacy_accepted: boolean;
  _gotcha: string;
}

export interface IafEvaluationResult {
  category: ResultCategory;
  ausgangslageText: string;
  entwicklungspotenzialText: string;
  naechsterSchrittText: string;
  leadCategory: LeadCategory;
  score: number;
}
