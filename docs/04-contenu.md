# Contenu de départ

> Textes de départ. Depuis D56, les titres, paragraphes et listes des pages se modifient dans `/admin` › Textes : ce qui est en ligne
> peut donc différer de ce document. Les valeurs de départ du code sont dans `src/i18n/pages.ts`.

> Textes de travail rédigés dans le ton de la marque, **au vouvoiement** (D14). Tout ce qui est entre `[ ]` doit être
> fourni ou validé par Umut — **Claude Code ne remplace jamais un placeholder par une invention**.
> Réponses du client : Google doc « umut. — What I need for your site » (23/11/2026), résumées dans `05-decisions.md`.

## Accueil

### Hero
- Label : `Coach sportif · en salle et en ligne · FR / TR / EN`
- H1 : **Mesurer. Ajuster. Progresser.**
- Sous-titre : Coaching musculation à `[Ville — Q14]` et en ligne. Un bilan de départ, un plan ajusté chaque semaine, une progression suivie au kilo près.
- CTA primaire : **Réserver une séance** → `/reserver`
- CTA tertiaire : `[ voir les programmes ]` → `/programmes`
- Visuel : photo d'Umut (photos pro annoncées, Q6). Tant qu'elle n'est pas reçue : carte data `ProgressChart`
  légende « exemple de suivi · développé couché » `S01 80 kg → S12 100 kg` (exemple illustratif, libellé comme tel).

### Bandeau chiffres (masquer chaque Metric non fourni — D18)
- `→ 24 h` · délai de réponse (confirmé)
- Aucun autre chiffre tant qu'Umut n'en a pas de vérifiable (pas d'« ans d'expérience » : coach débutant).

### Méthode — `02 / méthode`
H2 : Trois étapes, chaque semaine.

### Une semaine type — `03 / une semaine type` (graphite, D26)
H2 : Ce qui se passe entre deux séances.
Frise d'exemple (2 séances / semaine) : séances notées, WhatsApp réponse sous 24 h, programme dans le Google Sheets,
**bilan le dimanche** (poids, mensurations, ressenti), programme ajusté le lundi. Légende : « exemple · les jours s'adaptent à votre agenda ».
1. **01 Mesurer** — Première séance : mensurations détaillées, vos objectifs et votre historique, photo de départ si vous le souhaitez.
2. **02 Ajuster** — Un programme écrit pour vous, revu chaque semaine selon vos charges, votre récupération et votre ressenti.
3. **03 Progresser** — Chaque séance est notée. On compare régulièrement les chiffres et on fixe la suite.
Lien : `[ découvrir la méthode ]`

### Programmes — `03 / programmes`
H2 : Choisissez votre format.
| Programme | Résumé | Méta | Prix | Affiché |
|---|---|---|---|---|
| Coaching individuel | Séances 1:1 en salle : technique, charges et progression suivies de près. | `en salle · 45–75 min` | `dès [À CONFIRMER]` (Q12) | oui |
| Coaching en ligne | Programme personnalisé, bilan chaque dimanche, ajustements à distance. | `hybride · bilan hebdo` | `dès [À CONFIRMER]` (Q12) | oui |
| Nutrition | Accompagnement alimentaire avec Manon, nutritionniste. `[À CONFIRMER : Q15]` | `en ligne` | `[À CONFIRMER]` | **masqué** |
| Pré / post-natal | Entraînement pendant et après la grossesse. `[À CONFIRMER : Q18]` | `hybride` | `[À CONFIRMER]` | **masqué** |

Publics (fiche programme, coaching individuel) : perte ou prise de poids, prise de muscle, gain de force, posture.
Coaching en ligne : débutants et sportifs amateurs. Fréquence conseillée : 1 à 2 séances par semaine.

### Résultats — `04 / résultats` (section masquée tant qu'il n'y a pas de témoignage réel avec consentement)
H2 : Les chiffres parlent.

### Tarifs — sur l'accueil, sous les cartes Programmes (D26) ; H2 de /tarifs : Des tarifs clairs, sans engagement caché.
Conditions (confirmées) : bilan de départ inclus dans les offres · annulation gratuite jusqu'à 24 h avant, sinon la séance est due ·
paiement en espèces ou par virement. `[TVA — Q16]`

### À propos (court) — `06 / à propos`
H2 : Umut, coach musculation.
Texte : `[3 lignes de parcours fournies par Umut — Q20]`
Tags : `#force` `#prise-de-masse` `#sèche` (spécialités confirmées). Aucun diplôme affiché tant que Q13 n'est pas réglée.

### FAQ — `07 / questions`
1. Je débute complètement, c'est pour moi ? — Oui. La première séance sert justement à partir de votre niveau réel.
2. Combien de séances par semaine ? — En général 1 à 2 séances avec moi, selon votre objectif et votre emploi du temps.
3. Comment se passe le coaching en ligne ? — Votre programme est dans un Google Sheets, on échange sur WhatsApp, bilan chaque dimanche, réponse sous 24 h.
4. Faut-il un abonnement à une salle ? — `[À CONFIRMER : Q14]`
5. Puis-je annuler une séance ? — Oui, gratuitement jusqu'à 24 h avant. Au-delà, la séance est due.
6. Comment se passe la première séance ? — Mensurations détaillées, échange sur vos objectifs et votre historique, photo de départ si vous le souhaitez.
7. Comment perdre du ventre ? — `[À CONFIRMER : réponse d'Umut]` (question fréquente citée par le client ; pas de promesse chiffrée)

### CTA final
H2 : Première séance : on mesure où vous en êtes.
CTA : **Réserver une séance** · `[ poser une question ]` → `/reserver#contact`

### Footer
`umut.` · coach / bodybuilding / data · `[adresse salle — Q14]` · `06 31 76 49 99` (WhatsApp) · `umut.coachsportif@gmail.com` ·
Instagram `@umut.coachsportif` · TikTok `@umut.coachsportif`
Horaires en mono : `lun–ven 09:00–18:00 · sam 09:00–15:00` · Mentions légales · Confidentialité · `© 2026 umut.`

## Pages internes (Phase 5, 24/11/2026)

> Textes de structure (titres, accroches) rédigés à partir des faits confirmés ; **à faire relire par Umut**.
> Marqués ✎ : formulation nouvelle, absente des réponses du client.

### /methode — `02 / méthode` (refaite le 16/12/2026, D27)
- H1 : Mesurer. Ajuster. Progresser. · Chapeau ✎ : Comment se passe un accompagnement, concrètement : du premier message au bilan du dimanche. · CTA Réserver + `[ voir les programmes ]`
- 01 Le parcours — H2 ✎ « Du premier message au bilan du dimanche. » + photo d'Umut en séance. 5 étapes, chacune rattachée à une phase :
  contact « Vous m'écrivez » (WhatsApp / téléphone / formulaire, réponse sous 24 h) · mesurer « Première séance : le bilan » (mensurations détaillées, objectifs et historique, photo de départ si souhaitée, inclus dans les offres) ·
  ajuster « Votre programme » (écrit pour vous, Google Sheets, 1 à 2 séances / semaine, en ligne : même suivi à distance) · ajuster « Chaque semaine » (séances notées, bilan du dimanche, programme ajusté) ·
  progresser « On compare, on décide »
- 02 Le suivi — H2 ✎ « Une fiche, pas des impressions. » + maquette du Google Sheets (4 semaines, **valeurs fictives**, légendées comme telles) + « Ce qu'on regarde au bilan » (charges et répétitions, poids et mensurations, récupération et ressenti)
- 03 En clair — H2 ✎ « Ce que vous avez. Ce que vous n'aurez pas. » Avec moi : bilan chiffré, programme écrit pour vous, ajustements chaque semaine, réponse sous 24 h, coaching FR / TR / EN. Pas chez moi : programme copié-collé, promesse de résultat en X semaines, suivi qui s'arrête à la fin de la séance
- 04 Pour qui — H2 ✎ « C'est pour vous si… » débutant complet ou amateur ; objectifs : perte de poids, prise de poids, prise de muscle, force, posture

### /programmes — `01 / programmes`
H1 : Choisissez votre format. Chapeau ✎ : Chaque offre commence par un bilan de départ, puis un programme écrit pour vous et revu chaque semaine.

### /programmes/[slug]
Tout vient de l'offre dans `/admin` (résumé, pour qui, format, durée, inclus, déroulé, prix). Titres : Ce qui est inclus. · Déroulé. · Tarif.

### /tarifs — `03 / tarifs`
H1 : Des tarifs clairs, sans engagement caché. Chapeau ✎ : Le prix de chaque offre, ce qu'elle comprend et les conditions, au même endroit.
Intertitres ✎ : En un coup d'œil. · Ce que comprend chaque offre. · Conditions.
Conditions : éditables dans `/admin` › Infos du site ; TVA dans `/admin` › Mentions légales (`[À CONFIRMER]` tant que vide, Q16).

### /a-propos — `04 / à propos`
H1 : titre « À propos » de l'admin (défaut : Umut, coach musculation.). Parcours `[À CONFIRMER — Q20]`.
Fiche « En bref » ✎ (sous le titre de la page, D58) : Lieu `[Q14]` · Formats en salle · en ligne · Langues français · turc · anglais (Q8) · Diplôme et carte pro `[À CONFIRMER — Q13]`.

### /reserver — `05 / réserver`
H1 : Réserver une séance. Chapeau : Par WhatsApp, téléphone ou e-mail · réponse sous 24 h.
Étapes ✎ : 01 Prendre contact · 02 Première séance : le bilan · 03 Démarrage.
Formulaire : H2 ✎ « Écrivez-moi. » · objectifs proposés (publics confirmés) : Perte de poids, Prise de poids, Prise de muscle, Gain de force, Posture, Coaching en ligne, Autre.

### /mentions-legales, /confidentialite
Valeurs dans `/admin` › Mentions légales, toutes `[À CONFIRMER]` (Q13, Q16). Durée de conservation des messages : 3 ans, puis suppression automatique (D52).

## Microcopy
| Contexte | Texte |
|---|---|
| Bouton envoi formulaire | Envoyer ma demande |
| Aide sous e-mail | → réponse sous 24 h |
| Succès formulaire | Reçu. Je vous réponds sous 24 h. |
| Erreur champ requis | Ce champ est nécessaire pour vous répondre. |
| Erreur e-mail | Format attendu : nom@exemple.fr |
| Erreur envoi | L'envoi n'a pas abouti. Réessayez ou écrivez directement à umut.coachsportif@gmail.com. |
| Créneau complet | Complet |
| Contact direct (/reserver) | Par WhatsApp, téléphone ou e-mail · réponse sous 24 h |
| 404 | Erreur 404 — cette page ne figure pas dans le protocole. `[ retour à l'accueil ]` |
| Menu mobile | Ouvrir le menu / Fermer le menu (aria-label) |
| Lien d'évitement | Aller au contenu |
