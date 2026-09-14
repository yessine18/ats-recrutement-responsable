# ATS de recrutement responsable — Spécification & Blueprint Produit

> **Document Status**: SOURCE OF TRUTH  
> **Current Development Phase**: PHASE 0 — SPECIFICATION  
> **Implementation Status**: NOT IMPLEMENTED  
> **Next Phase**: ARCHITECTURE + PROJECT SKELETON  
> *Notice: The application source code should not be generated as part of Phase 0.*

---

## 1. Source of Truth

This document serves as the absolute single source of truth for the architecture, product requirements, user experience, AI governance, database modeling, and execution strategy of the **ATS de recrutement responsable**. Every subsequent engineering and development choice must strictly align with this document.

### 1.1 Taxonomy of Requirements

To prevent scope creep and maintain architectural coherence under a 3-day development timeline, this specification categorizes requirements into three distinct tiers:

1. **Explicit Assignment Requirements (`REQ-ASSIGN`)**:
   - Explicit mandates from the prompt and technical test specifications:
     - Assistant AI with human decision-makers (no automated hiring/rejection).
     - No global scoring or ranking of candidates.
     - Extraction of factual data from CVs with verifiable source evidence.
     - Identification of criteria found, not found, and unclear.
     - Proposed interview questions grounded in job criteria and candidate facts.
     - Interview scheduling with calendar invitation workflows.
     - Three specific automation workflows powered by n8n (Application Ingestion, Interview Scheduling, Overdue Recruiter Follow-up with mandatory human validation).
     - Privacy controls, data retention configuration, candidate export, and candidate deletion.
     - Docker-ready containerization and public cloud deployment readiness.

2. **Chosen Implementation Decisions (`DEC-IMPL`)**:
   - Pragmatic engineering choices made to maximize delivery speed, stability, and maintainability:
     - Unified **Next.js (App Router)** fullstack monolith instead of separate backend/frontend services.
     - **PostgreSQL** + **Prisma ORM** for strictly typed relational data access.
     - **Tailwind CSS** + **shadcn/ui** components for a high-finish, accessible, and polished B2B SaaS interface.
     - **OpenAI Structured Outputs (JSON Schema)** to enforce deterministic parsing contracts.
     - **S3-compatible Object Storage** (e.g., MinIO or AWS S3 / Cloudflare R2) via presigned URLs and private buckets for CV storage.
     - **Vertical-slice architecture** to guarantee end-to-end functionality at each phase.

3. **Optional Future Improvements (`OPT-FUTURE`)**:
   - Features recognized as valuable for enterprise production but explicitly excluded from the 3-day MVP scope:
     - Multi-tenant enterprise organization isolation and fine-grained RBAC.
     - Vector databases / embeddings for semantic search.
     - Advanced OCR platforms for low-quality scanned image PDFs.
     - Bi-directional Google Workspace / Microsoft 365 OAuth calendar synchronization.
     - Autonomous agent swarms or complex background job brokers (Redis / BullMQ).

---

## 2. Project Objective & Product Vision

### 2.1 Product Vision
The **ATS de recrutement responsable** is a modern, human-centric recruiting platform tailored for hiring teams evaluating candidates for Fullstack, AI, and Automation roles. 

In traditional recruiting systems, AI is frequently misapplied as an automated gatekeeper—filtering out non-traditional profiles through opaque scoring algorithms, hallucinated evaluations, and automated rejection emails. 

This platform completely inverts that paradigm:
> **The AI is an investigative assistant and cognitive co-pilot, NEVER a decision-maker.**

The system systematically processes candidate dossiers to eliminate administrative friction, highlight factual qualifications, map concrete evidence against job requirements, and surface what information is missing—all while preserving human agency, ethical transparency, and complete accountability.

### 2.2 Core Value Stream
The platform systematically enables a recruiter to:
1. Receive and ingest candidate applications seamlessly.
2. Securely store the original CV in private object storage.
3. Extract verified factual information from the CV using structured AI extraction.
4. Detect potential duplicate candidates to prevent fragmented pipelines.
5. Place the candidate into an intuitive, status-controlled recruitment pipeline.
6. Compare factual candidate data against explicit job criteria.
7. Provide exact textual source evidence from the CV for every match.
8. Explicitly highlight criteria that are **NOT FOUND** without presuming candidate incompetence.
9. Generate tailored, probing interview questions focused on validating missing or critical criteria.
10. Schedule interviews directly with participants and meeting details.
11. Automate calendar invites, J-1 reminders, and recruiter follow-up workflows via n8n.
12. Enforce explicit human validation on all external communications and hiring milestones.

---

## 3. Target User & Persona

### 3.1 Primary User: Recruiter / Hiring Manager
- **Profile**: Technical Recruiter, Talent Acquisition Lead, or Engineering Hiring Manager evaluating candidates for Fullstack, AI, and Automation roles.
- **Context**: Evaluates 20–50 high-complexity technical CVs per week across evolving tech stacks (Next.js, Python, LLMs, Automation engines).

### 3.2 Primary Goals
- Rapidly identify whether a candidate has demonstrable experience in required technologies without reading 4-page resumes line by line.
- Avoid bias and arbitrary automated screening that disqualifies qualified candidates.
- Prepare meaningful, deep-dive interview question guides tied to the job's actual requirements.
- Never lose track of a candidate in the pipeline or miss follow-ups.

### 3.3 Core Pain Points
- **Information Overload**: Parsing long, unformatted CVs with varying terminology.
- **Hallucinated or Flawed Automated Filters**: Commercial ATS tools rejecting good developers due to missing keyword matches.
- **Administrative Drag**: Manually drafting interview questions, checking for duplicate submissions, sending calendar invitations, and remembering 5-day feedback limits.
- **Lack of Traceability**: Traditional AI summaries that make claims without citing where in the CV the experience was mentioned.

---

## 4. Core User Journey

### 4.1 End-to-End Workflow Diagram

```
[ Recruiter ] Creates or Selects a Job Opening (FR-01)
      │
      ▼
[ Recruiter / Ingestion ] Candidate Application Received & CV Uploaded (FR-02)
      │
      ├── [ Automated ] Secure Upload to S3-compatible Object Storage (FR-03)
      ├── [ Automated ] Document Text & Structure Extracted (FR-04)
      ├── [ Automated ] AI Extracts Structured Factual Entities (FR-05)
      ├── [ Automated ] System Checks for Duplicate Candidate Matches (CASE-02 / FR-06)
      └── [ Automated ] Candidate enters Pipeline at 'NEW' status (FR-06)
            │
            ▼
[ Recruiter ] Opens Candidate Dossier (FR-07)
      │
      ├── [ System Display ] Factual Executive Summary (AI-03)
      ├── [ System Display ] Extracted Facts with CV Source Evidence Passages (FR-08)
      ├── [ System Display ] Job Criteria Comparison (FOUND / NOT_FOUND / UNCLEAR) (FR-09)
      ├── [ System Display ] Suggested Grounded Interview Questions (AI-04 / FR-10)
      └── [ Recruiter Action ] Human Review, Fact Correction, & Notes Logging (FR-07, FR-08)
            │
            ▼
[ Recruiter Decision ] Human Advances Candidate to 'INTERVIEW' or 'DECISION' (FR-06)
      │
      ▼
[ Recruiter Action ] Recruiter Schedules Interview (FR-11)
      │
      ├── [ Automated: n8n W2 ] Calendar Invitation Dispatched to Candidate & Team
      ├── [ Automated: n8n W2 ] J-1 Automated Reminder Scheduled
      └── [ Automated: n8n W2 ] Recruiter Post-Interview Feedback Task Created
            │
            ▼
[ Inactivity / Follow-up ] If 5 Days Elapse Without Recruiter Feedback:
      │
      ├── [ Automated: n8n W3 ] Overdue Alert Triggered to Recruiter
      ├── [ Automated: n8n W3 ] Follow-up Email Draft Generated
      └── [ MANDATORY HUMAN ACTION ] Recruiter Reviews, Edits, & Explicitly Sends Email (FR-12)
```

### 4.2 Separation of Responsibilities

| Workflow Stage | Automated System / AI Responsibility | Mandatory Human Recruiter Responsibility |
| :--- | :--- | :--- |
| **Ingestion** | Object storage, PDF parsing, structured fact extraction, duplicate identification, initial pipeline entry. | Verify file upload, review duplicate warnings. |
| **Screening** | Side-by-side evidence alignment, criteria status tag (FOUND/NOT_FOUND/UNCLEAR), question synthesis. | Verify evidence citations, correct misparsed facts, add qualitative notes. |
| **Pipeline Advancement** | Status transition history logging, webhook dispatch to n8n. | **Sole authority** to move candidate between pipeline stages (NEW → TO_REVIEW → INTERVIEW → DECISION). |
| **Interview Scheduling** | Calendar payload formatting, webhook triggering, reminder timing, feedback task generation. | Select time slot, specify participants, choose interview modality. |
| **Communication** | Generate template drafts, queue notifications. | **Must preview, edit, and click 'Send'** on all candidate-facing messages. Direct AI email dispatch is strictly blocked. |
| **Hiring Decision** | Provide structured decision memo template and interview question recaps. | **Sole authority** to accept or decline the candidate. Zero automated rejections. |

---

## 5. Functional Requirements

### Job Management
- **FR-01**: Recruiter can create, view, update, and close job openings.
  - Required fields: Title, Department, Location/Remote status, Full Description.
  - Required criteria list: Mandatory skills/competencies with importance tag (`REQUIRED`).
  - Optional criteria list: Desired skills/competencies with importance tag (`PREFERRED`).
  - Simple, responsive management UI designed for rapid configuration during demonstrations.

### Candidate Ingestion & Storage
- **FR-02**: Recruiter can upload a candidate CV (PDF, DOCX formats, max 10MB).
- **FR-03**: The system stores the raw CV securely in private, S3-compatible object storage using non-guessable object keys (UUID-based). Files are never publicly exposed; access is governed via short-lived signed URLs.
- **FR-04**: The system extracts raw text and structural content from the uploaded CV using deterministic server-side document parsers (`pdf-parse` / `mammoth`).
- **FR-05**: The AI extracts verified factual candidate information into a strictly typed structured format.
  - Structured entities: Full Name, Email, Phone, Location, Work Experience (Role, Company, Start/End Dates, Stated Responsibilities/Projects), Education (Degree, Institution, Year), Technical Skills/Stack, Certifications, Languages, Links (GitHub, LinkedIn, Portfolio).
  - **Hard Constraint**: The AI must extract only facts explicitly stated in the document. Inferring or extrapolating unstated attributes is strictly prohibited.

### Candidate Pipeline
- **FR-06**: Each candidate belongs to a recruitment pipeline associated with a specific job opening.
  - Supported stages: `NEW`, `TO_REVIEW`, `INTERVIEW`, `DECISION`.
  - Recruiter manually controls all status changes via UI controls or Kanban-style interactions.
  - The system records audit timestamps and author ID for every status transition.
  - **No automated transition engine**: No AI output or webhook event can automatically alter candidate status without human confirmation.

### Candidate Dossier
- **FR-07**: Recruiter can open a comprehensive, single-page Candidate Dossier featuring:
  - Original CV viewer / download action via secure signed URL.
  - Executive factual summary synthesized by AI.
  - Tabulated structured facts (experience timeline, technologies, education).
  - Job criteria matching table with source quotes and statuses (`FOUND`, `NOT_FOUND`, `UNCLEAR`).
  - Suggested context-aware interview questions.
  - Recruiter notes log (private internal observations).
  - Interview scheduling widget and status history log.

### Traceability & Human Correction
- **FR-08**: Every AI-extracted fact and criteria assessment must maintain clear provenance.
  - For each extracted fact, store the exact source passage from the CV.
  - The UI must render side-by-side or popover inspection showing the verbatim citation supporting each claim.
  - Recruiter can manually edit, override, or delete any extracted fact or criteria assessment directly in the dossier.

### Criteria Analysis & Ethical Assessment
- **FR-09**: The system compares candidate facts against job criteria deterministically without computing global candidate scores.
  - Each job criterion is evaluated into exactly one of three states:
    - `FOUND`: CV contains explicit, unambiguous evidence of the skill or experience. Includes verbatim citation.
    - `NOT_FOUND`: CV contains no explicit statement regarding this criterion.
    - `UNCLEAR`: CV mentions adjacent or ambiguous experience without sufficient detail to confirm mastery.
  - **Critical Rule**: `NOT_FOUND` means "not mentioned in the submitted text." It must never be labeled or interpreted as candidate disqualification or absence of skill.
  - **Prohibition**: No global percentages, numerical ratings, or candidate rank orders may be calculated or displayed.

### AI Assistant Operations
- **FR-10**: The AI assistant provides targeted cognitive support:
  - Factual Summary: A concise, neutral paragraph summarizing verified career history and technical tools.
  - Criteria Assessment: Objective mapping of job requirements to textual evidence.
  - Missing Information Checklist: Highlighted list of criteria requiring follow-up during interviews.
  - Targeted Interview Questions: 4–6 probing questions specifically designed to investigate `UNCLEAR` or `NOT_FOUND` criteria and validate deep technical implementations described in `FOUND` items.
  - **Prohibition**: The AI prompt and schema strictly disallow generation of recommendations such as "Accept", "Reject", "Strong Hire", or "Poor Fit".

### Interview Planning & Calendar Integration
- **FR-11**: Recruiter can plan and schedule an interview within the platform.
  - Input parameters: Candidate ID, Interview Date, Start/End Time, Interview Format (Technical Screen, System Design, Cultural Fit), Participant Emails, Meeting Link/Location.
  - Generates calendar invitation payload and emits webhook to the automation engine (n8n).

### Human-in-the-Loop Email Validation
- **FR-12**: All candidate communications require mandatory human validation.
  - Any automated workflow that prepares an email (e.g., follow-up reminder, scheduling confirmation) must place a draft into the candidate's communication queue.
  - The recruiter must preview, edit if desired, and click an explicit "Approve & Send" action before any outbound message is transmitted.
  - Direct autonomous email dispatch by background workers or AI agents is architecturally blocked.

### Candidate Data Export & Erasure (GDPR / Privacy Compliance)
- **FR-13**: The platform provides instant candidate data export and deletion capabilities:
  - Export: Recruiter can download a complete machine-readable JSON bundle containing all stored candidate data, documents, parsed facts, notes, and activity history.
  - Deletion: Recruiter can trigger a permanent cascade deletion removing candidate records, assessments, notes, and physical files from S3-compatible storage. Action requires dual-step confirmation modal.

### Configurable Data Retention
- **FR-14**: Data retention duration is managed via an environment/database configuration setting (default: 730 days / 24 months in compliance with CNIL/European recruiting guidelines).
  - The system identifies candidate files exceeding the retention threshold and flags them on the privacy dashboard for automated archival or recruiter-approved purge.

---

## 6. Required Edge Cases

### CASE-01: CV Contains No Extractable Text
- **Context**: Candidate uploads a scanned image PDF, password-protected file, corrupted binary, or blank document.
- **Handling**:
  - The document extraction layer detects empty string output or parsing error.
  - Ingestion state transitions to `FAILED_PARSING`.
  - Recruiter UI displays a clear, non-blocking warning banner: *"Document unreadable: The uploaded CV contains no extractable text (scanned image or protected format). Please upload an accessible PDF/DOCX or enter candidate facts manually."*
  - The system halts downstream AI processing to avoid consuming tokens on blank inputs or creating hallucinated profiles.

### CASE-02: Candidate Appears to Already Exist (Duplicate Detection)
- **Context**: A candidate submits an application whose email, phone number, or exact Full Name + LinkedIn URL matches an existing candidate in the database.
- **Handling**:
  - During ingestion, the system executes an exact match check on normalized email and phone, and a fuzzy match check on full name.
  - If a match is detected, the candidate profile is marked with a `POSSIBLE_DUPLICATE` flag linked to the prior candidate ID.
  - The system **never** automatically merges, replaces, or discards candidate dossiers.
  - The recruiter dossier prominently displays a "Duplicate Detected" banner with a direct side-by-side comparison link, giving the human recruiter the choice to merge records or proceed as a distinct application.

### CASE-03: A Job Criterion is Not Present in the CV
- **Context**: Job opening mandates "Experience with Kubernetes", but the candidate CV makes zero mention of container orchestration.
- **Handling**:
  - The AI evaluator marks the criterion status as `NOT_FOUND`.
  - The UI presents the status in a neutral slate/gray tag (not red/error color) labeled: *"Not mentioned in submitted CV"*.
  - The system automatically adds this criterion to the "Suggested Interview Probing Areas" list.
  - The system prevents any negative inference or penalty calculation.

### CASE-04: Candidate Refuses or Cancels an Interview Invitation
- **Context**: Candidate replies declining an invitation or cancels via scheduling link.
- **Handling**:
  - Webhook or recruiter update flags the interview status as `DECLINED` / `CANCELLED`.
  - The system logs the event in the candidate timeline and dispatches an event cancellation notification to recruiter calendar.
  - Subsequent n8n workflow steps (e.g., J-1 reminder) are immediately cancelled.
  - Candidate pipeline status remains unchanged until the recruiter explicitly logs a new action.

### CASE-05: Candidate Requests Data Erasure During Active Recruitment
- **Context**: Candidate exercises their GDPR Right to Erasure ("Droit à l'oubli") mid-process.
- **Handling**:
  - Recruiter navigates to Candidate Dossier or Privacy Management screen and initiates "Purge Candidate".
  - System cancels any pending n8n workflows and scheduled interviews.
  - S3 file deletion is executed synchronously for all associated documents.
  - Cascade database deletion purges all personal records, leaving only an anonymized audit event entry (`Candidate ID [hash] purged on [timestamp] by [Recruiter ID]`).

---

## 7. Responsible AI Architecture & Ethical Constraints

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       RESPONSIBLE AI BOUNDARY MATRIX                        │
├─────────────────────────────────────────┬───────────────────────────────────┤
│         STRICTLY PROHIBITED (NEVER)     │       MANDATED CAPABILITIES       │
├─────────────────────────────────────────┼───────────────────────────────────┤
│ ❌ Automated accept/reject decisions    │ ✅ Extract verbatim factual items │
│ ❌ Global candidate scoring / % fit     │ ✅ Map facts to source citations  │
│ ❌ Ranking candidates algorithmically   │ ✅ Explicit FOUND/NOT_FOUND states│
│ ❌ Inferring demographic/personal traits│ ✅ Formulate probing questions    │
│ ❌ Extrapolating unmentioned skills     │ ✅ Highlight ambiguous claims     │
│ ❌ Autonomous candidate email dispatch  │ ✅ Require human approval gates   │
└─────────────────────────────────────────┴───────────────────────────────────┘
```

### 7.1 Hard Prohibitions
1. **No Autonomous Decision-Making**: The AI engine possesses zero programmatic hooks to alter candidate pipeline statuses or dispatch rejection/offer letters.
2. **No Global Scoring**: The system will not calculate a match percentage, suitability index, or numeric score (e.g., "87% fit"). Aggregated scoring obscures nuanced technical capability and introduces uncalibrated algorithmic bias.
3. **No Inference of Sensitive Personal Attributes**: The AI is instructed via system prompts and JSON schemas to ignore and discard references to age, gender, race, nationality, religion, disability, marital status, or political affiliation.
4. **No Penalization for Negative Absence**: Missing information in a CV is never equated to a lack of competence. It is classified strictly as missing documentary evidence.
5. **No Hallucinated Experience**: If a CV lists "React", the model is forbidden from extrapolating "Next.js" or "Node.js" unless those specific terms appear in the text.

### 7.2 Clear UI Distinction: Fact vs. Synthesis
To prevent cognitive over-reliance on AI summaries, the user interface enforces a clear visual hierarchy:
- **Verified Extracted Facts**: Rendered with solid borders, direct quotation marks, and a clickable badge linking directly to the CV source text.
- **AI-Generated Synthesis / Questions**: Rendered in distinct styled co-pilot cards with an "AI Assistant Draft" indicator, clear explanatory disclaimers, and interactive edit controls allowing recruiters to alter or discard the generated questions.

---

## 8. Bias Mitigation & Privacy Framework

### 8.1 MVP Bias Mitigation Controls
- **Optional Blind Screening Mode (Toggle)**: The recruiter can enable "Anonymized Review" on the candidate pipeline. In this mode, candidate names, photos, physical addresses, and graduation years are masked with neutral placeholders (e.g., "Candidate #1042") during initial fact and criteria review, focusing recruiter attention purely on verifiable technical criteria.
- **Explainable Criteria Indicators**: When criteria are marked `FOUND`, the UI displays the exact text segment that matched, allowing recruiters to verify the assistant's factual basis in under 5 seconds.
- **AI Limitations Notice**: A persistent, subtle footer on all AI panels informs the recruiter: *"AI suggestions are generated as an administrative aid. Evaluations must be verified against original documents by human recruiters."*

### 8.2 Privacy & Data Governance (GDPR / CNIL Ready)
- **Candidate Consent Tracking**: Each candidate profile stores consent metadata (Source, Consent Timestamp, Processing Purpose).
- **Recruiter Audit Logging**: High-impact actions (CV view, fact edit, interview schedule, candidate export, deletion) are logged to an immutable `AuditEvent` table.
- **Data Portability**: Complete candidate profile export generated in compliant JSON format with one click.
- **Configurable Retention Rule**: Default 24-month retention window with automatic dashboard surfacing of expiring candidate profiles.

---

## 9. Non-Functional Requirements (NFR)

### Security
- **NFR-01**: Zero secrets in frontend code or public repositories. All API keys, database credentials, and storage secrets must be loaded exclusively via server-side environment variables (`process.env`).
- **NFR-02**: CV binary documents must never reside in public buckets or be served through open HTTP endpoints. Files are stored privately in S3-compatible storage and accessed exclusively via short-lived presigned URLs (valid for 15 minutes max).
- **NFR-03**: Strict input sanitization and payload validation using `Zod` schemas on all API endpoints and server actions.
- **NFR-04**: File upload validation: Enforce MIME-type verification (application/pdf, application/vnd.openxmlformats-officedocument.wordprocessingml.document) and hard file size limit of 10MB.

### Reliability & Resilience
- **NFR-05**: AI service resilience: OpenAI API calls must include timeout handling (max 25s), exponential backoff retries (up to 2 retries), and graceful error fallbacks.
- **NFR-06**: Fault isolation: If an AI extraction or n8n webhook call fails, the candidate record must still be created with a `PARSING_ERROR` or `WEBHOOK_FAILED` status. The recruiter must never lose candidate records due to third-party outages.
- **NFR-07**: Transactional integrity: File storage uploads and database insertions must be coordinated so that orphaned files or dangling database records are cleaned up upon catastrophic failures.

### Performance & Responsiveness
- **NFR-08**: Non-blocking asynchronous processing: CV text extraction and AI parsing operations must not lock the HTTP client. The UI must display responsive skeleton loaders, progress steppers, or optimistic updates.
- **NFR-09**: Page load latency: Dossier views with parsed data must render within < 800ms on standard broadband.
- **NFR-10**: Token optimization: Prompts must inject only extracted CV text and relevant job criteria, utilizing structured JSON formatting to minimize token consumption and reduce latency.

### Maintainability & Code Quality
- **NFR-11**: Strict TypeScript configuration (`strict: true`) across the entire repository with zero permitted `any` types in production paths.
- **NFR-12**: Clear architectural layering: Strict separation between Presentation (UI/React Components), Application/Action Layer, Domain Business Logic, AI Services, and Data Access (Prisma).
- **NFR-13**: Self-documenting code with comprehensive domain typing and standard Git commit conventions (`feat:`, `fix:`, `chore:`, `docs:`).

### Deployment & Containerization
- **NFR-14**: Full containerization via a multi-stage `Dockerfile` and `docker-compose.yml` defining the Next.js application, PostgreSQL instance, MinIO/Local S3, and n8n service.
- **NFR-15**: Clear configuration contract defined in `.env.example` documenting every required variable with explanatory notes.

### Observability & Privacy-Preserving Logging
- **NFR-16**: Structured application logging (timestamp, level, context, operation, duration) for all AI interactions, file storage operations, and automation webhooks.
- **NFR-17**: Log sanitization: Personally identifiable information (candidate names, emails, phone numbers, raw CV texts) and authorization headers must be masked in server logs.

---

## 10. Technical Stack & Architectural Decisions

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           CORE TECHNOLOGY STACK                             │
├──────────────────────┬──────────────────────────────────────────────────────┤
│ Layer                │ Technology Selection                                 │
├──────────────────────┼──────────────────────────────────────────────────────┤
│ Fullstack Framework  │ Next.js 14+ (App Router, Server Actions, API Routes) │
│ Language             │ TypeScript 5.x (Strict mode)                         │
│ UI & Styling         │ Tailwind CSS + shadcn/ui (Radix UI primitives)       │
│ Database             │ PostgreSQL 15+                                       │
│ ORM                  │ Prisma ORM                                           │
│ AI Engine            │ OpenAI API (gpt-4o-mini / gpt-4o) with JSON Schema   │
│ Document Parsing     │ pdf-parse + mammoth                                  │
│ Object Storage       │ S3-Compatible Storage (AWS S3, MinIO, or R2)         │
│ Automation Workflows │ n8n (Self-hosted or Cloud via webhooks)              │
│ Validation           │ Zod                                                  │
│ Containerization     │ Docker & Docker Compose                              │
└──────────────────────┴──────────────────────────────────────────────────────┘
```

### Stack Justification & Deliberate Exclusions
- **Why Next.js Monolith?** Eliminates redundant network boundaries, CORS friction, and multiple deployment pipelines. Server Actions and Route Handlers provide clean, type-safe API capabilities.
- **Why PostgreSQL + Prisma?** Recruitment pipelines are intrinsically relational (Jobs → Criteria → Candidates → Assessments → Interviews). Prisma delivers end-to-end type safety from schema to UI.
- **Why n8n for Workflows?** Visual, resilient automation engine ideal for webhooks, cron-based delays (J-1 reminders, 5-day SLA alerts), and multi-step messaging workflows without writing custom state machines.
- **Explicit Exclusions**:
  - *No microservices*: Adds operational complexity with zero benefit for a 3-day MVP.
  - *No Redis / Celery / BullMQ*: Avoids extra stateful infrastructure; asynchronous UI states and webhooks provide sufficient decoupling.
  - *No Vector DB / RAG*: Unnecessary complexity; a candidate's CV easily fits within modern LLM context windows (128k tokens) for complete, zero-loss deterministic parsing.
  - *No Autonomous AI Agents*: Autonomous multi-step loops introduce unpredictability and violate the core ethical requirement of deterministic human control.

---

## 11. System Architecture

```
                          ┌─────────────────────────────────────┐
                          │         Web Browser (Client)        │
                          │   Next.js UI (React / Tailwind)     │
                          └──────────────────┬──────────────────┘
                                             │ HTTP / Server Actions
                                             ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│                             NEXT.JS APPLICATION LAYER                            │
│                                                                                  │
│   ┌───────────────────────────┐                 ┌────────────────────────────┐   │
│   │   UI / Presentation       │                 │   API & Server Actions     │   │
│   │   - Dashboard & Pipeline  │                 │   - /api/candidates        │   │
│   │   - Candidate Dossier     │                 │   - /api/jobs              │   │
│   │   - Interview Scheduler   │                 │   - /api/interviews        │   │
│   └─────────────┬─────────────┘                 └──────────────┬─────────────┘   │
│                 │                                              │                 │
│                 ▼                                              ▼                 │
│   ┌──────────────────────────────────────────────────────────────────────────┐   │
│   │                           DOMAIN BUSINESS LOGIC                          │   │
│   │   - Ingestion Pipeline Controller     - Criteria Evaluation Engine       │   │
│   │   - Duplicate Detection Service       - Interview Scheduling Manager     │   │
│   │   - Privacy & Deletion Manager        - Human Validation Email Gate      │   │
│   └───────┬───────────────────────────┬───────────────────────────────┬──────┘   │
│           │                           │                               │          │
│           ▼                           ▼                               ▼          │
│   ┌───────────────┐           ┌───────────────┐               ┌──────────────┐   │
│   │ Storage Svc   │           │ AI Service    │               │ Webhook Svc  │   │
│   │ (S3 Client)   │           │ (OpenAI SDK)  │               │ (n8n Client) │   │
│   └───────┬───────┘           └───────┬───────┘               └──────┬───────┘   │
│           │                           │                              │           │
│           ▼                           ▼                              ▼           │
│   ┌──────────────────────────────────────────────────────────────────────────┐   │
│   │                     DATA ACCESS LAYER (Prisma Client)                    │   │
│   └───────────────────────────────────┬──────────────────────────────────────┘   │
└───────────────────────────────────────┼──────────────────────────────────────────┘
                                        │
           ┌────────────────────────────┼────────────────────────────┐
           │                            │                            │
           ▼                            ▼                            ▼
┌──────────────────────┐     ┌──────────────────────┐     ┌──────────────────────┐
│  PostgreSQL Database │     │ S3-Compatible Bucket │     │     n8n Workflow     │
│  - Relational Schema │     │ - Private Storage    │     │  Automation Engine   │
│  - Audit Logs        │     │ - Original CV Files  │     │  - W1 Ingestion Flow │
│  - Criteria & Facts  │     │ - Presigned Access   │     │  - W2 Interview Flow │
│                      │     │                      │     │  - W3 SLA Alert Flow │
└──────────────────────┘     └──────────────────────┘     └──────────┬───────────┘
                                                                     │
                                                                     ▼
                                                          ┌──────────────────────┐
                                                          │ External Services    │
                                                          │ - Calendar API / ICS │
                                                          │ - SMTP Email Relay   │
                                                          └──────────────────────┘
```

### Component Responsibilities
1. **Next.js Presentation & Action Layer**: Renders UI components, serves server actions, handles client validation, and mediates user interactions.
2. **Domain Business Logic**: Orchestrates business rules—duplicate checks, status transitions, ethical scoring constraints, and privacy cascades.
3. **AI Service (`OpenAIService`)**: Encapsulates prompt construction, token management, schema enforcement, and structured JSON deserialization.
4. **Storage Service (`StorageService`)**: Manages secure file uploads, MIME-type validation, and presigned read URL generation.
5. **Webhook Dispatcher (`AutomationService`)**: Emits standardized JSON payloads to n8n webhook triggers and verifies webhook responses.
6. **Data Access Layer (`PrismaService`)**: Enforces type-safe schema constraints, transactions, and relational queries against PostgreSQL.

---

## 12. Conceptual Database Domain Model

```
 ┌──────────────┐         1..* ┌──────────────┐
 │     User     ├─────────────►│     Job      │
 │  (Recruiter) │              │              │
 └──────┬───────┘              └──────┬───────┘
        │                             │
        │ 1                           │ 1
        │                             │
        ▼ 0..*                        ▼ 0..*
 ┌──────────────┐              ┌──────────────┐
 │     Note     │              │ JobCriterion │
 └──────────────┘              └──────┬───────┘
                                      │
                                      │ 1
                                      ▼ 0..*
 ┌──────────────┐ 1          * ┌──────────────┐
 │  Candidate   ├─────────────►│  Criterion   │
 │              │              │  Assessment  │
 └──────┬───────┘              └──────────────┘
        │
        ├── 1..* ┌─────────────────────┐
        ├───────►│  CandidateDocument  │
        │        └─────────────────────┘
        ├── 0..* ┌─────────────────────┐
        ├───────►│    CandidateFact    │
        │        └─────────────────────┘
        ├── 0..* ┌─────────────────────┐
        ├───────►│      Interview      │
        │        └──────────┬──────────┘
        │                   │ 1..*
        │                   ▼
        │        ┌─────────────────────┐
        │        │InterviewParticipant │
        │        └─────────────────────┘
        ├── 0..* ┌─────────────────────┐
        ├───────►│    WorkflowEvent    │
        │        └─────────────────────┘
        ├── 1    ┌─────────────────────┐
        ├───────►│  CandidateConsent   │
        │        └─────────────────────┘
        └── 0..* ┌─────────────────────┐
                 │     AuditEvent      │
                 └─────────────────────┘
```

### Entity Specifications

#### 1. `User` (Recruiter / Hiring Manager)
- **Purpose**: Represents internal hiring team members who operate the platform.
- **Key Fields**: `id` (UUID), `email` (String, Unique), `name` (String), `role` (Enum: `RECRUITER`, `HIRING_MANAGER`, `ADMIN`), `createdAt`, `updatedAt`.
- **Relationships**: Creates Jobs, Authors Notes, Conducts Interviews, Initiates Audit Events.

#### 2. `Job`
- **Purpose**: Defines an open technical position against which candidates are evaluated.
- **Key Fields**: `id` (UUID), `title` (String), `department` (String), `location` (String), `description` (Text), `status` (Enum: `DRAFT`, `OPEN`, `CLOSED`), `createdAt`, `updatedAt`, `creatorId` (FK -> User).
- **Relationships**: Has many `JobCriterion` items, Has many `Candidate` submissions.

#### 3. `JobCriterion`
- **Purpose**: Specific technical competency, framework experience, or requirement for a job.
- **Key Fields**: `id` (UUID), `jobId` (FK -> Job), `title` (String, e.g., "FastAPI backend services"), `category` (Enum: `TECHNICAL_SKILL`, `ARCHITECTURE`, `AUTOMATION`, `EXPERIENCE`, `LANGUAGE`), `importance` (Enum: `REQUIRED`, `PREFERRED`), `createdAt`.
- **Relationships**: Belongs to `Job`, Has many `CriterionAssessment` records.

#### 4. `Candidate`
- **Purpose**: Core entity representing a job applicant.
- **Key Fields**: `id` (UUID), `jobId` (FK -> Job), `fullName` (String), `email` (String), `phone` (String, Nullable), `location` (String, Nullable), `pipelineStatus` (Enum: `NEW`, `TO_REVIEW`, `INTERVIEW`, `DECISION`), `hiringDecision` (Enum: `PENDING`, `OFFER_EXTENDED`, `HIRED`, `REJECTED`, `WITHDRAWN` - *Manually set only*), `isDuplicate` (Boolean), `duplicateOfCandidateId` (UUID, Nullable), `factualSummary` (Text, Nullable), `retentionExpiresAt` (DateTime), `createdAt`, `updatedAt`.
- **Relationships**: Belongs to `Job`, Has many `CandidateDocument`, `CandidateFact`, `CriterionAssessment`, `Interview`, `Note`, `WorkflowEvent`, Has one `CandidateConsent`.

#### 5. `CandidateDocument`
- **Purpose**: Tracks binary CV files uploaded to S3-compatible storage.
- **Key Fields**: `id` (UUID), `candidateId` (FK -> Candidate), `fileKey` (String, S3 storage path), `fileName` (String), `mimeType` (String), `fileSize` (Int), `rawText` (Text, extracted content), `parsingStatus` (Enum: `PENDING`, `SUCCESS`, `FAILED_EMPTY`, `FAILED_CORRUPT`), `createdAt`.
- **Relationships**: Belongs to `Candidate`.

#### 6. `CandidateFact`
- **Purpose**: Discrete, verified factual item extracted from the CV by AI.
- **Key Fields**: `id` (UUID), `candidateId` (FK -> Candidate), `factType` (Enum: `EXPERIENCE`, `EDUCATION`, `SKILL`, `PROJECT`, `CERTIFICATION`, `LANGUAGE`), `title` (String), `organization` (String, Nullable), `startDate` (String, Nullable), `endDate` (String, Nullable), `description` (Text, Nullable), `sourceEvidence` (Text, verbatim snippet from CV), `isVerifiedByHuman` (Boolean), `createdAt`.
- **Relationships**: Belongs to `Candidate`.

#### 7. `CriterionAssessment`
- **Purpose**: Mapping of a specific job criterion to a candidate's verified evidence.
- **Key Fields**: `id` (UUID), `candidateId` (FK -> Candidate), `criterionId` (FK -> JobCriterion), `status` (Enum: `FOUND`, `NOT_FOUND`, `UNCLEAR`), `evidenceQuote` (Text, verbatim CV passage if found), `reasoning` (Text, objective explanation of mapping), `isHumanOverridden` (Boolean), `humanOverrideNotes` (Text, Nullable), `createdAt`, `updatedAt`.
- **Relationships**: Belongs to `Candidate`, Belongs to `JobCriterion`.

#### 8. `Interview`
- **Purpose**: Scheduled interview meeting details.
- **Key Fields**: `id` (UUID), `candidateId` (FK -> Candidate), `recruiterId` (FK -> User), `title` (String), `scheduledAt` (DateTime), `durationMinutes` (Int), `format` (Enum: `SCREENING`, `TECHNICAL`, `FINAL`), `meetingUrl` (String, Nullable), `status` (Enum: `SCHEDULED`, `COMPLETED`, `CANCELLED`, `DECLINED`), `createdAt`, `updatedAt`.
- **Relationships**: Belongs to `Candidate`, Conducted by `User`, Has many `InterviewParticipant`.

#### 9. `InterviewParticipant`
- **Purpose**: Attendees included on the interview invitation.
- **Key Fields**: `id` (UUID), `interviewId` (FK -> Interview), `name` (String), `email` (String), `role` (Enum: `INTERVIEWER`, `CANDIDATE`, `ORGANIZER`).
- **Relationships**: Belongs to `Interview`.

#### 10. `Note`
- **Purpose**: Private recruiter observations and evaluation comments.
- **Key Fields**: `id` (UUID), `candidateId` (FK -> Candidate), `authorId` (FK -> User), `content` (Text), `createdAt`, `updatedAt`.
- **Relationships**: Belongs to `Candidate`, Authored by `User`.

#### 11. `WorkflowEvent`
- **Purpose**: Operational trace of external automation actions (n8n executions, drafts, reminders).
- **Key Fields**: `id` (UUID), `candidateId` (FK -> Candidate), `workflowType` (Enum: `APPLICATION_INGESTION`, `INTERVIEW_SCHEDULED`, `SLA_REMINDER`), `triggerSource` (String), `status` (Enum: `PENDING_HUMAN_APPROVAL`, `DISPATCHED`, `COMPLETED`, `FAILED`), `payload` (JSON), `createdAt`.
- **Relationships**: Belongs to `Candidate`.

#### 12. `CandidateConsent`
- **Purpose**: GDPR legal processing record.
- **Key Fields**: `id` (UUID), `candidateId` (FK -> Candidate, Unique), `hasConsented` (Boolean), `consentSource` (String, e.g., "Direct Upload", "Application Form"), `consentedAt` (DateTime).
- **Relationships**: Belongs to `Candidate`.

#### 13. `AuditEvent`
- **Purpose**: Non-repudiation audit trail of critical human and system mutations.
- **Key Fields**: `id` (UUID), `actorId` (UUID, Nullable if system), `actorEmail` (String), `action` (String, e.g., `VIEW_CV`, `OVERRIDE_CRITERIA`, `SCHEDULE_INTERVIEW`, `EXPORT_DATA`, `PURGE_CANDIDATE`), `targetEntity` (String), `targetId` (UUID), `metadata` (JSON), `timestamp` (DateTime).

---

## 13. API & Backend Contract

The Next.js application exposes focused API Route Handlers (`/api/*`) and Server Actions. All endpoints enforce strict payload validation via Zod schemas and return structured JSON responses.

### 13.1 Job Management Endpoints

#### `POST /api/jobs`
- **Purpose**: Create a new job opening with associated required and preferred criteria.
- **Input**:
  ```json
  {
    "title": "Lead Fullstack & AI Automation Engineer",
    "department": "Engineering",
    "location": "Paris, France (Hybrid)",
    "description": "We are seeking a senior engineer to drive automation and fullstack development...",
    "criteria": [
      { "title": "3+ years Next.js / TypeScript", "category": "TECHNICAL_SKILL", "importance": "REQUIRED" },
      { "title": "Experience orchestrating n8n workflows", "category": "AUTOMATION", "importance": "REQUIRED" },
      { "title": "OpenAI API integration with Structured Outputs", "category": "TECHNICAL_SKILL", "importance": "PREFERRED" }
    ]
  }
  ```
- **Output**: `201 Created` with full `Job` object including populated `criteria`.
- **Validation**: Title length >= 3 chars, criteria array length >= 1.
- **Errors**: `400 Bad Request` (Zod validation failure), `401 Unauthorized`.

#### `GET /api/jobs`
- **Purpose**: Retrieve list of all jobs with candidate counts per pipeline stage.
- **Output**: `200 OK` `[ { "id": "...", "title": "...", "status": "OPEN", "candidateCounts": { "NEW": 4, "TO_REVIEW": 2, "INTERVIEW": 1, "DECISION": 0 } } ]`.

#### `GET /api/jobs/:id`
- **Purpose**: Fetch detailed job record with associated criteria and candidates.
- **Errors**: `404 Not Found`.

---

### 13.2 Candidate Ingestion & Extraction Endpoints

#### `POST /api/candidates`
- **Purpose**: Create a candidate record and trigger document parsing & fact extraction.
- **Input**: `multipart/form-data` containing:
  - `jobId`: UUID
  - `cvFile`: File (PDF or DOCX, max 10MB)
  - `manualFullName`: String (Optional fallback)
  - `manualEmail`: String (Optional fallback)
- **Output**: `201 Created` with initialized candidate record, upload status, and duplicate flag.
- **Process**:
  1. Validate file format and size.
  2. Upload binary to S3 storage bucket.
  3. Extract raw text with `pdf-parse`.
  4. Perform duplicate detection against normalized email/name.
  5. Asynchronously trigger AI Fact Extraction (`AI-01`) and Criteria Analysis (`AI-02`).
  6. Dispatch webhook to n8n Workflow 1 (`W1 — Candidature reçue`).
- **Errors**: `400 Bad Request` (Invalid file type/size), `422 Unprocessable Entity` (Empty/unreadable CV text).

#### `GET /api/candidates`
- **Purpose**: List candidates with filtering by `jobId` and `pipelineStatus`.
- **Output**: `200 OK` array of candidate summary cards.

#### `GET /api/candidates/:id`
- **Purpose**: Retrieve comprehensive Candidate Dossier payload (facts, criteria assessments, notes, interviews, documents, and signed S3 CV URL).
- **Errors**: `404 Not Found`.

#### `POST /api/candidates/:id/extract`
- **Purpose**: Manually re-run or re-trigger AI fact extraction from existing stored document.
- **Output**: `200 OK` with updated `CandidateFact` list.

#### `POST /api/candidates/:id/analyze`
- **Purpose**: Re-evaluate candidate facts against current job criteria.
- **Output**: `200 OK` with updated `CriterionAssessment` records.

#### `PATCH /api/candidates/:id/status`
- **Purpose**: Update candidate recruitment pipeline status (Human action only).
- **Input**: `{ "status": "INTERVIEW" }`.
- **Output**: `200 OK` with updated candidate and logged `AuditEvent`.
- **Validation**: Enforce valid enum (`NEW`, `TO_REVIEW`, `INTERVIEW`, `DECISION`).

---

### 13.3 Criteria & Human Oversight Endpoints

#### `PATCH /api/criteria-assessments/:id`
- **Purpose**: Recruiter manual override of an AI criterion assessment.
- **Input**:
  ```json
  {
    "status": "FOUND",
    "humanOverrideNotes": "Candidate clarified during phone screen that their project 'Orchestrator' utilized n8n."
  }
  ```
- **Output**: `200 OK` with updated record and `isHumanOverridden: true`.

---

### 13.4 Interview Management Endpoints

#### `POST /api/interviews`
- **Purpose**: Schedule an interview, store record, and trigger n8n Workflow 2.
- **Input**:
  ```json
  {
    "candidateId": "uuid",
    "scheduledAt": "2026-09-20T14:00:00Z",
    "durationMinutes": 45,
    "format": "TECHNICAL",
    "meetingUrl": "https://meet.google.com/xyz-abcd-efg",
    "participantEmails": ["recruiter@zen.com", "tech-lead@zen.com", "candidate@email.com"]
  }
  ```
- **Output**: `201 Created` with `Interview` object and confirmation of n8n webhook dispatch.
- **Errors**: `400 Bad Request` (Invalid date in past, missing participants).

#### `PATCH /api/interviews/:id`
- **Purpose**: Update interview status (e.g., `COMPLETED`, `CANCELLED`, `DECLINED`).

---

### 13.5 Communication & Human Validation Endpoints

#### `POST /api/communications/:workflowEventId/approve`
- **Purpose**: Explicit human recruiter authorization to dispatch a drafted communication.
- **Input**:
  ```json
  {
    "recipientEmail": "candidate@email.com",
    "subject": "Suivi de votre candidature - ZEN",
    "body": "Bonjour Alex, nous faisons suite à votre candidature..."
  }
  ```
- **Output**: `200 OK` with event state updated to `DISPATCHED`.
- **Critical Enforcement**: No candidate-facing email is sent without calling this endpoint.

---

### 13.6 Data Portability & Erasure Endpoints

#### `GET /api/candidates/:id/export`
- **Purpose**: Download complete candidate dossier bundle in machine-readable JSON format.
- **Output**: `200 OK` with headers `Content-Disposition: attachment; filename="candidate-export-[id].json"`.

#### `DELETE /api/candidates/:id`
- **Purpose**: Permanent GDPR Right to Erasure purge.
- **Input**: `{ "confirm": true }`.
- **Output**: `204 No Content`.
- **Process**: Deletes S3 binaries, cascade deletes database records, records anonymized audit event.

---

## 14. AI Design & Prompt Contracts

To ensure absolute reliability, the AI layer is strictly decoupled into four discrete operations. Each operation uses OpenAI Structured Outputs (`response_format: { type: "json_schema" }`) with explicit Pydantic/Zod schemas.

```
                  ┌──────────────────────────────────────────────┐
                  │                 CV Raw Text                  │
                  └──────────────────────┬───────────────────────┘
                                         │
                 ┌───────────────────────┴───────────────────────┐
                 ▼                                               ▼
     ┌───────────────────────────┐                   ┌───────────────────────────┐
     │   AI-01: Fact Extraction  │                   │   AI-03: Factual Summary  │
     │   - Strictly stated facts │                   │   - Objective overview    │
     │   - Quotes & timeline     │                   │   - Neutral synthesis     │
     └─────────────┬─────────────┘                   └───────────────────────────┘
                   │ Extracted Facts
                   ▼
     ┌───────────────────────────┐
     │ AI-02: Criteria Analysis  │ ◄── Job Criteria List
     │ - FOUND / NOT_FOUND       │
     │ - Direct evidence quote   │
     └─────────────┬─────────────┘
                   │ Assessment Results
                   ▼
     ┌───────────────────────────┐
     │ AI-04: Interview Questions│
     │ - Target missing criteria │
     │ - Probe technical depth  │
     └───────────────────────────┘
```

### Operation AI-01: CV Fact Extraction
- **Objective**: Parse raw CV text into structured facts without inference.
- **System Instructions**:
  > *"You are an objective document extraction engine. Extract only factual data explicitly stated in the candidate CV. Do not assume, extrapolate, or infer any skill or experience. For every item extracted, you must provide the exact verbatim quotation from the document as source evidence. If information is absent, leave the field null."*
- **Output Schema**:
  ```json
  {
    "fullName": "String",
    "email": "String | null",
    "phone": "String | null",
    "location": "String | null",
    "experiences": [
      {
        "role": "String",
        "company": "String",
        "startDate": "String | null",
        "endDate": "String | null",
        "technologies": ["String"],
        "sourceEvidence": "String"
      }
    ],
    "education": [
      {
        "degree": "String",
        "institution": "String",
        "year": "String | null",
        "sourceEvidence": "String"
      }
    ],
    "skills": [
      {
        "name": "String",
        "sourceEvidence": "String"
      }
    ],
    "certifications": ["String"],
    "links": ["String"]
  }
  ```
- **Validation**: Schema validation via Zod. Reject if source evidence strings cannot be located in the original raw text.

### Operation AI-02: Criteria Analysis
- **Objective**: Match verified candidate facts against required and preferred job criteria.
- **Input**: Candidate Extracted Facts + Job Criteria List.
- **System Instructions**:
  > *"Compare the candidate facts against each job criterion. Classify each criterion strictly as FOUND, NOT_FOUND, or UNCLEAR. A criterion is FOUND only if the candidate facts contain direct, unambiguous evidence. If the text does not mention the skill, classify as NOT_FOUND. Do not evaluate whether the candidate is good or bad. Never generate a score."*
- **Output Schema**:
  ```json
  {
    "assessments": [
      {
        "criterionId": "String",
        "status": "FOUND | NOT_FOUND | UNCLEAR",
        "evidenceQuote": "String | null",
        "reasoning": "String"
      }
    ]
  }
  ```

### Operation AI-03: Factual Executive Summary
- **Objective**: Generate a 3–4 sentence executive summary for the recruiter.
- **System Instructions**:
  > *"Provide a strictly factual 3-4 sentence overview of the candidate's verified career history, primary tech stack, and notable project domains. Maintain a neutral tone. Do not use evaluative adjectives like 'impressive', 'weak', 'ideal candidate', or 'unsuitable'."*
- **Output**: Plain text paragraph.

### Operation AI-04: Grounded Interview Question Generation
- **Objective**: Formulate targeted interview questions to investigate criteria gaps and technical depth.
- **Input**: Criteria Assessments (`NOT_FOUND` and `UNCLEAR` items prioritized, plus complex `FOUND` items) + Candidate Summary.
- **System Instructions**:
  > *"Formulate 4 to 6 technical interview questions for the recruiter to ask this candidate. Prioritize validating criteria that were NOT_FOUND or UNCLEAR in the CV. For criteria that were FOUND, formulate deep-dive implementation questions based on their specific stated projects. Do not include answers or recommendations."*
- **Output Schema**:
  ```json
  {
    "questions": [
      {
        "targetCriterion": "String",
        "focusArea": "VERIFY_MISSING | DEEP_DIVE_FOUND | CLARIFY_AMBIGUITY",
        "questionText": "String",
        "contextReasoning": "String"
      }
    ]
  }
  ```

---

## 15. Automation Workflows (n8n Specification)

The recruitment process leverages **three dedicated n8n automation workflows** connected via webhooks.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       AUTOMATION WORKFLOW OVERVIEW                          │
├─────────────────────────────────────────────────────────────────────────────┤
│ W1: Candidature Reçue                                                       │
│ [Webhook: Application Received]                                             │
│       ├── S3 Storage Verification                                           │
│       ├── Trigger Fact Extraction & Criteria Analysis                       │
│       ├── Duplicate Candidate Detection Check                               │
│       └── Set Initial Pipeline Status: 'NEW'                                │
├─────────────────────────────────────────────────────────────────────────────┤
│ W2: Entretien Planifié                                                      │
│ [Webhook: Interview Created]                                                │
│       ├── Generate Calendar Invite (ICS payload / Google Calendar)          │
│       ├── Schedule J-1 Reminder Notification (Wait node)                    │
│       └── Create Post-Interview Feedback Task in Recruiter Queue            │
├─────────────────────────────────────────────────────────────────────────────┤
│ W3: Délai Dépassé (5-Day Inactivity SLA)                                    │
│ [Cron Trigger: Daily at 08:00 AM]                                           │
│       ├── Query Candidates in 'TO_REVIEW' > 5 Days without Recruiter Note   │
│       ├── Generate Recruiter Inactivity Alert                               │
│       ├── Draft Follow-up Email (Saved to Communication Queue)              │
│       └── [HUMAN APPROVAL GATE] Mandatory Recruiter Preview & Send Click    │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Workflow W1 — Candidature reçue
- **Trigger**: HTTP POST Webhook from Next.js backend upon candidate CV upload (`/webhook/application-received`).
- **Steps**:
  1. Receive candidate payload (`candidateId`, `jobId`, `fileKey`).
  2. Verify file presence in S3 storage.
  3. Emit callback to Next.js API to run text extraction and structured AI parsing.
  4. Perform duplicate candidate validation check.
  5. Set candidate status to `NEW`.
  6. Post notification in recruiter activity feed.
- **Data Payload**:
  ```json
  {
    "event": "CANDIDATE_INGESTED",
    "candidateId": "uuid",
    "jobId": "uuid",
    "fileName": "cv_alex_dupont.pdf",
    "timestamp": "2026-09-14T12:00:00Z"
  }
  ```
- **Failure Handling**: If parsing fails, update candidate status to `PARSING_ERROR` and log error in `WorkflowEvent`. No candidate data is deleted.
- **Human Points**: Recruiter reviews new entry in pipeline.

### Workflow W2 — Entretien planifié
- **Trigger**: HTTP POST Webhook from Next.js backend upon interview creation (`/webhook/interview-scheduled`).
- **Steps**:
  1. Receive interview metadata (`interviewId`, `candidateEmail`, `participantEmails`, `scheduledAt`, `meetingUrl`).
  2. Generate calendar invite (.ics format or Google Calendar event creation).
  3. Calculate J-1 reminder timestamp (`scheduledAt - 24 hours`).
  4. Enqueue reminder task (n8n Wait node or scheduled trigger).
  5. At J-1, dispatch reminder notification to recruiter and candidate.
  6. Schedule post-interview feedback task (`scheduledAt + duration + 30 mins`) prompting recruiter to enter notes in the dossier.
- **Data Payload**:
  ```json
  {
    "event": "INTERVIEW_SCHEDULED",
    "interviewId": "uuid",
    "candidateId": "uuid",
    "scheduledAt": "2026-09-20T14:00:00Z",
    "participants": ["recruiter@zen.com", "candidate@email.com"]
  }
  ```
- **Failure Handling**: Calendar dispatch retry logic; fall back to downloadable .ics file in Next.js UI if external calendar API is unreachable.

### Workflow W3 — Délai dépassé (Inactivity SLA)
- **Condition**: Candidate has remained in `TO_REVIEW` for >= 5 consecutive days without any recorded recruiter note or interview scheduling.
- **Trigger**: Daily cron schedule executed by n8n (every morning at 08:00 AM) calling Next.js API `/api/candidates/overdue-sla`.
- **Steps**:
  1. Query identifies candidates exceeding 5 days without updates.
  2. Trigger in-app alert banner in the Recruiter Dashboard ("3 candidates require review").
  3. System prepares a drafted candidate status follow-up message:
     *"Bonjour [Nom], nous examinons actuellement votre candidature pour le poste de [Titre] avec toute l'attention nécessaire. Nous reviendrons vers vous d'ici le [Date + 3 jours]..."*
  4. **Strict Human Gate**: The message is stored in `WorkflowEvent` with status `PENDING_HUMAN_APPROVAL`.
  5. The recruiter receives an alert with a direct "Review Draft & Send" button.
  6. **Zero automatic dispatch**: Under no circumstances does n8n or the system send this email without a human clicking "Approve".

---

## 16. Frontend Information Architecture

The frontend is structured into seven streamlined, purpose-built views prioritizing recruiter velocity and clarity.

```
/ (Redirects to /dashboard)
│
├── /dashboard
│   └── High-level recruitment health, active jobs overview, pending reviews, SLA alerts.
│
├── /jobs
│   ├── /jobs
│   │   └── List of all open/closed positions with candidate counts and quick actions.
│   ├── /jobs/new
│   │   └── Simple job creation modal/form with required & preferred criteria builder.
│   └── /jobs/[id]
│       └── Job detail view with Kanban candidate pipeline (NEW, TO_REVIEW, INTERVIEW, DECISION).
│
├── /candidates
│   ├── /candidates
│   │   └── Searchable candidate table with filters by job, status, duplicate flag, and date.
│   └── /candidates/[id]
│       └── Core Candidate Dossier (Evidence-first, CV viewer, Criteria, Questions, Notes).
│
├── /candidates/[id]/interview
│   └── Focused interview scheduling view with participant selector and calendar preview.
│
└── /settings/privacy
    └── GDPR compliance dashboard: Data retention rules, pending purges, audit log viewer.
```

### Page Breakdown & States

| Route | Purpose | Key UI Components | Primary User Actions | States Handled |
| :--- | :--- | :--- | :--- | :--- |
| `/dashboard` | Executive overview | Job metrics cards, SLA warning banner, Recent activity feed, Quick upload button. | Click to open job, click to resolve overdue candidate, upload CV. | Empty (no jobs), Loading skeletons, Normal. |
| `/jobs/[id]` | Pipeline board | Job metadata header, 4-column Kanban board (`NEW`, `TO_REVIEW`, `INTERVIEW`, `DECISION`). | Drag/click candidate card, filter by keyword, upload candidate to job. | Empty column, Candidate card drag, Filtered. |
| `/candidates/[id]` | Central Candidate Dossier | Split-screen or multi-tab layout: CV Viewer (PDF/Text), Factual Summary, Criteria Match Table, Suggested Questions, Recruiter Notes, Duplicate Banner. | Verify criteria evidence quote, override criterion status, add recruiter notes, advance pipeline stage, schedule interview, export/delete candidate. | Loading AI analysis, Parsing error state, Duplicate warning banner, Normal verified state. |
| `/candidates/[id]/interview` | Schedule meeting | Calendar slot picker, participant email tag input, interview type selector, preview invite. | Schedule interview, trigger n8n workflow, cancel/reschedule. | Form validation, Webhook dispatching, Success confirmation. |
| `/settings/privacy` | Privacy & Compliance | Retention slider (months), Candidate purge queue, Audit event log table, Export button. | Update retention policy, purge expired records, inspect audit events. | Saved toast, Confirmation modal for batch purge. |

---

## 17. UI & UX Direction: The Evidence-First Recruiter Dossier

### 17.1 Design Principles
- **Aesthetic**: Modern B2B SaaS aesthetic inspired by Linear and Raycast—clean slate/zinc color palette, precise typography (Inter / Geist), subtle borders (`border-border`), and high-contrast status tags.
- **Evidence-First Presentation**: Every AI assertion is paired with a direct quotation from the CV. No unverified claims are presented as facts.
- **Cognitive Ergonomics**: Information is laid out hierarchically so a recruiter can grasp a candidate's fit in under 30 seconds:
  1. *Factual Summary* (top)
  2. *Criteria Checklist* (middle left)
  3. *Interview Questions* (middle right)
  4. *CV Source Inspector* (collapsible side panel)
- **Zero Gimmicks**: No glowing AI gradients, circular "magic match" gauges, or flashy particle animations.

### 17.2 Detailed Candidate Dossier Layout

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ [← Back to Pipeline]  Alexandre Dupont — Lead Fullstack & AI Engineer    [Status: TO_REVIEW ▼]│
├────────────────────────────────────────────────────────────────────────────────────────┤
│ ⚠️ POSSIBLE DUPLICATE: Matches candidate Alex Dupont (ID #402). [Compare & Merge]     │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ ┌────────────────────────────────────────────────────────────────────────────────────┐ │
│ │ 🤖 Factual Summary (AI Assistant)                                    [Edit Summary]│ │
│ │ Fullstack engineer with 4 years experience building React/Next.js and Python       │ │
│ │ applications. Demonstrated track record building workflow automations using n8n   │ │
│ │ and integrating OpenAI APIs. Holds an M.Sc. in Computer Science from INSA Lyon.   │ │
│ └────────────────────────────────────────────────────────────────────────────────────┘ │
├──────────────────────────────────────────┬─────────────────────────────────────────────┤
│ 📋 JOB CRITERIA MATCHING (0 Global Score)│ 💡 SUGGESTED INTERVIEW QUESTIONS            │
│ Job: Senior Fullstack & AI Engineer      │ Formulated from candidate facts & gaps      │
├──────────────────────────────────────────┼─────────────────────────────────────────────┤
│ • Next.js & TypeScript                   │ 1. [Missing: Docker]                        │
│   Status: [ FOUND ✓ ]                    │ "The job requires containerization. What is │
│   Evidence: "Engineered scalable client  │ your hands-on experience packaging Next.js  │
│   portals using Next.js 14 and TS..."    │ or Python services with Docker?"            │
│   [View in CV ↗]  [Override Status ✎]    │                                             │
│                                          │ 2. [Found: n8n Automations]                 │
│ • n8n Workflow Automation                │ "You mentioned building n8n pipelines for   │
│   Status: [ FOUND ✓ ]                    │ webhook ingestion at ScaleOps. How did you  │
│   Evidence: "Designed multi-step n8n     │ handle error retry loops and monitoring?"   │
│   automation workflows connected..."     │                                             │
│   [View in CV ↗]  [Override Status ✎]    │ 3. [Unclear: Vector Databases]              │
│                                          │ "Could you elaborate on how context was     │
│ • Docker & Containerization              │ retrieved in your AI document assistant?"   │
│   Status: [ NOT_FOUND ○ ]                │                                             │
│   Evidence: None stated in submitted CV. │                                             │
│   Note: Candidate may possess skill.     │                                             │
│   [Add Manual Note ✎]                    │                                             │
├──────────────────────────────────────────┴─────────────────────────────────────────────┤
│ 📝 RECRUITER NOTES & TIMELINE                                                          │
│ [Enter private notes...                                                      ] [Post]  │
│ • 2026-09-14 12:05 — Recruiter Jane Doe: "Solid n8n background. Must test Docker."     │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ ACTIONS: [ Schedule Interview 📅 ]   [ Export Dossier (JSON) ⤓ ]   [ Purge Candidate 🗑️ ] │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 18. MVP Scope & Boundaries (3-Day Feasibility Matrix)

To guarantee flawless delivery within approximately 3 days, project boundaries are strictly defined.

### 18.1 MUST HAVE (3-Day Core Delivery)
- [x] Job creation with required & preferred criteria definition.
- [x] Candidate profile creation with CV upload (PDF/DOCX).
- [x] Secure S3-compatible document storage (MinIO or AWS S3) via presigned URLs.
- [x] Server-side document text extraction (`pdf-parse`).
- [x] Structured AI fact extraction with verifiable citations (`AI-01`).
- [x] Candidate recruitment pipeline with manual stage transitions (`NEW`, `TO_REVIEW`, `INTERVIEW`, `DECISION`).
- [x] Complete Candidate Dossier UI with side-by-side evidence inspection.
- [x] Criteria analysis engine categorizing criteria into `FOUND`, `NOT_FOUND`, `UNCLEAR` (`AI-02`).
- [x] AI factual executive summary generation (`AI-03`).
- [x] Grounded technical interview question generation (`AI-04`).
- [x] Duplicate candidate detection and warning banner.
- [x] Recruiter internal notes system.
- [x] Interview scheduling interface.
- [x] Three n8n automation workflows (Ingestion, Scheduling, 5-Day SLA Follow-up).
- [x] Mandatory human validation gate for all candidate-facing communications.
- [x] Zero global candidate score enforcement & zero automated rejection enforcement.
- [x] Candidate data export (JSON) and permanent deletion (GDPR).
- [x] Configurable data retention setting.
- [x] Docker containerization (`Dockerfile` & `docker-compose.yml`).
- [x] Polished, realistic demo candidate data bundle.

### 18.2 NICE TO HAVE (Post-MVP / If Time Permits)
- [ ] Fuzzy search bar across candidate names and skills.
- [ ] Blind recruitment mode toggle (masking candidate names and photos).
- [ ] Multiple CV upload batch mode.
- [ ] Rich text editor for recruiter notes.
- [ ] Export candidate dossier to PDF summary.

### 18.3 OUT OF SCOPE (Strictly Prohibited for Assignment)
- ❌ Autonomous hiring or rejection decision engine.
- ❌ Global candidate score, matching percentage, or algorithmic ranking.
- ❌ Vector databases (Pinecone, Weaviate, pgvector) / RAG pipelines.
- ❌ Complex microservices or distributed event brokers (Kafka, RabbitMQ).
- ❌ Fine-tuning custom LLM models.
- ❌ Autonomous agent frameworks (LangChain / CrewAI multi-agent swarms).
- ❌ Full OAuth multi-tenant SaaS authentication infrastructure.
- ❌ Direct AI-to-candidate automated email transmission without human preview.

---

## 19. Vertical-Slice Development Strategy

The engineering plan proceeds through **five strict vertical slices**. Each slice delivers an integrated, testable slice of functionality from database to UI before the next slice is started.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       VERTICAL SLICE ROADMAP                                │
├─────────────────────────────────────────────────────────────────────────────┤
│ Slice 1: Candidate Ingestion & Extraction                                   │
│ CV Upload ──► S3 Storage ──► Text Parse ──► AI-01 Facts ──► DB ──► Ingestion UI │
├─────────────────────────────────────────────────────────────────────────────┤
│ Slice 2: Candidate Dossier & Criteria Analysis                              │
│ Job Criteria ──► AI-02 Match ──► AI-03 Summary ──► AI-04 Questions ──► Dossier UI │
├─────────────────────────────────────────────────────────────────────────────┤
│ Slice 3: Interview Scheduling & n8n Automation                              │
│ Schedule Action ──► DB ──► n8n W2 Webhook ──► Calendar Invite ──► Feedback  │
├─────────────────────────────────────────────────────────────────────────────┤
│ Slice 4: Responsible AI, Privacy & Edge Cases                               │
│ Duplicate Detection ──► No-Score Checks ──► Human Email Gate ──► Export/Purge│
├─────────────────────────────────────────────────────────────────────────────┤
│ Slice 5: Polish, Docker & Demo Readiness                                    │
│ UI Refinement ──► Seed Data ──► Docker Compose ──► README & Video Script    │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 20. Testing & Verification Strategy

Testing prioritizes critical business invariants, ethical constraints, and integration boundaries.

### Automated Unit & Integration Tests
- **CV Document Parsing**:
  - Test valid PDF text extraction (`pdf-parse`).
  - Test unreadable/image-only PDF -> returns `FAILED_EMPTY` state.
  - Test oversized file (> 10MB) -> returns HTTP 400 validation error.
- **AI Structured Output Validation**:
  - Test Zod validation against valid OpenAI mock responses.
  - Test malformed/truncated AI JSON -> triggers retry or graceful fallback.
- **Responsible AI Invariants**:
  - Assert candidate schema contains **zero** score fields (`score`, `percentage`, `rank`).
  - Assert `NOT_FOUND` criterion does not mutate candidate status to rejected.
  - Assert criteria assessment output contains only `FOUND`, `NOT_FOUND`, or `UNCLEAR`.
- **Duplicate Detection Logic**:
  - Test candidate submission with matching normalized email -> sets `isDuplicate: true`.
- **Privacy & Erasure**:
  - Test `DELETE /api/candidates/:id` -> removes database records and invokes S3 file deletion.
  - Test `GET /api/candidates/:id/export` -> outputs valid, complete JSON document.
- **Human-in-the-Loop Email Guard**:
  - Assert n8n W3 workflow stores email draft as `PENDING_HUMAN_APPROVAL`.
  - Assert email dispatch fails if attempted without recruiter session approval.

---

## 21. Polished Demo Scenario (3–5 Minutes)

### Scenario Setup
- **Job Opening**: "Lead Fullstack & AI Automation Engineer" at ZEN Technologies.
- **Candidate**: "Alexandre Dupont" — Senior developer with strong Next.js, Python, and n8n experience, but no stated Docker or Kubernetes experience.

### Demo Script (Minute-by-Minute)
1. **00:00 – 00:45 | Job Opening & Ingestion**:
   - Recruiter opens the job opening; reviews required criteria (Next.js, n8n, OpenAI API) and preferred criteria (Docker).
   - Recruiter uploads Alexandre's CV.
   - Show instantaneous upload to S3 and background parsing indicator.
2. **00:45 – 01:45 | The Evidence-First Dossier**:
   - Recruiter opens Alexandre's newly created dossier.
   - Highlight the **Factual Executive Summary** (concise, neutral, zero subjective adjectives).
   - Walk through the **Job Criteria Matching**:
     - `Next.js & TypeScript` -> **FOUND** with exact CV quote highlighted.
     - `n8n Automations` -> **FOUND** with exact project description cited.
     - `Docker` -> **NOT_FOUND** clearly labeled *"Not mentioned in submitted CV"*.
   - **Crucial Ethical Highlight**: Emphasize that there is **NO global score** (no "82% match"), and that the system did NOT reject Alexandre for missing Docker.
3. **01:45 – 02:45 | AI-Assisted Interview Preparation**:
   - Showcase the **Suggested Interview Questions**:
     - Point out Question #1 specifically targeting the missing Docker criterion: *"How have you approached containerizing your Next.js applications in prior roles?"*
     - Point out Question #2 deep-diving into his stated n8n experience.
   - Recruiter adds a private note: *"Strong automation background; explore Docker capabilities during interview."*
4. **02:45 – 03:45 | Scheduling & Workflow Automation**:
   - Recruiter moves status from `TO_REVIEW` to `INTERVIEW`.
   - Recruiter opens the interview scheduler, selects date/time, and clicks "Schedule Interview".
   - Switch briefly to n8n to show Workflow 2 triggering, generating the calendar payload, and creating the J-1 reminder.
5. **03:45 – 04:30 | Responsible Automation & Privacy**:
   - Demonstrate Workflow 3 (Overdue SLA) by previewing a follow-up draft.
   - **Showcase Human Validation**: The system requires the recruiter to review and click "Approve & Send". Show that automated emails are blocked without this click.
   - Navigate to candidate settings; show the "Export Dossier (JSON)" and "GDPR Right to Erasure" controls.
6. **04:30 – 05:00 | Conclusion**:
   - Wrap up with a 30-second summary: An ATS that accelerates technical recruiting by 10x while maintaining 100% human accountability and zero algorithmic bias.

---

## 22. Required Deliverables Checklist

1. **Deployed Application**: Stable, publicly accessible URL on a containerized cloud host (e.g., Railway, Render, Fly.io, or VPS).
2. **Public Git Repository**: GitHub repository with structured, progressive commit history reflecting vertical-slice development.
3. **Comprehensive README**: Installation guide, architecture diagrams, technical decisions, limitations, and environment configuration.
4. **Environment Specification**: Clean `.env.example` documenting all configuration keys without secrets.
5. **Sample Datasets**: Realistic sample CVs (PDF) and seeded job openings included in the repository for immediate local evaluation.
6. **Exported n8n Workflows**: Clean JSON export files of all three workflows (`w1-candidature-recue.json`, `w2-entretien-planifie.json`, `w3-delai-depasse.json`) stored in `/workflows/n8n`.
7. **2–3 Minute Workflow Demo Video**: Focused demonstration of the three n8n automations executing.
8. **3–5 Minute Commented Application Video**: Professional screen walkthrough demonstrating the full end-to-end recruiter experience and responsible AI boundaries.

---

## 23. Evaluation Alignment Matrix

| Evaluation Dimension | Weight | Direct Product Manifestation in ATS |
| :--- | :---: | :--- |
| **Product & Artistic Direction** | **35%** | Polished, Linear-inspired B2B SaaS interface; evidence-first dossier ergonomics; clear visual distinction between facts and AI suggestions; zero generic AI gimmicks; responsive state handling. |
| **Functionalities** | **25%** | Complete end-to-end recruitment flow; Job creation; CV upload and secure S3 storage; text parsing; criteria evaluation; interview scheduler; GDPR export and deletion. |
| **Automation & AI** | **25%** | Four structured OpenAI operations with strict JSON schema validation; three resilient n8n automation workflows (Ingestion, Interview scheduling, 5-day SLA alert); mandatory human validation gate. |
| **Code Quality** | **10%** | Strict TypeScript codebase; clean architectural separation (UI / Domain / AI / Data Access); Prisma relational integrity; Zod schema validation; zero `any` types. |
| **Documentation** | **5%** | Flawless source-of-truth specification (`PROJECT_SPEC.md`), granular execution roadmap (`IMPLEMENTATION_PLAN.md`), AI coding guardrails (`AI_CODING_RULES.md`), and comprehensive README. |

---

## 24. Development Rules for Future AI Coding Sessions

When implementation begins in subsequent phases, every AI coding session must adhere to these non-negotiable rules:

1. **Scope Isolation**: Implement only one vertical slice or sub-task at a time. Never implement multiple major features in a single prompt.
2. **Inspect Before Modifying**: Always read and understand existing files, schemas, and types before writing new code.
3. **Zero Unnecessary Rewrites**: Preserve working code. Do not rewrite functioning modules when making targeted changes.
4. **Dependency Justification**: Never install a new package without explicit architectural justification.
5. **No Speculative Abstractions**: Build concrete, readable implementations. Do not create complex generic patterns for one-off needs.
6. **Absolute Secret Protection**: Never output, hard-code, or commit API keys, tokens, or credentials.
7. **Strict Validation Everywhere**: Every API endpoint and server action must parse inputs with Zod.
8. **Responsible AI Guardrails**: Never allow AI to calculate a global candidate score, rank candidates, or alter pipeline statuses automatically.
9. **Isolated AI Operations**: Keep AI prompts modular, deterministic, and backed by structured JSON schema outputs.
10. **Continuous Verification**: Run TypeScript type-checking (`tsc --noEmit`) and linting after every task.
11. **Fix Before Advancing**: Never begin a new vertical slice while the current slice has failing tests or type errors.
12. **Granular Commits**: Maintain small, descriptive Git commits aligned with the implementation plan tasks.
13. **Preserve the Specification**: The rules in `PROJECT_SPEC.md` override ad-hoc coding suggestions.
14. **Document Assumptions**: If a requirement is ambiguous, explicitly document the chosen assumption in code comments or the task log rather than silently inventing business rules.
15. **MVP Velocity**: Prioritize a rock-solid, demonstrable working MVP over incomplete secondary features.

---

## 25. 3-Day Execution Plan

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                          3-DAY EXECUTION TIMELINE                           │
├─────────────────────────────────────────────────────────────────────────────┤
│ DAY 1: Foundation, Data Model & Candidate Ingestion                         │
│ Objective: Working CV upload, S3 storage, and structured AI fact extraction.│
│ Milestone: Candidate uploaded via UI displays verified facts in database.   │
├─────────────────────────────────────────────────────────────────────────────┤
│ DAY 2: Candidate Dossier, Criteria Analysis & n8n Workflows                 │
│ Objective: Complete evidence-based dossier and n8n webhook automations.     │
│ Milestone: Recruiter reviews criteria matches and schedules test interview. │
├─────────────────────────────────────────────────────────────────────────────┤
│ DAY 3: Responsible AI Guardrails, Privacy, Polish & Deployment              │
│ Objective: Human email gates, GDPR purge/export, Docker, and demo video.    │
│ Milestone: Containerized app running in production with complete demo data. │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Day 1: Foundation, Storage & Candidate Ingestion
- **Objective**: Establish the core repository skeleton, database models, secure S3 storage integration, and end-to-end CV fact extraction.
- **Key Deliverables**:
  - Next.js 14 project initialized with TypeScript, Tailwind CSS, and shadcn/ui.
  - PostgreSQL schema and Prisma migrations applied (`Job`, `Candidate`, `CandidateDocument`, `CandidateFact`).
  - S3-compatible storage service configured with presigned upload/download URLs.
  - Server-side text parser (`pdf-parse`) integrated.
  - `AI-01` Fact Extraction service implemented with OpenAI structured JSON outputs.
  - Basic Ingestion UI: Recruiter uploads CV -> file stored -> facts persisted in database.
- **Gatekeeper Rule**: *Day 2 features (Criteria Analysis and Dossier UI) MUST NOT be started until a real PDF CV can be uploaded and its verified facts inspected in the database.*

### Day 2: Candidate Dossier, Criteria Analysis & n8n Automations
- **Objective**: Build the evidence-first recruiter dossier and integrate n8n automation workflows.
- **Key Deliverables**:
  - Job criteria management UI (Required and Preferred criteria).
  - `AI-02` Criteria Analysis engine (`FOUND`, `NOT_FOUND`, `UNCLEAR`) with source citations.
  - `AI-03` Executive Summary and `AI-04` Grounded Interview Questions generator.
  - Central Candidate Dossier UI with evidence quote inspection popovers.
  - Recruiter private notes system.
  - n8n Workflow 1 (`W1 — Candidature reçue`) and Workflow 2 (`W2 — Entretien planifié`).
  - Interview scheduling interface with webhook dispatch to n8n.
- **Gatekeeper Rule**: *Day 3 features (Privacy and Polish) MUST NOT be started until the dossier correctly renders evidence quotes and interview scheduling triggers n8n successfully.*

### Day 3: Responsible AI Guardrails, Privacy, Polish & Deployment
- **Objective**: Implement privacy controls, human validation gates, Docker packaging, and demo assets.
- **Key Deliverables**:
  - Duplicate candidate detection and warning banner (`CASE-02`).
  - n8n Workflow 3 (`W3 — Délai dépassé`) with mandatory recruiter preview & send gate.
  - Candidate GDPR data export (JSON) and cascade erasure (`DELETE /api/candidates/:id`).
  - Configurable data retention settings.
  - Comprehensive seed data script generating realistic jobs and candidates.
  - Multi-stage `Dockerfile` and `docker-compose.yml`.
  - Deployment to public cloud environment (Railway/Render/Fly.io).
  - Record the 2–3 minute n8n workflow demo and 3–5 minute application walkthrough video.

---

## 26. Architecture Decision Records (ADR)

### ADR-001: Next.js Fullstack Monolith
- **Context**: The project requires a responsive frontend, REST API endpoints, secure S3 interactions, and database access within a 3-day development window.
- **Decision**: Use a single Next.js (App Router) project with TypeScript, combining React frontend components and Server Actions / Route Handlers.
- **Consequence**: Avoids managing separate frontend and backend repositories, removes CORS configurations, simplifies deployment to a single container, and provides end-to-end type safety.

### ADR-002: PostgreSQL with Prisma ORM
- **Context**: Recruitment data has strict relational integrity requirements (Jobs -> Criteria -> Candidates -> Facts -> Assessments -> Notes -> Interviews).
- **Decision**: Utilize PostgreSQL as the primary relational database with Prisma ORM for declarative schema management and type-safe querying.
- **Consequence**: Guaranteed type safety from database query to React component; simplified schema migrations and relational cascading for candidate deletions.

### ADR-003: S3-Compatible Object Storage for CV Binaries
- **Context**: Candidates submit binary PDF and DOCX files up to 10MB that must be stored securely.
- **Decision**: Store original documents in private S3-compatible object storage (AWS S3, MinIO, or Cloudflare R2) and serve them exclusively via short-lived presigned URLs. Never store raw binaries in PostgreSQL or on the web server's ephemeral filesystem.
- **Consequence**: Enhanced security (no public exposure of CVs), scalable storage, and clean separation between binary assets and structured metadata.

### ADR-004: OpenAI Structured Outputs with JSON Schema
- **Context**: AI extractions must be parsed reliably into database entities without JSON syntax errors or hallucinated keys.
- **Decision**: Use OpenAI's official Structured Outputs API (`response_format: { type: "json_schema" }`) strictly backed by Zod schemas.
- **Consequence**: Deterministic JSON parsing guaranteed at the model level, eliminating brittle markdown regex parsing and drastically reducing validation failures.

### ADR-005: n8n for Business Workflow Automation
- **Context**: The assignment mandates automated workflows for ingestion, interview scheduling, and inactivity follow-ups.
- **Decision**: Implement all three workflows in an external, self-hosted or cloud n8n instance communicating with Next.js via signed webhooks.
- **Consequence**: Clean visual representation of business processes, simplified handling of time-based delays (J-1 reminders, 5-day SLA cron), and easy export for grading deliverables.

### ADR-006: AI as an Assistant, Never a Decision-Maker
- **Context**: Ethical recruitment demands that algorithmic bias and opacity do not disenfranchise human applicants.
- **Decision**: The system enforces a strict architectural boundary: AI generates factual extractions, evidence citations, and interview questions, but is programmatically barred from altering candidate hiring statuses or recommending rejection/acceptance.
- **Consequence**: Full compliance with ethical AI standards; human recruiters retain 100% agency and legal accountability for all hiring outcomes.

### ADR-007: Strict Prohibition of Global Candidate Scores
- **Context**: Many commercial ATS platforms display aggregated percentage fit scores (e.g., "78% match") that mislead recruiters and obscure specific technical strengths.
- **Decision**: The platform completely eliminates global candidate scoring. Each job criterion is evaluated individually as `FOUND`, `NOT_FOUND`, or `UNCLEAR`.
- **Consequence**: Recruiters evaluate candidates based on concrete evidence rather than an arbitrary aggregate number, encouraging holistic technical assessment.

### ADR-008: Zero Automated Candidate Rejections
- **Context**: Automated rejection emails based on keyword mismatch alienate qualified candidates and violate ethical recruiting guidelines.
- **Decision**: The application contains no automated rejection logic. Every candidate status transition to `REJECTED` or `OFFER` requires deliberate human action.
- **Consequence**: Prevents false-negative rejections caused by CV formatting anomalies and ensures candidates receive fair consideration.

### ADR-009: Vertical-Slice Implementation Methodology
- **Context**: Building the frontend and backend in separate silos often results in integration bottlenecks and incomplete features near project deadlines.
- **Decision**: Structure development strictly in end-to-end vertical slices (Slice 1 Ingestion -> Slice 2 Dossier -> Slice 3 Scheduling -> Slice 4 Privacy -> Slice 5 Polish).
- **Consequence**: A working, demonstrable product exists at the end of every slice, mitigating project risk and guaranteeing an MVP can be submitted even if time runs short.

---

# Current Development Phase

```
===============================================================================
PHASE 0 — SPECIFICATION & ARCHITECTURAL BLUEPRINT
Status: COMPLETED (SOURCE OF TRUTH RATIFIED)
Next Phase: PHASE 1 — ARCHITECTURE + PROJECT SKELETON
===============================================================================
```

> **IMPORTANT IMPLEMENTATION BOUNDARY**:  
> The application source code should not be generated as part of Phase 0.  
> All subsequent code generation must proceed strictly according to `IMPLEMENTATION_PLAN.md` and adhere to `AI_CODING_RULES.md`.
