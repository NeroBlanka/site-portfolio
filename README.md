# Nero Blanka Design — Site Portfolio

Site portfolio freelance de **Nadir Allek** — designer graphique senior basé à Alger.
Stack : HTML/CSS/JS statique + PHP (API backend) + CMS JSON maison.

---

## Architecture

Le site est **piloté par un CMS JSON**. Tout le contenu visible est injecté à l'exécution par `js/cms.js` à partir de `cms-data.json`. Les textes dans `index.html` sont des fallbacks — **toujours modifier le contenu dans `cms-data.json`**.

```
cms-data.json  ←  source de vérité pour tous les textes
js/cms.js      ←  injecte le contenu dans le DOM au chargement
index.html     ←  structure HTML + meta SEO + schema JSON-LD
```

---

## Structure des fichiers

```
/
├── index.html              Page principale (portfolio)
├── project.html            Page de détail projet (dynamique via URL ?id=)
├── admin.html              Interface d'administration (protégée)
├── login.html              Page de connexion admin
├── cms-data.json           ← CONTENU DU SITE (textes, projets, témoignages)
├── sitemap.xml             Plan du site pour Google
├── robots.txt              Règles crawlers (Google, GPTBot, CCBot)
│
├── css/
│   ├── style.css           Styles principal (page d'accueil)
│   ├── project.css         Styles page projet
│   └── admin.css           Styles panel admin
│
├── js/
│   ├── cms.js              Injection du contenu CMS dans le DOM
│   ├── main.js             Animations, scroll, interactions UI
│   ├── dispo.js            Badge disponibilité dynamique
│   ├── cal.js              Intégration Cal.eu (prise de rendez-vous)
│   ├── analytics.js        Analytics custom (envoi vers api/analytics.php)
│   ├── auth.js             Authentification admin
│   ├── project.js          Logique page projet
│   ├── admin.js            Logique panel admin
│   ├── pretext.js          Bibliothèque Pretext (typographie)
│   └── pretext-integration.js  Intégration Pretext dans le layout
│
├── api/
│   ├── submit.php          Réception formulaire de contact
│   ├── submissions.php     Liste des demandes reçues (admin)
│   ├── save-cms.php        Sauvegarde cms-data.json depuis l'admin
│   ├── projects.php        CRUD projets
│   ├── analytics.php       Enregistrement analytics
│   ├── login.php           Authentification
│   ├── upload-image.php    Upload images projets
│   └── ...
│
├── db/
│   ├── schema.sql          Schéma base de données (soumissions, analytics)
│   └── schema_projects.sql Schéma projets
│
└── images/
    └── nadir-allek.jpg     Photo hero
```

---

## Modifier le contenu

**Tout passe par `cms-data.json`.** Ne pas modifier les textes dans index.html.

### Textes principaux

| Clé | Description |
|-----|-------------|
| `hero.title1` / `hero.title2` | Titre hero (2 lignes) |
| `hero.subtitle` | Sous-titre hero |
| `hero.eyebrow` | Étiquette au-dessus du titre |
| `hero.cta1` / `hero.cta2` | Boutons call-to-action |
| `hero.stat1num/lbl` … `stat3` | Statistiques (5+, 60+, 15j) |
| `about.title` / `about.p1` / `about.p2` | Section À propos |
| `contact.title` / `contact.intro` | Section contact |
| `services.sectionTitle` / `services.sectionSub` | Intro section tarifs |
| `svc1.*` / `svc2.*` / `svc3.*` | Offres tarifaires |

### Disponibilité

```json
"dispo.status": "available",   // "available" ou "busy"
"dispo.month": "Avril 2026",   // Mois affiché dans le badge
"dispo.slots": 2               // Nombre de créneaux restants
```

### Projets

Les projets se trouvent dans le tableau `_projects`. Chaque entrée :

```json
{
  "id": "p1",
  "num": "001",
  "title": "Titre du projet",
  "categoryDisplay": "Branding",
  "desc": "Description courte",
  "challenge": "Le défi",
  "solution": "La solution",
  "tools": "Illustrator, InDesign",
  "date": "2025",
  "heroType": "logo",          // logo | 3d | ia | print | wide | ai3d
  "category": "branding",
  "tags": "Logo, Charte, Print"
}
```

### Témoignages

Dans le tableau `_temoignages` :

```json
{
  "id": "t1",
  "name": "S. Khelil",
  "role": "Fondateur · Startup Alger",
  "initials": "SK",
  "text": "Texte du témoignage",
  "active": true
}
```

---

## SEO

### Ce qui est en place

- **Title + meta description** optimisés pour "designer graphique freelance Algérie"
- **Balises geo** (`geo.region: DZ-16`, `geo.placename: Alger`)
- **Schema.org** : `Person` + `LocalBusiness` + `FAQ` + `Review` (rich snippets)
- **Open Graph** + **Twitter Card**
- **hreflang** `fr-DZ` / `fr` dans le sitemap
- **robots.txt** : admin/login/db protégés, crawlers IA bloqués (GPTBot, CCBot)
- **sitemap.xml** : page principale + 6 pages projets

### Actions manuelles requises (à faire une seule fois)

1. **Google Search Console** → `search.google.com/search-console`
   - Ajouter la propriété `neroblanka.com`
   - Soumettre `https://neroblanka.com/sitemap.xml`

2. **Google Business Profile** → `business.google.com`
   - Créer la fiche "Nero Blanka Design" catégorie *Designer graphique*
   - Adresse : Suidania, Alger — ajouter photos, horaires, lien site

3. **Annuaires algériens** (backlinks) : annuaire.dz, LinkedIn, Behance/Dribbble

---

## Déploiement

### Fichiers à uploader sur le serveur

À chaque modification, uploader uniquement les fichiers modifiés :

| Fichier | Quand uploader |
|---------|---------------|
| `cms-data.json` | Tout changement de contenu (textes, projets, dispo) |
| `index.html` | Changement de structure HTML ou meta SEO |
| `css/style.css` | Changement de style |
| `js/*.js` | Changement de comportement |
| `sitemap.xml` | Après ajout de pages ou mise à jour dates |
| `robots.txt` | Changement des règles crawlers |

### Prérequis serveur

- PHP 7.4+ (pour les APIs)
- MySQL/MariaDB (pour soumissions et analytics)
- Importer `db/schema.sql` et `db/schema_projects.sql` à la première installation
- Configurer `api/config.php` avec les credentials de base de données

### Serveur de développement local

```bash
# Lancer le serveur local (port 8000)
python3 -m http.server 8000 --directory .

# Note : les APIs PHP nécessitent un vrai serveur PHP (MAMP, Laragon, etc.)
# Les erreurs analytics.php en local sont normales (Python ne supporte pas POST)
```

---

## Bugs connus (non bloquants)

| Problème | Contexte | Impact |
|---------|----------|--------|
| `POST api/analytics.php → 501` | Local uniquement (Python HTTP server) | Aucun en production |

---

## Historique des versions CSS

Le fichier CSS est versionné via le paramètre `?v=N` dans index.html pour forcer le rechargement du cache navigateur. Version actuelle : **v17**.

Pour forcer le rechargement après une mise à jour CSS :
```html
<!-- Dans index.html, changer le numéro -->
<link rel="stylesheet" href="css/style.css?v=18">
```

---

*Nero Blanka Design · Nadir Allek · contact@neroblanka.com*
