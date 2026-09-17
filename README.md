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
- Extraction structurée immédiate des coordonnées, expériences et compétences via Google Gemini (avec fallback déterministe hors-ligne).
- Détection des doublons par correspondance stricte sur l'adresse email ou le numéro de téléphone normalisé.
- Suivi du pipeline de recrutement et gestion d'état (`NOUVEAU`, `EN_REVUE`, `ENTRETIEN`, `OFFRE`, `RECRUTE`, `REJETE`).
- Consultation du dossier candidat, visualisation du CV original et téléchargement sécurisé.
- Édition complète des informations personnelles et suppression sécurisée avec cascade transactionnelle.

### 3. Évaluation Responsable & Aide à la Décision (`/candidates/[id]`)
- Analyse automatique de la couverture des critères du poste basé sur les faits avérés du CV.
- Génération de questions d'entretien personnalisées ciblant les points à vérifier (`UNCLEAR`).
- Possibilité pour le recruteur de modifier l'évaluation d'un critère avec justification obligatoire.
- Journal chronologique de notes internes pour consigner les retours d'équipe.

### 4. Planification d'Entretiens & Gouvernance SLA (`/entretiens`)
- Planification d'entretiens (visioconférence, présentiel, téléphone) avec synchronisation n8n.
- Vue dédiée pour la préparation de l'entretien avec accès immédiat aux critères et questions suggérées.
- Suivi automatisé des délais d'évaluation post-entretien (**SLA 48h**).
- Statuts SLA explicites : `PENDING`, `OVERDUE`, `RESOLVED`.
- Actions de gouvernance humaine :
  - **Relancer l'évaluateur** (déclenchement du webhook n8n d'alerte).
  - **Prolonger le délai d'évaluation** (+2j, +3j, +5j, +7j ou saisie personnalisée).
  - **Valider manuellement l'évaluation** (clôture du SLA avec saisie de la synthèse recruteur).
  - **Replanifier ou annuler l'entretien** avec mise à jour du statut et synchronisation n8n.

### 5. Tableau de Bord Recruteur (`/dashboard`)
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
│   ├── /candidates              # Ingestion, Pipeline & Dossier Candidat
│   └── /entretiens              # Planification & Suivi SLA
│
├── API Routes & Services Serveur
│   ├── /api/candidates          # CRUD, Ingestion, Parsing, Doublons, Notes, Évaluation
│   ├── /api/jobs                # CRUD postes et critères
│   ├── /api/interviews          # Planification, Statuts, Replanification
│   ├── /api/interviews/[id]/feedback-actions  # Actions SLA (Relance, Prolongation, Résolution)
│   └── /api/cron/interview-feedback-sla      # Vérification planifiée des dépassements SLA
│
├── Intégrations Techniques Découplées (`src/server/integrations/`)
│   ├── ai/                      # Google Gemini (AI-01 à AI-04)
│   ├── n8n/                     # Client Webhook asynchrone pour les workflows
│   ├── parsing/                 # Extracteurs PDF (pdf-parse) et DOCX (mammoth)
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
│   │   ├── api/                 # Endpoints REST (candidates, jobs, interviews, cron, etc.)
│   │   ├── candidates/          # Ingestion, Pipeline et Dossier Candidat
│   │   ├── dashboard/           # Tableau de bord principal
│   │   ├── entretiens/          # Liste et détail des entretiens & suivi SLA
│   │   ├── jobs/                # Administration des postes et critères
│   │   ├── layout.tsx           # Mise en page globale avec Navigation
│   │   └── page.tsx             # Redirection vers /dashboard
│   ├── components/              # Composants UI modulaires
│   │   ├── candidates/          # Répertoire, pipeline et actions candidats
│   │   ├── dashboard/           # Indicateurs et cartes d'action
│   │   ├── dossier/             # Fiche candidat (Faits, Évaluation, Notes)
│   │   ├── ingestion/           # Zone de glisser-déposer de CV
│   │   ├── interviews/          # Tables d'entretiens, détails et modales d'action
│   │   ├── jobs/                # Cartes et formulaires de postes
│   │   ├── layout/              # Navigation latérale et barre supérieure
│   │   └── ui/                  # Primitives graphiques (badges, boutons, sélecteurs)
│   ├── lib/                     # Utilitaires transversaux (Prisma, SLA, Environnement)
│   ├── server/
│   │   ├── domain/              # Logique métier (Candidates, Jobs, Assessments, Interviews, Auth)
│   │   └── integrations/        # Connecteurs techniques
│   │       ├── ai/              # Connecteur Google Gemini (Extraction, Synthèse, Questions)
│   │       ├── n8n/             # Déclencheur des webhooks n8n
│   │       ├── parsing/         # Extracteurs PDF (pdf-parse) et DOCX (mammoth)
│   │       └── storage/         # Adaptateur S3/MinIO et local sécurisé
│   └── types/                   # Contrats d'interface TypeScript et schémas Zod
├── Dockerfile                   # Image conteneurisée de production
├── docker-compose.yml           # Services locaux (PostgreSQL, MinIO)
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

## 🚢 Déploiement en Production

Cette section décrit la procédure complète de mise en production pour ZEN ATS.

### 1. Prérequis d'Infrastructure
- **Moteur d'exécution** : Node.js 20.x LTS ou environnement de conteneurisation Docker / Kubernetes.
- **Base de données** : PostgreSQL 15+ (instance managée ou conteneurisée avec sauvegardes automatisées).
- **Stockage d'objets S3** : Bucket compatible AWS S3 ou MinIO privé avec accès IAM restreint.
- **Moteur d'automatisation n8n** : Instance n8n (v1.x+) accessible sur le réseau privé avec support des webhooks HTTPS.
- **Intelligence Artificielle** : Clé API Google Gemini (`gemini-3.5-flash-lite` ou équivalent).

### 2. Variables d'Environnement Requises
Configurez les variables suivantes dans votre gestionnaire de secrets ou fichier d'environnement de production :

| Variable | Description | Requis | Exemple |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | Chaîne de connexion PostgreSQL sécurisée | **Oui** | `postgresql://user:pwd@db.internal:5432/ats_prod?sslmode=require` |
| `GEMINI_API_KEY` | Clé API Google Gemini | **Oui** | `AIzaSy...` |
| `GEMINI_MODEL` | Modèle d'extraction et d'évaluation | Non (défaut: `gemini-3.5-flash-lite`) | `gemini-3.5-flash-lite` |
| `CRON_SECRET` | Jeton secret protégeant l'endpoint de gouvernance SLA | **Oui** | `secret_hex_32_chars_minimum` |
| `STORAGE_DRIVER` | Pilote de stockage (`s3`, `local`, ou `auto`) | Non (défaut: `auto`) | `s3` |
| `S3_ENDPOINT` | URL du service S3 / MinIO | Si `STORAGE_DRIVER=s3` | `https://s3.eu-west-3.amazonaws.com` |
| `S3_BUCKET_NAME` | Nom du bucket pour les CVs | Si `STORAGE_DRIVER=s3` | `zen-ats-resumes-prod` |
| `S3_ACCESS_KEY` | Clé d'accès IAM | Si `STORAGE_DRIVER=s3` | `AKIA...` |
| `S3_SECRET_KEY` | Secret d'accès IAM | Si `STORAGE_DRIVER=s3` | `wJalrX...` |
| `S3_REGION` | Région S3 | Si `STORAGE_DRIVER=s3` | `eu-west-3` |
| `N8N_WEBHOOK_BASE_URL` | Base URL des webhooks n8n | **Oui** | `https://n8n.internal/webhook` |
| `N8N_WEBHOOK_SECRET` | Secret d'authentification des requêtes n8n | **Oui** | `webhook_shared_secret_prod` |
| `N8N_INTERVIEW_SCHEDULED_WEBHOOK_URL` | URL de webhook spécifique entretien planifié | Non | `https://n8n.internal/webhook/ats-scheduled` |
| `N8N_INTERVIEW_COMPLETED_WEBHOOK_URL` | URL de webhook spécifique entretien terminé | Non | `https://n8n.internal/webhook/ats-completed` |
| `N8N_INTERVIEW_OVERDUE_WEBHOOK_URL` | URL de webhook spécifique feedback en retard | Non | `https://n8n.internal/webhook/ats-overdue` |
| `CALENDAR_ORGANIZER_EMAIL` | Adresse expéditeur des convocations | **Oui** | `recrutement@zen.com` |
| `CALENDAR_ORGANIZER_NAME` | Nom de l'équipe de recrutement | Non | `ZEN Talent Acquisition` |
| `NEXT_PUBLIC_APP_URL` | URL publique ou interne de l'ATS | **Oui** | `https://ats.zen.com` |

### 3. Migrations de Base de Données
N'utilisez jamais `prisma db push` en production. Appliquez l'historique versionné des migrations :
```bash
npx prisma migrate deploy
# ou via le script package.json :
npm run db:deploy
```

### 4. Compilation du Bundle de Production
```bash
npm run build
```

### 5. Démarrage Conteneurisé
Le Dockerfile multi-stage officiel produit une image légère, sécurisée et exécutée avec un utilisateur non-root (`nextjs:nodejs`) :
```bash
# Construction de l'image
docker build -t zen-ats:latest .

# Lancement du conteneur
docker run -d \
  --name zen-ats \
  --restart unless-stopped \
  -p 3000:3000 \
  --env-file .env.production \
  zen-ats:latest
```

### 6. Configuration de l'Intégration n8n
L'application déclenche 3 événements de workflow asynchrones :
- `INTERVIEW_SCHEDULED` : Déclenché lors de la création d'un entretien (génération ICS, invitation agenda).
- `INTERVIEW_COMPLETED` : Déclenché lors du passage de l'entretien au statut `COMPLETED` (lancement de la fenêtre SLA 48h).
- `INTERVIEW_OVERDUE` : Déclenché lors de la relance manuelle ou du dépassement de la SLA de feedback.

Chaque appel vers n8n transmet le header `x-n8n-webhook-secret`. En cas d'indisponibilité momentanée de n8n, l'application ne bloque pas les transactions de recrutement et consigne l'événement dans la table `WorkflowEvent`.

### 7. Planification du Cron SLA (Dépassements d'Évaluation)
L'endpoint `/api/cron/interview-feedback-sla` surveille les entretiens terminés dont le délai d'évaluation est dépassé sans retour enregistré.

Il ne doit **pas** être exécuté par un `setInterval` JavaScript en mémoire, mais orchestré par un ordonnanceur externe (CloudWatch Events, Kubernetes CronJob, ou cron Linux) :
```bash
# Exécution recommandée toutes les 15 à 60 minutes :
0 * * * * curl -s -X POST https://ats.zen.com/api/cron/interview-feedback-sla \
  -H "Authorization: Bearer <CRON_SECRET>"
```

### 8. Périmètre de Sécurité HTTPS & Accès Réseau
ZEN ATS doit être déployé derrière un point d'accès d'entreprise sécurisé :
```text
Internet / Réseau Entreprise
          ↓ (HTTPS TLS 1.3)
Reverse Proxy / Ingress (ex: Traefik, NGINX, Cloudflare Access, AWS ALB)
          ↓
Conteneur Next.js (ZEN ATS)
          ↓
PostgreSQL 15  |  MinIO / S3  |  n8n (Privé)
```
- **Authentification & Identité** : Les en-têtes d'identité de passerelle de confiance (`cf-access-authenticated-user-email`, `x-forwarded-user`, `x-auth-request-email`) sont résolus automatiquement par l'application. Les en-têtes clients directs non vérifiés (`x-recruiter-email`) sont rejetés.
- **En-têtes de Sécurité HTTP** : `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` sont injectés sur toutes les réponses.
- **Isolement Réseau** : La base de données PostgreSQL, le stockage S3 et l'administration n8n ne doivent en aucun cas être exposés sur l'Internet public sans pare-feu ni VPN.

### 9. Contrôles de Santé & Vérification Opérationnelle (Smoke Tests)
Après chaque déploiement :
1. **Contrôle HTTP** : `curl -I https://ats.zen.com/dashboard` (doit retourner HTTP 200).
2. **Contrôle Sécurité Cron** :
   - `curl -I https://ats.zen.com/api/cron/interview-feedback-sla` (doit retourner HTTP 401).
   - `curl -X POST https://ats.zen.com/api/cron/interview-feedback-sla -H "Authorization: Bearer <CRON_SECRET>"` (doit retourner HTTP 200 avec le bilan SLA).
3. **Contrôle Documents** : Tentative de traversal `curl -I "https://ats.zen.com/api/documents/../../etc/passwd"` (doit retourner HTTP 400).

### 10. Stratégie de Retour Arrière (Rollback)
- **Applicatif** : Conserver le tag de l'image Docker précédente (`zen-ats:prev`) pour basculer le trafic en quelques secondes en cas de régression.
- **Base de données** : Réaliser systématiquement un instantané (`pg_dump` ou snapshot EBS/RDS) avant l'exécution de nouvelles migrations. Les migrations Prisma du projet sont conçues de manière additive et rétro-compatible.

---

## 🤝 Éthique & Recrutement Responsable

ZEN ATS s'engage activement contre les dérives algorithmiques dans les processus de sélection :
- **Aucune élimination automatique** de candidat.
- **Aucun profilage discriminatoire** fondé sur des caractéristiques protégées.
- **Transparence absolue** envers les candidats et les recruteurs sur l'origine factuelle de chaque synthèse.
- **Primauté de la décision humaine** à chaque étape du parcours de recrutement.
