# Architecture Technique & Blueprint Système

> **Document Status**: RATIFIED ARCHITECTURE SPECIFICATION  
> **Source of Truth Reference**: [`PROJECT_SPEC.md`](./PROJECT_SPEC.md) & [`AI_CODING_RULES.md`](./AI_CODING_RULES.md)  
> **Phase**: PHASE 2 — ARCHITECTURE + PROJECT SKELETON  
> **Target Topology**: Next.js 14+ Modular Monolith (TypeScript / App Router)

---

## 1. Architecture Overview

The **ATS de recrutement responsable** is architected as a cohesive **Modular Monolith** built on Next.js with the App Router. This design intentionally consolidates presentation, server actions, REST route handlers, domain logic, AI orchestration, and database access into a single deployable unit, eliminating the operational overhead, network latency, and serialization boundaries inherent in distributed microservices.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                   CLIENT BROWSER                                       │
│                    Modern B2B UI (React Server & Client Components)                    │
└───────────────────────────────────────────┬────────────────────────────────────────────┘
                                            │ HTTPS / Actions
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                               NEXT.JS MODULAR MONOLITH                                 │
│                                                                                        │
│   ┌────────────────────────────────────────────────────────────────────────────────┐   │
│   │                              PRESENTATION LAYER                                │   │
│   │   - Server Components (Layouts, Page Shells, Initial SSR Hydration)            │   │
│   │   - Client Components (Dossier Tabs, Dropzone, Modals, Status Selectors)       │   │
│   │   - Design Tokens & Primitives (Tailwind CSS, shadcn/ui, Lucide Icons)         │   │
│   └───────────────────────────────────────┬────────────────────────────────────────┘   │
│                                           │                                            │
│   ┌───────────────────────────────────────┴────────────────────────────────────────┐   │
│   │                            APPLICATION / API LAYER                             │   │
│   │   - Server Actions (Type-safe mutation primitives)                             │   │
│   │   - Route Handlers (/api/candidates, /api/jobs, /api/interviews, /api/webhooks)│   │
│   │   - Ingestion Controller & Boundary Validation (Zod Schemas)                   │   │
│   └───────────────────────────────────────┬────────────────────────────────────────┘   │
│                                           │                                            │
│   ┌───────────────────────────────────────┴────────────────────────────────────────┐   │
│   │                              DOMAIN LOGIC LAYER                                │   │
│   │   - Duplicate Detection Engine        - Criteria Assessment Coordinator        │   │
│   │   - Recruitment Pipeline Manager      - Interview Lifecycle Coordinator        │   │
│   │   - GDPR Erasure & Export Manager     - Human-in-the-Loop Email Guard          │   │
│   └───────┬───────────────────────────────┼────────────────────────────────┬───────┘   │
│           │                               │                                │           │
│   ┌───────┴───────────────┐       ┌───────┴───────────────┐        ┌───────┴───────┐   │
│   │   AI SERVICE LAYER    │       │  STORAGE & PARSING    │        │ AUTOMATION    │   │
│   │   - AI-01 Extraction  │       │  - S3 Object Service  │        │ - n8n Webhook │   │
│   │   - AI-02 Criteria    │       │  - Presigned URLs     │        │   Dispatcher  │   │
│   │   - AI-03 Summary     │       │  - PDF Text Extractor │        │ - Event Bus   │   │
│   │   - AI-04 Questions   │       │    (pdf-parse)        │        │   Payloads    │   │
│   └───────┬───────────────┘       └───────┬───────────────┘        └───────┬───────┘   │
│           │                               │                                │           │
│   ┌───────┴───────────────────────────────┴────────────────────────────────┴───────┐   │
│   │                         DATA ACCESS LAYER (Prisma ORM)                         │   │
│   │   - Strict Schema Definitions & Relational Integrity (Foreign Keys & Cascades) │   │
│   │   - Atomic Transactions (prisma.$transaction)                                  │   │
│   └───────────────────────────────────────┬────────────────────────────────────────┘   │
└───────────────────────────────────────────┼────────────────────────────────────────────┘
                                            │ TCP / Pool
                                            ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                                 POSTGRESQL DATABASE                                    │
│   Jobs, Candidates, Documents, Verified Facts, Criteria, Assessments, Notes, Audits   │
└────────────────────────────────────────────────────────────────────────────────────────┘

                               EXTERNAL BOUNDARIES
 ┌────────────────────────┐  ┌────────────────────────┐  ┌────────────────────────┐
 │       OpenAI API       │  │  S3-Compatible Storage │  │     n8n Automations    │
 │ (gpt-4o-mini / gpt-4o) │  │  (MinIO / AWS S3 / R2) │  │ (Ingestion, Calendar,  │
 │ - Structured Outputs   │  │  - Private Buckets     │  │  J-1, 5-Day SLA Alert) │
 │ - JSON Schema Enforced │  │  - Presigned URLs Only │  │  - Human Approval Gate │
 └────────────────────────┘  └────────────────────────┘  └────────────────────────┘
```

---

## 2. Architectural Principles

1. **Modular Monolith**: Single repository, single build pipeline, single deployment unit. Eliminates distributed transaction failures, network partitioning bugs, and RPC boilerplate.
2. **Strict Separation of Concerns**:
   - UI components never query database models directly.
   - AI prompts and OpenAI client interactions are completely encapsulated in dedicated services.
   - External automation (n8n) interacts exclusively via structured HTTP webhooks.
3. **Server-Side Secret Governance**:
   - Zero credentials in client bundles (`process.env` exclusively).
   - S3 documents reside in private buckets; browser access is mediated solely through temporary (15-min) presigned URLs.
4. **Typed Boundary Contracts**:
   - Every external ingress point (HTTP request, Server Action, webhook, OpenAI JSON output) is strictly parsed by Zod before data reaches domain entities.
5. **Responsible AI by Construction**:
   - System architecture programmatically prevents AI from mutating candidate pipeline statuses or dispatching outbound communications.
   - Zero fields in database schemas for global candidate scoring or algorithmic fit percentages.
6. **Minimal Dependency Footprint**:
   - No LangChain, CrewAI, or agentic frameworks.
   - No Redis, BullMQ, Kafka, or vector databases. Standard PostgreSQL indexes and atomic queries provide all required performance within the 3-day MVP scope.
7. **Incrementality & Testability**:
   - Slices are vertically decoupled so individual layers can be tested with mock inputs.

---

## 3. Application Layers & Responsibilities

| Layer | Responsibility | Key Technologies / Directory |
| :--- | :--- | :--- |
| **Presentation** | Rendering views, layout hierarchy, interactive widgets, accessible forms, responsive states. | `src/app/`, `src/components/` |
| **Application / Actions** | Orchestrating user commands, session context, request validation, transaction initiation. | `src/server/actions/`, `src/app/api/` |
| **Domain Logic** | Enforcing business invariants, status transition rules, duplicate matching, SLA checks. | `src/server/domain/` |
| **AI Integration** | Formulating prompts, calling OpenAI with JSON schemas, parsing and validating extractions. | `src/services/ai/` |
| **Storage & Parsing** | S3 private file streaming, presigned URL generation, PDF/DOCX text extraction. | `src/services/storage/`, `src/services/parsing/` |
| **External Automations** | Emitting standardized JSON payloads to n8n webhook listeners. | `src/services/automation/` |
| **Data Access** | Type-safe PostgreSQL queries, migrations, relations, cascades, and atomic transactions. | `src/lib/prisma.ts`, `prisma/schema.prisma` |

---

## 4. Project Folder Structure

```
c:\Users\fakhf\OneDrive\Desktop\ZEN technical test\
├── .agents/                    # Antigravity native customization root
│   └── skills/                 # 6 Approved Project Skills
├── prisma/
│   ├── schema.prisma           # Relational schema (PostgreSQL)
│   ├── seed.ts                 # Realistic demo data seed script
│   └── migrations/             # Timestamped SQL migrations
├── public/                     # Static assets (favicons, logos)
├── src/
│   ├── app/                    # Next.js App Router (Pages, Layouts, Route Handlers)
│   │   ├── layout.tsx          # Root shell with navigation and toast providers
│   │   ├── page.tsx            # Root redirect (/ -> /dashboard)
│   │   ├── dashboard/          # Dashboard metrics & active pipelines view
│   │   ├── jobs/               # Job openings list & creation modal
│   │   │   ├── page.tsx
│   │   │   ├── new/page.tsx
│   │   │   └── [id]/page.tsx   # Kanban candidate pipeline board
│   │   ├── candidates/         # Candidate directory & search
│   │   │   ├── page.tsx
│   │   │   └── [id]/           # Central Evidence-First Candidate Dossier
│   │   │       ├── page.tsx
│   │   │       └── interview/  # Interview scheduling view
│   │   ├── settings/
│   │   │   └── privacy/page.tsx# GDPR compliance, data retention & audit log
│   │   └── api/                # REST API Route Handlers
│   │       ├── candidates/     # Ingestion, status, extraction, export, delete
│   │       ├── jobs/           # Job creation, criteria configuration
│   │       ├── interviews/     # Interview scheduling & cancellations
│   │       └── webhooks/       # n8n incoming webhook callbacks
│   ├── components/             # Reusable UI component library
│   │   ├── ui/                 # Atomic shadcn/ui primitives (button, badge, card, dialog)
│   │   ├── layout/             # Top navigation, sidebar, page wrappers
│   │   ├── dossier/            # Dossier-specific widgets (Summary, CriteriaTable, Questions, Notes)
│   │   ├── pipeline/           # Kanban columns and candidate cards
│   │   └── shared/             # Evidence popovers, document viewers, state alerts
│   ├── lib/                    # Shared utilities and singleton instances
│   │   ├── prisma.ts           # PrismaClient global singleton
│   │   ├── env.ts              # Zod-validated environment configuration
│   │   └── utils.ts            # ClassName merging, date formatting, text helpers
│   ├── server/                 # Server-side business logic & actions
│   │   ├── actions/            # Next.js Server Actions (CandidateActions, JobActions)
│   │   └── domain/             # Domain policies (DuplicateService, PipelineRules, SLAEngine)
│   ├── services/               # Infrastructure & External service adapters
│   │   ├── ai/                 # OpenAI client & 4 decoupled operations (AI-01 to AI-04)
│   │   ├── storage/            # S3 client, presigned URL helpers, binary deletion
│   │   ├── parsing/            # pdf-parse / text extraction handlers
│   │   └── automation/         # n8n webhook client & payload builders
│   └── types/                  # Shared TypeScript domain interfaces & Zod schemas
│       ├── candidate.ts        # Candidate, fact, and document contracts
│       ├── job.ts              # Job and criterion contracts
│       ├── ai.ts               # Structured output schemas (AI-01 through AI-04)
│       └── interview.ts        # Interview and calendar contracts
├── workflows/                  # Version-controlled n8n automation blueprints
│   └── n8n/
│       ├── w1-candidature-recue.json
│       ├── w2-entretien-planifie.json
│       └── w3-delai-depasse.json
├── .env.example                # Clean environment variable template without secrets
├── Dockerfile                  # Production multi-stage Next.js container
├── docker-compose.yml          # App + PostgreSQL + MinIO orchestration
├── package.json                # Project dependencies & scripts
├── tsconfig.json               # Strict TypeScript configuration
└── tailwind.config.ts          # Slate/Zinc B2B SaaS theme tokens
```

---

## 5. Architectural Quality Attributes

1. **Portability**: The system runs entirely inside a standard Docker Compose network (App, PostgreSQL, MinIO) without proprietary cloud lock-in.
2. **Observability**: Structured application logging captures operation names, latencies, and status codes while masking all candidate PII and CV text.
3. **Resilience**: S3 and OpenAI network failures are isolated; candidate records are safely preserved in error states (`FAILED_PARSING`, `WEBHOOK_FAILED`) rather than lost.
4. **Maintainability**: Clean dependency graph where UI depends on Domain/Services, but Domain/Services never depend on React or browser APIs.
