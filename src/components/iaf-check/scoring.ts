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
  const roleName = current_professional_situation ? current_professional_situation : 'in der Finanzbranche';

  if (existing_qualification === 'VBV abgeschlossen') {
    ausgangslageText = `Du arbeitest als ${roleName} und bringst mit deinem VBV-Abschluss ein ideales Fundament mit, um deine Beratungskompetenz auf die nächste Stufe zu heben.`;
  } else if (existing_qualification === 'VBV aktuell in Ausbildung') {
    ausgangslageText = `Du bist als ${roleName} tätig und absolvierst aktuell die VBV-Ausbildung. Damit planst du deinen nächsten Qualifikationsschritt vorausschauend.`;
  } else if (existing_qualification === 'Andere finanzspezifische Weiterbildung') {
    ausgangslageText = `Du bringst bereits berufliche Erfahrung als ${roleName} sowie finanzspezifische Weiterbildungskenntnisse mit, was dir den Einstieg in den IAF-Lehrgang spürbar erleichtert.`;
  } else if (existing_qualification === 'Noch keine entsprechende Qualifikation') {
    ausgangslageText = `Du bist aktuell als ${roleName} tätig und möchtest deine Kompetenzen im Finanzbereich strukturiert und fundiert aufbauen.`;
  } else {
    ausgangslageText = `Du bist als ${roleName} tätig und möchtest deine individuellen Weiterbildungsmöglichkeiten im Bereich der ganzheitlichen Finanzberatung prüfen.`;
  }

  // 5. Personalized Result Text: DEIN ENTWICKLUNGSPOTENZIAL
  // Identify missing or growth areas from topics
  const allCoreTopics = ['Versicherungen', 'Vorsorge', 'Vermögen / Anlagen', 'Steuern', 'Immobilien / Finanzierung'];
  const coveredTopics = current_advisory_topics || [];
  const missingTopics = allCoreTopics.filter((t) => !coveredTopics.includes(t as any));

  let entwicklungspotenzialText = '';
  if (primary_motivation) {
    entwicklungspotenzialText += `Dein Ziel ist es, ${primary_motivation.toLowerCase()}. `;
  }

  if (coveredTopics.includes('Noch keine Beratungstätigkeit') || coveredTopics.length === 0) {
    entwicklungspotenzialText +=
      'Mit dem Dipl. Finanzberater IAF baust du von Grund auf eine vernetzte Beratungskompetenz in den fünf Kernbereichen Vermögen, Vorsorge, Steuern, Versicherungen und Immobilien auf.';
  } else if (missingTopics.length > 0 && missingTopics.length <= 3) {
    entwicklungspotenzialText += `Besonders die gezielte Erweiterung um ${missingTopics.join(' und ')} kann dein heutiges Beratungsprofil entscheidend stärken und neue Beratungsmandate erschliessen.`;
  } else if (coveredTopics.includes('Versicherungen') && coveredTopics.includes('Vorsorge')) {
    entwicklungspotenzialText +=
      'Besonders die Vernetzung von Vermögen, Steuern und Immobilien kann dein heutiges Profil sinnvoll erweitern und dir ermöglichen, Kunden über die reine Risikoabsicherung hinaus ganzheitlich zu begleiten.';
  } else {
    entwicklungspotenzialText +=
      'Durch die vertiefte Verknüpfung aller fünf Fachdisziplinen gewinnst du spürbar an Sicherheit in komplexen Mandaten und hebst dich klar von reinen Produktvermittlern ab.';
  }

  if (primary_motivation === 'Mich auf den eidg. Finanzplaner vorbereiten') {
    entwicklungspotenzialText +=
      ' Der IAF-Lehrgang gilt dabei als optimale, nahtlose Vorstufe zum eidg. Diplom mit 50 % Bundesbeiträgen.';
  }

  // 6. Personalized Result Text: DEIN NÄCHSTER SCHRITT
  let naechsterSchrittText = '';
  if (existing_qualification === 'VBV abgeschlossen') {
    naechsterSchrittText =
      'Der Dipl. Finanzberater/in IAF passt grundsätzlich gut zu deiner Zielsetzung. Im nächsten Schritt empfehlen wir, deine Ausgangslage, die formalen Voraussetzungen und den passenden Kursstart persönlich mit Kathiago zu klären.';
  } else if (
    existing_qualification === 'Noch keine entsprechende Qualifikation' ||
    existing_qualification === 'Ich bin mir nicht sicher'
  ) {
    naechsterSchrittText =
      'Für deine aktuelle Ausgangslage sollte zuerst geprüft werden, welcher Weiterbildungsschritt für dich am sinnvollsten ist. Kathiago kann dir im persönlichen Gespräch den passenden Weg aufzeigen.';
  } else {
    naechsterSchrittText =
      'Auf Basis deiner Angaben passt der Lehrgang grundsätzlich gut zu deiner aktuellen Ausgangslage. Im persönlichen Gespräch klären wir deine Details, die Anrechnung deiner Vorkenntnisse sowie das für dich optimale Lernformat.';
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
