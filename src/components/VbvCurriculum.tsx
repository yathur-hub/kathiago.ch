import { BriefcaseBusiness, House, Scale, Target, Users } from 'lucide-react';
import CurriculumTabs, { type CurriculumTopic } from './CurriculumTabs';

const topics: CurriculumTopic[] = [
  {
    title: 'Versicherungswirtschaft',
    subtitle: 'Wie Versicherungen funktionieren',
    icon: BriefcaseBusiness,
    description: 'Sie verstehen, wie die Versicherungsbranche wirtschaftet und wie sich der Markt entwickelt.',
    bullets: [
      'Grundlagen und wirtschaftliche Bedeutung von Versicherungen',
      'Formen des Risikotransfers',
      'Vergütung und Anreize im Vertrieb',
      'Akteure, Vertriebskanäle und aktuelle Marktentwicklungen',
    ],
  },
  {
    title: 'Rechtskenntnisse',
    subtitle: 'Gesetzlicher Rahmen und Kundenschutz',
    icon: Scale,
    description: 'Sie lernen die rechtlichen Grundlagen so kennen, wie Sie sie in der täglichen Beratung brauchen.',
    bullets: [
      'Pflichten gemäss Aufsichtsrecht der FINMA',
      'Das Versicherungsvertragsgesetz (VVG) in der Praxis',
      'Sorgfaltspflichten und Konsumentenschutz',
      'Haftungsfragen und rechtssichere Dokumentation',
    ],
  },
  {
    title: 'Sach- und Vermögensversicherung',
    subtitle: 'Werte richtig absichern',
    icon: House,
    description: 'Sie lernen, wie Sie das Eigentum und das Vermögen von Privat- und Firmenkunden richtig absichern.',
    bullets: [
      'Hausrat-, Gebäude-, Kasko- und Haftpflichtversicherungen',
      'Grundlagen des Risikomanagements',
      'Besondere Deckungen für Selbstständigerwerbende',
      'Bedarfsanalyse und Risikoszenarien',
    ],
  },
  {
    title: 'Personen- und Sozialversicherung',
    subtitle: 'Existenzsicherung und Altersvorsorge',
    icon: Users,
    description: 'Sie kennen das Schweizer Vorsorgesystem von der Altersvorsorge bis zum Krankheitsfall.',
    bullets: [
      'Das Dreisäulensystem im Detail (AHV/IV, BVG, Säulen 3a und 3b)',
      'Kranken- und Unfallversicherung (KVG und UVG)',
      'Lebensversicherungen zur Absicherung und zum Sparen',
      'Zusatzversicherungen und bedarfsgerechte Vorsorgeplanung',
    ],
  },
  {
    title: 'Prüfungsvorbereitung',
    subtitle: 'Simulation, Repetition und Vertiefung',
    icon: Target,
    description: 'Mit Simulationen und Fallarbeit bereiten Sie sich gezielt vor und gehen ruhiger an die Prüfung.',
    bullets: [
      'Simulation der schriftlichen Onlineprüfung von 120 Minuten',
      'Mündliches Prüfungstraining mit erfahrenen Experten',
      'Ausführliches Feedback zu Gesprächsführung und Methodik',
      'Gezielte Repetition schwieriger Themen',
    ],
  },
];

export default function VbvCurriculum() {
  return <CurriculumTabs topics={topics} footnote="Der Inhalt entspricht vollständig den offiziellen Anforderungen des VBV." />;
}
