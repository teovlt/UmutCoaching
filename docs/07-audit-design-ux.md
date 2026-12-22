# Audit design · UI · UX — 22/12/2026

> Périmètre : site public (accueil, /programmes, une fiche service, /methode, /a-propos, /reserver) et `/admin`
> (accueil, Services). Rendu réel inspecté à 360, 1024 et 1440 px, avec une base locale remplie par
> `seed:content` (donc **sans avis** : en `pnpm dev` les gabarits « exemple » s'affichent, en ligne ils disparaissent).
> Lecture du code : `global.css`, `tokens.css`, sections, composants UI, layouts, formulaire de contact.
>
> Plusieurs recommandations reviennent sur des **demandes du client** (case cobalt du hero D33, écran de chargement
> D37, retrait de la section « À propos » D38…). Elles sont marquées **[client]** : à valider avec Umut avant de toucher.
>
> **État (22/12/2026)** : phases 0 à 2 et la partie code de la phase 3 appliquées sur la branche `design/audit-ux`
> (décision D47). Le loader, l'haltère et la case cobalt **[client]** sont retirés sur la branche : à faire valider
> par Umut avant de fusionner. Restent : shooting photo, vrais avis, badge « Recommandé », noms d'offres en
> français, bande « Qui suis-je » sur l'accueil, texte « Comment choisir », test sur un vrai téléphone, Lighthouse.
> Ensuite, la section Méthode de l'accueil a été refaite : la courbe est remplacée par un extrait de la fiche de suivi (D48).

---

## 1. Synthèse : les 6 problèmes qui comptent

1. **Bug mobile bloquant** : dès qu'il y a des avis, le menu mobile est plus large que l'écran (bouton « fermer » et
   langue TR hors écran). Le carrousel d'avis élargit la zone d'affichage à 621 px sur un écran de 360 px.
2. **Le site ne prouve rien une fois en ligne.** Sans avis, la section Avis disparaît et la case « avis client » du
   hero devient… une phrase d'Umut avec une icône de guillemets, signée par lui-même. Le diplôme EREPS, seul élément de
   confiance réel, n'apparaît pas sur l'accueil.
3. **La DA « labo » s'est diluée.** Le cobalt devait être *rare* : on en compte 8 occurrences sur le premier écran.
   Les effets se sont empilés au fil des demandes (chargement, mots qui basculent, apparition 3D de chaque bloc, cadres
   décalés, inclinaison, haltère 3D, courbe, bande qui défile, transitions de page). Plus rien n'est un signal.
4. **Les photos sont le maillon faible.** Des photos de téléphone (selfie miroir, éclairages et balances de blancs
   différents, bords jaunes, pose torse nu) face à une identité « blanc clinique, précis ». Le portrait sert 3 fois, et les
   bannières passent en N&B alors que D23 réserve le N&B aux illustrations.
5. **Le parcours de conversion promet autre chose que ce qu'il donne.** « Réserver une séance » (×5 par page) mène à
   un formulaire « Un petit mot pour commencer ? », placé sous la ligne de flottaison. WhatsApp, le canal réel d'Umut
   (Q2), n'est qu'un petit bouton à côté d'Instagram.
6. **Trop long, trop répété, l'info utile est en micro-texte.** L'accueil fait 6 090 px sur ordinateur et 9 840 px en
   mobile (~12,5 écrans). Les conditions (annulation, paiement) sont en mono 12 px gris. `/programmes` reprend la section
   de l'accueil telle quelle.

---

## 2. Constats détaillés

Priorité : **P0** bug ou blocage · **P1** freine la conversion ou la confiance · **P2** cohérence et finition.

### A. Bugs et accessibilité

| # | P | Constat | Où | Reco |
|---|---|---|---|---|
| A1 | P0 | À 360 px, `documentElement.scrollWidth` vaut 621 px tant que la section Avis est là : le `<dialog>` du menu (`w-full`) fait 621 px, la croix et « TR » sont coupés, comme le bouton « Réserver ». Cacher la section Avis ramène tout à 360 px (vérifié). | `sections/Results.astro:67`, `.carousel` dans `global.css:647` | Trouver ce qui sort du carrousel malgré `overflow-x: auto` (piste : grille `grid-auto-flow: column` + `85 %`). Poser `overflow-x: clip` sur la section, ou `contain: inline-size` sur le carrousel. Vérifier sur un vrai téléphone. |
| A2 | P1 | Le contenu est masqué (`opacity: 0`) dès la classe `motion`, posée en ligne avant que le script ne charge. Sur un réseau lent, des sections restent blanches jusqu'à 2,5 s (le filet de sécurité). L'écran de chargement ajoute 0,9 à 2,2 s **à la première visite**, celle des prospects. | `BaseLayout.astro` (script en ligne), `.loader` `global.css:776` | Supprimer le loader **[client]**. Armer l'apparition depuis le script lui-même (pas avant), et ne jamais masquer ce qui est au-dessus de la ligne de flottaison. |
| A3 | P1 | La citation du hero est coupée à 3, 2 puis 1 ligne selon la hauteur d'écran (`line-clamp`). Couper l'avis d'un client, c'est déformer ses mots. | `Hero.astro:169`, `global.css` (`.hero-quote`) | Ne jamais tronquer un avis : choisir un avis court pour le hero (limite de caractères dans l'admin) ou réduire la taille. |
| A4 | P2 | H1 de /a-propos coupé au trait d'union : « Pourquoi suis- / je devenu coach ? ». | `ui.ts:88` | Trait d'union insécable (U+2011) dans « suis‑je ». |
| A5 | P2 | Admin : les explications du menu, « mon site » et les pastilles (« En ligne », « en salle ») font **10,5 px**, pour un utilisateur « pas fort en info » (D34). | `admin.css` (`--text-micro` sous base 14 px, D46) | Rien sous 12 px dans l'admin : passer les micro-textes en `text-small`. |
| A6 | P2 | `/styleguide` est en ligne en production (noindex, mais accessible). | `pages/styleguide.astro` | Le servir en dev seulement (404 si `!import.meta.env.DEV`). |

### B. Direction artistique

| # | P | Constat | Reco |
|---|---|---|---|
| B1 | P1 | **Cobalt partout.** 1er écran : mot « Ajuster. », bouton principal, lien `[ voir les services ]`, label « avis client », icône guillemets, `[ voir tous les avis ]`, case pleine cobalt, liens des cases chiffres. Ensuite, chaque section se termine par un lien fantôme cobalt. Ça va contre la règle « un seul signal, ≤ 5 % ». | Liens fantômes en **graphite**, cobalt au survol seulement. Case avis en blanc. Garder **soit** « Ajuster. » en cobalt, **soit** la case cobalt **[client D33]**, pas les deux. Un seul cobalt fort par écran : le bouton principal. |
| B2 | P1 | **Empilement d'effets** : loader, mots du H1 en 3D, bascule `rotateX` de *chaque* bloc au scroll, cadres « spécimen » décalés, inclinaison du hero, haltère filaire, courbe, bande photo animée, transitions de page, menu en 3D. Pour un « instrument de mesure, mécanique et précis » (§8), c'est trop. | Garder 3 mouvements signature : tracé de la courbe, mots du H1, états de survol. Retirer le loader et l'haltère **[client]**. Apparition au scroll : fondu + 8 px, sans rotation. Cadre « spécimen » sur une seule photo. |
| B3 | P1 | **Photos hétérogènes** : selfie miroir téléphone en main (bannière Services), montagne où Umut est minuscule (bannière À propos), bords jaunes et balances de blancs différentes dans la galerie, pose torse nu au début de la bande, portrait bras croisés utilisé 3 fois (hero, FAQ, À propos). | Shooting d'une demi-journée (voir §4). En attendant : garder les 5 meilleures, même étalonnage, plus de selfie ni de photo floue en bannière, pas de torse nu en premier plan. |
| B4 | P2 | **Traitement photo incohérent** : hero et galerie en couleur, bannières en N&B avec voile en **dégradé** (le §1 dit « pas de dégradé »). 4 pages commencent par le même bloc sombre, et les fiches service par un en-tête blanc. | Choisir un seul en-tête interne. Option recommandée : en-tête blanc (comme les fiches service) avec la photo à côté, en couleur. Ça règle aussi le formulaire sous la ligne de flottaison sur /reserver (D2). |
| B5 | P2 | **Filet des labels de section de longueur aléatoire** : il prend la largeur de son parent (380 px pour « méthode », 465 px pour « services », 480 px pour « prochaine étape », toute la largeur pour « galerie »). Ça fait désordre sur la signature graphique. | Filet toujours pleine largeur du conteneur (sortir `SectionLabel` du bloc titre) ou longueur fixe. |
| B6 | P2 | **Mono partout, en 11–12 px** : kicker, conditions, horaires, légendes, semaines, labels de champ, contexte des avis, réponse sous 24 h… La texture devient du bruit, et les infos importantes (annulation, paiement) passent pour de la décoration. | Mono pour les chiffres et les labels courts seulement. Conditions en `text-small` Grotesk, en liste lisible. |
| B7 | P2 | **Liens `[ … ]` surutilisés** : 6 sur l'accueil, deux fois « voir les services » dans le même hero. La signature s'use. | Au plus un lien `[ ]` par section, jamais deux fois la même cible sur un écran. |
| B8 | P2 | **Hero bento chargé** : 4 surfaces différentes (blanc, photo, cobalt-50, cobalt plein, graphite), le bouton « Qui suis-je ? » qui sort de la grille (`right: -0.75rem`, presque collé au bord à 1024 px), 7 éléments cliquables. | 2 actions max (Réserver + Services). « Qui suis-je ? » rentré dans le cadre de la photo. Cases du bas : une claire, une graphite. |
| B9 | P2 | **Bandeau final** : haltère filaire petit et isolé à droite, grand vide, filet du label à mi-largeur. | Sans l'haltère : titre + CTA, et à droite les 3 contacts directs (WhatsApp, téléphone, e-mail). Plus utile qu'un décor. |

### C. Contenu et architecture de l'information

| # | P | Constat | Reco |
|---|---|---|---|
| C1 | P1 | **Aucune preuve en ligne** (voir synthèse 2) : en production sans avis, la case avis devient une autocitation avec icône de guillemets (`Hero.astro:104`, `:167`). On peut la prendre pour un faux avis. | Tant qu'il n'y a pas d'avis : une case « faits » (diplôme EREPS niv. 4 · FR / TR / EN · zone · réponse 24 h), sans guillemets. Ajouter une courte bande « Qui suis-je » (photo, 2 lignes, diplôme) sur l'accueil **[client D38]**. |
| C2 | P1 | **H1 de l'accueil = slogan** : « Mesurer. Ajuster. Progresser. » ne dit ni quoi ni où. Seul le kicker en mono 12 px dit « coach musculation ». Échoue au test des 5 secondes, et c'est faible pour le SEO local. | Garder le slogan en grand, mais en faire le sous-titre visuel ; H1 (ou chapeau en `text-lead` graphite) : « Coach musculation à Bellegarde, dans le Pays de Gex et à Genève ». |
| C3 | P1 | **Le gros chiffre des cartes Services compare l'incomparable** : « 45–75 min » contre « 12 semaines ». Même poids visuel, unités différentes : on croit comparer, on ne compare rien. Les vraies différences (présentiel, suivi) sont noyées dans la liste. | Remplacer le gros chiffre par une ligne « Pour qui » en tête de carte (« Vous voulez être coaché en salle »), et la durée en donnée secondaire. |
| C4 | P1 | **Badge « Recommandé »** sur Coaching one to one, alors que Q19 dit « Aucun badge ». | Décocher « mettre en avant », ou faire confirmer par Umut. |
| C5 | P2 | **Nommage flottant** : menu « Services », URL et `<title>` « Programmes », « voir les programmes » sur /methode, « tous les services » ailleurs. Anglais mêlé au français : « Coaching one to one », « Build with Purpose. », « check-in ». | « Services » partout (titre, liens, admin). Offres en français si Umut accepte (« Coaching individuel »). |
| C6 | P2 | **Deux méthodes différentes** : l'accueil montre 3 étapes avec S01 / S04 / S12 sur la courbe, /methode un parcours en 5 étapes taguées MESURER / AJUSTER. Les semaines S04 / S12 ne correspondent à rien d'expliqué. | Un seul modèle : les 3 verbes comme phases, les 5 étapes rangées dedans, des semaines qui collent au déroulé des offres. |
| C7 | P2 | **/programmes n'apporte rien** de plus que l'accueil (mêmes cartes, mêmes conditions). | Ajouter « Comment choisir » (2–3 questions → une offre), une FAQ propre aux services, et les conditions en clair. |
| C8 | P2 | **Fiche service** : H2 « Conditions. » énorme pour 4 lignes en mono 12 px, moitié droite vide ; pas de FAQ spécifique (prévue dans l'architecture), pas de lien vers les autres offres. « Sans engagement de durée » à côté de « 12 semaines » sème le doute. | Conditions dans un encadré compact sous « Ce qui est inclus ». FAQ filtrée par offre. Bloc « Les autres services ». Clarifier l'engagement avec Umut. |

### D. Conversion et parcours

| # | P | Constat | Reco |
|---|---|---|---|
| D1 | P1 | **Promesse ≠ réalité** : « Réserver une séance » partout, mais pas d'agenda (D16), seulement un formulaire. | Libellé honnête : « Demander ma première séance » ou « Prendre rendez-vous ». Sur la page : « Je vous réponds sous 24 h pour fixer le créneau ». |
| D2 | P1 | **/reserver** : la bannière sombre prend tout le 1er écran, le formulaire commence vers 1 000 px (sous la ligne de flottaison à 900 px), encore plus bas en mobile. | En-tête compact. Formulaire **et** bouton WhatsApp visibles sans défiler. |
| D3 | P1 | **WhatsApp relégué** : c'est par message qu'Umut prend ses rendez-vous (Q2), mais WhatsApp est un bouton de 44 px entre Instagram et TikTok. | Gros bouton « Écrire sur WhatsApp » (message pré-rempli) à côté du formulaire. Second CTA du hero en mobile. |
| D4 | P1 | **Pas de CTA permanent en mobile** : sur 12 écrans, le bouton n'existe qu'en haut, dans les cartes et dans le bandeau final. L'en-tête mobile n'a que la langue et le menu. | Petit bouton « RDV » dans l'en-tête mobile, ou barre basse fixe après le hero (WhatsApp + Réserver). |
| D5 | P2 | **Formulaire** : message obligatoire, objectif facultatif (l'inverse de ce qui aide). Le succès se résume à une ligne mono et un formulaire vidé, sans suite. | Objectifs en puces cliquables, message facultatif. Écran de succès : « Merci [prénom], réponse sous 24 h », plus WhatsApp pour aller plus vite. |
| D6 | P2 | **Page d'accueil longue** : padding de section 128 px, filet à chaque section, courbe de méthode ≈ 900 px pour 3 paragraphes courts. En mobile, le 1er écran n'a pas de photo d'Umut (tuile titre pleine hauteur). | `--section-y` ramené à 96 px max. Courbe moins haute. En mobile, photo (ou bandeau photo) avant le texte, titre plus compact. |

### E. Admin

| # | P | Constat | Reco |
|---|---|---|---|
| E1 | P2 | Micro-textes à 10,5 px (A5). | ≥ 12 px. |
| E2 | P2 | « Bonjour Umut 👋 » écrit en dur (`admin/index.astro:30`) : faux pour le compte `dev` ou un autre compte. | Nom d'utilisateur du compte connecté. |
| E3 | P2 | Chaque ligne de liste a 4 boutons, dont « Modifier » plein indigo (3 boutons primaires + « Ajouter » à l'écran) et « Supprimer » rouge toujours visible. | « Modifier » en bouton secondaire (ou ligne entière cliquable), « Supprimer » rangé dans le formulaire de modification. |
| — | ✓ | Points forts à garder : « Votre site est-il prêt ? », bandeaux « où ça s'affiche », bulles d'aide, messages d'erreur en clair. | — |

### F. Ce qui marche (à ne pas casser)
Tokens propres (aucun hex ni ombre en dur sur le site public), HTML sémantique, focus visible, menu en `<dialog>`
natif, formulaire accessible (`aria-invalid`, `aria-describedby`, `role="status"`), i18n propre, cartes comparatives
lisibles, FAQ native, typographie française.

---

## 3. Plan d'action

### Phase 0 — Correctifs (≈ ½ journée, sans validation client)
- [x] A1 menu mobile cassé par le carrousel · `Results.astro`, `global.css` · test sur vrai téléphone
- [x] A3 ne plus tronquer l'avis du hero
- [x] A4 trait d'union insécable · `ui.ts` (fr / en / tr à vérifier)
- [x] A6 `/styleguide` en dev seulement
- [x] A5 + E1 micro-textes de l'admin ≥ 12 px · E2 prénom du compte connecté
- [x] B5 filet des labels de section pleine largeur
- [x] C5 « Services » partout (titres, liens ; l'URL `/programmes` peut rester)

### Phase 1 — Conversion (≈ 1,5 jour)
- [x] D1 libellé du CTA (`ui.ts` `booking`) + phrase d'attente sur /reserver
- [x] D2 + B4 en-tête compact de /reserver, formulaire au-dessus de la ligne de flottaison
- [x] D3 bouton WhatsApp principal (message pré-rempli, `lib/format.ts` `whatsappHref`)
- [x] D4 CTA mobile permanent (en-tête ou barre basse)
- [x] D5 objectifs en puces, message facultatif, écran de succès
- [x] B8 hero : 2 actions max, « Qui suis-je ? » dans le cadre
- [x] C1 case « faits » à la place de l'autocitation quand il n'y a pas d'avis
- [x] C2 H1 / chapeau descriptif de l'accueil

### Phase 2 — Recentrer la DA (≈ 2 jours, une partie **[client]**)
- [x] B1 cobalt : liens fantômes graphite, case avis blanche, un seul cobalt fort par écran
- [x] B2 mouvement : retirer loader et haltère, apparition sans rotation, spécimen sur une photo
- [x] B4 un seul gabarit d'en-tête interne, photos en couleur, plus de voile en dégradé
- [x] B6 / B7 régime mono et `[ ]` ; conditions lisibles
- [x] B9 bandeau final avec les contacts directs
- [x] D6 rythme : `--section-y` 96 px max, courbe plus basse, photo en premier en mobile
- [x] Mettre à jour `docs/03-design-system.md` (§1 proportions, §6, §8) et ajouter les décisions D47… dans `05-decisions.md`

### Phase 3 — Contenu et preuves (dépend d'Umut)
- [ ] **Shooting photo** (le plus gros levier visuel) : une salle, lumière franche ; Umut en train de coacher un client
  (avec accord écrit), portrait 4:5 face et 3/4, détails mesure / carnet / fiche de suivi, plans larges de la salle.
  10–12 photos suffisent pour tout le site.
- [ ] 3 vrais avis avec accord écrit (Q23), avec une version courte pour le hero
- [x] C3 cartes Services : « Pour qui » en tête, durée en secondaire
- [ ] C4 badge « Recommandé » : oui ou non
- [x] C6 méthode alignée accueil ↔ /methode
- [ ] C7 / C8 « Comment choisir », FAQ par service, engagement clarifié (fait : liens « autres services » en bas d'une fiche ; la FAQ par service s'affiche dès qu'une question est rattachée à l'offre dans `/admin`)
- [ ] C5 noms d'offres en français ?
- [ ] C1 courte bande « Qui suis-je » sur l'accueil **[client D38]**

### Phase 4 — Vérification
- [x] `pnpm build` et `pnpm check` sans warning (API : `pnpm build` aussi)
- [ ] `/design-review`
- [x] 360 / 768 / 1024 / 1280 / 1440 px (aucun débordement, un seul h1), menu mobile au clavier
- [ ] **un vrai téléphone** (A1)
- [ ] Lighthouse ≥ 95 (gain attendu sur le LCP de la première visite sans loader)

## 4. Questions à poser à Umut
1. On retire l'écran de chargement et l'haltère 3D ? (perf, sobriété)
2. Case cobalt pleine du hero **ou** mot « Ajuster. » en cobalt, pas les deux ?
3. Badge « Recommandé » sur une offre, et laquelle ? (Q19 disait non)
4. Noms d'offres en français ? « Build with Purpose. » reste en anglais ?
5. On remet une courte présentation (photo + diplôme) sur l'accueil ?
6. Une demi-journée photo en salle, avec un client d'accord pour être photographié ?
7. « Sans engagement » : vrai pour les offres de 12 semaines ?
