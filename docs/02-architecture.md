# Architecture du site

## Choix : multi-pages avec une page d'accueil « longue »

**Pas un single page.** L'accueil se lit comme une landing (tout le parcours en un scroll),
mais chaque sujet important a **sa propre URL** :

| Pourquoi | Détail |
|---|---|
| SEO local | Une page = une intention de recherche (« coach musculation [ville] », « préparation compétition bodybuilding », « coaching en ligne »). Un single page ne peut se positionner que sur une seule. |
| Partage | Umut peut envoyer le lien direct « Tarifs » ou « Prépa compétition » en DM Instagram/WhatsApp. |
| Évolution | Ajouter un programme, un blog ou une 2ᵉ langue = ajouter des fichiers, pas refondre. |
| Mesure | Analytics par page → on sait ce qui convertit. |

La navigation (`Services · Méthode · Avis · À propos` + CTA, sans numéros ni page Tarifs : D31, D32) pointe vers des **pages**, sauf « Avis » (section de l'accueil, masquée sans avis : D51).
Sur l'accueil, chaque section reprend ces blocs en version courte avec un lien `[ voir le détail ]`.

## Plan du site (v1)

```
/                              Accueil (landing longue)
/methode                       La méthode « Mesurer. Ajuster. Progresser. »
/programmes                    Les 3 services (menu « Services »)
/programmes/[slug]             1 page par offre (générée depuis src/content/programmes)
/tarifs                        Redirection 301 vers /programmes (aucun prix affiché, D31)
/a-propos                      Umut : parcours, diplômes, palmarès, valeurs
/reserver                      Prise de RDV (widget agenda) + formulaire de contact
/mentions-legales
/confidentialite
/404
```

**Langues (D25)** : chaque page existe en français (racine), anglais (`/en/…`) et turc (`/tr/…`), mêmes slugs
(`/en/programmes/coaching-individuel`). Un middleware (`src/middleware.ts`) retire le préfixe et donne la langue
aux pages (`Astro.locals.lang`, `Astro.locals.path`) : un seul fichier par page. `/admin` reste en français.

Programmes de départ (à valider, cf. `05-decisions.md`) :
- `coaching-individuel` — séances 1:1 en salle
- `suivi-en-ligne` — programme + suivi hebdo à distance
- `preparation-competition` — prépa bodybuilding / physique (scène)
- `nutrition` — plan alimentaire et ajustements (si Umut est habilité)

**v2 possibles** (prévoir la structure, ne pas coder) : `/resultats` (transformations), `/blog`,
version `/de/`, espace client.

## Header & navigation

- Desktop (≥ 1024) : barre 76 px, fond blanc, filet bas 1 px `line`. Logo symbole + wordmark à gauche.
  Liens regroupés à droite avec la langue et le CTA, séparés par un filet (D37) : Space Grotesk 500, sans numéro (D32),
  barre graphite 2 px au survol, lien actif en `cobalt-500` avec barre cobalt.
  CTA « Demander un rendez-vous » **graphite** avec pastille ronde `cobalt-400` (pour laisser le cobalt plein au CTA du hero).
- Mobile (< 1024) : barre 64 px, wordmark, langue, bouton court `dark` « RDV » (la prise de contact à un geste, D47) + bouton menu carré 44 px bordé.
  Menu ouvert = **plein écran graphite**, liens 26 px Bold (actif en `cobalt-400`),
  sélecteur de langue (3 drapeaux) puis CTA cobalt plein en bas. Échap ferme, focus piégé, `body` non scrollable.
  Le volet descend, les liens basculent en 3D l'un après l'autre, tout remonte à la fermeture (design system §8).
- Sélecteur de langue (`layout/LangSwitcher.astro`) : à gauche du CTA (et du bouton menu sur mobile), petit drapeau +
  code `FR` / `EN` / `TR`, liste déroulante ; il mène à la même page dans l'autre langue.
- Header **sticky**, sans ombre ; au scroll, garder le filet bas.

## Accueil — sections dans l'ordre

| # | Section | Contenu | Fond |
|---|---|---|---|
| 00 | **Hero** (D33) | Grille « bento ». Case titre : label `Umut Paçal · coach musculation · FR / TR / EN`, H1 « Mesurer. Ajuster. Progresser. » (« Ajuster. » en cobalt) suivi, dans le même H1, de « Coach musculation, en salle et en ligne. », chapeau avec la zone, CTA cobalt + `[ voir les services ]`. À côté : grand portrait, avec le bouton « Qui suis-je ? » vers `/a-propos` en haut à droite, qui déborde du cadre (D38). Dessous : case **avis client** (1er témoignage réel de l'API ; en `pnpm dev` sans avis, un gabarit « exemple » ; en ligne sans avis, une case « en bref » : qualification, langues, zone, jamais de faux avis) et **2 chiffres** avec icône (`/admin` › Infos du site, sinon 12 sem. et 24 h). | labo |
| ~~01~~ | ~~Bandeau chiffres~~ | Intégré au bas du hero (D32). | — |
| 02 | **Services** | Cartes d'offre (D42, D54) : les offres côte à côte, chacune avec sa liste « Ce qui est inclus » (✓), saisie dans `/admin` › Services et reprise sur sa page. À la place du prix, la durée en gros chiffre mono (prix seulement s'il est saisi, D31). L'offre « mise en avant » : cadre graphite, `RecommendedTag`, bouton cobalt « Réserver une séance » ; les autres : bouton secondaire vers leur page. Pas de photo. Conditions dessous. | labo |
| 03 | **Méthode** | « La fiche » (D48, remplace la courbe de D41) : à gauche les 3 étapes numérotées 01 / 02 / 03 (Mesurer · séance 1 · S01, Ajuster · chaque semaine · S02 → S11, Progresser · semaine 12 · S12) ; à droite un extrait de la fiche de suivi de `/methode` redessiné aux couleurs du site (5 semaines, squat, poids, ressenti, note du coach, ligne d'évolution avec mini-courbe cobalt), **valeurs fictives annoncées** au-dessus du tableau. Survoler une étape allume ses semaines (et inversement), en CSS seul. Lien vers `/methode`. Mobile : poids et ressenti masqués. Placée après les services (D42). | labo |
| 03c | **Bande photo** | Titre léger « galerie » (D38). Ses photos à la salle, de bord à bord, défilement lent (pause au survol / bouton, statique si mouvement réduit) (D32). | blanc |
| 04 | **Avis** | Témoignages réels (consentement écrit), cartes blanches, avec une photo ou un avant / après (D51). Lien « Avis » du menu (`/#avis`). Sans avis : section absente du site ; en `pnpm dev`, 3 gabarits marqués « exemple » (D32). | blanc |
| ~~02b~~ | ~~Une semaine type~~ | Retirée (D32) : ne collait plus aux 3 services. | — |
| ~~06~~ | ~~À propos (court)~~ | Retirée (D38) : remplacée par le bouton « Qui suis-je ? » du hero. | — |
| 06b | **En vidéo** | Les 3 premières vidéos affichées de `/admin` › Vidéos, hébergées par l'API, en boucle sans le son tant qu'elles sont à l'écran, bouton pause ; box graphite « rejoindre les réseaux » (Instagram, TikTok…) dans la place libre s'il en manque (D43) ; section absente sans vidéo (D30). | labo |
| 07 | **FAQ** | 5–6 questions (`<details>`), depuis `src/content/faq`. | labo |
| 08 | **CTA final** | Bandeau graphite : « Première séance : on mesure où vous en êtes. » + CTA cobalt (cobalt-500 sur graphite OK car c'est un aplat bouton avec texte blanc 6,6:1). | graphite |
| — | **Footer** | Wordmark, coordonnées, horaires, réseaux, liens légaux, `© année umut.` en mono. | graphite |

## Pages internes — gabarit commun
1. En-tête de page : section-label (`02 / programmes`), H1, chapeau (`text-lead`), éventuel CTA.
2. Corps en sections alternant labo / blanc, séparées par des filets.
3. CTA final graphite (même composant que l'accueil).

### /programmes/[slug]
Hero (titre, pour qui, format, durée) → « Ce qui est inclus » (liste à puces carrées cobalt)
→ « Déroulé » (timeline numérotée semaine 01 → 12) → Tarif lié → FAQ spécifique → CTA.

### /tarifs
Retirée (D31) : redirection 301 vers `/programmes`. Si Umut saisit un jour un prix dans `/admin`, il s'affiche sur la carte et la page du service.

### /reserver
Pas d'agenda en ligne pour l'instant (D16) ; un lien s'affiche si Umut en renseigne un (D7). Depuis D47 :
en-tête court sans photo avec le bouton « Écrire sur WhatsApp » (message prérempli) et un lien vers le formulaire ;
dessous, à gauche, le formulaire (nom, e-mail, téléphone facultatif, **objectif en puces radio**, message
**facultatif**) + mention RGPD, remplacé après l'envoi par un panneau de remerciement (focus sur son titre, bouton
WhatsApp) ; à droite, la photo `bannerBooking` (sinon `bilan`), le contact direct (WhatsApp, téléphone, e-mail),
les réseaux, les horaires et les 3 étapes.

## Modèle de contenu (MongoDB via l'API — voir D2/D9 dans `05-decisions.md`)

Le contenu éditable vit dans MongoDB (modèles Mongoose dans `server/src/models/`), servi par l'API
(`/api/programmes`, `/api/faqs`, `/api/temoignages`, `/api/settings`, `/api/texts`, `/api/uploads`, `/api/messages`) et modifiable depuis `/admin`.
Les pages Astro le lisent côté serveur via `src/lib/api.ts` (`API_URL`, cache 5 s, repli sur `src/data/site.ts` si l'API ne répond pas).
Champs : modèle prévu par le kit ci-dessous, avec en plus côté API — programmes : `priceUnit` (« / mois »), `priceLabel`
(remplace le prix, ex. « sur devis »), `status` (badge), `image {url, alt}`, `visible` ; témoignages : `consentDate` obligatoire ;
settings : `metrics` (bandeau chiffres, masqué si vide), `about {title, text, tags}`, `photos {hero, about}`.
Les photos envoyées sont converties en WebP (2000 px max, métadonnées EXIF/GPS supprimées).

```ts
programmes: {
  title: string; slug: string; order: number;
  summary: string;              // 1 phrase pour les cartes
  audience: string;             // « pour qui »
  format: 'salle' | 'en-ligne' | 'hybride';
  duration?: string;            // « 12 semaines »
  priceFrom?: number;           // en CHF/EUR, undefined = « sur devis »
  currency: 'CHF' | 'EUR';
  includes: string[];
  steps?: { label: string; text: string }[];
  featured?: boolean;
  image?: image();
}
faq:          { question: string; order: number; page: ('accueil'|'tarifs'|'programmes'|string)[] } + body markdown
temoignages:  { name: string; context: string; quote: string; metric?: string; consent: true;
                photoMode: "photo" | "avant-apres"; photo?: image(); before?: image(); after?: image(); photoConsent: boolean }
```
`consent: true` est **obligatoire** dans le schéma (validation Mongoose) : impossible de publier un témoignage sans.
Chaque document a aussi `visible` et `order` (masquer / réordonner depuis l'admin).

Infos globales (nom, ville, adresse salle, téléphone, réseaux, horaires, chiffres du bandeau, lien d'agenda) :
document unique `settings` dans l'API ; `src/data/site.ts` en donne les valeurs par défaut.

## Admin `/admin` (noindex)
Connexion (JWT) → écran d'accueil → rubriques : Messages · Services · Questions fréquentes · Avis clients (case
consentement obligatoire) · Photos · Vidéos · Infos du site · Mentions légales · Comptes · Documentation · Sauvegardes (comptes `dev`
seulement, D44). Pages Astro + scripts vanilla,
avec un style propre à l'admin, simple et coloré, pensé pour Umut (D34, `docs/03-design-system.md` §10).

Routes (statiques, `prerender = true` ; les données sont chargées dans le navigateur après connexion) :
`/admin/connexion` · `/admin` (accueil : bienvenue, cartes des rubriques, « Comment ça marche ? ») · `/admin/messages` ·
`/admin/textes` (+ `/a-propos`, `/methode`, `/services`, `/reserver`, D56) · `/admin/programmes` · `/admin/faq` · `/admin/temoignages` · `/admin/photos` · `/admin/videos` · `/admin/infos` · `/admin/mentions-legales` ·
`/admin/comptes` · `/admin/documentation` (mode d'emploi, D50) · `/admin/sauvegardes` · `/admin/mot-de-passe-oublie` · `/admin/nouveau-mot-de-passe` (lien reçu par
e-mail, D45).
Les rubriques (nom, explication, couleur, icône, où ça s'affiche) sont décrites une fois dans `src/lib/admin/sections.ts`
(menu, cartes de l'accueil, bandeau de chaque page). Les champs des formulaires sont décrits une seule fois dans
`src/lib/admin/schemas.ts` (`help` visible, `tip` dans la bulle « ? », `group` = carte, `lang` = traduction repliée ;
rendu par `AdminForm.astro`, lus et remplis par `src/scripts/admin/form.ts`). Le jeton JWT est gardé dans
`localStorage` (7 jours) ; un 401 renvoie à la connexion. Rôles `admin` / `dev` (D44) : une rubrique `devOnly` n'apparaît
qu'aux comptes `dev` ; l'API le vérifie (`/api/users`, `/api/backups`).

## SEO technique
- `<title>` : `{Page} — umut. coach musculation [Ville]` ; description 140–160 car. par page.
- JSON-LD : `Person` (Umut) + `LocalBusiness`/`HealthAndBeautyBusiness` (si adresse) ou `ProfessionalService`, `Service` par programme, `FAQPage` sur les pages FAQ.
- `og-image` 1200×630 générée depuis la marque (fond labo, wordmark, H1).
- `/sitemap.xml` (généré à la requête : pages + services visibles, en fr / en / tr), `/robots.txt`, canonical par langue, `hreflang` fr / en / tr + `x-default` (français),
  `<html lang>` et `og:locale` selon la langue.

## Tiers & conformité
- **Aucun cookie sans consentement.** Analytics sans cookie (Plausible ou Umami) → pas de bannière nécessaire.
- Widgets tiers (agenda, Instagram, Google Maps) : chargés au clic uniquement.
- Polices auto-hébergées (pas d'appel à fonts.googleapis.com).
