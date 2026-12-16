import { getCollection, getEntry } from 'astro:content';

/**
 * ContentService acts as an abstraction layer between the UI and the data source.
 * Currently it uses Astro Content Collections (Markdown), but can be swapped for a CMS API.
 */
export const ContentService = {
  async getPrograms() {
    return [
      {
        id: "versicherungsvermittler-vbv",
        data: {
          title: "Versicherungsvermittler VBV",
          slug: "versicherungsvermittler-vbv",
          category: "Basisausbildung",
          seoTitle: "Versicherungsvermittler VBV Zertifizierung | Kathiago",
          metaDescription: "Der anerkannte Einstieg in die Versicherungsvermittlung mit praxisnaher Vorbereitung auf die Prüfung.",
          publishDate: new Date("2024-01-01"),
          ctaType: "primary" as const,
          ctaLabel: "Jetzt anmelden",
          hero: {
            title: "Versicherungsvermittler VBV",
            subtitle: "Der anerkannte Einstieg in die Schweizer Versicherungsbranche."
          },
          modules: [
            "Grundlagen der Versicherung",
            "Personenversicherungen",
            "Sach- und Vermögensversicherungen",
            "Rechtliche Grundlagen",
            "Kundenberatung und Verkauf"
          ],
          proofModuleType: "Prüfungsstruktur & Themenlandkarte"
        }
      },
      {
        id: "zert-vermoegensberater-kt",
        data: {
          title: "Vermögensberater KT",
          slug: "zert-vermoegensberater-kt",
          category: "Wealth Management",
          seoTitle: "Zert. Vermögensberater KT | Kathiago",
          metaDescription: "Kompakte Ausbildung in der Anlageberatung mit Fachnachweis gemäss FIDLEG.",
          publishDate: new Date("2024-01-01"),
          ctaType: "primary" as const,
          ctaLabel: "Teilnahme anfragen",
          hero: {
            title: "Zert. Vermögensberater KT",
            subtitle: "Kompakte Anlagekompetenz gemäss FIDLEG."
          },
          modules: [
            "Anlageprozess und Portfoliotheorie",
            "Finanzanalyse und Asset Allocation",
            "FIDLEG-Verhaltenspflichten",
            "Kundenprofil und Risikoanalyse"
          ],
          proofModuleType: "Lernpfad Flow"
        }
      },
      {
        id: "fidleg-verhaltensregeln",
        data: {
          title: "FIDLEG Verhaltensregeln",
          slug: "fidleg-verhaltensregeln",
          category: "Compliance",
          seoTitle: "FIDLEG Verhaltensregeln Kurs | Compliance für Berater",
          metaDescription: "Der Onlinekurs für Kundenberater, die ihre gesetzlichen Pflichten sicher erfüllen möchten.",
          publishDate: new Date("2024-01-01"),
          ctaType: "secondary" as const,
          ctaLabel: "Kurs buchen",
          hero: {
            title: "FIDLEG Verhaltensregeln",
            subtitle: "Rechtssicher beraten im neuen regulatorischen Umfeld."
          },
          modules: [
            "Informationspflichten",
            "Angemessenheit und Eignung",
            "Dokumentation und Rechenschaft",
            "Transparenz bei Retrozessionen"
          ],
          proofModuleType: "Compliance Quick-Scan"
        }
      },
      {
        id: "finanzberater-iaf",
        data: {
          title: "Finanzberater IAF",
          slug: "finanzberater-iaf",
          category: "Professional",
          seoTitle: "Finanzberater IAF Ausbildung | Kathiago",
          metaDescription: "Sie beraten Kunden in allen Finanzfragen und bereiten sich auf das IAF-Diplom vor.",
          publishDate: new Date("2024-01-01"),
          ctaType: "primary" as const,
          ctaLabel: "Lehrgang starten",
          hero: {
            title: "Finanzberater IAF",
            subtitle: "Ganzheitliche Beratungskompetenz für anspruchsvolle Privatkunden."
          },
          modules: [
            "Vorsorge und Versicherung",
            "Vermögensbildung",
            "Immobilien und Finanzierung",
            "Steuern und Recht"
          ],
          proofModuleType: "Lernpfad Flow"
        }
      },
      {
        id: "eidg-finanzplaner",
        data: {
          title: "Eidg. Finanzplaner",
          slug: "eidg-finanzplaner",
          category: "Expert",
          seoTitle: "Eidg. Finanzplaner/in mit Fachausweis | Kathiago",
          metaDescription: "Der Lehrgang für erfahrene Berater mit anspruchsvollen Mandaten.",
          publishDate: new Date("2024-01-01"),
          ctaType: "primary" as const,
          ctaLabel: "Aufnahme prüfen",
          hero: {
            title: "Eidg. Finanzplaner",
            subtitle: "Ganzheitliche Finanzplanung auf höchstem Niveau."
          },
          modules: [
            "Ganzheitliche Finanzplanung",
            "Planung über alle Lebensphasen",
            "Beratung von Unternehmern",
            "Nachfolge und Erbrecht"
          ],
          proofModuleType: "Lernpfad Flow"
        }
      }
    ];
  },

  async getProgramBySlug(slug: string) {
    const programs = await this.getPrograms();
    return programs.find(p => (p.data.slug || p.id) === slug);
  },

  async getBlogPosts() {
    return await getCollection('blog');
  },

  async getBlogPostsByCategory(category: string) {
    const posts = await getCollection('blog');
    return posts.filter(p => p.data.category === category);
  },

  async getRessourcen() {
    return await getCollection('ressourcen');
  },

  async getResources() {
    return await getCollection('resources');
  },

  async getResourcesByType(type: string) {
    const resources = await getCollection('resources');
    return resources.filter(r => r.data.type === type);
  },

  async getResearchReports() {
    return await getCollection('research');
  }
};
