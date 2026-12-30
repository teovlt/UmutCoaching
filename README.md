# umut. — site du coach Umut

Site vitrine et prise de rendez-vous pour Umut, coach musculation & bodybuilding.
Identité **06 « Performance lab » · Bleu cobalt**. Les règles de travail sont dans [CLAUDE.md](CLAUDE.md) et la documentation dans [docs/](docs/).

## Stack

- **Site** (`/`) : Astro 7 en rendu serveur (`@astrojs/node`), TypeScript strict, Tailwind CSS 4 (tokens dans `src/styles/tokens.css`), polices auto-hébergées
- **API** (`/server`) : Express 5, MongoDB (Mongoose), JWT pour l'admin
- **Langues** : français (`/`), anglais (`/en`), turc (`/tr`) — textes dans `src/i18n/` et dans chaque page, contenu de l'API traduit depuis `/admin`
- **Prod** : Docker Compose déployé avec Dokploy. Le conteneur `nginx` relaie `/api` vers `api` et le reste vers `web` (Astro).

## Lancer en local

Prérequis : Node ≥ 22.23, pnpm 10, une base MongoDB et **ffmpeg** dans le `PATH` (compression des vidéos envoyées depuis `/admin` › Vidéos ; sinon `FFMPEG_PATH`). L'image Docker de l'API l'installe elle-même.

```bash
# Base, si MongoDB n'est pas installé (Docker) : correspond au MONGODB_URI de server/.env.example
docker run -d --name umut-mongo -p 127.0.0.1:27017:27017 -v umut-mongo:/data/db mongo:8.0

# API
cd server
cp .env.example .env   # renseigner JWT_SECRET
pnpm install
pnpm seed:user         # crée un compte /admin (interactif) : répondre « dev » pour le vôtre
pnpm seed:content      # contenu de départ (programmes, FAQ), sans écraser l'existant
pnpm dev               # http://localhost:4000/api/health

# Site, dans un autre terminal
pnpm install
pnpm dev               # http://localhost:4321 · styleguide : /styleguide
```

## Scripts du site

| Script        | Rôle                                     |
| ------------- | ---------------------------------------- |
| `pnpm dev`    | serveur de développement                 |
| `pnpm build`  | build serveur dans `dist/`               |
| `pnpm start`  | lance le build (`dist/server/entry.mjs`) |
| `pnpm check`  | vérification des types (`astro check`)   |
| `pnpm format` | Prettier sur tout le projet              |

## Tests

À lancer avant chaque mise en production ; les deux échouent sous 100 % de couverture (D57).

```bash
pnpm test
```

L'API a besoin de `ffmpeg` et d'une base MongoDB **jetable**, jamais celle du site : les bases `umut-tests*` y sont créées et leur contenu effacé.

```bash
docker run -d --rm --name umut-test-mongo -p 127.0.0.1:27099:27017 mongo:8
```

```bash
cd server && TEST_MONGODB_URI=mongodb://127.0.0.1:27099 pnpm test
```

## Déploiement sur le VPS

### Avec Dokploy (umut-coaching.com)

1. **DNS** : chez le registrar de `umut-coaching.com`, un enregistrement `A` pour `@` et un pour `www`, vers l'IP du VPS (et supprimer l'éventuel `AAAA` ou `A` de parking).
2. **Base** : rien à créer. MongoDB est le service `mongo` de `compose.yaml` ; ses données sont dans le volume `mongo` (conservé entre les déploiements, effacé par `docker compose down -v`) et aucun port n'est publié.
3. Application **Compose** pointant sur ce dépôt (branche `main`, fichier **`compose.yaml`**).
4. Onglet **Environment** : coller `.env.example` et remplir `SITE_URL` (`https://umut-coaching.com`, sans `www`), `MONGO_PASSWORD`, `JWT_SECRET` et `BACKUP_ENCRYPTION_KEY` (chacun `openssl rand -hex 32`, trois valeurs différentes). **Copier `BACKUP_ENCRYPTION_KEY` dans un gestionnaire de mots de passe** (voir [Sauvegardes](#sauvegardes)). Puis les variables Resend (voir [E-mails](#e-mails)).
5. Onglet **Domains** : `umut-coaching.com` **et** `www.umut-coaching.com` (nginx redirige `www` vers le domaine nu), chacun avec **Service Name = `nginx`**, **Container Port = `80`**, HTTPS activé (Let's Encrypt).
6. Déployer. `nginx` est branché sur le réseau `dokploy-network` (déclaré dans `compose.yaml`) pour que Traefik le joigne — sans lui, « Bad Gateway ». `web`, `api` et `mongo` restent sur le réseau interne de la stack.
7. Après le premier déploiement, dans l'onglet **Terminal** du conteneur `api` (ou en SSH, `docker compose exec`) :
   ```bash
   node dist/seed/seedUser.js      # votre compte (rôle « dev »), puis celui d'Umut (« admin »)
   node dist/seed/seedContent.js   # contenu de départ, sans écraser l'existant
   # node dist/seed/seedContent.js --overwrite   # remet programmes, FAQ et infos seedés à leurs valeurs de départ
   ```

`SITE_URL` est lue au build : après l'avoir changée, redéployer. Les photos envoyées depuis l'admin sont stockées dans le volume `uploads` (conservé entre les déploiements).

**Dépannage**

- `Bad Gateway` : le domaine n'est pas rattaché au service `nginx` / port `80`, ou l'API ne joint pas MongoDB (voir les logs du service `api`).
- `Authentication failed` dans les logs de `api` : `MONGO_PASSWORD` a changé après le premier démarrage. La base garde le mot de passe d'origine : remettre l'ancienne valeur, ou le changer d'abord dans la base (terminal du conteneur `mongo` : `mongosh -u umut -p`, puis `use admin` et `db.changeUserPassword("umut", passwordPrompt())`).

### Sans Dokploy

Retirer `dokploy-network` de `compose.yaml` (service `nginx` et section `networks`), publier le port de `nginx` (`ports: ["127.0.0.1:8080:80"]`), créer `.env` à partir de `.env.example`, puis :

```bash
docker compose up -d --build
```

et placer un reverse proxy HTTPS devant (Caddy : `reverse_proxy 127.0.0.1:8080`). Dans ce cas, un seul proxy est devant nginx : `TRUST_PROXY: 2` reste correct.

## Comptes et sauvegardes

### Comptes `/admin`

Deux rôles (D44) : **`admin`** (Umut : contenu, messages, comptes) et **`dev`** (vous : tout, plus les sauvegardes).
Dans `/admin` › **Comptes**, chacun change son mot de passe (ses autres appareils sont déconnectés) et ajoute ou supprime
des comptes `admin` ; seul un `dev` gère les comptes `dev`. Personne ne peut supprimer son propre compte, et il n'y a pas
d'inscription publique.

**Mot de passe oublié ?** sur `/admin/connexion` envoie par e-mail un lien (valable une heure, une seule fois) vers
`/admin/nouveau-mot-de-passe` ; le nouveau mot de passe déconnecte le compte partout. La réponse est la même que l'e-mail
ait un compte ou non, et chaque IP peut demander 3 fois toutes les 15 minutes. Il faut Resend (voir [E-mails](#e-mails)) ;
sans clé, le lien est écrit dans les logs de l'API.

Chacun modifie aussi son nom d'utilisateur et son e-mail dans **Comptes › Mon compte** (mot de passe actuel demandé).

`seed:user` crée un compte, ou, si l'e-mail existe déjà, lui donne un rôle et, si on en tape un, un nouveau mot de passe
(qui le déconnecte partout ; vide = inchangé) : c'est la façon de rentrer après un mot de passe perdu, et de passer en
`dev` un compte créé avant les rôles (qui vaut `admin` : l'onglet Sauvegardes ne s'affiche qu'aux comptes `dev`).

```bash
docker compose exec api node dist/seed/seedUser.js   # production
cd server && pnpm seed:user                          # développement
```

### Sauvegardes

L'API sauvegarde toute la base MongoDB et chiffre chaque fichier avec `BACKUP_ENCRYPTION_KEY` (AES-256-GCM) : une
sauvegarde qui fuit ne se lit pas sans la clé.

- **Écran** `/admin` › Sauvegardes (comptes `dev`, D46) : configuration de la sauvegarde de la nuit (**désactivée**, **sur
  le serveur** ou **par e-mail** avec ses destinataires, enregistrée en base), **Lancer une sauvegarde**, **Télécharger
  une archive chiffrée**, et l'**historique** de chaque tentative (date, réussie / échouée, type, documents, taille, qui
  l'a lancée, erreur éventuelle, téléchargement si le fichier est encore sur le serveur).
- **Quand** : chaque nuit à 3 h, heure de Paris (`BACKUP_CRON`, `BACKUP_TIMEZONE` ; `BACKUP_CRON=off` coupe toute
  sauvegarde automatique), sauf si l'écran la dit désactivée.
- **Où** : le volume `backups`, en `umut-<date>.umbk`. Les `BACKUP_RETENTION` plus récentes sont gardées (14).
  `docker compose down -v` **efface la base des volumes et les sauvegardes**.
- **Hors du serveur** : en mode « par e-mail », chaque sauvegarde est aussi envoyée aux destinataires par Resend (au premier
  lancement, le mode et les destinataires viennent de `BACKUP_EMAIL` ; ensuite, de l'écran ; au-delà de 25 Mo, elle reste
  seulement sur le serveur). Sinon, téléchargez-en une de temps en temps depuis `/admin` › Sauvegardes. Une sauvegarde qui n'existe
  que sur le serveur ne survit pas au serveur.
- **Pas dedans** : les photos et vidéos envoyées (volume `uploads`) ; les sauvegarder à part (Dokploy, T5).
- Sans `BACKUP_ENCRYPTION_KEY` (développement), les sauvegardes sont désactivées ; en production, `compose.yaml` l'exige.

**La clé** : `openssl rand -hex 32`, une fois par site, **copiée hors du serveur** (gestionnaire de mots de passe). Sans
elle, aucune sauvegarde ne peut être relue, et personne ne peut la retrouver. Ne jamais la changer : les anciennes
sauvegardes en ont besoin.

**Restaurer** (dans le conteneur `api`, qui a déjà la clé ; un nom de fichier est cherché dans le volume) :

```bash
docker compose cp ./umut-2026-12-18T03-00-00Z.umbk api:/app/backups/                   # seulement pour un fichier venu d'ailleurs
docker compose exec api node dist/scripts/restoreBackup.js <fichier> --check     # déchiffre et liste, ne change rien
docker compose exec api node dist/scripts/restoreBackup.js <fichier>             # dans une base vide
docker compose exec api node dist/scripts/restoreBackup.js <fichier> --replace   # écrase les données actuelles
docker compose restart api
```

Sans `--replace`, le script refuse de toucher une collection qui contient déjà des documents. Avec, il demande de taper
le nom de la base avant d'effacer les documents actuels des collections de la sauvegarde. En développement :
`cd server && pnpm backup:restore <fichier> [--check | --replace]`.

## E-mails

L'API envoie ses e-mails par [Resend](https://resend.com) (D45) :

- chaque demande du formulaire « Réserver » à `CONTACT_EMAIL` (vide : l'e-mail de `/admin` › Infos du site), avec
  l'adresse du visiteur en _Reply-To_ : répondre à l'e-mail lui répond. La demande est aussi dans `/admin` › Messages ;
- les liens « Mot de passe oublié ? » ;
- une copie chiffrée de chaque sauvegarde, en mode « par e-mail » (`/admin` › Sauvegardes).

**Sans `RESEND_API_KEY`, rien ne part** : chaque e-mail est écrit dans les logs de l'API (`docker compose logs api`, ou le
terminal de `pnpm dev`), ce qui suffit en développement. Un échec d'envoi est journalisé avec l'erreur de Resend.

### Configurer Resend

1. Sur [resend.com](https://resend.com), **Domains → Add Domain** : le domaine du site, ou mieux un sous-domaine comme
   `mail.umut-coaching.com` pour ne pas toucher aux réglages de la boîte mail. Ajouter chez le registrar les enregistrements
   DNS affichés (MX et TXT SPF sur `send.<domaine>`, TXT DKIM sur `resend._domainkey.<domaine>`), puis **Verify**.
2. Recommandé : un enregistrement DMARC, `_dmarc.<domaine>` TXT `v=DMARC1; p=none;`.
3. **API Keys → Create API Key**, permission **Sending access**, limitée à ce domaine : la copier dans `RESEND_API_KEY`
   (elle n'est affichée qu'une fois).
4. `MAIL_FROM` sur le domaine vérifié (ex. `umut. <contact@mail.umut-coaching.com>`), `CONTACT_EMAIL` = la boîte d'Umut,
   `BACKUP_EMAIL` = la vôtre. Redéployer.

Avant la vérification du domaine, on peut tester avec `MAIL_FROM=umut. <onboarding@resend.dev>` : Resend ne livre alors
qu'à l'adresse de votre propre compte Resend. Le tableau de bord Resend (**Emails**) montre chaque envoi et son statut.
