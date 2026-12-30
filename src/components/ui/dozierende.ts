// Eine Liste für alle Seiten. Zahlen wie auf der IAF-Landingpage und im Pitchdeck.
export const dozierende = {
  kathir: { name: 'Kathirsan Kathirgamanathan', zahl: "4'200+", bild: '/img/dozierende/dozent-kathir.jpg' },
  tiago: { name: 'Tiago Garcia', zahl: "2'900+", bild: '/img/dozierende/dozent-tiago.jpg' },
  massimo: { name: 'Massimo Scandurro', zahl: "3'500+", bild: '/img/dozierende/dozent-massimo.jpg' },
  besir: { name: 'Besir Kastrati', zahl: "2'100+", bild: '/img/dozierende/dozent-besir.jpg' },
  boris: { name: 'Boris Vujtovic', zahl: "1'900+", bild: '/img/dozierende/dozent-boris.jpg' },
} as const;

export type DozentId = keyof typeof dozierende;
