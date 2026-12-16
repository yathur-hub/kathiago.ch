import { ChartColumn, ChartPie, ChartSpline, GraduationCap } from 'lucide-react';
import CurriculumTabs, { type CurriculumTopic } from './CurriculumTabs';

const topics: CurriculumTopic[] = [
  {
    title: 'Grundlagen und Analyse',
    subtitle: 'Basis des Portfoliomanagements',
    meta: '7 Lektionen',
    icon: ChartColumn,
    description: 'Sie leiten ein Risikoprofil fundiert her und analysieren Zinsanlagen und Aktien anhand klarer Kennzahlen.',
    bullets: [
      'Risikoprofil des Kunden herleiten und strukturieren',
      'Zinsanlagen verstehen (Obligationen, Geldmarktinstrumente)',
      'Aktienanalyse und grundlegende Kennzahlen',
      'Zusammenhang zwischen Rendite, Risiko und Liquidität',
    ],
  },
  {
    title: 'Kollektive Anlagen',
    subtitle: 'Diversifikation und Anlagefonds',
    meta: '7 Lektionen',
    icon: ChartPie,
    description: 'Sie lernen, wie kollektive Kapitalanlagen funktionieren und wie Sie Portfolios mit der Asset Allocation strategisch aufbauen.',
    bullets: [
      'Rechtliche Strukturen und Arten von Anlagefonds',
      'Kosten analysieren (TER, Ausgabe- und Rücknahmespesen)',
      'Strategische und taktische Asset Allocation',
      'Diversifikation in der praktischen Anwendung',
    ],
  },
  {
    title: 'Strukturierte Produkte',
    subtitle: 'Funktionsweise und Auszahlungsprofile',
    meta: '7 Lektionen',
    icon: ChartSpline,
    description: 'Sie verstehen den Aufbau strukturierter Produkte, lesen Auszahlungsdiagramme und erklären die Produktlogik verständlich.',
    bullets: [
      'Grundtypen: Kapitalschutz, Renditeoptimierung und Partizipation',
      'Auszahlungsdiagramme lesen und interpretieren',
      'Szenarien unter verschiedenen Marktbedingungen analysieren',
      'Chancen und Risiken im Kundengespräch verständlich vermitteln',
    ],
  },
  {
    title: 'Integration und Vorbereitung',
    subtitle: 'Praxistransfer und Prüfung',
    meta: '7 Lektionen',
    icon: GraduationCap,
    description: 'Sie führen Ihr Wissen zusammen und bereiten sich mit realen Praxisfällen und Prüfungssimulationen auf den Nachweis vor.',
    bullets: [
      'Fallstudien und praktische Anlageempfehlungen',
      'Einordnung der Fachkenntnisse gemäss Art. 6 FIDLEG',
      'Prüfungssimulation und Besprechung von Beispielfragen',
      'Tipps für das Zeitfenster der Onlineprüfung',
    ],
  },
];

export default function KtCurriculum() {
  return <CurriculumTabs topics={topics} footnote="Der ganze Lehrgang umfasst 28 Lektionen und lässt sich gut neben dem Beruf absolvieren." />;
}
