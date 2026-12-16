import type { IafCheckAnswers, IafEvaluationResult, ResultCategory, LeadCategory } from './types';

export function evaluateIafCheck(answers: IafCheckAnswers): IafEvaluationResult {
  const {
    current_professional_situation,
    existing_qualification,
    current_advisory_topics,
    primary_motivation,
    desired_start,
    financing_context
  } = answers;

  // 1. Calculate numerical score (for internal routing & ranking)
  let score = 0;

  // Professional situation score
  const coreRoles = [
    'Versicherungsberater/in',
    'Vorsorgeberater/in',
    'Bank-/Kundenberater/in',
    'Finanzberater/in',
    'Selbstständig in der Finanzbranche'
  ];
  if (coreRoles.includes(current_professional_situation)) {
    score += 25;
  } else if (current_professional_situation === 'In Ausbildung / Berufseinstieg') {
    score += 15;
  } else {
    score += 10;
  }

  // Qualification score
  if (existing_qualification === 'VBV abgeschlossen') {
    score += 30;
  } else if (existing_qualification === 'VBV aktuell in Ausbildung') {
    score += 20;
  } else if (existing_qualification === 'Andere finanzspezifische Weiterbildung') {
    score += 20;
  } else if (existing_qualification === 'Ich bin mir nicht sicher') {
    score += 10;
  } else {
    score += 5;
  }

  // Timeline score
  if (desired_start === 'So bald wie möglich') {
    score += 25;
  } else if (desired_start === 'Innerhalb der nächsten 3 Monate') {
    score += 20;
  } else if (desired_start === 'Innerhalb von 3–6 Monaten') {
    score += 15;
  } else if (desired_start === 'Später als 6 Monate') {
    score += 5;
  } else {
    score += 5;
  }

  // Financing score
  if (
    financing_context === 'Ich finanziere sie selbst' ||
    financing_context === 'Mein Arbeitgeber beteiligt sich' ||
    financing_context === 'Mein Arbeitgeber übernimmt sie voraussichtlich'
  ) {
    score += 20;
  } else if (financing_context === 'Ich möchte das zuerst mit meinem Arbeitgeber klären') {
    score += 10;
  } else {
    score += 5;
  }

  // 2. Determine Result Category
  let category: ResultCategory;

  if (existing_qualification === 'VBV abgeschlossen' && coreRoles.includes(current_professional_situation)) {
    category = 'Sehr gute Ausgangslage';
  } else if (
    existing_qualification === 'VBV abgeschlossen' ||
    existing_qualification === 'Andere finanzspezifische Weiterbildung' ||
    (existing_qualification === 'VBV aktuell in Ausbildung' && coreRoles.includes(current_professional_situation))
  ) {
    category = 'Gute Ausgangslage';
  } else if (
    existing_qualification === 'Noch keine entsprechende Qualifikation' ||
    existing_qualification === 'Ich bin mir nicht sicher'
  ) {
    if (coreRoles.includes(current_professional_situation)) {
      category = 'Grundsätzlich passend – persönliche Voraussetzungen prüfen';
    } else {
      category = 'Ein vorgelagerter Weiterbildungsschritt könnte sinnvoll sein';
    }
  } else {
    category = 'Grundsätzlich passend – persönliche Voraussetzungen prüfen';
  }

  // 3. Determine Internal Lead Category (HOT / WARM / NURTURE)
  let leadCategory: LeadCategory = 'WARM';

  const isHighIntentTimeline =
    desired_start === 'So bald wie möglich' || desired_start === 'Innerhalb der nächsten 3 Monate';
  const isClarifiedFinancing =
    financing_context === 'Ich finanziere sie selbst' ||
    financing_context === 'Mein Arbeitgeber beteiligt sich' ||
    financing_context === 'Mein Arbeitgeber übernimmt sie voraussichtlich';

  if (
    coreRoles.includes(current_professional_situation) &&
    (existing_qualification === 'VBV abgeschlossen' || existing_qualification === 'Andere finanzspezifische Weiterbildung') &&
    isHighIntentTimeline &&
    isClarifiedFinancing
  ) {
    leadCategory = 'HOT';
  } else if (
    desired_start === 'Später als 6 Monate' ||
    desired_start === 'Ich informiere mich aktuell erst' ||
    existing_qualification === 'Noch keine entsprechende Qualifikation'
  ) {
    leadCategory = 'NURTURE';
  } else {
    leadCategory = 'WARM';
  }

  // 4. Personalized Result Text: DEINE AUSGANGSLAGE
  let ausgangslageText = '';
  // Anzeigeformen: Die Antwortwerte selbst gehen unverändert an n8n und eignen sich nicht für Fliesstext.
  const roleSentences: Record<string, string> = {
    'Selbstständig in der Finanzbranche': 'Du bist selbstständig in der Finanzbranche',
    'In Ausbildung / Berufseinstieg': 'Du stehst am Anfang deiner beruflichen Laufbahn',
    'Andere Tätigkeit': 'Du arbeitest heute in einer anderen Tätigkeit'
  };
  const roleSentence = current_professional_situation
    ? roleSentences[current_professional_situation] ?? `Du arbeitest als ${current_professional_situation}`
    : 'Du arbeitest in der Finanzbranche';

  if (existing_qualification === 'VBV abgeschlossen') {
    ausgangslageText = `${roleSentence} und bringst mit dem VBV-Abschluss eine sehr gute Grundlage für den Lehrgang mit.`;
  } else if (existing_qualification === 'VBV aktuell in Ausbildung') {
    ausgangslageText = `${roleSentence} und absolvierst zurzeit die VBV-Ausbildung. Damit planst du frühzeitig, wie es danach weitergeht.`;
  } else if (existing_qualification === 'Andere finanzspezifische Weiterbildung') {
    ausgangslageText = `${roleSentence} und hast bereits eine Weiterbildung im Finanzbereich absolviert. Das erleichtert dir den Einstieg in den IAF-Lehrgang.`;
  } else if (existing_qualification === 'Noch keine entsprechende Qualifikation') {
    ausgangslageText = `${roleSentence} und möchtest dir fundiertes Wissen im Finanzbereich aufbauen.`;
  } else {
    ausgangslageText = `${roleSentence} und möchtest herausfinden, welche Weiterbildung in der Finanzberatung zu dir passt.`;
  }

  // 5. Personalized Result Text: DEIN ENTWICKLUNGSPOTENZIAL
  // Identify missing or growth areas from topics
  const allCoreTopics = ['Versicherungen', 'Vorsorge', 'Vermögen / Anlagen', 'Steuern', 'Immobilien / Finanzierung'];
  const coveredTopics = current_advisory_topics || [];
  const missingTopics = allCoreTopics.filter((t) => !coveredTopics.includes(t as any));

  let entwicklungspotenzialText = '';
  const goalSentences: Record<string, string> = {
    'Meine Kunden ganzheitlicher beraten': 'Du möchtest deine Kunden ganzheitlicher beraten. ',
    'Meine fachliche Kompetenz erweitern': 'Du möchtest dein Fachwissen erweitern. ',
    'Den IAF-Abschluss erwerben': 'Du möchtest den IAF-Abschluss erwerben. ',
    'Mich beruflich weiterentwickeln': 'Du möchtest dich beruflich weiterentwickeln. ',
    'Mich auf den eidg. Finanzplaner vorbereiten': 'Du möchtest dich auf den eidg. Finanzplaner vorbereiten. ',
    'Mein eigenes Beratungsangebot ausbauen': 'Du möchtest dein eigenes Beratungsangebot ausbauen. ',
    'Ich orientiere mich aktuell noch': 'Du orientierst dich im Moment noch. '
  };
  if (primary_motivation) {
    entwicklungspotenzialText += goalSentences[primary_motivation] ?? '';
  }

  if (coveredTopics.includes('Noch keine Beratungstätigkeit') || coveredTopics.length === 0) {
    entwicklungspotenzialText +=
      'Im Lehrgang erarbeitest du dir von Grund auf Wissen zu Vermögen, Vorsorge, Steuern, Versicherungen und Immobilien.';
  } else if (missingTopics.length > 0 && missingTopics.length <= 3) {
    entwicklungspotenzialText += `Wenn du dein Angebot um die folgenden Themen erweiterst, kannst du neue Mandate gewinnen: ${missingTopics.map((t) => t.replace(' / ', ' und ')).join(', ')}.`;
  } else if (coveredTopics.includes('Versicherungen') && coveredTopics.includes('Vorsorge')) {
    entwicklungspotenzialText +=
      'Mit Wissen zu Vermögen, Steuern und Immobilien ergänzt du dein heutiges Profil und kannst Kunden über die Absicherung von Risiken hinaus begleiten.';
  } else {
    entwicklungspotenzialText +=
      'Wenn du alle fünf Fachbereiche verbindest, gewinnst du Sicherheit in komplexen Mandaten.';
  }

  if (primary_motivation === 'Mich auf den eidg. Finanzplaner vorbereiten') {
    entwicklungspotenzialText +=
      ' Der IAF-Lehrgang ist eine gute Vorstufe zum eidg. Fachausweis. Der Bund kann bis zu 50 % der Kurskosten übernehmen.';
  }

  // 6. Personalized Result Text: DEIN NÄCHSTER SCHRITT
  let naechsterSchrittText = '';
  if (existing_qualification === 'VBV abgeschlossen') {
    naechsterSchrittText =
      'Der Lehrgang passt grundsätzlich gut zu deinen Zielen. Wir empfehlen dir, die Voraussetzungen und den Kursstart in einem persönlichen Gespräch mit uns zu klären.';
  } else if (
    existing_qualification === 'Noch keine entsprechende Qualifikation' ||
    existing_qualification === 'Ich bin mir nicht sicher'
  ) {
    naechsterSchrittText =
      'Wir sollten zuerst prüfen, welche Weiterbildung für dich am sinnvollsten ist. Im persönlichen Gespräch zeigen wir dir den passenden Weg.';
  } else {
    naechsterSchrittText =
      'Nach deinen Angaben passt der Lehrgang grundsätzlich gut zu dir. Im persönlichen Gespräch klären wir deine Vorkenntnisse und das passende Format.';
  }

  return {
    category,
    ausgangslageText,
    entwicklungspotenzialText,
    naechsterSchrittText,
    leadCategory,
    score
  };
}

/**
 * Anzeigetexte der Ergebniskategorien. Die Kategoriewerte selbst sind Teil des
 * Datenvertrags mit n8n und dürfen nicht geändert werden.
 */
export const CATEGORY_LABELS: Record<ResultCategory, string> = {
  'Sehr gute Ausgangslage': 'Sehr gute Ausgangslage',
  'Gute Ausgangslage': 'Gute Ausgangslage',
  'Grundsätzlich passend – persönliche Voraussetzungen prüfen': 'Grundsätzlich passend, Voraussetzungen persönlich klären',
  'Ein vorgelagerter Weiterbildungsschritt könnte sinnvoll sein': 'Eine andere Weiterbildung könnte vorher sinnvoll sein'
};
