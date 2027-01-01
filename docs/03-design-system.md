# Design system — umut. · Performance lab · Bleu cobalt

> Référence visuelle : `design-reference/06-bleu-cobalt.html` (+ `.png`).
> Tokens : `src/styles/tokens.css`. Ce document dit **quand** et **comment** les utiliser.

## 1. Principes
1. **Le labo.** Fond clair et neutre, filets fins, grilles visibles. On montre de la rigueur.
2. **Un seul signal.** Le cobalt indique *où agir* et *ce qui compte*. S'il est partout, il ne dit plus rien.
3. **Tout ce qui se mesure est en mono.** 120 kg × 5 reps, 12 semaines, 89 CHF, 01 / 02.
4. **Angles droits, pas d'ombre, pas de dégradé.** La hiérarchie vient de la taille, du poids et des fonds.
5. **Factuel.** Un ton de coach-ingénieur : précis, direct, **vouvoiement partout** (D14).

## 2. Couleurs

| Token | Hex | Rôle | Contraste |
|---|---|---|---|
| `cobalt-500` | #1F4FD8 | Action principale, point du logo, tracé du symbole, lien actif, donnée en avant | blanc sur cobalt **6,6:1** ✅ · cobalt sur labo **6,0:1** ✅ |
| `cobalt-600` | #1A42B8 | Hover du bouton primaire | 8,4:1 |
| `cobalt-700` | #17379A | Pressed | 10,3:1 |
| `cobalt-400` | #7A9BFF | **Cobalt sur fond graphite** (texte, point, pastille, actif) | sur graphite **6,6:1** ✅ |
| `cobalt-300` | #A9BEFF | Hover de lien sur graphite | 9,5:1 |
| `cobalt-50/100` | #EEF2FD / #DCE5FB | Fond de mise en avant léger, sélection de texte | cobalt-500 sur 50 : 5,7:1 |
| `graphite` | #1A1A1A | Texte, fonds sombres, bouton secondaire plein | sur blanc 17,4:1 |
| `ink` | #000000 | Hover du bouton `dark` uniquement | — |
| `mesure` | #5E5E5E | Texte secondaire, légendes, labels de section | sur labo 5,9:1 ✅ |
| `disabled` | #6E6E6E | Texte désactivé | sur labo 4,6:1 ✅ |
| `muted` | #9A9A9A | **Décoratif sur clair** (2,8:1 ❌ texte) ; texte secondaire OK sur graphite (6,2:1) |
| `line` | #D9D9D6 | Filets 1 px, bordures de carte, champs secondaires | — |
| `subtle` | #ECECE9 | Séparateurs internes, fond « complet » | — |
| `labo` | #F4F4F2 | Fond de page | — |
| `white` | #FFFFFF | Cartes, champs, header | — |
| `line-dark` / `edge-dark` | #333 / #444 | Filets et bordures de contrôles sur graphite | — |
| `success` | #1F7A4D | « Places dispo » | 5,3:1 |
| `warning` | #8A5A00 | « Dernières places » | 5,9:1 |
| `danger` | #B3261E | Erreurs de formulaire | 6,5:1 |

⚠️ **Interdit : `cobalt-500` sur `graphite`** (2,6:1). Sur fond sombre, toujours `cobalt-400`.
Exception : un **bouton** cobalt-500 plein avec texte blanc reste valide sur fond graphite (le contraste mesuré est texte/bouton).

**Proportions** sur un écran type : ~70 % labo/blanc · ~25 % graphite (texte + blocs sombres) · **≤ 5 % cobalt**.

## 3. Typographie

| Token | Police | Taille (375 → 1280) | Usage |
|---|---|---|---|
| `text-display` | Grotesk 700, −6 % | 56 → 100 | Wordmark géant, chiffre héros éventuel |
| `text-h1` | Grotesk 700, −4 % | 40 → 60 | 1 par page |
| `text-h2` | Grotesk 700, −4 % | 32 → 46 | Titres de section |
| `text-h3` | Grotesk 700, −3 % | 22 → 26 | Titres de carte |
| `text-lead` | Grotesk 400 | 19 / 1.55 | Chapeaux |
| `text-body` | Grotesk 400 | 17 / 1.6 | Texte courant (max 68 caractères/ligne → `max-w-[62ch]` ou `max-w-prose`) |
| `text-small` | Grotesk 400 | 15 / 1.55 | Notes, légendes longues |
| `text-label` + `font-mono uppercase` | Mono 400/700 | 12 | Labels de section, de champ, tags |
| `text-micro` + `font-mono` | Mono 400 | 11 | Aide de champ, badges d'état, graduations de graphique |
| `font-mono` 14 | Mono 400 | 14 | Liens tertiaires |
| `.nav-link` | Grotesk 500 | 17 | Navigation du header (D37) |
| `text-data` + `font-mono font-bold` | Mono 700 | 24 → 30 | Valeurs : `120 kg × 5 reps` |
| `text-data-xl` + `font-mono font-bold` | Mono 700 | 48 → 80 | Gros chiffres du bandeau |

Règles : chiffres toujours `tabular-nums` · unités séparées par une espace insécable (`120&nbsp;kg`) ·
signe de multiplication `×` (pas `x`) · flèche `→` pour les progressions · `//` pour les commentaires de label.

## 4. Espace, grille, filets
- Base 4 px. Échelle Tailwind standard (`gap-4` = 16, `gap-6` = 24, `gap-11` = 44, `p-16` = 64).
- Conteneur : `.container-site` (1200 px de contenu, marge `--gutter` 20 → 64 px).
- Rythme vertical : `.section` (64 → 128 px).
- Grille : 12 colonnes desktop, 4 mobile. Les cartes de la planche : 3 colonnes, gap 16.
- **Filets** : `border border-line` (cartes), `border-graphite` (mise en avant, champs), `border-dashed border-muted` (désactivé).
- Signature graphique : le **trait de section** `01 / logo ————` (`.section-label`) et les **crochets** `[ ]` du symbole,
  réutilisables pour encadrer un chiffre clé ou un lien tertiaire.

### Variante `on-dark:`
Variante Tailwind (définie dans `global.css`) active dans toute zone `.on-dark` : un composant gère les deux fonds
sans prop, ex. `text-cobalt-500 on-dark:text-cobalt-400`.

## 5. Logo
Fichiers dans `src/assets/brand/` :

| Fichier | Usage |
|---|---|
| `umut-lockup.svg` / `-dark` | Symbole + wordmark — hero, footer, documents |
| `umut-wordmark.svg` / `-dark` / `-mono` | Wordmark seul — header mobile, réseaux, signatures |
| `umut-symbol.svg` / `-dark` | Symbole seul (crochets + courbe + point) ≥ 48 px |
| `umut-symbol-small.svg` | Symbole < 48 px (trait 8, sans point) — header desktop 32 px |
| `umut-app-icon.svg` | Avatar Instagram/WhatsApp, apple-touch-icon (fond graphite, rayon 22 %) |
| `umut-favicon.svg` (= `public/favicon.svg`) | Favicon 16/32 (carré cobalt, courbe blanche) |

- Zone de protection = hauteur du « u ». Taille mini wordmark : 72 px de large.
- Le point est **toujours** cobalt (500 sur clair, 400 sur sombre). Version mono graphite pour impression N&B.
- Ne pas : déformer, changer la couleur des lettres, ajouter ombre/contour, poser le symbole cobalt sur graphite.

## 6. Composants (props → rendu)

### Button `ui/Button.astro`
Props : `variant: 'primary' | 'dark' | 'secondary' | 'ghost'`, `size: 'md' | 'sm' | 'icon'`, `href?`, `icon?: 'arrow'`, `disabled?`.
| Variante | Repos | Hover | Pressed | Désactivé |
|---|---|---|---|---|
| primary | `bg-cobalt-500 text-white` | `bg-cobalt-600` | `bg-cobalt-700` | `border-dashed border-muted text-disabled bg-transparent` |
| dark | `bg-graphite text-white` | `bg-ink` | `bg-ink` + `translate-y-px` | idem |
| secondary | `bg-white border border-graphite text-graphite` | `bg-graphite text-white` | | idem |
| ghost (lien tertiaire) | `font-mono font-bold text-graphite` rendu `[ en savoir plus ]` (blanc sur graphite), cobalt au survol seulement (D47) | soulignement 1 px | | — |
- Hauteurs : md **52 px** (`h-13`, padding x 24), sm **44 px** (mono 13), icon **52×52**.
- Texte : Grotesk 700 16 px. Flèche `→` SVG 18 px, translate-x 2 px au hover (200 ms).
- Variante `dark` + pastille : CTA du header desktop (`<span>` 8 px rond `cobalt-400` avant le texte).
- Sur fond graphite : primary inchangé ; secondary devient `border-white text-white`.

### Tag `ui/Tag.astro`
`#musculation` : mono 12, `px-3 py-1.5`, `bg-white border border-graphite`. Variante `solid` : `bg-graphite text-white`.

### StatusBadge `ui/StatusBadge.astro`
`status: 'new' | 'available' | 'few' | 'full'` → mono 11 MAJ, `bg-white border-line px-2.5 py-1` + repère 7 px :
new = carré `cobalt-500` · available = rond `success` · few = rond `warning` · full = carré `muted` sur `bg-subtle text-mesure`.

### Field `ui/Field.astro`
Label mono 12 MAJ au-dessus · input 48 px `bg-white border border-graphite rounded-none px-3.5` Grotesk 15 ·
aide mono 11 `text-mesure` (`→ réponse sous 24 h`) · erreur : bordure + texte `danger`, `aria-invalid`, `aria-describedby`.
Focus : anneau cobalt 2 px offset 2.

### SectionLabel `ui/SectionLabel.astro`
Props `index?: string`, `label: string` → `02 / programmes ———`. Utilise `.section-label`.
**Le numéro ne sert que là où il a un sens** (D29) : en-tête de page (numéro du menu), pages légales. Les sections internes (accueil, pages, bandeau final) n'affichent que le libellé : `méthode ———`.

### Metric `ui/Metric.astro`
Le composant signature « labo ». Props `value`, `unit?`, `label`, `trend?: 'up'|'flat'`, `highlight?`.
Valeur `text-data-xl font-mono font-bold` (+ unité en `text-data` `text-mesure`), label mono 12 MAJ dessous,
filet haut 1 px. `highlight` → valeur en cobalt-500.

### ProgressChart `ui/ProgressChart.astro`
SVG reprenant la courbe du logo (polyline + point final cobalt), axes en filets `line`, graduations mono 11 (`S01 … S12`).
Animation `animate-draw` (stroke-dashoffset) déclenchée une fois à l'entrée dans le viewport (IntersectionObserver), désactivée en reduced-motion.
Usage : hero, page méthode. Données **illustratives** → légende « exemple de suivi ».

### ~~ProgramCard~~
Retirée (D42) : remplacée par la carte d’offre `ui/OfferCards.astro` sur l’accueil et sur `/programmes`.

### PricingCard
Comme ProgramCard, prix en `text-data-xl`. `featured` : bordure graphite + tag `Recommandé` (carré cobalt) — **une seule** par grille.

### Carte d'offre `ui/OfferCards.astro` (accueil et `/programmes`, D42, D54)
`.card` `p-6 md:p-8`, pas de photo. De haut en bas, séparés par des filets `line` : H3 + StatusBadge, « pour qui »
(label mono + champ `audience`, à défaut le résumé) ; durée et format côte à côte en `font-mono text-small` gras sous
leur label (D47 : des minutes et des semaines ne se comparent pas en gros chiffres) ; liste
« Ce qui est inclus » de l'offre (champ `includes`, coche SVG graphite 16 px devant chaque élément) ; bouton pleine largeur en bas. Offre mise en avant : bordure + outline graphite (2 px), `RecommendedTag`
fond blanc à cheval sur le bord haut, bouton `primary` (le seul cobalt de la section) + lien ghost ; autres : `secondary`.

### Section Méthode de l'accueil `sections/Method.astro` (D48)
Grille 5 / 7 colonnes. Gauche : liste bordée (filet haut graphite, filets `line`), numéro `font-mono text-data` 700, moment en label mono `mesure`, titre `text-h3`, texte `mesure`. Droite : fiche bordée graphite sur fond blanc, en-tête « fiche de suivi » + « exemple · valeurs fictives » en mono, tableau `text-small` (semaines et chiffres en mono `tabular-nums`, semaine de décharge en italique `mesure`), carré 7 px devant chaque semaine, ligne d'évolution sous un filet graphite (gain en `cobalt-500`, mini-courbe cobalt 2 px). Survol d'une étape ou d'une semaine : les autres lignes à 35 % d'opacité, la phase en `cobalt-50` avec numéro, titre et carré en `cobalt-500`.

### RecommendedTag `ui/RecommendedTag.astro`
Tag `Recommandé` (bordure graphite, mono 11 MAJ, carré 7 px `cobalt-500`) : PricingCard et tableau de /tarifs. Une seule offre recommandée par page.

### SquareList `ui/SquareList.astro`
Liste à puces carrées 7 px : `tone="cobalt"` pour « Ce qui est inclus » d'une offre, `graphite` ailleurs.

### PageHeader `sections/PageHeader.astro`
En-tête des pages internes, **un seul gabarit** (D47) : fond blanc + filet bas, SectionLabel pleine largeur (numéro de la navigation, absent sur les pages légales), H1 `text-h1` (traits d'union de « pouvez-vous » insécables : `keepHyphens`), chapeau `text-lead text-mesure`, slot (méta, CTA). Photo facultative (`image`, ou `uploaded` depuis `/admin`) **en couleur** à droite sur 5 colonnes, 4:3 sur ordinateur, 3:2 dessous. Sans chapeau, le slot remplit la hauteur de la photo (`/a-propos` : fiche lieu, formats, langues, diplôme, D58).

### Avis `sections/Results.astro` (D32)
Carte blanche `.card`, grand guillemet « en `line`, citation `text-lead` (`text-body` au-delà de 180 caractères ; un avis court sans photo à côté d'une carte plus haute passe en `text-h3` centré, D58), filet puis nom 700 (précédé des initiales sur carré graphite si l'avis n'a pas de photo) et contexte mono MAJ `mesure`. Métrique éventuelle `cobalt-500` mono (`−8 kg · 16 sem.`). Gabarits « exemple » en dev uniquement.
Photos (`ui/ReviewPhotos.astro`, D51) en haut de la carte, bord à bord, cadre identique sur toutes les cartes : 5:4, ou carré dès qu'un avis a un avant / après (même proportion à toutes les largeurs, sinon les corps alignés dans `/admin` se décalent).
Avant / après (`ui/BeforeAfter.astro`, D59) : photos superposées, étiquettes mono MAJ « avant » (blanc, à gauche) et « après » (graphite, à droite), filet blanc 2 px et poignée carrée blanche 44 px bordée graphite. Poignée à glisser, clic sur la photo ou flèches du clavier (`input range` natif). Hors de la poignée, le doigt fait toujours défiler les avis. Cadrage de chaque photo (zoom 1 à 3, position x / y) réglé dans `/admin` et appliqué par `src/lib/crop.ts` (D60).

### Hero `sections/Hero.astro` (D33)
Grille « bento » de cases à angles droits, `gap-3`, 4 colonnes dès 1024 px : case titre blanche bordée (`line`) et grand portrait (2 colonnes chacun, le portrait en premier sur mobile) ; un seul `h1` = les trois mots (« Ajuster. » en cobalt) + « Coach musculation, en salle et en ligne. » en `text-h3` ; deux actions (primary + ghost). Dessous, case blanche bordée : un vrai avis (label `mesure`, guillemets `line`, citation entière) ou, sans avis, « en bref » (qualification + langues + zone, jamais un faux avis) ; puis 2 cases chiffres avec icône (graphite label `cobalt-400` · blanche bordée label `mesure`), sans lien. Avis long (plus de 180 caractères, `isLongQuote`, D58) : citation en `text-body` 500 et, dès 1024 px, les 2 cases chiffres empilées à droite, chiffre à gauche et phrase à droite. Plus de case cobalt (D47, retour sur D33 à valider avec Umut).

### Icon `ui/Icon.astro` (D33)
Icônes au trait dessinées pour le site : grille 24, trait 2 px, extrémités carrées et angles vifs (`stroke-linecap="square"`, `miter`), couleur `currentColor`, taille `size-6` par défaut. Toujours décoratives (`aria-hidden`) et à côté d'un texte qui dit la même chose. Jeu : `calendar`, `message`, `user`, `globe`, `chart`, `quote`, et pour les étapes de la méthode `measure`, `adjust`, `progress` (D41). Dans le hero, l'icône d'un chiffre suit son unité (sem. → calendrier, h → message…), elle reste juste si Umut modifie ses chiffres.

### SocialLinks `ui/SocialLinks.astro` (D37)
Boutons carrés 44 px, filet 1 px graphite (ou `line-dark` sur graphite), pictogramme du réseau dessiné au trait 2 px, nom du réseau à côté (`withLabel`) ou en `aria-label`. Inversion au survol. Un réseau sans URL n'est pas affiché comme lien.

### Carrousel des avis (D37)
Défilement horizontal natif avec aimantation (`scroll-snap`), 85 % de largeur par carte sur mobile, 2 sur tablette, 3 sur ordinateur. Flèches carrées 44 px et compteur mono `02 / 04`, masqués quand tout tient. Pas de défilement automatique. Avec 1 ou 2 avis, les cartes occupent toute la rangée (D51) ; un avis seul avec photo met la photo à gauche du texte dès 768 px.

### Stars `ui/Stars.astro` (D35)
5 étoiles pleines 20 px : obtenues en `star` (#F5B400, token réservé aux étoiles), les autres en `line`. Décoratives : la note est aussi donnée en texte pour les lecteurs d'écran (« Note : 4 sur 5 »). Rien n'est affiché sans note : jamais de score par défaut.

### FAQ : carte contact (D35)
Colonne de gauche de la FAQ : carte blanche bordée, collante sur ordinateur (`lg:sticky`), photo 64 px, titre `text-h3`, bouton `dark` « M'écrire » + `secondary` WhatsApp (le cobalt reste au bouton principal de l'écran).

### Bande photo `sections/PhotoStrip.astro` (D32)
Bande photo : hauteur fluide 14 → 22 rem, défilement `transform` 70 s, pause au survol, au focus et par le bouton carré (WCAG 2.2.2), défilement manuel si mouvement réduit.

### Faq
`<details>` natif, filets entre items, question Grotesk 700 19, icône `+` qui pivote à 45°, réponse `text-body text-mesure`.

### CtaBand
Section `.on-dark` : section-label pleine largeur, H2 blanc, CTA primary cobalt + ghost blanc ; à droite le « contact direct » (WhatsApp, téléphone, e-mail : lignes 56 px, label mono `muted`, valeur mono blanche, `cobalt-300` au survol). Plus d'haltère 3D (D47).

### SectionLabel : toujours sur sa propre ligne
Le label d'une section occupe toute la largeur du conteneur (`basis-full` dans un en-tête flex, ou au-dessus de la grille), pour que tous les filets aient la même longueur (D47).

### Header / MobileMenu / Footer
Voir `02-architecture.md` § Header. Footer `.on-dark`, 4 colonnes desktop, filets `line-dark`.

### LangSwitcher `layout/LangSwitcher.astro`
Drapeau 18×12 (SVG de `src/assets/flags/`, filet `line`, angles droits) + code mono `FR` / `EN` / `TR`.
`variant="dropdown"` (en-tête) : `<details>` natif, liste blanche à filet graphite, langue courante en `cobalt-500`,
nom de la langue dans sa propre langue (« Türkçe ») ; Échap et clic à l'extérieur ferment.
`variant="row"` (menu mobile) : trois boutons 44 px côte à côte, courant bordé `cobalt-400`.
Les drapeaux sont les seules couleurs hors palette, tenues petites ; elles vivent dans les fichiers SVG, pas en tokens.

## 7. Iconographie & images
- Icônes : trait 2 px, `stroke="currentColor"`, extrémités carrées, 20/24 px (style de la planche). Source suggérée : **Lucide** (`@lucide/astro` ou SVG copiés) en `stroke-width=2`, `stroke-linecap="square"`.
- Photos : lumière franche, fond salle sobre, **pas de filtre coloré**. Option traitement « labo » : N&B léger + contraste, la couleur n'existe alors que dans l'UI cobalt.
- Formats : portrait 4:5 (hero, à propos), paysage 3:2 (programmes). Toujours `alt` descriptif.
- Photos d'illustration (Unsplash, `src/data/stock.ts`) : toujours en traitement labo `grayscale contrast-110`, via `<Image>` d'`astro:assets`.
  Les photos d'Umut (envoyées dans `/admin`) restent telles quelles.
- Photos d'Umut : `ui/UmutPicture.astro` affiche celle envoyée dans `/admin` (telle quelle), sinon sa photo par défaut
  livrée avec le site (`src/data/umut.ts`, `src/assets/images/umut/`), **en couleur** comme celles de l'admin
  (le N&B est réservé aux illustrations Unsplash, ce qui distingue le vrai coach des illustrations).
  Jamais de photo d'illustration à sa place.
- `ui/ProgrammePhoto.astro` : photo 3:2 d'une offre (celle de l'admin, sinon la photo d'Umut propre à l'offre, différente pour chaque offre), sur la fiche programme.

## 8. Mouvement
Un mouvement **mécanique et précis**, comme un instrument de mesure : tout part de la profondeur (3D en CSS), rien ne rebondit.
Code : `src/styles/global.css` (fin du fichier), `src/lib/motion.ts`, tokens « Mouvement 3D » de `tokens.css`.

- Durées : 120 ms (hover couleur, suivi du pointeur), 200 ms (transform), 450 ms (retour d'inclinaison, zoom photo),
  450 ms (apparition, déclenchée un quart d'écran avant que le bloc arrive : rien ne reste blanc en scrollant vite sur mobile), 380 ms (changement de page), 1,2 s (tracé de courbe). Décalage de cascade `--stagger` 50 ms (au plus 4 crans).
- Courbe unique : `--ease-labo`. Pas de parallax au scroll, pas de scroll-jacking, pas de lib d'animation.
- **Apparition au scroll** : chaque bloc enfant direct d'un `.container-site` de section monte de 12 px en fondu
  (`translateY --reveal-y`, plus de bascule 3D, D47), une seule fois. Les listes marquées `data-stagger` (cartes,
  étapes, galerie) arrivent ensuite en cascade. Le filet des `SectionLabel` se trace. Le masquage est armé par
  `motion.ts` (classe `reveal` sur `<html>`) **après** avoir marqué ce qui est déjà à l'écran : sans JS ou avec un
  script lent, rien n'est jamais caché.
- **Hero** : les trois mots du H1 basculent depuis l'arrière l'un après l'autre (animation signature de l'accueil).
- **Inclinaison 3D** `data-tilt` : **photo du hero uniquement** (`<Specimen tilt>`), suit le pointeur (7° max) et avance
  en Z au survol (`--tilt-lift`). Les cartes ne s'inclinent plus (un prix ne doit pas bouger, D26) ; leur photo zoome
  légèrement au survol (`.tilt-zoom`). Souris uniquement, rien au tactile.
- **Spécimen** `ui/Specimen.astro` : photo posée dans une scène 3D, cadre graphite 1 px flottant derrière elle en
  profondeur (`--specimen-offset`, `--specimen-depth`), légende mono « fig. 01 — … » (portrait de l'accueil et de /a-propos seulement, D47).
- **Pas d'écran de chargement ni d'haltère 3D** (retirés, D47) : le premier écran s'affiche tout de suite.
- **Menu mobile** : le volet graphite descend depuis le haut (`--duration-menu`), son filet bas se trace en
  `cobalt-400`, la croix tourne en place, les liens basculent en 3D (`rotateY`) l'un après l'autre, puis le
  sélecteur de langue et le CTA montent ; à la fermeture (bouton ou Échap) tout remonte (`--duration-menu-out`).
  Le sélecteur de langue de l'en-tête bascule depuis le haut à l'ouverture.
- **Changement de page** : View Transitions natives entre documents (`@view-transition`), sans JavaScript ;
  l'en-tête reste en place, le contenu glisse.
- FAQ : la réponse se déplie en douceur (`::details-content`, navigateurs récents ; ailleurs, ouverture instantanée).
- Propriétés animées : opacité, transform (dont `scale`), stroke ; seule exception, la hauteur du déplié de FAQ.
- **Sûreté** : tout est armé par la classe `motion` sur `<html>`, posée avant le premier rendu et seulement sans
  `prefers-reduced-motion`. Sans JavaScript ou en mouvement réduit, tout est visible et immobile ; si le script
  ne démarre pas, la page se réaffiche d'elle-même après 2,5 s.

## 9. Accessibilité (rappel)
Contrastes ci-dessus · focus visible partout · cibles ≥ 44 px · labels explicites (pas de placeholder seul) ·
ordre de lecture = ordre visuel · menus/accordéons natifs ou ARIA corrects · `lang="fr"`.

## 10. Admin `/admin` (D34) — volontairement hors marque
L'admin est le back-office privé d'Umut, qui n'est pas à l'aise avec l'informatique. Il a **son propre style**,
gai et rassurant, comme un logiciel grand public : couleurs vives, **coins arrondis et ombres douces autorisés
ici seulement**, Space Grotesk partout (pas de mono obligatoire). Les règles « cobalt rare / angles droits / pas
d'ombre » des §1–8 valent pour le site public et ne s'appliquent pas à l'admin ; à l'inverse, **aucun token
`admin` ne doit apparaître sur le site public**.

**Fichiers** : tokens dans `src/styles/tokens.css` (bloc `@theme static` « Admin »), styles dans
`src/styles/admin.css` (classes `admin-*`, importé uniquement par `src/layouts/AdminLayout.astro`),
composants dans `src/components/admin/`, rubriques (nom, explication, couleur, icône, où ça s'affiche) dans
`src/lib/admin/sections.ts`, champs dans `src/lib/admin/schemas.ts`.

**Densité** (D46) : la base des rem de l'admin est `--admin-root-size` (87,5 % = 14 px) sur `<html class="admin-html">` ;
tout l'admin (textes, marges, cartes) suit. Les cibles tactiles gardent `--tap-min` (44 px, en px exprès). Titres de
bandeau en `text-h3`, titres de carte et de section en `text-lead`. Blocs ajoutés : `.admin-choice` (choix radio en
carte, cadre indigo quand coché), `.admin-facts` (libellés en capitales + valeur), `.admin-table` (tableau dans une
carte, défile en largeur sur mobile), `.admin-grid-2` (formulaire sur deux colonnes dès 48 rem), `.admin-chip--danger`.

**Palette** (contrastes mesurés)
| Token | Valeur | Usage |
|---|---|---|
| `admin-bg` / `admin-surface` | #F6F7FB / #FFFFFF | fond de page / cartes, champs |
| `admin-text` / `admin-soft` | #1F2433 / #525A6E | texte (14,4 :1) / texte secondaire (6,4 :1 sur fond) |
| `admin-border` / `admin-field` | #E3E6EF / #8B93A7 | bordure décorative / bordure de champ (3,1 :1, WCAG 1.4.11) |
| `admin-primary` (+ `-hover`, `-tint`, `-ink`) | #4F46E5 | boutons principaux, texte blanc dessus 6,3 :1 |
| `admin-success` / `admin-danger` (+ `-tint`, `-ink`) | #15803D / #B91C1C | « Enregistrer », messages de réussite / suppression, erreurs |

Règle des tons : la couleur **vive** n'est qu'un aplat décoratif avec du **texte foncé** (`admin-text`) dessus
(≥ 5,6 :1) ; `-tint` sert de fond clair ; `-ink` est la couleur de texte lisible sur `-tint` et sur blanc (≥ 6,3 :1).
Jamais de texte blanc sur une couleur vive. Rayons `--radius-admin-sm|md|lg` (0,5 / 0,875 / 1,25 rem),
ombres `--shadow-admin-sm|md|lg`.

**Couleurs** (révisé à la demande du client : « une ou deux couleurs max ») : l'indigo `primary` pour tout le décor et les actions, dans toutes les rubriques. Le vert `success` et le rouge `danger` ne servent qu'aux états (enregistré, erreur, messages non lus, suppression).

**Accueil de l'admin** : 4 chiffres (messages du mois, avis en ligne, services affichés, vidéos), « Votre site est-il prêt ? » (8 points calculés depuis l'API : photos, contact, réseaux, mentions légales, avis, avis en haut, vidéo ; ce qui manque en premier, coche verte quand c'est fait), et les 3 derniers messages. Rien n'est inventé : tout vient de la base.

**Composants**
- **Mise en page** : barre latérale fixe ≥ 1024 px (icône dans une pastille + nom + explication d'une ligne,
  badge rouge du nombre de messages non lus) ; en dessous, barre du haut avec bouton « Menu » (`aria-expanded`,
  Échap ferme, focus piégé). « Voir mon site » (nouvel onglet) et « Se déconnecter » en bas du menu.
- **Bandeau de rubrique** `AdminPageHeader` : fond `-tint`, filet haut vif, pastille d'icône, le `<h1>`, une phrase
  sur ce que la rubrique change, une ligne « où ça s'affiche » et « Voir sur le site ».
- **Boutons** `.admin-btn` + `--primary` (action principale), `--success` (Enregistrer), `--secondary`, `--ghost`,
  `--danger` (confirmer une suppression), `--danger-soft` (bouton « Supprimer » d'une liste) ; `--lg`, `--block`.
  Hauteur ≥ 44 px, icône + texte.
- **Formulaires** : une carte `.admin-form-card` par `group` de `schemas.ts` ; libellé en gras, pastille
  « obligatoire », aide visible sous le champ (`help`) ; traductions EN / TR dans un `<details>` replié
  « Traductions (facultatif) ».
- **Bulle d'aide** `Tip.astro` : bouton rond « ? » (cible 44 px) relié à la bulle par `aria-describedby`. Elle
  s'affiche au survol, au focus clavier et au toucher (clic = épingler), se ferme avec Échap ou un clic ailleurs,
  et reste affichée quand on la survole (WCAG 1.4.13). Ancrée sur la ligne du libellé, elle prend la largeur du
  champ. Texte du champ `tip` de `schemas.ts` : ce que c'est, un exemple, où ça s'affiche.
- **Retours** (`src/scripts/admin/feedback.ts`) : toast vert « C'est enregistré, c'est en ligne ✓ » (disparaît
  après 6 s), rouge « Oups, ça n'a pas marché : … » (reste jusqu'à fermeture) ; encadré d'erreur dans les
  formulaires ; fenêtre de confirmation native `<dialog>` pour les suppressions (« Non, garder » a le focus).
- **Documentation** (D50) : `DocHowTo` (un « comment faire » replié : étapes, remarques, boutons) et `DocFields` (cases d'un
  formulaire, lues dans `schemas.ts`), classes `.admin-doc-*`. Changer le fonctionnement d'un écran = mettre à jour son
  guide dans `src/lib/admin/documentation.ts`. La case visée par un raccourci est encadrée en indigo (`:target`).
- **États vides** : encadré en pointillés qui dit quoi faire (« Cliquez sur « Ajouter un avis »… »).

