# Flux de Données Système (Data Flows)

> **Document Status**: SYSTEM DATA FLOW SPECIFICATION  
> **Source of Truth Reference**: [`PROJECT_SPEC.md`](./PROJECT_SPEC.md) & [`ARCHITECTURE.md`](./ARCHITECTURE.md)  
> **Phase**: PHASE 2 — ARCHITECTURE + PROJECT SKELETON

---

## Flow 1: Ingestion & Extraction de Candidature (CV Upload)

```
[ Recruiter ] Drops CV (PDF/DOCX) in Upload Modal
      │ (1) HTTP POST /api/candidates (multipart/form-data) [SYNCHRONOUS]
      ▼
[ Next.js API / Ingestion Controller ]
      ├── [ Validation ] Enforce MIME type & file size (<= 10MB)
      │     └─► [ FAILURE POINT 1 ]: Return 400 if invalid file format
      ├── (2) Stream Binary to S3 Storage [SYNCHRONOUS]
      │     └─► [ FAILURE POINT 2 ]: Return 500 if S3 unreachable (no DB record created)
      ├── (3) Extract Raw Text via pdf-parse [SYNCHRONOUS]
      │     └─► [ FAILURE POINT 3 (CASE-01) ]: If empty text, flag FAILED_EMPTY, halt AI
      ├── (4) Duplicate Candidate Check [SYNCHRONOUS]
      │     └─► Query email/phone in DB; if found, set isDuplicate = true (CASE-02)
      ├── (5) Call OpenAI AI-01 Fact Extraction [ASYNCHRONOUS / AWAITED]
      │     └─► [ FAILURE POINT 4 ]: If timeout/error, flag PARSING_ERROR, preserve record
      ├── (6) Validate Structured Output with Zod [SYNCHRONOUS]
      ├── (7) Atomic DB Commit via prisma.$transaction [SYNCHRONOUS]
      │     └─► Insert Candidate, CandidateDocument, CandidateFacts, CandidateConsent
      └── (8) Emit Webhook to n8n Workflow 1 [FIRE-AND-FORGET / ASYNCHRONOUS]
            │
            ▼
[ UI Recruiter View ] Toast notification: "Candidate Alexandre Dupont ingested successfully."
                      Candidate card rendered in 'NEW' column on Kanban board.
```

---

## Flow 2: Analyse des Critères & Génération du Dossier (Candidate Analysis)

```
[ Trigger ] Candidate Created OR Job Criteria Updated OR Manual Re-analyze Click
      │ (1) Fetch CandidateFacts + JobCriteria from Database [SYNCHRONOUS]
      ▼
[ Next.js Criteria Evaluation Engine ]
      ├── (2) Call OpenAI AI-02 Criteria Analysis [ASYNCHRONOUS / AWAITED]
      │     ├── Input: Extracted facts + required/preferred criteria list
      │     ├── Schema: Explicit FOUND / NOT_FOUND / UNCLEAR with evidenceQuote
      │     └─► [ FAILURE POINT ]: Fallback to UNCLEAR if OpenAI fails
      ├── (3) Call OpenAI AI-03 Factual Executive Summary [ASYNCHRONOUS / AWAITED]
      │     └── Output: 3-4 sentence objective career summary
      ├── (4) Call OpenAI AI-04 Interview Questions Generation [ASYNCHRONOUS / AWAITED]
      │     └── Output: 4-6 targeted questions prioritized by NOT_FOUND criteria
      ├── (5) Validate Outputs via Zod Schemas [SYNCHRONOUS]
      └── (6) Upsert CriterionAssessment Records in PostgreSQL [SYNCHRONOUS]
            │
            ▼
[ HUMAN INTERVENTION POINT ]
Recruiter opens Dossier:
- Reviews verified evidence quotes.
- Can manually override any criterion status (FOUND/NOT_FOUND/UNCLEAR) with notes.
- Can edit the factual summary or copy generated interview questions.
```

---

## Flow 3: Planification d'Entretien & Automatisation n8n (Interview Workflow)

```
[ HUMAN INTERVENTION POINT ]
Recruiter selects candidate in 'INTERVIEW' stage, picks date/time, inputs attendee emails.
      │ (1) HTTP POST /api/interviews [SYNCHRONOUS]
      ▼
[ Next.js Interview Service ]
      ├── (2) Validate date (must be in future) and participant emails via Zod
      ├── (3) Insert Interview and InterviewParticipant records in DB
      ├── (4) Generate RFC-5545 .ics Calendar Payload
      └── (5) Dispatch Signed Webhook to n8n Workflow 2 (/webhook/interview-scheduled)
            │ [EXTERNAL SERVICE BOUNDARY]
            ▼
[ n8n Automation Engine (Workflow W2) ]
      ├── (6) Receive payload (interviewId, candidateEmail, participants, time)
      ├── (7) Transmit Calendar Invite via SMTP / Calendar API node
      ├── (8) Calculate J-1 Reminder Timestamp (scheduledAt - 24 hours)
      │     └── Enqueue in n8n Wait Node
      ├── (9) At J-1: Dispatch reminder email to candidate & recruiter
      └── (10) At scheduledAt + duration + 30m: Create post-interview feedback task
            │
            ▼
[ Candidate Refuses Invitation (CASE-04) ]
If candidate declines, webhook updates Interview.status = 'DECLINED'.
n8n cancels downstream reminder nodes immediately.
```

---

## Flow 4: Alerte SLA 5 Jours & Validation Humaine (Overdue Inactivity SLA)

```
[ Trigger: Daily Cron at 08:00 AM ]
n8n Workflow 3 initiates daily check
      │ (1) HTTP GET /api/candidates/overdue-sla (signed webhook)
      ▼
[ Next.js SLA Engine ]
      ├── Queries candidates with pipelineStatus = 'TO_REVIEW' for >= 5 days
      │   AND zero recruiter notes recorded in the last 5 days
      └── Returns list of overdue candidates
            │
            ▼
[ n8n Workflow W3 ]
      ├── Synthesizes drafted follow-up message:
      │   "Bonjour [Nom], nous examinons actuellement votre candidature..."
      └── (2) HTTP POST /api/communications/draft
            │
            ▼
[ Next.js Database ]
Inserts WorkflowEvent with status: 'PENDING_HUMAN_APPROVAL'.
Sets Dashboard SLA Warning Banner ("3 candidates require review").
      │
      ▼
[ MANDATORY HUMAN INTERVENTION POINT ]
Recruiter clicks "Review Draft & Send" in Dossier / Communication Drawer:
- Recruiter inspects drafted message.
- Recruiter edits subject and body if desired.
      ├── [ Action A ]: Recruiter clicks "Approve & Send"
      │     └── HTTP POST /api/communications/:id/approve
      │         └── Email dispatched via outbound relay. Status -> 'DISPATCHED'.
      └── [ Action B ]: Recruiter clicks "Discard"
            └── Draft deleted. Status -> 'CANCELLED'.

[ ARCHITECTURAL ENFORCEMENT ]: Direct automated email dispatch is strictly blocked.
```
