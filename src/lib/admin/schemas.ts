// Field definitions of the /admin forms. The same list renders the form
// (AdminForm.astro) and turns it back into JSON in the browser
// (src/scripts/admin/form.ts), so both always agree.
//
// `name` is a dot path in the API document ("about.title"). The other
// properties only change the look of the form:
// - `help`: short text always visible under the field;
// - `tip`: longer explanation in the « ? » bubble next to the label;
// - `group`: the field opens a new card with this heading (the following
//   fields go in it, until the next `group`);
// - `lang`: translation, tucked into the « Traductions (facultatif) » box;
// - `placeholder`: grey example inside the empty field;
// - `showIf`: the field depends on the choice made in a select.

interface Common {
  name: string;
  label: string;
  help?: string;
  tip?: string;
  group?: { title: string; text?: string };
  lang?: "en" | "tr";
  placeholder?: string;
  /** Only shown (and saved) while the select `name` has this value */
  showIf?: { name: string; value: string };
}

export type FieldDef = Common &
  (
    | { kind: "text" | "email" | "url" | "tel"; required?: boolean }
    | { kind: "textarea"; required?: boolean; rows?: number }
    | { kind: "number" }
    | { kind: "date"; required?: boolean }
    | { kind: "select"; options: { value: string; label: string }[] }
    | { kind: "checkbox"; required?: boolean }
    /** string[]: one checkbox per option, the ticked values */
    | { kind: "checks"; options: { value: string; label: string }[] }
    /** string[], one item per line */
    | { kind: "lines"; rows?: number }
    /** object[], one item per line, values separated by " | " */
    | { kind: "rows"; keys: string[]; rows?: number }
    /** { url, alt }: upload to /api/uploads, plus the alt text. `fallback`:
     *  the bundled photo (key of src/data/umut.ts) shown while none is uploaded */
    | { kind: "image"; fallback?: string }
    /** { url, poster, width, height, audio }: upload to /api/uploads/video, compressed by the API */
    | { kind: "video" }
  );

/** HTML id of a field, so /admin/infos#infos-phone opens on it (documentation shortcuts) */
export const fieldId = (prefix: string, name: string) => `${prefix}-${name.replace(/\./g, "-")}`;

export type CollectionKey = "programmes" | "faqs" | "temoignages" | "videos" | "photos";

// English and Turkish versions (site /en and /tr, docs/05-decisions.md D25).
// Each language repeats the given fields under i18n.<lang>; an empty one
// shows the French text on that version of the site.
const translated = (make: (lang: "en" | "tr", language: string) => FieldDef[]): FieldDef[] => [
  ...make("en", "anglais").map((field) => ({ ...field, lang: "en" as const })),
  ...make("tr", "turc").map((field) => ({ ...field, lang: "tr" as const })),
];
const emptyHelp = "Laissé vide : le texte français s’affiche.";

const visible: FieldDef = {
  kind: "checkbox",
  name: "visible",
  label: "Afficher sur le site",
  help: "Décochez pour cacher sans rien supprimer. Vous pourrez le réafficher plus tard.",
  tip: "Case cochée : visible par tout le monde sur le site. Case décochée : caché du site, mais gardé ici, prêt à être réaffiché.",
};

const currency: FieldDef = {
  kind: "select",
  name: "currency",
  label: "Monnaie",
  tip: "La monnaie de vos prix : euros (€) ou francs suisses (CHF).",
  options: [
    { value: "EUR", label: "Euros (€)" },
    { value: "CHF", label: "Francs suisses (CHF)" },
  ],
};

export const programmeFields: FieldDef[] = [
  {
    kind: "text",
    name: "title",
    label: "Nom du service",
    required: true,
    group: { title: "L’essentiel", text: "Ce que les visiteurs voient en premier." },
    placeholder: "Ex. Coaching one to one",
    tip: "Le nom de l’offre, en gros sur sa carte et en titre de sa page. Court et clair : « Coaching complet », « Programme de musculation ».",
  },
  {
    kind: "textarea",
    name: "summary",
    label: "Résumé en une phrase",
    rows: 3,
    help: "Une phrase, affichée sur la carte du service.",
    tip: "Une phrase qui donne envie, sous le nom du service. Ex. : « 12 semaines de suivi avec un bilan chaque semaine. »",
  },
  {
    kind: "textarea",
    name: "audience",
    label: "Pour qui ?",
    rows: 3,
    tip: "À qui s’adresse ce service. Ex. : « Débutants qui veulent apprendre les bons mouvements en sécurité. » Affiché sur la page du service.",
  },
  {
    kind: "image",
    name: "image",
    label: "Photo du service",
    tip: "Une photo qui illustre l’offre, en tête de sa page. Facultatif : sans photo, la page reste propre.",
  },
  {
    kind: "select",
    name: "format",
    label: "Où se passe le coaching ?",
    group: { title: "Comment ça se passe", text: "Le format, la durée et ce que le client reçoit." },
    tip: "En salle (avec vous), en ligne (à distance), ou les deux.",
    options: [
      { value: "salle", label: "En salle" },
      { value: "en-ligne", label: "En ligne" },
      { value: "hybride", label: "Salle + en ligne" },
    ],
  },
  {
    kind: "text",
    name: "duration",
    label: "Durée",
    placeholder: "Ex. 12 sem.",
    tip: "La durée d’une séance ou du programme. Ex. : « 60 min », « 12 sem. ». Affichée sur la carte du service.",
  },
  {
    kind: "lines",
    name: "includes",
    label: "Ce qui est inclus",
    help: "Un élément par ligne (appuyez sur Entrée pour passer à la ligne).",
    tip: "La liste de ce que le client reçoit, une chose par ligne. Ex. :\nBilan de départ\nProgramme sur mesure\nCheck-in chaque semaine",
  },
  {
    kind: "checks",
    name: "compare",
    label: "Sur la carte de l’accueil, ce service comprend…",
    help: "Les cartes de l’accueil montrent toutes la même liste : ce qui est coché a une coche ✓, le reste un tiret gris.",
    tip: "Les cartes de l’accueil se comparent ligne par ligne. Cochez ce que ce service comprend ; ce qui n’est pas coché s’affiche en gris avec un tiret. Ces textes sont déjà traduits en anglais et en turc.",
    options: [
      { value: "bilan", label: "Bilan ou questionnaire de départ" },
      { value: "programme", label: "Programme écrit pour le client" },
      { value: "cardio", label: "Planification du cardio" },
      { value: "checkin", label: "Check-in chaque semaine" },
      { value: "messages", label: "Échanges par message, réponse sous 24 h" },
      { value: "seance", label: "Séance en salle avec vous" },
      { value: "technique", label: "Correction de la technique en direct" },
    ],
  },
  {
    kind: "rows",
    name: "steps",
    label: "Les étapes",
    keys: ["label", "text"],
    help: "Une étape par ligne : le moment, une barre droite |, puis ce qui se passe.",
    tip: "Le déroulé du service, étape par étape, sur la page du service. Écrivez le moment, puis une barre droite | , puis le texte. Ex. :\nSemaines 1 à 4 | Bilan et premières charges\nSemaines 5 à 8 | On augmente le volume",
  },
  {
    kind: "number",
    name: "priceFrom",
    label: "Prix à partir de",
    group: { title: "Prix (facultatif)", text: "Laissez tout vide si vous ne voulez pas afficher de prix." },
    help: "Seulement le nombre, sans le symbole €. Vide : aucun prix affiché.",
    placeholder: "Ex. 60",
    tip: "Le prix de départ, en chiffres seulement. Ex. : 60. Le site affiche « dès 60 € ». Laissez vide pour ne montrer aucun prix.",
  },
  {
    kind: "text",
    name: "priceUnit",
    label: "Le prix est pour…",
    placeholder: "Ex. / séance",
    tip: "Ce que couvre le prix, affiché juste après. Ex. : « / séance », « / mois », « les 12 semaines ».",
  },
  {
    kind: "text",
    name: "priceLabel",
    label: "Texte à la place du prix",
    placeholder: "Ex. sur devis",
    help: "S’il est rempli, ce texte remplace le prix.",
    tip: "Pour écrire autre chose qu’un prix, par exemple « sur devis » ou « nous contacter ». Ce texte prend la place du prix.",
  },
  currency,
  {
    kind: "select",
    name: "status",
    label: "Petite étiquette",
    group: { title: "Mise en avant et affichage" },
    tip: "Une étiquette colorée sur la carte du service, pour signaler une nouveauté ou les places restantes. « Aucune » pour ne rien afficher.",
    options: [
      { value: "", label: "Aucune" },
      { value: "new", label: "Nouveau" },
      { value: "available", label: "Places dispo" },
      { value: "few", label: "Dernières places" },
      { value: "full", label: "Complet" },
    ],
  },
  {
    kind: "checkbox",
    name: "featured",
    label: "Mettre ce service en avant (recommandé)",
    help: "Un seul service recommandé à la fois.",
    tip: "Marque ce service comme celui que vous conseillez le plus (un seul à la fois). Sur l’accueil, sa carte est encadrée, porte l’étiquette « recommandé » et le bouton bleu « Réserver une séance ».",
  },
  visible,
  {
    kind: "text",
    name: "slug",
    label: "Adresse de la page (facultatif)",
    help: "Laissez vide : elle est créée toute seule à partir du nom.",
    placeholder: "Ex. coaching-complet",
    tip: "La fin de l’adresse web de la page du service. Ex. : « coaching-complet » donne votre-site.com/programmes/coaching-complet. Laissez vide, elle se remplit toute seule. Évitez de la changer ensuite : les anciens liens ne marcheraient plus.",
  },
  ...translated((lang, language) => [
    { kind: "text", name: `i18n.${lang}.title`, label: `Nom du service en ${language}`, help: emptyHelp },
    { kind: "textarea", name: `i18n.${lang}.summary`, label: `Résumé en ${language}`, rows: 3 },
    { kind: "textarea", name: `i18n.${lang}.audience`, label: `Pour qui ? en ${language}`, rows: 3 },
    { kind: "text", name: `i18n.${lang}.duration`, label: `Durée en ${language}` },
    { kind: "text", name: `i18n.${lang}.priceUnit`, label: `« Le prix est pour… » en ${language}` },
    { kind: "text", name: `i18n.${lang}.priceLabel`, label: `Texte à la place du prix en ${language}` },
    { kind: "lines", name: `i18n.${lang}.includes`, label: `Ce qui est inclus en ${language}`, help: "Un élément par ligne." },
    {
      kind: "rows",
      name: `i18n.${lang}.steps`,
      label: `Les étapes en ${language}`,
      keys: ["label", "text"],
      help: "Comme en français : moment | texte",
    },
  ]),
];

export const faqFields: FieldDef[] = [
  {
    kind: "text",
    name: "question",
    label: "La question",
    required: true,
    group: { title: "Question et réponse" },
    placeholder: "Ex. Je débute, est-ce pour moi ?",
    tip: "La question telle qu’un client vous la poserait. Les visiteurs cliquent dessus pour voir la réponse.",
  },
  {
    kind: "textarea",
    name: "answer",
    label: "Votre réponse",
    required: true,
    rows: 5,
    tip: "Votre réponse, simple et directe, comme si vous parliez au client. Quelques phrases suffisent.",
  },
  {
    kind: "lines",
    name: "pages",
    label: "Pages où elle s’affiche",
    rows: 3,
    group: { title: "Où l’afficher" },
    help: "Un mot par ligne : accueil, programmes, ou l’adresse d’un service.",
    tip: "Écrivez une page par ligne :\naccueil = page d’accueil\nprogrammes = page « Services »\nou l’adresse d’un service (ex. coaching-complet) pour l’afficher sur sa page.",
  },
  visible,
  ...translated((lang, language) => [
    { kind: "text", name: `i18n.${lang}.question`, label: `La question en ${language}`, help: emptyHelp },
    { kind: "textarea", name: `i18n.${lang}.answer`, label: `La réponse en ${language}`, rows: 4 },
  ]),
];

export const temoignageFields: FieldDef[] = [
  {
    kind: "checkbox",
    name: "consent",
    label: "Le client m’a donné son accord écrit",
    required: true,
    group: { title: "Accord du client", text: "Obligatoire avant de publier un avis." },
    help: "Obligatoire : sans accord écrit, l’avis ne peut pas être enregistré.",
    tip: "La loi demande l’accord du client pour publier ses mots (et sa photo). Un SMS, un message ou un e-mail où il dit oui suffit : gardez-le précieusement.",
  },
  {
    kind: "date",
    name: "consentDate",
    label: "Date de son accord",
    required: true,
    tip: "Le jour où le client vous a dit oui par écrit. Cliquez dans le champ pour choisir la date dans le calendrier.",
  },
  {
    kind: "text",
    name: "name",
    label: "Prénom du client (ou ses initiales)",
    required: true,
    group: { title: "L’avis" },
    placeholder: "Ex. Karim ou K. B.",
    tip: "Affiché sous l’avis. Le prénom seul ou les initiales suffisent, pour protéger sa vie privée.",
  },
  {
    kind: "text",
    name: "context",
    label: "Son objectif ou son programme",
    placeholder: "Ex. Prise de masse · 16 sem.",
    tip: "Une courte précision sous le prénom : ce qu’il a suivi, pendant combien de temps. Ex. : « Coaching complet · 12 sem. »",
  },
  {
    kind: "textarea",
    name: "quote",
    label: "Ce qu’il dit (ses mots)",
    required: true,
    rows: 4,
    tip: "Recopiez ses mots tels quels, sans les embellir. C’est ce qui rend un avis crédible.",
  },
  {
    kind: "text",
    name: "metric",
    label: "Son résultat en chiffres (facultatif)",
    placeholder: "Ex. +12 kg au squat",
    help: "Seulement un chiffre réel, confirmé par le client.",
    tip: "Un résultat mesuré, mis en valeur à côté de l’avis. Ex. : « +12 kg au squat ». Jamais de chiffre approximatif ou de promesse.",
  },
  {
    kind: "number",
    name: "rating",
    label: "Sa note en étoiles (1 à 5, facultatif)",
    placeholder: "Ex. 5",
    help: "Laissez vide : aucune étoile ne s’affiche.",
    tip: "La note que le client vous a donnée lui-même, de 1 à 5. Elle s’affiche en étoiles jaunes au-dessus de son avis. Ne mettez jamais une note qu’il n’a pas donnée.",
  },
  {
    kind: "select",
    name: "photoMode",
    label: "Quelles photos afficher ?",
    group: { title: "Photos (facultatif)", text: "Une seule photo, ou un avant / après côte à côte. Sans photo, l’avis s’affiche avec le texte seul." },
    tip: "« Une seule photo » : elle s’affiche en grand au-dessus de l’avis.\n« Avant / après » : les deux photos s’affichent côte à côte, avec les mentions « avant » et « après ».",
    options: [
      { value: "photo", label: "Une seule photo" },
      { value: "avant-apres", label: "Avant / après (2 photos)" },
    ],
  },
  {
    kind: "image",
    name: "photo",
    label: "Photo du client",
    showIf: { name: "photoMode", value: "photo" },
    help: "Seulement avec son accord écrit pour la photo aussi. Décrivez ici ce qu’elle montre.",
    tip: "Une photo du client, en grand au-dessus de son avis. Facultatif : sans photo, l’avis s’affiche avec ses initiales.",
  },
  {
    kind: "image",
    name: "before",
    label: "Photo « avant »",
    showIf: { name: "photoMode", value: "avant-apres" },
    help: "Ce que montre la photo, en quelques mots. Ex. : Karim de face, au début du coaching.",
    tip: "Affichée à gauche. Choisissez une photo en hauteur (portrait), cadrée comme la photo « après » : même distance, même pose.",
  },
  {
    kind: "image",
    name: "after",
    label: "Photo « après »",
    showIf: { name: "photoMode", value: "avant-apres" },
    help: "Ce que montre la photo, en quelques mots. Ex. : Karim de face, après 16 semaines.",
    tip: "Affichée à droite. Des photos non retouchées, prises dans les mêmes conditions que la photo « avant ».",
  },
  {
    kind: "checkbox",
    name: "photoConsent",
    label: "Le client a accepté par écrit la publication de ses photos avant / après",
    required: true,
    showIf: { name: "photoMode", value: "avant-apres" },
    help: "Obligatoire : son accord pour l’avis ne suffit pas pour ces photos.",
    tip: "Un message où il dit oui à la publication de ces deux photos sur votre site suffit : gardez-le.",
  },
  {
    kind: "checkbox",
    name: "hero",
    label: "Afficher cet avis tout en haut de l’accueil",
    group: { title: "Affichage" },
    help: "Un seul avis à la fois : cochez votre avis préféré.",
    tip: "Cet avis apparaît dans l’encadré en haut de la page d’accueil, sous votre photo. Si aucun avis n’est coché, c’est le premier de la liste qui s’affiche.",
  },
  visible,
];

export const videoFields: FieldDef[] = [
  {
    kind: "video",
    name: "file",
    label: "La vidéo",
    group: { title: "Votre vidéo" },
    help: "Vidéo de votre téléphone (MP4 ou MOV), 300 Mo max. Seulement vos vidéos, avec l’accord des personnes filmées.",
    tip: "Une vidéo de votre téléphone. Elle est raccourcie à 90 secondes et allégée, le son est gardé. Sur le site, elle démarre sans le son, avec un bouton pour l’activer.\nUne barre montre l’avancement de l’envoi : gardez la page ouverte jusqu’au bout.",
  },
  {
    kind: "text",
    name: "title",
    label: "Ce que montre la vidéo",
    required: true,
    group: { title: "Description" },
    placeholder: "Ex. Tirage poulie haute, séance du dos",
    help: "En quelques mots.",
    tip: "Une courte description, lue par Google et par les personnes malvoyantes. Ex. : « Squat barre, séance jambes ».",
  },
  {
    kind: "url",
    name: "link",
    label: "Lien Instagram ou TikTok (facultatif)",
    placeholder: "https://www.instagram.com/…",
    help: "Ajoute « voir sur Instagram » sous la vidéo.",
    tip: "Si la vidéo est aussi sur Instagram ou TikTok, collez ici son lien (bouton « Partager » puis « Copier le lien » dans l’application).",
  },
  visible,
  ...translated((lang, language) => [
    { kind: "text", name: `i18n.${lang}.title`, label: `Description en ${language}`, help: emptyHelp },
  ]),
];

// Home page gallery, the scrolling photo band (D40)
export const galleryFields: FieldDef[] = [
  {
    kind: "image",
    name: "image",
    label: "La photo",
    group: { title: "Votre photo" },
    help: "Une photo de votre téléphone. Elle est redimensionnée et allégée automatiquement.",
    tip: "Plutôt une photo verticale, nette, prise en salle. Seulement vos photos, avec l’accord des personnes qu’on y voit.",
  },
  visible,
  ...translated((lang, language) => [
    { kind: "text", name: `i18n.${lang}.alt`, label: `Description en ${language}`, help: emptyHelp },
  ]),
];

export const collectionFields: Record<CollectionKey, FieldDef[]> = {
  programmes: programmeFields,
  faqs: faqFields,
  temoignages: temoignageFields,
  videos: videoFields,
  photos: galleryFields,
};

export const infoFields: FieldDef[] = [
  {
    kind: "tel",
    name: "phone",
    label: "Téléphone",
    group: { title: "Pour vous contacter", text: "Affiché en bas de chaque page et sur la page « Réserver »." },
    placeholder: "Ex. +33 6 12 34 56 78",
    tip: "Votre numéro, avec l’indicatif du pays (+33 France, +41 Suisse). Les visiteurs peuvent cliquer dessus pour vous appeler ou vous écrire sur WhatsApp.",
  },
  {
    kind: "email",
    name: "email",
    label: "E-mail",
    placeholder: "Ex. contact@…",
    tip: "Votre adresse e-mail, affichée en bas de chaque page.",
  },
  {
    kind: "text",
    name: "hours",
    label: "Horaires",
    placeholder: "Ex. lun–ven 09:00–18:00 · sam 09:00–15:00",
    tip: "Vos jours et heures de disponibilité, en bas de chaque page et sur « Réserver ».",
  },
  {
    kind: "url",
    name: "bookingUrl",
    label: "Lien de votre agenda en ligne (facultatif)",
    help: "Laissez vide si vous n’avez pas d’outil de réservation.",
    tip: "Si vous utilisez un agenda en ligne (Calendly, Planity…), collez son lien : un bouton vers votre agenda apparaît sur la page « Réserver ».",
  },
  {
    kind: "text",
    name: "city",
    label: "Zone où vous coachez",
    group: { title: "Où vous trouver" },
    placeholder: "Ex. Bellegarde-sur-Valserine · Pays de Gex · Genève",
    tip: "Les villes ou la région où vous travaillez, en haut de la page d’accueil et en bas de chaque page. Séparez-les par un point « · ».",
  },
  { kind: "text", name: "country", label: "Pays", tip: "Votre pays, utilisé par Google pour vous situer." },
  {
    kind: "text",
    name: "gym",
    label: "Nom de la salle",
    tip: "La salle où vous coachez. Laissez vide si vous préférez ne pas la nommer.",
  },
  {
    kind: "textarea",
    name: "address",
    label: "Adresse de la salle",
    rows: 2,
    tip: "Rue, code postal et ville. Laissez vide si vous préférez ne pas l’afficher.",
  },
  currency,
  {
    kind: "rows",
    name: "socials",
    label: "Vos réseaux sociaux",
    keys: ["label", "url"],
    rows: 3,
    group: { title: "Réseaux sociaux" },
    help: "Un réseau par ligne : le nom, une barre droite |, puis le lien.",
    tip: "Un réseau par ligne, sous la forme Nom | lien. Ex. :\nInstagram | https://www.instagram.com/votre-compte\nTikTok | https://www.tiktok.com/@votre-compte\nIls s’affichent en bas de chaque page.",
  },
  {
    kind: "rows",
    name: "metrics",
    label: "Vos chiffres clés",
    keys: ["value", "unit", "label"],
    rows: 4,
    group: { title: "Chiffres clés", text: "Les petits chiffres mis en avant en haut de la page d’accueil." },
    help: "Un chiffre par ligne : nombre | unité | explication. Seulement des chiffres vrais.",
    tip: "Un chiffre par ligne, en 3 parties séparées par une barre droite | : le nombre, l’unité, puis l’explication. Ex. :\n12 | sem. | de programme\n24 | h | pour vous répondre",
  },
  {
    kind: "text",
    name: "about.title",
    label: "Titre de votre présentation",
    group: { title: "Votre présentation (« À propos »)", text: "Votre parcours, sur la page « À propos » et en résumé sur l’accueil." },
    tip: "Le titre au-dessus de votre texte de présentation. Ex. : « Pourquoi suis-je devenu coach ? »",
  },
  {
    kind: "textarea",
    name: "about.text",
    label: "Votre parcours",
    rows: 6,
    help: "Laissez une ligne vide entre deux paragraphes.",
    tip: "Votre histoire, votre façon de travailler. Les 2 premiers paragraphes s’affichent aussi sur la page d’accueil.",
  },
  {
    kind: "lines",
    name: "about.tags",
    label: "Vos spécialités",
    rows: 3,
    help: "Une par ligne.",
    tip: "Des petits mots-clés affichés sous votre présentation. Ex. :\nPrise de masse\nRemise en forme\nTechnique des mouvements",
  },
  {
    kind: "lines",
    name: "pricingTerms",
    label: "Conditions",
    rows: 5,
    group: { title: "Conditions de vos services" },
    help: "Une condition par ligne.",
    tip: "Vos règles, en petit sous les services (accueil et pages des services). Ex. : « Annulation gratuite jusqu’à 24 h avant ». La mention de TVA se règle dans « Mentions légales ».",
  },
  ...translated((lang, language) => [
    { kind: "text", name: `i18n.${lang}.hours`, label: `Horaires en ${language}`, placeholder: "Ex. Mon–Fri 09:00–18:00" },
    { kind: "text", name: `i18n.${lang}.aboutTitle`, label: `Titre de votre présentation en ${language}`, help: emptyHelp },
    { kind: "textarea", name: `i18n.${lang}.aboutText`, label: `Votre parcours en ${language}`, rows: 6 },
    { kind: "lines", name: `i18n.${lang}.aboutTags`, label: `Vos spécialités en ${language}`, rows: 3 },
    { kind: "lines", name: `i18n.${lang}.pricingTerms`, label: `Conditions en ${language}`, rows: 5 },
    {
      kind: "rows",
      name: `i18n.${lang}.metrics`,
      label: `Chiffres clés en ${language}`,
      keys: ["value", "unit", "label"],
      rows: 4,
      help: "Mêmes chiffres qu’en français, explication traduite : 24 | h | reply time",
    },
  ]),
];

// Legal notice (/mentions-legales). An empty line is left out on the site,
// except the name and the host, shown as [À CONFIRMER] (D31).
export const legalFields: FieldDef[] = [
  {
    kind: "text",
    name: "legal.name",
    label: "Nom légal",
    group: { title: "Qui édite le site", text: "Vous, ou votre entreprise." },
    tip: "Votre prénom et nom, ou le nom de votre entreprise si vous en avez une.",
  },
  {
    kind: "text",
    name: "legal.status",
    label: "Statut",
    placeholder: "Ex. Entrepreneur individuel (micro-entreprise)",
    tip: "La forme de votre activité, telle qu’elle est déclarée. Demandez à votre comptable si vous avez un doute.",
  },
  {
    kind: "text",
    name: "legal.siret",
    label: "Numéro d’entreprise (SIRET / IDE)",
    help: "Vide : la ligne n’apparaît pas sur le site.",
    tip: "SIRET en France (14 chiffres), IDE en Suisse (CHE-…). Il figure sur le document reçu à la création de votre activité.",
  },
  {
    kind: "textarea",
    name: "legal.address",
    label: "Adresse légale",
    rows: 2,
    tip: "L’adresse officielle de votre activité (souvent celle de votre domicile pour une micro-entreprise).",
  },
  {
    kind: "text",
    name: "legal.vat",
    label: "Mention TVA",
    placeholder: "Ex. TVA non applicable, art. 293 B du CGI",
    tip: "La phrase sur la TVA demandée par la loi, affichée aussi sous vos services. Votre comptable vous la donne.",
  },
  {
    kind: "text",
    name: "legal.qualification",
    label: "Diplôme",
    group: { title: "Votre métier" },
    help: "Affiché aussi sur la page « À propos ».",
    tip: "Votre diplôme de coach. Ajoutez le numéro de carte professionnelle quand vous l’aurez.",
  },
  {
    kind: "text",
    name: "legal.insurance",
    label: "Assurance professionnelle (RC pro)",
    help: "Vide : la ligne n’apparaît pas sur le site.",
    tip: "Le nom de votre assureur et le numéro de contrat de votre responsabilité civile professionnelle.",
  },
  {
    kind: "textarea",
    name: "legal.host",
    label: "Hébergeur du site",
    rows: 3,
    group: { title: "Hébergement du site" },
    tip: "L’entreprise qui héberge le site sur ses serveurs : son nom, son adresse et son téléphone. Votre développeur peut vous les donner.",
  },
];

// Every fixed photo of the site (D40). An empty one shows the photo chosen
// at the start (bundled with the site).
const banner = (name: string, label: string, page: string, fallback: string, group?: FieldDef["group"]): FieldDef => ({
  kind: "image",
  name: `photos.${name}`,
  fallback,
  label,
  ...(group ? { group } : {}),
  help: `La photo en haut de la page « ${page} », à côté du titre.`,
  tip: "Elle s’affiche en couleur, à côté du titre sur ordinateur et dessous sur téléphone, recadrée en format horizontal. Choisissez une photo nette où vous êtes bien visible, au centre.",
});

export const photoFields: FieldDef[] = [
  {
    kind: "image",
    name: "photos.hero",
    fallback: "portrait",
    label: "Photo d’accueil",
    group: { title: "Page d’accueil", text: "La grande photo en haut du site, et votre petite photo dans la FAQ." },
    help: "Un portrait de vous, en salle, avec une bonne lumière.",
    tip: "La première photo que voient les visiteurs. Choisissez une photo nette, plutôt verticale, où l’on voit bien votre visage.",
  },
  {
    kind: "image",
    name: "photos.faq",
    fallback: "portrait",
    label: "Petite photo de la FAQ",
    help: "Affichée en petit carré, à côté de « Une autre question ? ».",
    tip: "Un portrait serré de votre visage : il s’affiche tout petit (64 px).",
  },
  {
    kind: "image",
    name: "photos.about",
    fallback: "portrait",
    label: "Photo « À propos »",
    group: { title: "Page « À propos »" },
    help: "À côté de votre présentation.",
    tip: "La photo à côté de votre parcours. Idéalement vous en train de coacher.",
  },
  banner("bannerAbout", "Photo du haut « À propos »", "À propos", "hero"),
  {
    kind: "image",
    name: "photos.methode",
    fallback: "souleve",
    label: "Photo de la page « Méthode »",
    group: { title: "Page « Méthode »" },
    help: "La grande photo verticale au milieu de la page.",
    tip: "Une photo de vous en action (un mouvement, une séance). Plutôt verticale.",
  },
  banner("bannerMethod", "Photo du haut « Méthode »", "Méthode", "projecteur"),
  banner("bannerServices", "Photo du haut « Services »", "Services", "seance", { title: "Pages « Services » et « Réserver »" }),
  {
    kind: "image",
    name: "photos.bannerBooking",
    fallback: "bilan",
    label: "Photo de la page « Réserver »",
    help: "À côté de vos coordonnées (WhatsApp, téléphone, e-mail).",
    tip: "Une photo où l’on vous voit bien, idéalement souriant ou en train de répondre à un message : elle rassure avant d’écrire.",
  },
];

export type SettingsSection = "infos" | "photos" | "legal";

export const settingsFields: Record<SettingsSection, FieldDef[]> = {
  infos: infoFields,
  photos: photoFields,
  legal: legalFields,
};
