// Content of /admin/documentation (D50): shortcuts, how-to guides and common
// problems, in plain French for Umut. The meaning of each form field is NOT
// written here: the page reads it from schemas.ts, so it always matches the
// real forms. Change a screen's behaviour → update its guide below.
import { type CollectionKey, type FieldDef, type SettingsSection, aboutFields, collectionFields, fieldId, settingsFields } from "./schemas";
import type { AdminSectionKey } from "./sections";
import { textFields, textScreens } from "./texts";
import type { AdminIconName } from "@/components/admin/icons";

export interface DocLink {
  label: string;
  href: string;
}

export interface Shortcut extends DocLink {
  icon: AdminIconName;
}

/** One « how to »: numbered steps, then remarks, then buttons */
export interface HowTo {
  title: string;
  steps?: string[];
  notes?: string[];
  links?: DocLink[];
}

export interface Guide {
  section: AdminSectionKey;
  howTos: HowTo[];
  /** Forms whose fields are listed under the guide. `href`: the screen; `direct`: each field has its own link */
  forms?: { title: string; fields: FieldDef[]; href: string; prefix: string; direct: boolean }[];
}

const settingsHref: Record<SettingsSection, string> = {
  infos: "/admin/infos",
  photos: "/admin/photos",
  legal: "/admin/mentions-legales",
};

/** Link to one field of a settings screen. Fails the build if the field is renamed in schemas.ts */
export const toField = (section: SettingsSection, name: string) => {
  if (!settingsFields[section].some((field) => field.name === name)) throw new Error(`documentation.ts: no field "${name}" in ${section}`);
  return `${settingsHref[section]}#${fieldId(section, name)}`;
};

/** The forms of /admin › Textes, one per public page. « À propos » also holds
 *  Umut's own story, as in TextsEditor.astro */
const textForms = textScreens.map(({ page, href, label }) => ({
  title: `Les textes de la page « ${label} »`,
  fields: [...(page === "a-propos" ? aboutFields : []), ...textFields(page)],
  href,
  prefix: "textes",
  direct: true,
}));

/** Umut's own story, in the « À propos » tab */
const storyHref = `/admin/textes/a-propos#${fieldId("textes", "about.text")}`;

const settingsForm = (section: SettingsSection, title: string) => ({
  title,
  fields: settingsFields[section],
  href: settingsHref[section],
  prefix: section,
  direct: true,
});

const collectionForm = (collection: CollectionKey, title: string, href: string) => ({
  title,
  fields: collectionFields[collection],
  href,
  prefix: collection,
  direct: false,
});

// « #ajouter » opens the empty form as soon as the screen loads (scripts/admin/collection.ts)
export const shortcutGroups: { title: string; items: Shortcut[] }[] = [
  {
    title: "Au quotidien",
    items: [
      { label: "Lire mes messages", href: "/admin/messages", icon: "inbox" },
      { label: "Ajouter un avis client", href: "/admin/temoignages#ajouter", icon: "star" },
      { label: "Ajouter un service", href: "/admin/programmes#ajouter", icon: "dumbbell" },
      { label: "Modifier un service ou un prix", href: "/admin/programmes", icon: "pencil" },
      { label: "Ajouter une question fréquente", href: "/admin/faq#ajouter", icon: "help" },
    ],
  },
  {
    title: "Photos et vidéos",
    items: [
      { label: "Changer ma photo d’accueil", href: toField("photos", "photos.hero"), icon: "image" },
      { label: "Changer ma photo « À propos »", href: toField("photos", "photos.about"), icon: "image" },
      { label: "Ajouter une photo à la galerie", href: "/admin/photos/galerie#ajouter", icon: "plus" },
      { label: "Ajouter une vidéo", href: "/admin/videos#ajouter", icon: "video" },
    ],
  },
  {
    title: "Mes informations",
    items: [
      { label: "Changer mon téléphone", href: toField("infos", "phone"), icon: "phone" },
      { label: "Changer mon e-mail de contact", href: toField("infos", "email"), icon: "mail" },
      { label: "Changer mes horaires", href: toField("infos", "hours"), icon: "info" },
      { label: "Mettre mes réseaux sociaux", href: toField("infos", "socials"), icon: "globe" },
      { label: "Modifier ma présentation", href: storyHref, icon: "pencil" },
      { label: "Changer les textes d’une page", href: "/admin/textes", icon: "pencil" },
      { label: "Compléter les mentions légales", href: toField("legal", "legal.name"), icon: "scale" },
    ],
  },
  {
    title: "Mon compte",
    items: [
      { label: "Changer mon mot de passe", href: "/admin/comptes#password-title", icon: "key" },
      { label: "Changer mon e-mail de connexion", href: "/admin/comptes#me-title", icon: "mail" },
      { label: "Donner un accès à quelqu’un", href: "/admin/comptes#create-title", icon: "users" },
    ],
  },
];

export const basics: HowTo[] = [
  {
    title: "Modifier quelque chose sur le site",
    steps: [
      "Ouvrez la rubrique dans le menu. Sur téléphone, touchez d’abord « Menu » en haut.",
      "Changez ce que vous voulez. Dans une liste (services, avis, questions…), cliquez d’abord sur « Modifier ».",
      "Cliquez sur le bouton vert « Enregistrer ». Le message « C’est enregistré, c’est en ligne ✓ » confirme que c’est fait.",
      "Cliquez sur « Voir sur le site » pour vérifier. Si le site était déjà ouvert, rechargez la page.",
    ],
    notes: [
      "Tant que vous n’avez pas cliqué sur « Enregistrer », rien ne change sur le site. Si vous quittez la page ou fermez la fenêtre avant, vos changements sont perdus.",
    ],
  },
  {
    title: "Masquer ou supprimer : quelle différence ?",
    notes: [
      "« Masquer » retire du site mais garde tout ici. Le bouton « Afficher » le remet en ligne quand vous voulez.",
      "« Supprimer » efface pour de bon, après une confirmation. Vous ne pourrez pas le récupérer vous-même.",
      "En cas de doute, choisissez toujours « Masquer ».",
    ],
  },
  {
    title: "Changer l’ordre d’une liste",
    steps: [
      "Ouvrez la rubrique (services, questions, avis, vidéos ou galerie).",
      "Cliquez sur la flèche vers le haut ou vers le bas, à côté de la ligne à déplacer.",
      "C’est enregistré tout de suite : l’ordre de la liste est l’ordre sur le site.",
    ],
  },
  {
    title: "Envoyer une photo",
    steps: [
      "Cliquez sur « Choisir une photo », puis prenez-la dans votre téléphone ou votre ordinateur.",
      "Attendez le message « Photo prête ✓ ».",
      "Écrivez une courte description de ce que montre la photo.",
      "Cliquez sur « Enregistrer ».",
    ],
    notes: [
      "Formats acceptés : JPG, PNG, WebP, AVIF ou HEIC (iPhone), 15 Mo maximum.",
      "La photo est redimensionnée et allégée toute seule. Les données cachées, comme le lieu où elle a été prise, sont effacées.",
      "La description ne s’affiche pas sur le site : elle sert aux personnes malvoyantes et à Google.",
    ],
  },
  {
    title: "Taper la barre droite | (étapes, réseaux, chiffres clés)",
    notes: [
      "Quelques cases demandent une barre droite | entre deux informations, par exemple : Instagram | https://www.instagram.com/votre-compte",
      "Sur un PC avec un clavier français : AltGr + 6. Sur un Mac français : Option + Maj + L.",
      "Sur téléphone : ouvrez le clavier des chiffres, puis celui des symboles.",
      "Le plus simple : copiez celle-ci | et collez-la.",
    ],
  },
  {
    title: "Les traductions en anglais et en turc",
    notes: [
      "Votre site existe en français, en anglais et en turc. Les cases de traduction sont rangées en bas des formulaires, dans « Traductions (facultatif) » : cliquez dessus pour les ouvrir.",
      "En général, une traduction laissée vide affiche le texte français.",
      "Deux exceptions dans « Infos du site » : sans traduction, les horaires et les conditions affichent un texte prévu au départ, pas votre texte français. Si vous les changez, changez aussi leur traduction.",
      "Dans « Textes », les traductions sont déjà remplies. Si vous changez un texte français, changez aussi sa traduction : elle ne suit pas toute seule.",
      "Les avis clients ne se traduisent pas : ce sont les mots exacts du client.",
    ],
  },
  {
    title: "Trouver de l’aide sur une case",
    notes: [
      "À côté de la plupart des cases, un bouton rond « ? » explique à quoi elle sert, avec un exemple.",
      "Les mêmes explications sont dans cette page, sous chaque rubrique, dans « Toutes les cases expliquées ».",
    ],
  },
];

export const guides: Guide[] = [
  {
    section: "messages",
    howTos: [
      {
        title: "Répondre à une demande",
        steps: [
          "Ouvrez « Messages ». Les plus récents sont en haut, les nouveaux portent l’étiquette « Nouveau ».",
          "Cliquez sur l’adresse e-mail pour écrire à la personne, ou sur son numéro pour l’appeler.",
          "Une fois la réponse envoyée, cliquez sur « Marquer comme lu ».",
        ],
        notes: [
          "Ouvrir la page ne marque pas les messages comme lus : c’est vous qui décidez. Le chiffre rouge du menu compte ceux qui restent.",
          "Vous répondez depuis votre propre messagerie : la réponse n’est pas gardée ici.",
        ],
        links: [{ label: "Ouvrir mes messages", href: "/admin/messages" }],
      },
      {
        title: "Recevoir aussi les demandes par e-mail",
        notes: [
          "Si l’envoi d’e-mails est activé sur le site, chaque demande vous arrive aussi par e-mail. Répondez à cet e-mail : votre réponse part directement au visiteur.",
          "Rien n’arrive ? Regardez dans les indésirables, puis demandez à votre développeur quelle adresse est réglée. Dans tous les cas, la demande est bien ici.",
        ],
      },
      {
        title: "Supprimer un message",
        notes: [
          "« Supprimer » efface le message pour de bon. Notez d’abord les coordonnées si vous devez encore répondre.",
          "Ces messages contiennent des données personnelles : supprimez ceux dont vous n’avez plus besoin. Au bout de 3 ans, ils s’effacent tout seuls.",
        ],
      },
    ],
  },
  {
    section: "textes",
    howTos: [
      {
        title: "Changer un texte du site",
        steps: [
          "Ouvrez « Textes », puis l’onglet de la page à modifier : Accueil, À propos, Méthode, Services ou Réserver.",
          "Tout est déjà rempli avec ce qui est en ligne. Changez le texte voulu.",
          "Plus bas, dans « Textes en anglais et en turc », changez aussi sa traduction.",
          "Cliquez sur « Enregistrer ».",
        ],
        notes: [
          "Pour revenir au texte de départ, videz la case puis enregistrez.",
          "Dans le texte de présentation de l’accueil, gardez {zone} : il est remplacé par votre zone.",
          "Ne promettez pas de résultat et n’annoncez pas un diplôme que vous ne pouvez pas prouver : c’est interdit par la loi.",
        ],
        links: [{ label: "Ouvrir mes textes", href: "/admin/textes" }],
      },
      {
        title: "Écrire ma présentation",
        notes: [
          "Laissez une ligne vide entre deux paragraphes.",
          "Les 2 premiers paragraphes s’affichent aussi sur l’accueil : mettez l’essentiel au début.",
        ],
        links: [{ label: "Votre parcours", href: storyHref }],
      },
      {
        title: "Ce qui ne se change pas ici",
        notes: ["Les boutons, les menus et les pages légales. Demandez à votre développeur."],
      },
    ],
    forms: textForms,
  },
  {
    section: "programmes",
    howTos: [
      {
        title: "Ajouter un service",
        steps: [
          "Cliquez sur « Ajouter un service ».",
          "Remplissez au minimum le nom. Le résumé, « Pour qui ? » et « Ce qui est inclus » aident beaucoup le visiteur à choisir.",
          "« Ce qui est inclus » s’affiche sur la carte du service et sur sa page. Si vous le modifiez, pensez aussi aux versions anglaise et turque, plus bas dans le formulaire.",
          "Cliquez sur « Enregistrer ». Le service a aussitôt sa carte et sa propre page.",
        ],
        notes: ["Pas encore prêt ? Décochez « Afficher sur le site » avant d’enregistrer, et réaffichez-le plus tard."],
        links: [{ label: "Ajouter un service", href: "/admin/programmes#ajouter" }],
      },
      {
        title: "Afficher, changer ou enlever un prix",
        steps: [
          "Cliquez sur « Modifier » à côté du service, puis descendez jusqu’à « Prix (facultatif) ».",
          "Mettez seulement le nombre, par exemple 60, puis ce qu’il couvre, par exemple « / séance ».",
          "Pour ne montrer aucun prix, videz « Prix à partir de » et « Texte à la place du prix ».",
          "Cliquez sur « Enregistrer ».",
        ],
        notes: [
          "« Texte à la place du prix » (par exemple « sur devis ») passe avant le nombre : s’il est rempli, le nombre ne s’affiche pas.",
        ],
        links: [{ label: "Ouvrir mes services", href: "/admin/programmes" }],
      },
      {
        title: "Mettre un service en avant",
        steps: [
          "Cliquez sur « Modifier » à côté du service actuellement recommandé et décochez « Mettre ce service en avant ». Enregistrez.",
          "Ouvrez le nouveau service, cochez la même case et enregistrez.",
        ],
        notes: ["Un seul à la fois : si plusieurs sont cochés, seul le premier de la liste est mis en avant sur l’accueil."],
      },
      {
        title: "Indiquer « Complet » ou « Dernières places »",
        steps: [
          "Cliquez sur « Modifier », puis choisissez dans « Petite étiquette ».",
          "Remettez « Aucune » quand ce n’est plus vrai, et enregistrez.",
        ],
      },
      {
        title: "L’adresse de la page d’un service",
        notes: [
          "Elle se crée toute seule à partir du nom. Évitez de la changer ensuite : les liens déjà partagés ne marcheraient plus.",
          "Si vous la changez quand même, corrigez-la aussi dans les questions fréquentes affichées sur ce service.",
        ],
      },
    ],
    forms: [collectionForm("programmes", "Toutes les cases expliquées", "/admin/programmes")],
  },
  {
    section: "faq",
    howTos: [
      {
        title: "Ajouter une question",
        steps: [
          "Cliquez sur « Ajouter une question ».",
          "Écrivez la question comme un client la poserait, puis votre réponse en quelques phrases.",
          "Indiquez où elle s’affiche, puis cliquez sur « Enregistrer ».",
        ],
        links: [{ label: "Ajouter une question", href: "/admin/faq#ajouter" }],
      },
      {
        title: "Choisir les pages où elle s’affiche",
        notes: [
          "Dans « Pages où elle s’affiche », mettez un mot par ligne, en minuscules.",
          "accueil : la page d’accueil.",
          "programmes : la page « Services ».",
          "L’adresse d’un service, par exemple coaching-complet : la page de ce service. Vous la trouvez dans « Services », « Modifier », « Adresse de la page ».",
          "Un mot mal écrit ne provoque pas d’erreur, mais la question ne s’affiche pas.",
        ],
        links: [{ label: "Ouvrir mes questions", href: "/admin/faq" }],
      },
    ],
    forms: [collectionForm("faqs", "Toutes les cases expliquées", "/admin/faq")],
  },
  {
    section: "temoignages",
    howTos: [
      {
        title: "Ajouter un avis",
        steps: [
          "Demandez au client son accord écrit (SMS, message ou e-mail) et gardez-le.",
          "Cliquez sur « Ajouter un avis », cochez la case de l’accord et mettez sa date.",
          "Recopiez ses mots tels quels, avec son prénom ou ses initiales.",
          "Cliquez sur « Enregistrer ».",
        ],
        notes: [
          "Sans accord écrit, l’avis ne peut pas être enregistré.",
          "N’inventez jamais un avis, une note ou un résultat : c’est interdit par la loi, et cela se voit.",
        ],
        links: [{ label: "Ajouter un avis", href: "/admin/temoignages#ajouter" }],
      },
      {
        title: "Mettre une photo, ou un avant / après",
        steps: [
          "Dans l’avis, choisissez « Une seule photo » ou « Avant / après (2 photos) ».",
          "Envoyez la photo, ou les deux.",
          "Pour un avant / après, cochez aussi l’accord écrit pour ces photos, puis enregistrez.",
        ],
        notes: [
          "Les deux photos sont superposées, avec un curseur à faire glisser. Sous chaque photo, réglez le « Cadrage » (zoom et position) jusqu’à ce que les deux moitiés du corps se rejoignent dans l’aperçu « Les deux photos ensemble ».",
          "Un avant / après a besoin des deux photos et de cet accord : sinon, l’enregistrement est refusé.",
          "Si vous changez de choix puis enregistrez, les photos de l’autre choix sont retirées de l’avis.",
        ],
        links: [{ label: "Ouvrir mes avis", href: "/admin/temoignages" }],
      },
      {
        title: "Choisir l’avis affiché en haut de l’accueil",
        steps: ["Ouvrez votre avis préféré avec « Modifier ».", "Cochez « Afficher cet avis tout en haut de l’accueil » et enregistrez."],
        notes: ["Il remplace automatiquement l’ancien. Si aucun n’est coché, c’est le premier de la liste."],
      },
      {
        title: "Un client change d’avis",
        notes: [
          "S’il ne veut plus apparaître, supprimez son avis. « Masquer » le retire du site tout de suite, mais garde ses mots et ses photos ici.",
        ],
      },
    ],
    forms: [collectionForm("temoignages", "Toutes les cases expliquées", "/admin/temoignages")],
  },
  {
    section: "photos",
    howTos: [
      {
        title: "Changer la photo d’une page",
        steps: [
          "Dans « Photos des pages », trouvez la photo à remplacer.",
          "Cliquez sur « Choisir une photo » et attendez « Photo prête ✓ ».",
          "Cliquez sur « Enregistrer » en bas.",
        ],
        notes: ["« Retirer la photo » remet la photo de départ : il n’y a jamais de trou sur le site."],
        links: [{ label: "Ouvrir les photos des pages", href: "/admin/photos" }],
      },
      {
        title: "Gérer la galerie de l’accueil",
        steps: [
          "Ouvrez l’onglet « Galerie de l’accueil ».",
          "Ajoutez une photo, ou changez l’ordre avec les flèches.",
          "Masquez ou supprimez celles que vous ne voulez plus.",
        ],
        notes: [
          "Tant que la galerie est vide, le site affiche les photos de départ. Dès que vous affichez une photo à vous, elles disparaissent du site.",
          "Pour garder les photos de départ avec les vôtres, cliquez d’abord sur « Ajouter les photos de départ », quand la galerie est encore vide.",
        ],
        links: [
          { label: "Ouvrir la galerie", href: "/admin/photos/galerie" },
          { label: "Ajouter une photo", href: "/admin/photos/galerie#ajouter" },
        ],
      },
      {
        title: "Quelle photo choisir ?",
        notes: [
          "Une photo nette, bien éclairée, prise en salle.",
          "Seulement vos photos, avec l’accord des personnes qu’on y reconnaît.",
          "Les photos des services et des avis se changent dans leur propre rubrique.",
        ],
      },
    ],
    forms: [
      settingsForm("photos", "Toutes les photos des pages"),
      collectionForm("photos", "Les cases de la galerie", "/admin/photos/galerie"),
    ],
  },
  {
    section: "videos",
    howTos: [
      {
        title: "Ajouter une vidéo",
        steps: [
          "Cliquez sur « Ajouter une vidéo », puis « Choisir une vidéo ».",
          "Gardez la page ouverte pendant l’envoi, puis pendant la préparation. En Wi-Fi, c’est plus rapide.",
          "Quand « Vidéo prête ✓ » s’affiche, écrivez ce qu’elle montre et cliquez sur « Enregistrer ».",
        ],
        notes: [
          "Formats acceptés : MP4, MOV (iPhone) ou WebM, 300 Mo maximum.",
          "Seules les 90 premières secondes sont gardées : coupez le début avant l’envoi s’il n’est pas utile.",
        ],
        links: [{ label: "Ajouter une vidéo", href: "/admin/videos#ajouter" }],
      },
      {
        title: "Choisir les vidéos de l’accueil",
        notes: [
          "Les 3 premières vidéos affichées de la liste passent sur l’accueil. Mettez vos préférées en haut avec les flèches.",
          "Sans aucune vidéo, la section « En vidéo » n’apparaît pas.",
        ],
        links: [{ label: "Ouvrir mes vidéos", href: "/admin/videos" }],
      },
    ],
    forms: [collectionForm("videos", "Toutes les cases expliquées", "/admin/videos")],
  },
  {
    section: "infos",
    howTos: [
      {
        title: "Changer mes coordonnées et mes horaires",
        steps: [
          "Modifiez le téléphone, l’e-mail ou les horaires.",
          "Cliquez sur « Enregistrer » en bas : tout le site est mis à jour d’un coup.",
        ],
        notes: [
          "Mettez l’indicatif du pays (+33 ou +41) : le bouton WhatsApp en a besoin.",
          "Cet e-mail est celui que voient les visiteurs. Celui qui sert à vous connecter se change dans « Comptes ».",
        ],
        links: [
          { label: "Téléphone", href: toField("infos", "phone") },
          { label: "E-mail", href: toField("infos", "email") },
          { label: "Horaires", href: toField("infos", "hours") },
        ],
      },
      {
        title: "Mettre mes réseaux sociaux",
        steps: [
          "Dans l’application, ouvrez votre profil et copiez son lien.",
          "Écrivez un réseau par ligne : le nom, une barre droite |, puis le lien complet avec https://",
          "Cliquez sur « Enregistrer ».",
        ],
        links: [{ label: "Réseaux sociaux", href: toField("infos", "socials") }],
      },
      {
        title: "Changer mes chiffres clés",
        notes: [
          "Un chiffre par ligne : nombre | unité | explication. Mettez-en au moins 2, sinon le site garde ceux de départ.",
          "L’accueil en montre 2 : les deux premiers ou, si vous en mettez 4 ou plus, le premier et le troisième.",
          "Seulement des chiffres vrais.",
        ],
        links: [{ label: "Chiffres clés", href: toField("infos", "metrics") }],
      },
    ],
    forms: [settingsForm("infos", "Toutes les cases expliquées")],
  },
  {
    section: "legal",
    howTos: [
      {
        title: "Remplir les mentions légales",
        steps: [
          "Préparez votre document de création d’activité et votre contrat d’assurance.",
          "Remplissez les cases une par une, puis cliquez sur « Enregistrer ».",
          "Vérifiez le résultat avec « Voir sur le site ».",
        ],
        notes: [
          "Un doute sur le statut ou la TVA ? Demandez à votre comptable.",
          "Pour l’hébergeur du site, demandez à votre développeur.",
        ],
        links: [{ label: "Ouvrir les mentions légales", href: "/admin/mentions-legales" }],
      },
    ],
    forms: [settingsForm("legal", "Toutes les cases expliquées")],
  },
  {
    section: "comptes",
    howTos: [
      {
        title: "Changer mon mot de passe",
        steps: [
          "Dans « Changer mon mot de passe », tapez l’actuel, puis le nouveau.",
          "Au moins 12 caractères : une petite phrase est plus facile à retenir.",
          "Validez. Vos autres appareils sont déconnectés.",
        ],
        links: [{ label: "Changer mon mot de passe", href: "/admin/comptes#password-title" }],
      },
      {
        title: "J’ai oublié mon mot de passe",
        steps: [
          "Sur la page de connexion, cliquez sur « Mot de passe oublié ? ».",
          "Tapez l’e-mail de votre compte, puis ouvrez le lien reçu par e-mail.",
          "Choisissez un nouveau mot de passe.",
        ],
        notes: [
          "Le lien marche une heure et une seule fois. Regardez aussi dans les indésirables.",
          "Gardez donc un e-mail à jour dans « Mon compte » : sans lui, pas de lien.",
        ],
        links: [{ label: "Vérifier mon e-mail", href: "/admin/comptes#me-title" }],
      },
      {
        title: "Donner ou retirer un accès",
        steps: [
          "Dans « Ajouter un compte », mettez un nom, un e-mail et un mot de passe.",
          "Envoyez-lui le mot de passe en privé. Cette personne pourra le changer après sa première connexion.",
        ],
        notes: [
          "Un compte peut tout changer sur le site et lire vos messages : seulement pour quelqu’un de confiance.",
          "Pour retirer l’accès, cliquez sur « Supprimer » à côté du compte. Le contenu du site ne bouge pas.",
          "Vous ne pouvez pas supprimer votre propre compte.",
        ],
        links: [{ label: "Ajouter un compte", href: "/admin/comptes#create-title" }],
      },
    ],
  },
  {
    section: "sauvegardes",
    howTos: [
      {
        title: "Régler et lancer une sauvegarde",
        steps: [
          "Choisissez le mode de la nuit : désactivée, sur le serveur ou par e-mail.",
          "« Lancer une sauvegarde » en fait une tout de suite, « Télécharger une archive chiffrée » la garde hors du serveur.",
          "Vérifiez le résultat dans l’historique.",
        ],
        notes: [
          "Les photos et vidéos envoyées ne sont pas dedans (volume « uploads »).",
          "La restauration se fait au terminal, avec la clé de chiffrement : voir le README.",
        ],
        links: [{ label: "Ouvrir les sauvegardes", href: "/admin/sauvegardes" }],
      },
    ],
  },
];

export const problems: HowTo[] = [
  {
    title: "J’ai enregistré, mais je ne vois rien sur le site",
    notes: [
      "Rechargez la page du site.",
      "Dans la liste, vérifiez que la ligne porte « En ligne » et pas « Masqué du site ».",
      "Pour une question fréquente, vérifiez les pages choisies. Pour une vidéo, vérifiez qu’elle est parmi les 3 premières.",
      "Vérifiez que vous regardez le site en français : une traduction déjà remplie ne change pas toute seule.",
    ],
  },
  {
    title: "Je vois « [À CONFIRMER] » sur le site",
    notes: [
      "Une information manque. Remplissez la case dans « Infos du site » ou « Mentions légales ». L’accueil de cet espace liste l’essentiel de ce qui reste à compléter.",
    ],
    links: [
      { label: "Infos du site", href: "/admin/infos" },
      { label: "Mentions légales", href: "/admin/mentions-legales" },
      { label: "Voir ce qui manque", href: "/admin" },
    ],
  },
  {
    title: "Le bouton « Enregistrer » ne fait rien",
    notes: [
      "Une case obligatoire est vide ou mal remplie : le navigateur vous y ramène avec un petit message. Corrigez-la, puis réessayez.",
      "Pendant l’envoi d’une vidéo, le bouton est bloqué : attendez « Vidéo prête ✓ ».",
    ],
  },
  {
    title: "« Fichier trop lourd » ou format refusé",
    notes: [
      "Photo : 15 Mo maximum (JPG, PNG, WebP, AVIF, HEIC). Vidéo : 300 Mo maximum (MP4, MOV, WebM).",
      "Pour une vidéo trop lourde, raccourcissez-la dans votre téléphone, puis renvoyez-la.",
    ],
  },
  {
    title: "« Cette adresse de page est déjà utilisée »",
    notes: ["Deux services ne peuvent pas avoir la même adresse. Changez le nom du service, ou écrivez une autre « Adresse de la page »."],
  },
  {
    title: "« Le serveur ne répond pas »",
    notes: [
      "Vérifiez votre connexion internet et réessayez dans un instant. Si cela dure, prévenez votre développeur, avec une capture d’écran.",
    ],
  },
  {
    title: "On me redemande de me connecter",
    notes: [
      "C’est normal : par sécurité, la connexion dure 7 jours. Elle s’arrête aussi quand vous changez votre mot de passe sur un autre appareil.",
    ],
  },
  {
    title: "« Trop de tentatives »",
    notes: [
      "Après plusieurs mots de passe faux, la connexion est bloquée quelques minutes. Attendez un quart d’heure, ou utilisez « Mot de passe oublié ? ».",
    ],
  },
  {
    title: "J’ai supprimé quelque chose par erreur",
    notes: ["Vous ne pouvez pas le récupérer ici. Prévenez vite votre développeur : il pourra peut-être le retrouver dans une sauvegarde."],
  },
];
