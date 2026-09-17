# ZEN ATS — Système de Recrutement Responsable & Éthique

Système de Gestion des Candidatures (**Applicant Tracking System - ATS**) conçu pour promouvoir un **recrutement éthique**, **transparent**, **objectif** et respectueux de la dignité des candidats, propulsé par une assistance d'**Intelligence Artificielle responsable** et une automatisation de flux de travail (**n8n**).

Dans ZEN ATS, l'IA n'est jamais décisionnaire. Elle agit strictement comme un assistant d'extraction et de synthèse factuelle sous le contrôle et la supervision humaine intégrale des équipes de recrutement (*Human-in-the-loop*).

---

## 🌟 Principes Fondamentaux d'IA Responsable

1. **Zéro Score Algorithmique & Zéro Classement Automatisé**  
   Aucune note globale, score chiffré ou pourcentage de matching n'est attribué aux candidats, éliminant ainsi les biais statistiques opaques et l'illusion d'une qualification automatisée.
2. **Décision 100% Humaine (Human-in-the-Loop)**  
   L'évaluation, l'avancement dans le pipeline de recrutement, le rejet ou l'embauche d'un candidat requièrent obligatoirement l'arbitrage explicite d'un recruteur humain.
3. **Preuves Documentaires Verbatim (Evidence-First)**  
   Chaque fait extrait (expérience, formation, compétence, langue) est adossé à sa citation textuelle exacte issue du CV source, garantissant vérifiabilité et auditabilité.
4. **Sémantique Éthique Non Pénalisante**  
   L'évaluation face aux critères du poste repose sur trois statuts unifiés :
   - `FOUND` : Preuve explicite présente dans le document (avec citation textuelle).
   - `UNCLEAR` : Information ambiguë ou incomplète à explorer lors de l'entretien.
   - `NOT_FOUND` : Non mentionné dans le document soumis. **Ne constitue en aucun cas une pénalité** ni une preuve d'incompétence.
5. **Questions d'Entretien Ciblées & Neutres**  
   Suggestions de questions professionnelles axées sur la clarification des faits et des compétences, sans aucune intrusion dans la vie privée ou les caractéristiques protégées.
6. **Synthèse Professionnelle Objective**  
   Résumés de carrière rédigés sobrement à la 3ème personne, exempts de superlatifs ou de qualificatifs subjectifs.
7. **Piste d'Audit & Droit de Surcharge**  
   Toute modification ou surcharge d'évaluation par un recruteur est tracée avec son auteur, sa justification et son horodatage.

---

## 🚀 Fonctionnalités Clés

### 1. Gestion des Postes & Profils de Compétences (`/jobs`)
- Création, édition, publication et archivage d'offres d'emploi.
- Statuts de cycle de vie : `DRAFT`, `OPEN`, `PAUSED`, `CLOSED`.
- Définition de critères techniques et comportementaux avec distinction d'exigence (`REQUIRED` vs `PREFERRED`).

### 2. Ingestion Multi-Format & Dossier Candidat (`/candidates`)
- Dépôt de CV par glisser-déposer aux formats **PDF** et **DOCX**.
- Extraction structurée immédiate des coordonnées, expériences et compétences via Google Gemini 3.5 Flash Lite (avec fallback déterministe hors-ligne).
- Détection des doublons par correspondance stricte sur l'adresse email ou le numéro de téléphone normalisé.
- Consultation du dossier candidat, visualisation du CV original et téléchargement sécurisé.
- Édition complète des informations personnelles et suppression sécurisée avec cascade transactionnelle.

### 3. Évaluation Responsable & Aide à la Décision (`/candidates/[id]`)
- Analyse automatique de la couverture des critères du poste basé sur les faits avérés du CV.
- Génération de questions d'entretien personnalisées ciblant les points à vérifier (`UNCLEAR`).
- Possibilité pour le recruteur de modifier l'évaluation d'un critère avec justification obligatoire.
- Journal chronologique de notes internes pour consigner les retours d'équipe.

### 4. Suivi des Candidatures & Pipeline (`/applications`)
- Gestion centralisée des candidatures rattachées aux postes ouverts.
- États d'avancement clairs : `NEW`, `REVIEWING`, `INTERVIEWING`, `OFFERED`, `HIRED`, `REJECTED`.
- Actions directes d'avancement d'étape et conversion en entretien.

### 5. Planification d'Entretiens & Gouvernance SLA (`/entretiens`)
- Planification d'entretiens (visioconférence, présentiel, téléphone) avec synchronisation n8n.
- Vue dédiée pour la préparation de l'entretien avec accès immédiat aux critères et questions suggérées.
- Suivi automatisé des délais d'évaluation post-entretien (**SLA 48h**).
- Statuts SLA explicites : `PENDING`, `OVERDUE`, `RESOLVED`.
- Actions de gouvernance humaine :
  - **Relancer l'évaluateur** (déclenchement du webhook n8n d'alerte).
  - **Prolonger le délai d'évaluation** (+2j, +3j, +5j, +7j ou saisie personnalisée).
  - **Valider manuellement l'évaluation** (clôture du SLA avec saisie de la synthèse recruteur).
  - **Replanifier ou annuler l'entretien** avec mise à jour du statut et synchronisation n8n.

### 6. Tableau de Bord Recruteur (`/dashboard`)
- Synthèse visuelle des indicateurs opérationnels en temps réel :
  - Postes ouverts et candidatures en cours.
  - Entretiens prévus et alertes SLA d'évaluation.
  - Actions immédiates recommandées pour le recruteur.

---

## 🛠️ Architecture Technique

```
ZEN ATS (Next.js 14 App Router)
├── Interface Recruteur (React 18, Tailwind CSS, Lucide React)
│   ├── /dashboard               # Métriques et actions urgentes
│   ├── /jobs                    # Offres d'emploi & critères
│   ├── /candidates              # Ingestion & Dossier Candidat
│   ├── /applications            # Pipeline de recrutement
│   └── /entretiens              # Planification & Suivi SLA
│
├── API Routes & Services Serveur
│   ├── /api/candidates          # CRUD, Ingestion, Parsing, Doublons
│   ├── /api/jobs                # CRUD postes et critères
│   ├── /api/applications        # Avancement pipeline
│   ├── /api/interviews          # Planification, Statuts, Replanification
│   └── /api/interviews/[id]/feedback-actions  # Actions SLA (Relance, Prolongation, Résolution)
│
├── Intégrations Techniques Découplées (`src/server/integrations/`)
│   ├── ai/                      # Google Gemini 3.5 Flash Lite (AI-01 à AI-04)
│   ├── n8n/                     # Client Webhook asynchrone pour les workflows
│   ├── parsing/                 # Extraction de texte brut (PDF & DOCX)
│   └── storage/                 # Stockage documentaire S3 / MinIO / Local sécurisé
│
└── Persistance & Modèle Relationnel
    └── PostgreSQL 15 via Prisma ORM 5
```

---

## 📁 Organisation du Code Source

```text
├── prisma/
│   ├── schema.prisma            # Schéma relationnel PostgreSQL
│   └── migrations/              # Historique des migrations SQL
├── public/                      # Ressources statiques (logo ZEN Group)
├── scripts/
│   └── verify-gemini.ts         # Script de vérification de connectivité Gemini API
├── src/
│   ├── app/                     # Next.js 14 App Router
│   │   ├── api/                 # Endpoints REST (candidates, jobs, interviews, etc.)
│   │   ├── applications/        # Page de suivi des candidatures
│   │   ├── candidates/          # Ingestion et vue détaillée Dossier Candidat
│   │   ├── dashboard/           # Tableau de bord principal
│   │   ├── entretiens/          # Liste et détail des entretiens & suivi SLA
│   │   ├── jobs/                # Administration des postes et critères
│   │   ├── layout.tsx           # Mise en page globale avec Navigation
│   │   └── page.tsx             # Redirection vers /dashboard
│   ├── components/              # Composants UI modulaires
│   │   ├── applications/        # Tableau et filtres des candidatures
│   │   ├── candidates/          # Répertoire et actions candidats
│   │   ├── dossier/             # Fiche candidat (Faits, Évaluation, Notes)
│   │   ├── ingestion/           # Zone de glisser-déposer de CV
│   │   ├── interviews/          # Tables d'entretiens, détails et modales d'action
│   │   ├── jobs/                # Cartes et formulaires de postes
│   │   ├── layout/              # Sidebar et barre supérieure
│   │   └── ui/                  # Primitives graphiques (badges, boutons, sélecteurs)
│   ├── lib/                     # Utilitaires transversaux (Prisma, SLA, Environnement)
│   ├── server/
│   │   ├── domain/              # Logique métier (Candidates, Jobs, Assessments, Interviews)
│   │   └── integrations/        # Connecteurs techniques
│   │       ├── ai/              # Connecteur Google Gemini (Extraction, Synthèse, Questions)
│   │       ├── n8n/             # Déclencheur des webhooks n8n
│   │       ├── parsing/         # Extracteurs PDF (pdf-parse) et DOCX (mammoth)
│   │       └── storage/         # Adaptateur S3/MinIO et local sécurisé
│   └── types/                   # Contrats d'interface TypeScript et schémas Zod
├── Dockerfile                   # Image conteneurisée de production
├── docker-compose.yml           # Services locaux (PostgreSQL, n8n optionnel)
├── package.json                 # Dépendances applicatives de production
└── tsconfig.json                # Configuration stricte TypeScript
```

---

## 🔒 Sécurité & Protection des Données

- **Sécurisation contre le Path Traversal** : L'endpoint de consultation des documents candidats valide rigoureusement les identifiants sous forme d'UUIDv4, interdit tout caractère de navigation relative (`../`, `..\`) et garantit la résolution physique stricte dans le répertoire autorisé.
- **Masquage des Clés d'API & Données Sensibles** : Les clés d'API (Gemini, n8n) ne sont jamais exposées côté client ni imprimées dans les logs de production.
- **Transactions Atomiques** : Toutes les écritures critiques (création d'un candidat avec ses faits, suppression en cascade, clôture d'évaluation SLA) sont exécutées au sein de transactions `prisma.$transaction`.

---

## ⚙️ Configuration de l'Environnement

Créez un fichier `.env` à la racine à partir du modèle `.env.example` :

```env
# Base de données relationnelle
DATABASE_URL="postgresql://ats_user:ats_password@localhost:5432/ats_db?schema=public"

# Intelligence Artificielle Google Gemini
GEMINI_API_KEY="votre_cle_api_gemini"
GEMINI_MODEL="gemini-3.5-flash-lite"

# Stockage documentaire (auto, local ou s3)
STORAGE_DRIVER="auto"
S3_ENDPOINT="http://localhost:9000"
S3_REGION="eu-west-3"
S3_BUCKET_NAME="ats-candidate-cvs"
S3_ACCESS_KEY="minioadmin"
S3_SECRET_KEY="minioadmin"
S3_FORCE_PATH_STYLE="true"

# Automatisation de flux n8n
N8N_WEBHOOK_BASE_URL="http://localhost:5678/webhook"
N8N_WEBHOOK_SECRET="ats-n8n-shared-secret"

# Notifications calendrier
CALENDAR_ORGANIZER_EMAIL="recruitment@zen.com"
CALENDAR_ORGANIZER_NAME="ZEN Talent Acquisition"

# Conformité & Rétention des données (jours)
DATA_RETENTION_DAYS=730
```

---

## 🚀 Installation & Démarrage

### 1. Prérequis
- **Node.js** : v20.x ou supérieur
- **npm** : v10.x ou supérieur
- **PostgreSQL** : v15 ou supérieur (local ou via Docker)
- **Clé Google Gemini** : obligatoire pour l'extraction et l'évaluation IA temps-réel

### 2. Installation des dépendances
```bash
npm install
```

### 3. Initialisation de la base de données
```bash
# Générer le client Prisma
npm run db:generate

# Appliquer les migrations relationnelles
npm run db:migrate

# Valider la conformité du schéma
npm run db:validate
```

### 4. Vérification de la connectivité Gemini
```bash
npm run verify:gemini
```

### 5. Démarrage du serveur de développement
```bash
npm run dev
```
L'application est disponible à l'adresse : [http://localhost:3000](http://localhost:3000).

---

## 🔍 Validation du Code & Qualité

Pour certifier la propreté et la robustesse du projet :

```bash
# Contrôle strict des types TypeScript (0 erreur requis)
npm run typecheck

# Analyse statique ESLint (0 erreur, 0 avertissement requis)
npm run lint

# Compilation de production Next.js
npm run build
```

---

## 🤝 Éthique & Recrutement Responsable

ZEN ATS s'engage activement contre les dérives algorithmiques dans les processus de sélection :
- **Aucune élimination automatique** de candidat.
- **Aucun profilage discriminatoire** fondé sur des caractéristiques protégées.
- **Transparence absolue** envers les candidats et les recruteurs sur l'origine factuelle de chaque synthèse.
- **Primauté de la décision humaine** à chaque étape du parcours de recrutement.
