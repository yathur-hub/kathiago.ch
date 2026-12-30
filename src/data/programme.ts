// Eine Quelle für Karten auf Startseite, Programme-Übersicht und Menü.
// Stufen wie im Kathiago-Pitchdeck (K06): 1 VBV, 2 FIDLEG und KT, 3 IAF, 4 Finanzplaner.
export interface Programm {
  slug: string;
  stufe: string;
  titel: string;
  text: string;
  eckdaten: string;
  preis: string;
}

export const programme: Programm[] = [
  {
    slug: 'versicherungsvermittler-vbv',
    stufe: 'Stufe 1 · Einstieg',
    titel: 'Versicherungsvermittler VBV',
    text: 'Der Einstieg in den Beruf. Vier Module, drei schriftliche Prüfungen und die mündliche in Bern.',
    eckdaten: '13 Präsenztage',
    preis: "CHF 3'000",
  },
  {
    slug: 'zert-vermoegensberater-kt',
    stufe: 'Stufe 2 · Beraterregister',
    titel: 'Zert. Vermögensberater KT',
    text: 'Der Nachweis der Fachkenntnisse nach Art. 6 FIDLEG. Kurs digital oder vor Ort, Prüfung digital von überall.',
    eckdaten: 'Digital oder 4 Tage',
    preis: "CHF 2'300",
  },
  {
    slug: 'fidleg-verhaltensregeln',
    stufe: 'Stufe 2 · Beraterregister',
    titel: 'FIDLEG Verhaltensregeln',
    text: 'Der Nachweis der Verhaltensregeln nach Art. 7–20 FIDLEG. Dazu der Refresher für alle, die schon eingetragen sind.',
    eckdaten: '4 Stunden live online',
    preis: 'CHF 250',
  },
  {
    slug: 'finanzberater-iaf',
    stufe: 'Stufe 3 · Ganzheitlich beraten',
    titel: 'Dipl. Finanzberater IAF',
    text: 'Vermögen, Immobilien, Vorsorge und Steuern aus einem Guss. 16 Präsenztage in Wallisellen.',
    eckdaten: '16 Präsenztage',
    preis: "CHF 5'900",
  },
  {
    slug: 'eidg-finanzplaner',
    stufe: 'Stufe 4 · Finanzplanung',
    titel: 'Eidg. Finanzplaner',
    text: 'Der eidgenössische Fachausweis. Vorbereitung mit dem IAF bei uns, Lehrgang bei unserem exklusiven Partner Mendo.',
    eckdaten: 'Mit Partner Mendo',
    preis: 'Bis 50 % Bundesbeitrag',
  },
];
