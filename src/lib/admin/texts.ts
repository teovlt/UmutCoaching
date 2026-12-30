// Fields of /admin › Textes (D56): one tab per public page. The starting texts
// are in src/i18n/pages.ts, under the same names. Each field exists in the
// three languages: "fr.heroLead", "en.heroLead", "tr.heroLead".
import type { PageKey } from "../../i18n/pages";
import type { FieldDef } from "./schemas";

interface TextSpec {
  key: string;
  label: string;
  /** text: one line; textarea: paragraph(s); lines: a list, one item per line */
  kind?: "text" | "textarea" | "lines";
  rows?: number;
  help?: string;
  tip?: string;
  group?: { title: string; text?: string };
}

const perLine = "Un élément par ligne (appuyez sur Entrée pour passer à la ligne).";

/** Title and text of a numbered step, plus its list on /methode */
const step = (n: number, list = false): TextSpec[] => [
  { key: `step${n}Title`, label: `Étape ${n} : titre` },
  { key: `step${n}Text`, label: `Étape ${n} : texte`, kind: "textarea", rows: 3 },
  ...(list ? [{ key: `step${n}Items`, label: `Étape ${n} : petite liste`, kind: "lines" as const, rows: 3, help: perLine }] : []),
];

export const textSpecs: Record<PageKey, TextSpec[]> = {
  accueil: [
    {
      key: "heroWords",
      label: "Le slogan",
      kind: "lines",
      rows: 3,
      group: { title: "Tout en haut", text: "La première chose que voient les visiteurs." },
      help: "Un mot par ligne, 3 mots courts. Le deuxième s’affiche en bleu.",
      tip: "Affiché en très gros : gardez des mots courts, sinon ils débordent sur téléphone. Il est repris en bas de la page « À propos ».",
    },
    { key: "heroSubtitle", label: "La phrase sous le slogan" },
    {
      key: "heroLead",
      label: "Le texte de présentation",
      kind: "textarea",
      rows: 4,
      help: "Gardez {zone} : il est remplacé par la zone réglée dans « Infos du site ».",
    },
    { key: "heroWeeksText", label: "Petit texte sous le nombre de semaines", kind: "textarea", rows: 2 },
    { key: "heroReplyText", label: "Petit texte sous le délai de réponse", kind: "textarea", rows: 2 },
    { key: "servicesTitle", label: "Titre", group: { title: "Section « Services »", text: "Au-dessus des cartes de vos offres." } },
    { key: "servicesLead", label: "Texte", kind: "textarea", rows: 2 },
    { key: "methodTitle", label: "Titre", group: { title: "Section « Méthode »", text: "Les trois étapes, à côté de la fiche de suivi." } },
    ...step(1),
    ...step(2),
    ...step(3),
    {
      key: "reviewsTitle",
      label: "Titre des avis",
      group: { title: "Avis et vidéos", text: "Ces sections n’apparaissent que si vous avez des avis ou des vidéos." },
    },
    { key: "videosTitle", label: "Titre des vidéos" },
    { key: "videosLead", label: "Texte des vidéos", kind: "textarea", rows: 2 },
    { key: "socialsTitle", label: "Titre de l’encadré des réseaux" },
    { key: "socialsLead", label: "Texte de l’encadré des réseaux", kind: "textarea", rows: 2 },
    {
      key: "faqTitle",
      label: "Titre",
      group: {
        title: "Questions fréquentes",
        text: "Affiché aussi sur les pages des services. Les questions elles-mêmes sont dans la rubrique « Questions fréquentes ».",
      },
    },
    { key: "faqAskTitle", label: "Titre de l’encadré à côté" },
    { key: "faqAskText", label: "Texte de l’encadré à côté", kind: "textarea", rows: 2 },
    {
      key: "ctaTitle",
      label: "La phrase d’invitation",
      kind: "textarea",
      rows: 2,
      group: { title: "Bandeau noir du bas", text: "Affiché en bas de presque toutes les pages, au-dessus du bouton de rendez-vous." },
    },
  ],
  "a-propos": [
    { key: "factsTitle", label: "Titre de votre fiche (lieu, formats, langues…)", group: { title: "Les autres textes de la page" } },
    { key: "gymTitle", label: "Titre des photos à la salle" },
    { key: "methodText", label: "Résumé de votre méthode", kind: "textarea", rows: 3 },
  ],
  methode: [
    { key: "heading", label: "Titre de la page", group: { title: "Haut de la page" } },
    { key: "lead", label: "Introduction", kind: "textarea", rows: 3 },
    { key: "journeyTitle", label: "Titre", group: { title: "Le parcours", text: "Les cinq étapes, du premier message au suivi." } },
    ...step(1),
    ...step(2, true),
    ...step(3, true),
    ...step(4),
    ...step(5),
    { key: "sheetTitle", label: "Titre", group: { title: "Le suivi", text: "À côté de l’image de la fiche de suivi." } },
    { key: "sheetText", label: "Texte", kind: "textarea", rows: 3 },
    { key: "sheetChecks", label: "Titre de la liste" },
    { key: "sheetItems", label: "La liste", kind: "lines", rows: 4, help: perLine },
    { key: "deckTitle", label: "Titre", group: { title: "Ce que vous proposez", text: "Les deux listes côte à côte." } },
    { key: "youGet", label: "Première liste : titre" },
    { key: "youGetItems", label: "Première liste", kind: "lines", rows: 6, help: perLine },
    { key: "youDont", label: "Deuxième liste : titre" },
    { key: "youDontItems", label: "Deuxième liste", kind: "lines", rows: 4, help: perLine },
    { key: "forTitle", label: "Titre", group: { title: "Pour qui" } },
    { key: "forLevel", label: "Texte", kind: "textarea", rows: 3 },
    { key: "forGoals", label: "Titre des objectifs" },
    { key: "goals", label: "Les objectifs", kind: "lines", rows: 5, help: perLine },
  ],
  services: [
    {
      key: "heading",
      label: "Titre de la page",
      group: { title: "Haut de la page", text: "Le contenu des offres se modifie dans la rubrique « Services »." },
    },
    { key: "lead", label: "Introduction", kind: "textarea", rows: 3 },
  ],
  reserver: [
    { key: "heading", label: "Titre de la page", group: { title: "Haut de la page" } },
    { key: "lead", label: "Introduction", kind: "textarea", rows: 3 },
    { key: "formTitle", label: "Titre du formulaire", group: { title: "Le formulaire" } },
    { key: "successTitle", label: "Titre du remerciement, une fois la demande envoyée" },
    { key: "successText", label: "Texte du remerciement", kind: "textarea", rows: 3 },
    { key: "step1Title", label: "Étape 1 : titre", group: { title: "Les étapes", text: "Ce qui se passe après la demande." } },
    ...step(1).slice(1),
    ...step(2),
    ...step(3),
  ],
};

export interface TextScreen {
  page: PageKey;
  /** Address of the tab in /admin */
  href: string;
  label: string;
  /** Public page showing these texts */
  preview: string;
}

export const textScreens: TextScreen[] = [
  { page: "accueil", href: "/admin/textes", label: "Accueil", preview: "/" },
  { page: "a-propos", href: "/admin/textes/a-propos", label: "À propos", preview: "/a-propos" },
  { page: "methode", href: "/admin/textes/methode", label: "Méthode", preview: "/methode" },
  { page: "services", href: "/admin/textes/services", label: "Services", preview: "/programmes" },
  { page: "reserver", href: "/admin/textes/reserver", label: "Réserver", preview: "/reserver" },
];

/** Form fields of a page: the French ones in cards, then English and Turkish.
 *  Those have no cards, so their label repeats the French card's title. */
export const textFields = (page: PageKey): FieldDef[] => {
  const specs = textSpecs[page];
  const french = specs.map(({ key, kind = "text", ...rest }): FieldDef => ({ ...rest, kind, name: `fr.${key}` }));
  const translated = (
    [
      ["en", "anglais"],
      ["tr", "turc"],
    ] as const
  ).flatMap(([lang, language]) => {
    let card = "";
    return specs.map(({ key, kind = "text", rows, group, label }): FieldDef => {
      card = group?.title ?? card;
      return { kind, name: `${lang}.${key}`, label: `${card} · ${label} (${language})`, lang, ...(rows ? { rows } : {}) };
    });
  });
  return [...french, ...translated];
};
