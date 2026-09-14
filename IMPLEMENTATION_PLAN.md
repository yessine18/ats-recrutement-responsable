# ATS de recrutement responsable — Plan d'Implémentation & Checklist d'Exécution

> **Document Status**: EXECUTABLE BLUEPRINT  
> **Source of Truth Reference**: [`PROJECT_SPEC.md`](./PROJECT_SPEC.md)  
> **Development Methodology**: Vertical-Slice Engineering  
> **Rule for AI Coding Agents**: Execute ONLY the assigned sub-task. Check off boxes progressively upon verification.

---

## 1. Development Phases Overview

The project is structured into sequential phases. No phase should begin until the verification criteria of the preceding phase are fully satisfied.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          PHASE SEQUENCING PIPELINE                          │
├─────────────────────────────────────────────────────────────────────────────┤
│ Phase 0: Specification & Governance (COMPLETED in PROJECT_SPEC.md)          │
│                                    ▼                                        │
│ Phase 1: Foundation & Project Skeleton (Next.js, Tailwind, Prisma, Storage) │
│                                    ▼                                        │
│ Phase 2: Slice 1 — Candidate Ingestion & AI Fact Extraction                │
│                                    ▼                                        │
│ Phase 3: Slice 2 — Candidate Dossier & Criteria Analysis                   │
│                                    ▼                                        │
│ Phase 4: Slice 3 — Interview Scheduling & n8n Workflows                    │
│                                    ▼                                        │
│ Phase 5: Slice 4 — Responsible AI Guardrails, Privacy & Edge Cases          │
│                                    ▼                                        │
│ Phase 6: Slice 5 — UI Polish, Dockerization & Cloud Deployment              │
│                                    ▼                                        │
│ Phase 7: Verification, Demo Asset Recording & Final Handover                │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Dependency Order & Architectural Prerequisites

```
[ Next.js + TypeScript + Tailwind Setup ]
                  │
                  ▼
[ PostgreSQL Database + Prisma Schema ]
                  │
                  ▼
[ S3-Compatible Object Storage Service (Upload/Download Presigned URLs) ]
                  │
                  ▼
[ Server-Side CV Text Extraction (pdf-parse) ]
                  │
                  ▼
[ AI-01 Structured Fact Extraction Service (OpenAI JSON Schema) ]
                  │
                  ▼
[ Candidate Ingestion UI (File Dropzone & Upload Progress) ]
                  │
                  ▼
[ Job Management & Criteria Definition UI ]
                  │
                  ▼
[ AI-02 Criteria Analysis & AI-03 Summary & AI-04 Questions ]
                  │
                  ▼
[ Central Candidate Dossier UI (Evidence Inspector) ]
                  │
                  ▼
[ Interview Scheduler & n8n Automation Workflows (W1, W2, W3) ]
                  │
                  ▼
[ Human-in-the-Loop Email Validation & Privacy Controls (GDPR) ]
                  │
                  ▼
[ Docker Packaging & Cloud Deployment ]
```

---

## 3. Granular Implementation Checklist (Vertical Slices)

### Phase 1: Foundation & Project Skeleton (COMPLETED)
- [x] Initialize Next.js 14+ project with TypeScript, ESLint, and App Router.
- [x] Configure Tailwind CSS with typography, neutral color system (slate/zinc), and CSS variables.
- [x] Configure shadcn/ui design tokens and atomic utility (`cn`).
- [x] Initialize Prisma ORM, define domain schema (`schema.prisma`), and validate schema.
- [x] Create basic application layout with persistent top navigation (Dashboard, Jobs, Candidates, Privacy Settings).
- [x] Configure environment variable validation module (`env.ts`) using Zod.
- [x] Verify local configuration, health-check route (`/api/health`), and validate clean production build.

---

### Phase 2: Slice 1 — Candidate Ingestion & AI Fact Extraction
*Goal: Recruiter uploads a PDF CV, the document is stored in S3, parsed, structured into verified facts via AI, and saved to PostgreSQL.*

- [ ] Define Prisma models: `Job`, `Candidate`, `CandidateDocument`, `CandidateFact`, `CandidateConsent`.
- [ ] Run Prisma migration: `init_candidate_ingestion_schema`.
- [ ] Implement `StorageService` for S3-compatible storage (MinIO / S3 client) with upload, signed URL generation, and deletion methods.
- [ ] Implement document text extractor utility using `pdf-parse` (and `mammoth` for DOCX) handling raw text normalization.
- [ ] Define Zod schema for `AI-01 Fact Extraction` (personal info, experiences with quotes, education, skills with evidence).
- [ ] Implement `OpenAIService.extractFactsFromCV(rawText: string)` utilizing `response_format: { type: "json_schema" }`.
- [ ] Implement duplicate detection utility comparing normalized email, phone, and full name against existing records.
- [ ] Implement API endpoint `POST /api/candidates` accepting multipart form data (`cvFile`, `jobId`).
- [ ] Implement background processing pipeline: File upload -> Text extract -> Duplicate check -> AI-01 Extraction -> Database commit.
- [ ] Build Candidate Ingestion UI modal/dropzone with drag-and-drop file upload, file validation, and real-time processing indicator.
- [ ] Test end-to-end Slice 1: Upload real CV -> Verify document in S3 -> Verify extracted facts in database table.

---

### Phase 3: Slice 2 — Candidate Dossier & Criteria Analysis
*Goal: Recruiter opens candidate dossier, sees factual summary, verified facts with CV quotes, criteria matched against job requirements with zero global scoring, and generated interview questions.*

- [ ] Define Prisma models: `JobCriterion`, `CriterionAssessment`, `Note`.
- [ ] Run Prisma migration: `init_criteria_and_assessments_schema`.
- [ ] Build Job creation and detail views (`/jobs/new`, `/jobs/[id]`) with required and preferred criteria configuration.
- [ ] Define Zod schemas for `AI-02 Criteria Analysis`, `AI-03 Factual Summary`, and `AI-04 Interview Questions`.
- [ ] Implement `OpenAIService.analyzeCriteria(candidateFacts, jobCriteria)` outputting strictly `FOUND`, `NOT_FOUND`, or `UNCLEAR` with verbatim evidence quotes.
- [ ] Implement `OpenAIService.generateFactualSummary(candidateFacts)` producing an objective 3–4 sentence career overview.
- [ ] Implement `OpenAIService.generateInterviewQuestions(assessments, jobCriteria)` formulating 4–6 targeted questions addressing missing or unclear criteria.
- [ ] Implement endpoint `GET /api/candidates/:id` delivering complete dossier payload (facts, assessments, questions, CV signed URL).
- [ ] Implement endpoint `PATCH /api/criteria-assessments/:id` allowing recruiter to manually override criteria status and add notes.
- [ ] Implement endpoint `POST /api/candidates/:id/notes` for recruiter internal observation notes.
- [ ] Build Candidate Dossier UI layout (`/candidates/[id]`):
  - [ ] Header with candidate name, current stage, and status change dropdown (`NEW`, `TO_REVIEW`, `INTERVIEW`, `DECISION`).
  - [ ] Factual executive summary card with editable text.
  - [ ] Criteria matching table displaying criteria, status tags (`FOUND`, `NOT_FOUND`, `UNCLEAR`), and verbatim evidence quotes.
  - [ ] Grounded interview questions panel with copy-to-clipboard action.
  - [ ] Collapsible CV viewer side drawer rendering the original document via presigned URL.
  - [ ] Recruiter notes log with chronological entries.
- [ ] Test end-to-end Slice 2: Open dossier -> Verify source quotes match CV -> Confirm absence of any global score -> Test manual override.

---

### Phase 4: Slice 3 — Interview Scheduling & n8n Workflows
*Goal: Recruiter schedules an interview, dispatches n8n webhook, generates calendar payload, and schedules reminders.*

- [ ] Define Prisma models: `Interview`, `InterviewParticipant`, `WorkflowEvent`.
- [ ] Run Prisma migration: `init_interview_and_workflow_schema`.
- [ ] Implement endpoint `POST /api/interviews` storing interview metadata and emitting webhook to n8n.
- [ ] Build interview scheduling modal / page (`/candidates/[id]/interview`) with date/time picker, participant email selector, and format dropdown.
- [ ] Set up local/cloud n8n instance and configure environment webhook URL in Next.js (`N8N_WEBHOOK_BASE_URL`).
- [ ] Create **n8n Workflow 1 (`W1 — Candidature reçue`)**:
  - [ ] Webhook trigger node receiving candidate ingestion event.
  - [ ] Validation node verifying S3 storage key.
  - [ ] Notification node (Slack/Email/Internal log) alerting recruiter of new submission.
  - [ ] Export workflow to `workflows/n8n/w1-candidature-recue.json`.
- [ ] Create **n8n Workflow 2 (`W2 — Entretien planifié`)**:
  - [ ] Webhook trigger node receiving interview scheduling event.
  - [ ] Calendar invite generation node (generating standard `.ics` payload or Google Calendar API event).
  - [ ] J-1 reminder delay/wait node calculating `scheduledAt - 24h`.
  - [ ] Post-interview feedback task creation node (`scheduledAt + duration + 30m`).
  - [ ] Export workflow to `workflows/n8n/w2-entretien-planifie.json`.
- [ ] Test end-to-end Slice 3: Schedule interview in UI -> Verify database entry -> Verify n8n webhook receipt -> Verify calendar output.

---

### Phase 5: Slice 4 — Responsible AI Guardrails, Privacy & Edge Cases
*Goal: Enforce ethical recruiting constraints, human-in-the-loop email validation, duplicate warning banners, and GDPR data portability/erasure.*

- [ ] Create **n8n Workflow 3 (`W3 — Délai dépassé`)**:
  - [ ] Schedule trigger (daily cron at 08:00 AM).
  - [ ] HTTP Request node querying Next.js endpoint `GET /api/candidates/overdue-sla` (candidates in `TO_REVIEW` >= 5 days).
  - [ ] Follow-up email draft synthesis node.
  - [ ] Webhook node posting drafted email back to Next.js `POST /api/communications/draft`.
  - [ ] Export workflow to `workflows/n8n/w3-delai-depasse.json`.
- [ ] Implement Human-in-the-Loop Email Validation UI:
  - [ ] Communication review drawer displaying drafted follow-up email.
  - [ ] Recruiter editable subject and body inputs.
  - [ ] Explicit "Approve & Send" button calling `POST /api/communications/:id/approve`.
  - [ ] Architectural verification: Confirm outbound emails cannot trigger without human approval.
- [ ] Implement duplicate candidate UI banner with side-by-side comparison modal (`CASE-02`).
- [ ] Implement unreadable document fallback banner and manual entry fallback (`CASE-01`).
- [ ] Implement candidate data export endpoint `GET /api/candidates/:id/export` outputting full JSON dossier (`FR-13`).
- [ ] Implement GDPR permanent candidate purge endpoint `DELETE /api/candidates/:id` with S3 binary deletion and database cascade (`FR-13`).
- [ ] Implement data retention configuration setting and Privacy Management dashboard (`/settings/privacy`) (`FR-14`).
- [ ] Define Prisma model `AuditEvent` and record non-repudiation logs for all sensitive actions (views, overrides, exports, deletions).

---

### Phase 6: Slice 5 — UI Polish, Dockerization & Cloud Deployment
*Goal: Unify UI styling, seed realistic demonstration data, package entire stack in Docker, and deploy to cloud.*

- [ ] Design polish: Ensure consistent typography, slate/zinc color palette, accessible contrast ratios, and fluid transitions.
- [ ] Implement robust loading skeletons for dossier loading, criteria evaluation, and upload states.
- [ ] Create comprehensive database seed script (`prisma/seed.ts`):
  - [ ] Realistic job: "Lead Fullstack & AI Automation Engineer" with required and preferred criteria.
  - [ ] Realistic candidate: "Alexandre Dupont" (Next.js, Python, n8n expert; missing Docker).
  - [ ] Additional candidate profiles demonstrating duplicate warning and unreadable PDF states.
- [ ] Write multi-stage production `Dockerfile` for the Next.js application.
- [ ] Write `docker-compose.yml` orchestrating Next.js app, PostgreSQL database, and MinIO storage service.
- [ ] Verify complete local containerized build: `docker compose up --build`.
- [ ] Deploy containerized application to public cloud host (e.g., Railway / Render / Fly.io).
- [ ] Configure production environment variables and verify public SSL accessibility.

---

### Phase 7: Verification, Demo Assets & Final Handover
*Goal: Execute testing matrix, record workflow and application videos, finalize documentation.*

- [ ] Execute automated unit and integration tests (see Testing Checklist).
- [ ] Record 2–3 minute n8n workflow execution demonstration video (`workflow_demo.mp4`).
- [ ] Record 3–5 minute full application walkthrough video (`app_demo.mp4`).
- [ ] Finalize production `README.md` from `README_DRAFT.md`.
- [ ] Verify clean `.env.example` with zero hardcoded secrets.
- [ ] Commit all final artifacts and tag release commit in Git repository.

---

## 4. Testing & Verification Checklist

### Functional Verification
- [ ] **CV Upload (Happy Path)**: Upload valid PDF CV -> file saved in S3 -> text extracted -> candidate appears in pipeline at `NEW`.
- [ ] **CV Upload (Unreadable PDF - CASE-01)**: Upload blank or image-only PDF -> warning displayed -> system allows manual data entry without crashing.
- [ ] **CV Upload (Oversized/Invalid File)**: Upload > 10MB file or .exe -> rejected with clear 400 validation error.
- [ ] **Duplicate Detection (CASE-02)**: Upload CV with existing email -> candidate flagged with `POSSIBLE_DUPLICATE` banner; no automatic merge/deletion.
- [ ] **AI Structured Fact Extraction**: Verify extracted experiences, education, and skills contain verbatim `sourceEvidence` matching original text.
- [ ] **Criteria Evaluation (No Global Score)**: Verify criteria statuses are strictly `FOUND`, `NOT_FOUND`, or `UNCLEAR`. Confirm candidate card has NO numeric score or percentage.
- [ ] **Criterion Missing (CASE-03)**: Verify missing criterion is marked `NOT_FOUND` without triggering candidate rejection.
- [ ] **Suggested Interview Questions**: Verify questions specifically target missing/unclear criteria and technical depth of found criteria.
- [ ] **Recruiter Criteria Override**: Recruiter changes status from `NOT_FOUND` to `FOUND` with notes -> audit log updated -> UI reflects manual override badge.
- [ ] **Interview Scheduling**: Schedule interview -> record saved -> webhook sent to n8n.
- [ ] **Candidate Declines (CASE-04)**: Set interview status to `DECLINED` -> cancel follow-up triggers -> pipeline reflects status.
- [ ] **Mandatory Human Email Validation**: Trigger W3 SLA alert -> draft appears in UI -> message cannot send until recruiter clicks "Approve".
- [ ] **GDPR Candidate Export (FR-13)**: Click "Export" -> downloads complete JSON dossier bundle.
- [ ] **GDPR Right to Erasure (CASE-05 / FR-13)**: Click "Purge Candidate" -> S3 file deleted -> DB records deleted -> anonymized audit log created.

### Security & Non-Functional Verification
- [ ] **Secrets Check**: `git grep -i "sk-"` and `git grep -i "password"` return zero matches in codebase.
- [ ] **Presigned URLs**: Verify CV file URLs expire after 15 minutes and cannot be accessed publicly without token.
- [ ] **Zod Input Validation**: Verify malformed JSON payloads to all `/api/*` endpoints return 400 Bad Request.
- [ ] **TypeScript Check**: Run `tsc --noEmit` -> zero errors.
- [ ] **Linting Check**: Run `npm run lint` -> zero warnings/errors.

---

## 5. Deployment & Release Checklist

- [ ] Docker image builds cleanly without cache errors: `docker build -t ats-recrutement .`.
- [ ] Multi-container stack boots via `docker compose up`: PostgreSQL, S3/MinIO, Next.js.
- [ ] Database migrations run automatically on container startup (`prisma migrate deploy`).
- [ ] Seed script executes successfully: `npm run db:seed`.
- [ ] Public URL is live, responsive, and secured with HTTPS.
- [ ] Cloud storage bucket permissions set to private with presigned URL access only.
- [ ] n8n webhook URLs in production environment correctly configured and tested.

---

## 6. Demo Video Checklist (3–5 Minute Script)

- [ ] **00:00 - 00:30 | Introduction**: State product vision—Responsible ATS where AI is an assistant, never a decision-maker.
- [ ] **00:30 - 01:15 | Ingestion & S3**: Upload candidate CV (Alexandre Dupont); highlight instantaneous S3 storage and deterministic extraction.
- [ ] **01:15 - 02:15 | The Dossier & Traceability**:
  - Show Factual Summary (neutral, no subjective adjectives).
  - Walk through Criteria Match: Show `FOUND` with source quotes, show `NOT_FOUND` with no negative penalty.
  - **Explicitly emphasize**: Zero global score; zero automated rejection.
- [ ] **02:15 - 03:00 | Interview Questions & Scheduling**:
  - Show suggested questions probing the missing Docker criterion.
  - Move candidate to `INTERVIEW` stage.
  - Schedule interview and trigger n8n Workflow 2.
- [ ] **03:00 - 03:45 | Automation & Human-in-the-Loop**:
  - Show n8n workflow execution (calendar invite & reminder).
  - Demonstrate Workflow 3 (Overdue SLA) and the **mandatory human approval gate** before email dispatch.
- [ ] **03:45 - 04:30 | Privacy & GDPR**:
  - Show one-click JSON dossier export.
  - Show candidate purge with S3 binary deletion.
- [ ] **04:30 - 05:00 | Wrap-up**: Summarize evaluation alignment and engineering rigor.
