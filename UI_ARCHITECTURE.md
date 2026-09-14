# Architecture de l'Interface Utilisateur (UI Architecture)

> **Document Status**: FRONTEND SPECIFICATION  
> **Source of Truth Reference**: [`PROJECT_SPEC.md`](./PROJECT_SPEC.md) & [`ARCHITECTURE.md`](./ARCHITECTURE.md)  
> **UI Stack**: Next.js 14+ App Router, Tailwind CSS, shadcn/ui, Lucide Icons

---

## 1. Information Architecture & Site Map

```
/ (Root Redirect ──► /dashboard)
│
├── /dashboard
│   └── Recruitment overview, active pipelines summary, SLA alerts, quick upload.
│
├── /jobs
│   ├── /jobs
│   │   └── Directory of job openings with pipeline progress bars.
│   ├── /jobs/new
│   │   └── Job configuration modal/form (Title, description, required/preferred criteria).
│   └── /jobs/[id]
│       └── Job detail & Kanban recruitment pipeline (NEW, TO_REVIEW, INTERVIEW, DECISION).
│
├── /candidates
│   ├── /candidates
│   │   └── Searchable candidate directory with status and duplicate filters.
│   └── /candidates/[id]
│       ├── Core Evidence-First Candidate Dossier.
│       └── /candidates/[id]/interview
│           └── Interview scheduling modal/view.
│
└── /settings/privacy
    └── GDPR data retention configuration, candidate purge queue, audit log viewer.
```

---

## 2. Page Specifications

### 2.1 `/dashboard` — Recruitment Overview
- **Purpose**: High-level command center for the recruiter.
- **Primary User Action**: Jump to active job pipeline or resolve overdue candidate SLA alerts.
- **Key Sections**:
  - *Metric Cards*: Active Jobs, Candidates in Review, Scheduled Interviews, Overdue Follow-ups.
  - *SLA Warning Banner*: Highlights candidates in `TO_REVIEW` for >= 5 days (triggers W3 flow).
  - *Recent Activity Feed*: Chronological log of recent uploads, status changes, and scheduled interviews.
- **States Handled**: Empty (no jobs created yet), Skeleton loading, Active normal state.

---

### 2.2 `/jobs/[id]` — Job Pipeline & Kanban Board
- **Purpose**: Visual management of candidate progression through the 4 pipeline stages.
- **Primary User Action**: Drag or click to advance candidate stage (`NEW` -> `TO_REVIEW` -> `INTERVIEW` -> `DECISION`).
- **Key Sections**:
  - *Job Header*: Title, department, location, criteria count summary, "Upload Candidate" button.
  - *Kanban Columns*:
    - **`NEW`**: Newly ingested candidates awaiting initial review.
    - **`TO_REVIEW`**: Candidate dossier being evaluated by recruiter.
    - **`INTERVIEW`**: Candidates with active or pending interviews.
    - **`DECISION`**: Final human decision stage (Offer, Hired, Rejected).
- **Candidate Card UI**: Candidate name, target role, duplicate warning badge, matched criteria preview chips (e.g., 3/4 Found).
- **Hard Rule**: Moving cards is 100% human-controlled. Dragging to `DECISION` prompts a modal for explicit human decision selection (`OFFER_EXTENDED`, `REJECTED`, etc.).

---

### 2.3 `/candidates/[id]` — Central Evidence-First Candidate Dossier
- **Purpose**: The core analytical hub where a recruiter evaluates a candidate's verified capabilities against job criteria with full source provenance.
- **Primary User Action**: Verify criteria evidence, override assessments, add private notes, advance status, or schedule interview.
- **Visual Information Separation Hierarchy**:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ [← Pipeline] Alexandre Dupont — Lead Fullstack & AI Engineer      [Status: TO_REVIEW ▼]│
├────────────────────────────────────────────────────────────────────────────────────────┤
│ ⚠️ DUPLICATE ALERT: Matches candidate Alex Dupont (ID #402). [Compare Profiles]       │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ [TIER 2: AI ANALYSIS] Factual Executive Summary                       [Edit Summary ✎] │
│ 4 years building Next.js and Python services. Orchestrated n8n workflows at ScaleOps.  │
├──────────────────────────────────────────┬─────────────────────────────────────────────┤
│ [TIER 2: AI ANALYSIS] CRITERIA MATCHING  │ [TIER 2: AI ANALYSIS] SUGGESTED QUESTIONS   │
│ Job Criteria vs. Verified Facts          │ Contextual questions probing evidence gaps  │
├──────────────────────────────────────────┼─────────────────────────────────────────────┤
│ • Next.js & TypeScript                   │ 1. [Target: Docker (NOT_FOUND)]             │
│   Status: [ FOUND ✓ ] (Green Badge)      │ "The role requires Docker containerization. │
│   Evidence: [TIER 1: EXTRACTED FACT]     │ How have you containerized Next.js apps in  │
│   "Built Next.js 14 client portals..."   │ past roles?"                                │
│   [View in CV ↗]  [Override ✎]           │                                             │
│                                          │ 2. [Target: n8n (FOUND)]                    │
│ • Docker Containerization                │ "You built n8n webhook pipelines at         │
│   Status: [ NOT_FOUND ○ ] (Slate Badge)  │ ScaleOps. How did you handle retry loops?"  │
│   Evidence: Not mentioned in submitted CV│                                             │
│   Note: Absence is not proof of lack.    │                                             │
├──────────────────────────────────────────┴─────────────────────────────────────────────┤
│ [TIER 3: HUMAN NOTES] Recruiter Observation Log                                        │
│ • Jane Doe (2026-09-14): "Strong n8n background. Must test Docker fundamentals."       │
│ [Add private note...                                                        ] [Post]   │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ [TIER 4: HUMAN DECISION & ACTIONS]                                                     │
│ [ Schedule Interview 📅 ]   [ Export Dossier (JSON) ⤓ ]   [ Purge Candidate (GDPR) 🗑️ ]│
└────────────────────────────────────────────────────────────────────────────────────────┘
```

- **Collapsible Document Inspector Drawer**: Clicking *"View in CV ↗"* opens a right-side drawer displaying the original document text or PDF viewer with the exact source passage highlighted.

---

### 2.4 `/candidates/[id]/interview` — Interview Scheduling
- **Purpose**: Plan an interview meeting and initiate n8n Workflow 2.
- **Primary User Action**: Select date/time slot, assign interviewers, specify meeting link, and click "Schedule Interview".
- **Key Sections**:
  - Candidate recap card (name, job, contact).
  - Date & time picker with timezone indicator.
  - Participant email chips input (recruiter, hiring manager, candidate).
  - Meeting format selector (`SCREENING`, `TECHNICAL`, `FINAL`).
  - Meeting link input.
  - Preview invitation payload.
- **States Handled**: Validation error (date in past), Dispatching webhook, Confirmation success banner.

---

### 2.5 `/settings/privacy` — Privacy & GDPR Management
- **Purpose**: Data governance dashboard ensuring compliance with European privacy standards.
- **Primary User Action**: Adjust retention threshold, purge expired candidates, and audit data access.
- **Key Sections**:
  - *Data Retention Configuration*: Slider/input configuring retention threshold (default: 24 months).
  - *Candidate Purge Queue*: Table listing candidate records approaching or exceeding the retention threshold with a "Purge Expired Records" batch action.
  - *Audit Event Log*: Read-only table of all non-repudiation logs (`PURGE`, `OVERRIDE`, `EXPORT`).
