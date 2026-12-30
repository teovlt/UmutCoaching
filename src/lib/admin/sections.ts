// The screens of /admin, in menu order. One list feeds the sidebar, the cards
// of the welcome screen and the coloured header band of each screen, so the
// wording stays the same everywhere. Plain French: Umut is not a developer.

import type { AdminIconName } from "@/components/admin/icons";

/** One colour for every section (D34, revised: one or two colours at most) */
export type AdminColor = "primary";

export type AdminSectionKey =
  | "messages"
  | "textes"
  | "programmes"
  | "faq"
  | "temoignages"
  | "photos"
  | "videos"
  | "infos"
  | "legal"
  | "comptes"
  | "documentation"
  | "sauvegardes";

export interface AdminSection {
  key: AdminSectionKey;
  href: string;
  label: string;
  /** One line under the label in the menu and on the welcome cards */
  hint: string;
  icon: AdminIconName;
  color: AdminColor;
  /** Header band of the screen: what it changes on the public site */
  intro: string;
  /** Where it shows on the public site */
  where: string;
  /** Public page to open with « Voir sur le site » */
  preview?: string;
  /** Technical screen: shown to `dev` accounts only (the API refuses the others, D44) */
  devOnly?: boolean;
}

export const adminSections: AdminSection[] = [
  {
    key: "messages",
    href: "/admin/messages",
    label: "Messages",
    hint: "Les demandes reçues par le site",
    icon: "inbox",
    color: "primary",
    intro:
      "Quand quelqu’un remplit le formulaire « Réserver » du site, sa demande arrive ici. Répondez-lui par e-mail ou par téléphone en cliquant sur ses coordonnées.",
    where: "Ces messages sont privés : personne d’autre que vous ne les voit.",
  },
  {
    key: "textes",
    href: "/admin/textes",
    label: "Textes",
    hint: "Titres et textes de chaque page",
    icon: "pencil",
    color: "primary",
    intro:
      "Les grands textes du site, page par page. Tout est déjà rempli avec ce qui est en ligne : changez ce que vous voulez. Pour revenir au texte de départ, videz le champ puis enregistrez.",
    where:
      "Restez factuel : la loi interdit de promettre un résultat (« perdez 10 kg en 1 mois ») ou d’annoncer un diplôme ou un chiffre que vous ne pouvez pas prouver.",
    preview: "/",
  },
  {
    key: "programmes",
    href: "/admin/programmes",
    label: "Services",
    hint: "Vos offres et ce qu’elles incluent",
    icon: "dumbbell",
    color: "primary",
    intro:
      "Vos offres de coaching : le titre, à qui elles s’adressent, ce qui est inclus et, si vous le souhaitez, un prix. Chaque service a aussi sa propre page sur le site.",
    where: "Ils s’affichent sur la page d’accueil, sur la page « Services » et chacun sur sa page.",
    preview: "/programmes",
  },
  {
    key: "faq",
    href: "/admin/faq",
    label: "Questions fréquentes",
    hint: "Les réponses aux questions qu’on vous pose",
    icon: "help",
    color: "primary",
    intro:
      "Les questions que vos futurs clients se posent souvent, avec votre réponse. Pour chaque question, vous choisissez sur quelles pages elle apparaît.",
    where: "Elles s’affichent en bas de la page d’accueil, de la page « Services » ou de la page d’un service.",
    preview: "/",
  },
  {
    key: "temoignages",
    href: "/admin/temoignages",
    label: "Avis clients",
    hint: "Ce que vos clients disent de vous",
    icon: "star",
    color: "primary",
    intro:
      "Les avis de vos clients. Seulement avec leur accord écrit (un message ou un e-mail suffit, gardez-le). Cochez « Afficher cet avis tout en haut de l’accueil » sur votre préféré pour le mettre en avant.",
    where: "Ils s’affichent sur la page d’accueil, dans la section des avis.",
    preview: "/",
  },
  {
    key: "photos",
    href: "/admin/photos",
    label: "Photos",
    hint: "Toutes les photos du site et la galerie",
    icon: "image",
    color: "primary",
    intro:
      "Toutes les photos du site, en deux onglets : les photos de chaque page, et la galerie qui défile sur l’accueil. Envoyez la photo telle quelle depuis votre téléphone : elle est redimensionnée et allégée automatiquement.",
    where: "Une photo laissée vide garde la photo de départ. Les photos des services et des avis se changent dans leur rubrique.",
    preview: "/",
  },
  {
    key: "videos",
    href: "/admin/videos",
    label: "Vidéos",
    hint: "Vos vidéos d’entraînement",
    icon: "video",
    color: "primary",
    intro:
      "Vos vidéos d’entraînement, envoyées depuis votre téléphone. Elles sont raccourcies (90 secondes max), allégées, et gardent leur son : sur le site, elles démarrent muettes, avec un bouton pour l’activer.",
    where:
      "Les 3 premières vidéos affichées passent en boucle sur la page d’accueil, dans la section « En vidéo ». Sans vidéo, la section n’apparaît pas.",
    preview: "/",
  },
  {
    key: "infos",
    href: "/admin/infos",
    label: "Infos du site",
    hint: "Contact, horaires, réseaux, chiffres clés",
    icon: "info",
    color: "primary",
    intro:
      "Vos coordonnées, vos horaires, vos réseaux sociaux, vos chiffres clés et vos conditions. Un champ laissé vide affiche « [À CONFIRMER] » sur le site.",
    where:
      "Ces infos s’affichent un peu partout : en bas de chaque page, sur l’accueil, « À propos » et « Réserver ». Votre présentation se modifie dans « Textes ».",
    preview: "/",
  },
  {
    key: "legal",
    href: "/admin/mentions-legales",
    label: "Mentions légales",
    hint: "Les informations obligatoires",
    icon: "scale",
    color: "primary",
    intro:
      "Les informations que la loi impose sur tout site professionnel : votre nom, votre statut, votre adresse, l’hébergeur. À remplir une fois, puis à mettre à jour si quelque chose change.",
    where: "Elles s’affichent sur la page « Mentions légales », accessible en bas de chaque page.",
    preview: "/mentions-legales",
  },
  {
    key: "comptes",
    href: "/admin/comptes",
    label: "Comptes",
    hint: "Qui peut se connecter ici",
    icon: "users",
    color: "primary",
    intro:
      "Les personnes qui peuvent se connecter à cet espace. Modifiez ici votre nom, votre e-mail et votre mot de passe, ou donnez un accès à quelqu’un de confiance en lui créant un compte.",
    where: "Ces comptes sont privés : ils ne s’affichent nulle part sur le site.",
  },
  {
    key: "documentation",
    href: "/admin/documentation",
    label: "Documentation",
    hint: "Le mode d’emploi, avec des raccourcis",
    icon: "book",
    color: "primary",
    intro:
      "Le mode d’emploi de votre site, rubrique par rubrique. Cherchez un mot, ou cliquez sur un raccourci pour arriver directement au bon endroit.",
    where: "Cette page est privée : elle ne s’affiche pas sur le site. La lire ne change rien, vous pouvez cliquer partout.",
  },
  {
    key: "sauvegardes",
    href: "/admin/sauvegardes",
    label: "Sauvegardes",
    hint: "Copies chiffrées de la base",
    icon: "database",
    color: "primary",
    devOnly: true,
    intro:
      "Copies chiffrées de toute la base de données (contenus, messages, comptes), faites automatiquement chaque nuit. Téléchargez-en une de temps en temps pour la garder hors du serveur.",
    where: "Visible des comptes développeur seulement. Les photos et vidéos envoyées ne sont pas dans ces copies (volume « uploads »).",
  },
];

export const adminSection = (key: AdminSectionKey): AdminSection => adminSections.find((section) => section.key === key) as AdminSection;
