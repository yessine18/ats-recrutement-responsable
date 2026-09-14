# ATS de Recrutement Responsable

Système de Gestion des Candidatures (ATS) conçu selon des principes stricts de **recrutement éthique**, de **transparence** et d'**assistance par intelligence artificielle responsable**.

L'IA n'est jamais un décisionnaire : elle agit exclusivement comme un assistant d'extraction et de synthèse factuelle sous le contrôle et la supervision intégrale des recruteurs humains.

---

## 🌟 Principes Fondamentaux d'IA Responsable

1. **Zéro Score Algorithmique & Zéro Pourcentage de Matching** : Aucune note globale ni classement automatique n'est attribué aux candidats afin d'éliminer les biais statistiques et les exclusions opaques.
2. **Décision 100% Humaine (Tier 4)** : L'acceptation, le rejet ou l'avancement d'un dossier nécessite obligatoirement une validation humaine explicite par le recruteur.
3. **Preuves Documentaires Verbatim (Evidence-First)** : Chaque fait (expérience, formation, compétence) est rattaché à sa citation textuelle exacte extraite du CV original soumis.
4. **Statut Sémantique Non Pénalisant** : L'évaluation face aux critères d'un poste repose sur trois statuts stricts :
   - `FOUND` : Preuve documentaire explicite identifiée dans le CV (avec citation textuelle).
   - `UNCLEAR` : Information ambiguë ou incomplète à clarifier lors de l'entretien.
   - `NOT_FOUND` : Non mentionné dans le document soumis. **Ne constitue jamais une pénalité** ni une preuve d'incompétence.
5. **Questions d'Entretien Ciblées & Neutres** : Formulation de questions professionnelles basées sur les faits pour lever les ambiguïtés sans aucune intrusion dans la vie privée ou les caractéristiques protégées.
6. **Conformité RGPD** : Droit à l'effacement, traçabilité des consentements, expiration configurable de la rétention des données et journal d'audit complet.

---

## 🚀 Fonctionnalités Principales

- **Ingestion Multi-Format de CV** : Traitement de fichiers PDF et DOCX avec validation de taille, détection des documents corrompus ou sans texte, et stockage sécurisé (MinIO / S3 / Stockage Local).
- **Extraction Factuelle Découplée (AI-01)** : Extraction structurée des coordonnées, expériences, formations, compétences et langues via Gemini 3.5 Flash Lite avec fallback déterministe hors-ligne.
- **Dossier Candidat Interactif** : Consultation centralisée des faits extraits, aperçu du document source, historique des consentements et téléchargement sécurisé du CV original.
- **Détection des Doublons** : Identification automatique des profils existants par concordance stricte de l'email ou du numéro de téléphone normalisé.
- **Gestion des Postes & Critères** : Création et administration d'offres d'emploi avec catégorisation des critères (`TECHNICAL_SKILL`, `EXPERIENCE`, `EDUCATION`, `LANGUAGE`, etc.) et niveau d'exigence (`REQUIRED` vs `PREFERRED`).
- **Évaluation Éthique des Candidatures (AI-02)** : Analyse factuelle automatisée de la couverture des critères du poste sans notation.
- **Synthèse Professionnelle Neutre (AI-03)** : Résumé de carrière objectif rédigé en 3-4 phrases sobrement factuelles, sans adjectifs évaluatifs.
- **Générateur de Questions d'Entretien (AI-04)** : Suggestions de questions pertinentes pour l'entretien d'embauche, ciblées sur les points à clarifier (`UNCLEAR`) ou à vérifier.
- **Contrôle & Surcharge Recruteur (Tier 3)** : Possibilité pour le recruteur de surcharger manuellement toute évaluation avec justification obligatoire enregistrée dans la piste d'audit.
- **Bloc-Notes Chronologique** : Journal de notes recruteur pour consigner les retours d'entretiens et les échanges d'équipe.

---

## 🛠️ Stack Technique

- **Frontend & Backend** : Next.js 14 (App Router), React 18, TypeScript (mode strict).
- **Styling & UI** : Tailwind CSS, Lucide React, Clsx, Tailwind Merge.
- **Base de Données** : PostgreSQL 15, Prisma ORM 5.
- **Intelligence Artificielle** : Google GenAI SDK (`@google/genai`), modèle `gemini-3.5-flash-lite`.
- **Parsing de Documents** : `pdf-parse` (PDF natif) et `mammoth` (DOCX).
- **Stockage de Documents** : Adaptateur modulaire S3 (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`) et fallback local sécurisé.
- **Validation des Schémas** : Zod.
- **Tests & Qualité** : Vitest, ESLint (`next/core-web-vitals`), TypeScript Compiler (`tsc --noEmit`).

---

## 📋 Prérequis

- **Node.js** : v20.x ou supérieur
- **npm** : v10.x ou supérieur
- **PostgreSQL** : instance locale ou conteneur Docker (port 5432)
- **Clé API Google Gemini** : obligatoire pour l'inférence IA temps-réel (modèle `gemini-3.5-flash-lite`)

---

## ⚙️ Configuration de l'Environnement

Créez un fichier `.env` à la racine en vous basant sur `.env.example` :

```bash
# Base de données PostgreSQL
DATABASE_URL="postgresql://ats_user:ats_password@localhost:5432/ats_db?schema=public"

# Google Gemini AI
GEMINI_API_KEY="votre_cle_api_gemini"
GEMINI_MODEL="gemini-3.5-flash-lite"

# Stockage de Documents (S3 / MinIO / Local)
STORAGE_DRIVER="auto" # "auto", "local", ou "s3"
S3_ENDPOINT="http://localhost:9000"
S3_REGION="eu-west-3"
S3_BUCKET_NAME="ats-candidate-cvs"
S3_ACCESS_KEY="minioadmin"
S3_SECRET_KEY="minioadmin"
S3_FORCE_PATH_STYLE="true"

# Automatisation Workflows (Slice 3)
N8N_WEBHOOK_BASE_URL="http://localhost:5678/webhook"
N8N_WEBHOOK_SECRET="ats-n8n-shared-secret"

# Notifications & Calendrier (Slice 3)
CALENDAR_ORGANIZER_EMAIL="recruitment@zen.com"
CALENDAR_ORGANIZER_NAME="ZEN Talent Acquisition"

# Conformité & Rétention RGPD (en jours)
DATA_RETENTION_DAYS=730
```

---

## 🚀 Démarrage Rapide

### 1. Installation des dépendances
```bash
npm install
```

### 2. Base de données
Assurez-vous que PostgreSQL est démarré (par exemple via `docker-compose up -d postgres`), puis appliquez les migrations Prisma :

```bash
# Appliquer les migrations existantes
npm run db:migrate

# Générer le client Prisma
npm run db:generate

# Valider l'intégrité du schéma
npm run db:validate
```

### 3. Vérification de la connectivité Gemini
```bash
npm run verify:gemini
```

### 4. Lancement du serveur de développement
```bash
npm run dev
```
L'application est accessible sur [http://localhost:3000](http://localhost:3000).

---

## 🧪 Tests & Assurance Qualité

Le projet dispose d'une suite de tests automatisés couvrant l'ensemble des règles métier, de la sécurité et des garde-fous éthiques :

```bash
# Exécution de la suite complète de tests unitaires & intégration
npm test

# Vérification stricte des types TypeScript
npm run typecheck

# Analyse statique du code (Lint)
npm run lint

# Compilation de production
npm run build
```

### Couverture des tests (`tests/`) :
- `tests/ai-extraction.test.ts` : Validation des schémas Zod AI-01, extraction déterministe et absence de score/données sensibles.
- `tests/criteria-assessment.test.ts` : Validation des schémas AI-02, sémantique des statuts `FOUND`/`NOT_FOUND`/`UNCLEAR` et calcul de couverture.
- `tests/interview-questions.test.ts` : Validation des questions AI-04, ciblage sur les zones floues et rationales recruteur.
- `tests/document-extraction.test.ts` : Extraction PDF/DOCX, rejet des formats exécutables et traitement gracieux des fichiers vides.
- `tests/duplicate-detection.test.ts` : Algorithme de détection des doublons par email et téléphone.
- `tests/gemini.test.ts` : Initialisation du client GenAI, gestion des erreurs et masquage strict des clés API dans les logs.
- `tests/assessment-persistence.test.ts` : Transactions atomiques Prisma, idempotence des upserts et traçabilité des surcharges humaines.
- `tests/job.test.ts` : Schémas de validation des postes et critères.

---

## 📁 Architecture du Projet

```text
├── .agents/skills/          # Guides et règles de codage spécialisées
├── prisma/
│   ├── schema.prisma        # Schéma de données PostgreSQL
│   └── migrations/          # Historique des migrations relationnelles
├── src/
│   ├── app/                 # Next.js 14 App Router (Pages & Route Handlers)
│   │   ├── api/             # API REST (candidates, jobs, assessments, documents)
│   │   ├── candidates/      # Vues Répertoire Candidats & Dossier Candidat
│   │   ├── dashboard/       # Tableau de bord des métriques de recrutement
│   │   └── jobs/            # Gestion des offres d'emploi et critères
│   ├── components/          # Composants UI modulaires
│   │   ├── candidates/      # Liste et filtres des candidats
│   │   ├── dossier/         # Espace de travail candidat (Faits, Évaluation, Notes)
│   │   ├── ingestion/       # Zone d'upload de CV par drag-and-drop
│   │   ├── jobs/            # Liste et formulaire de création de postes
│   │   └── layout/          # Sidebar de navigation et TopHeader
│   ├── lib/                 # Singletons partagés (Prisma, Env Zod, Utils cn)
│   ├── server/domain/       # Services métier (Ingestion, Job, Assessment)
│   ├── services/
│   │   ├── ai/              # Intégration Gemini 3.5 Flash Lite (AI-01 à AI-04)
│   │   ├── parsing/         # Extracteur de texte brut (PDF & DOCX)
│   │   └── storage/         # Abstraction stockage documentaire (S3 / Local)
│   └── types/               # Définitions TypeScript & Schémas Zod
├── tests/                   # Suite de tests automatisés Vitest
├── scripts/                 # Scripts utilitaires (Vérification Gemini, E2E)
└── scratch/                 # Fixtures de test (CV réaliste de référence)
```

---

## 📊 État d'Avancement du Projet

- ✅ **Vertical Slice 1 : Ingestion de CV & Dossier Candidat** (Certifié)
  - Ingestion drag & drop PDF/DOCX
  - Extraction de texte et persistance des faits vérifiés
  - Détection des doublons et visualisation du dossier candidat
- ✅ **Vertical Slice 2 : Critères de Poste & Évaluation Responsable** (Certifié)
  - Gestion des offres et critères (`REQUIRED` / `PREFERRED`)
  - Association Candidat ↔ Poste
  - Évaluation sémantique (`FOUND`, `UNCLEAR`, `NOT_FOUND`) via Gemini 3.5 Flash Lite
  - Synthèse factuelle (AI-03) et questions d'entretien ciblées (AI-04)
  - Surcharges manuelles avec audit trail et bloc-notes recruteur
- ⏳ **Vertical Slice 3 : Planification d'Entretiens & Automatisation n8n** (À venir)
