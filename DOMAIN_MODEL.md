# Modèle de Domaine Métier (Domain Model)

> **Document Status**: DOMAIN SPECIFICATION  
> **Source of Truth Reference**: [`PROJECT_SPEC.md`](./PROJECT_SPEC.md) & [`ARCHITECTURE.md`](./ARCHITECTURE.md)  
> **Phase**: PHASE 2 — ARCHITECTURE + PROJECT SKELETON

---

## 1. Domain Modeling Philosophy

In traditional ATS platforms, candidate profiles often conflate objective facts, AI assessments, recruiter notes, and hiring decisions into a single unstructured data blob. 

This platform enforces a **strict ontological separation** between four fundamentally distinct categories of recruitment information:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       DOMAIN ONTOLOGY BOUNDARIES                            │
├───────────────────┬───────────────────────────────────┬─────────────────────┤
│ Category          │ Description                       │ Domain Entity       │
├───────────────────┼───────────────────────────────────┼─────────────────────┤
│ 1. EXTRACTED FACT │ Objective, verifiable statements  │ CandidateFact       │
│                   │ extracted verbatim from the CV    │ CandidateDocument   │
├───────────────────┼───────────────────────────────────┼─────────────────────┤
│ 2. AI ANALYSIS    │ Synthesized comparisons against   │ CriterionAssessment │
│                   │ job criteria (FOUND / NOT_FOUND)  │ Executive Summary   │
├───────────────────┼───────────────────────────────────┼─────────────────────┤
│ 3. HUMAN NOTE     │ Subjective qualitative commentary │ Note                │
│                   │ authored by hiring team members   │ Override Notes      │
├───────────────────┼───────────────────────────────────┼─────────────────────┤
│ 4. HUMAN DECISION │ Formal pipeline stage advancement │ Candidate.status    │
│                   │ and hiring outcomes               │ Interview           │
└───────────────────┴───────────────────────────────────┴─────────────────────┘
```

> **Hard Constraint**: An AI assessment must NEVER overwrite an extracted fact, and an AI analysis must NEVER automatically trigger a human decision.

---

## 2. Core Domain Entities & Specifications

### 2.1 `Job`
- **Purpose**: Represents an open technical recruitment position with specific qualification requirements.
- **MVP Status**: **MANDATORY (MVP)**
- **Important Fields**:
  - `id`: UUID (Primary Key)
  - `title`: String (e.g., "Lead Fullstack & AI Automation Engineer")
  - `department`: String (e.g., "Engineering")
  - `location`: String (e.g., "Paris, France / Hybrid")
  - `description`: Text (Full role description and context)
  - `status`: Enum (`DRAFT`, `OPEN`, `CLOSED`)
  - `createdAt`: DateTime
  - `updatedAt`: DateTime
- **Relationships**:
  - Has many `JobCriterion` (1:N)
  - Has many `Candidate` submissions (1:N)

### 2.2 `JobCriterion`
- **Purpose**: An individual technical competency, framework, or experience required or preferred for the job.
- **MVP Status**: **MANDATORY (MVP)**
- **Important Fields**:
  - `id`: UUID (Primary Key)
  - `jobId`: UUID (Foreign Key -> Job)
  - `title`: String (e.g., "3+ years experience with Next.js & TypeScript")
  - `category`: Enum (`TECHNICAL_SKILL`, `AUTOMATION`, `ARCHITECTURE`, `EXPERIENCE`, `LANGUAGE`)
  - `importance`: Enum (`REQUIRED`, `PREFERRED`)
  - `createdAt`: DateTime
- **Relationships**:
  - Belongs to `Job` (N:1)
  - Has many `CriterionAssessment` records (1:N)

### 2.3 `Candidate`
- **Purpose**: The central candidate identity undergoing recruitment evaluation.
- **MVP Status**: **MANDATORY (MVP)**
- **Important Fields**:
  - `id`: UUID (Primary Key)
  - `jobId`: UUID (Foreign Key -> Job)
  - `fullName`: String
  - `email`: String (Normalized for duplicate checking)
  - `phone`: String (Optional)
  - `location`: String (Optional)
  - `pipelineStatus`: Enum (`NEW`, `TO_REVIEW`, `INTERVIEW`, `DECISION`) — *Updated exclusively by human recruiters*
  - `hiringDecision`: Enum (`PENDING`, `OFFER_EXTENDED`, `HIRED`, `REJECTED`, `WITHDRAWN`) — *Updated exclusively by human recruiters*
  - `isDuplicate`: Boolean (Flag set during ingestion check)
  - `duplicateOfCandidateId`: UUID (Optional reference to earlier candidate record)
  - `factualSummary`: Text (AI-generated neutral career synthesis)
  - `retentionExpiresAt`: DateTime (Configurable GDPR expiration timestamp)
  - `createdAt`: DateTime
  - `updatedAt`: DateTime
- **Prohibited Fields**: `score`, `matchScore`, `rating`, `percentageFit`, `algorithmicRank`.
- **Relationships**:
  - Belongs to `Job` (N:1)
  - Has many `CandidateDocument` (1:N)
  - Has many `CandidateFact` (1:N)
  - Has many `CriterionAssessment` (1:N)
  - Has many `Interview` (1:N)
  - Has many `Note` (1:N)
  - Has many `WorkflowEvent` (1:N)
  - Has one `CandidateConsent` (1:1)

### 2.4 `CandidateDocument`
- **Purpose**: Metadata and raw text representation of the uploaded CV document.
- **MVP Status**: **MANDATORY (MVP)**
- **Important Fields**:
  - `id`: UUID (Primary Key)
  - `candidateId`: UUID (Foreign Key -> Candidate)
  - `fileKey`: String (S3 object key: `cvs/{candidateId}/{uuid}.pdf`)
  - `fileName`: String (Original file name, e.g., `Alex_Dupont_CV.pdf`)
  - `mimeType`: String (`application/pdf` or `application/vnd.openxmlformats-officedocument.wordprocessingml.document`)
  - `fileSize`: Integer (Byte count, max 10MB)
  - `rawText`: Text (Raw text extracted via `pdf-parse`)
  - `parsingStatus`: Enum (`PENDING`, `SUCCESS`, `FAILED_EMPTY`, `FAILED_CORRUPT`)
  - `createdAt`: DateTime
- **Relationships**:
  - Belongs to `Candidate` (N:1, with cascade deletion)

### 2.5 `CandidateFact`
- **Purpose**: Discrete, verified factual unit parsed directly from the CV text.
- **MVP Status**: **MANDATORY (MVP)**
- **Important Fields**:
  - `id`: UUID (Primary Key)
  - `candidateId`: UUID (Foreign Key -> Candidate)
  - `factType`: Enum (`EXPERIENCE`, `EDUCATION`, `SKILL`, `PROJECT`, `CERTIFICATION`, `LANGUAGE`)
  - `title`: String (e.g., "Fullstack Tech Lead", "M.Sc. Computer Science")
  - `organization`: String (e.g., "Acme Corp", "INSA Lyon")
  - `startDate`: String (Optional, e.g., "2021-09")
  - `endDate`: String (Optional, e.g., "2024-03" or "Present")
  - `description`: Text (Detailed description as stated in the CV)
  - `sourceEvidence`: Text (Verbatim quotation from the document)
  - `isVerifiedByHuman`: Boolean (Default: `false`, flips to `true` when recruiter confirms)
  - `createdAt`: DateTime
- **Relationships**:
  - Belongs to `Candidate` (N:1, with cascade deletion)

### 2.6 `CriterionAssessment`
- **Purpose**: Mapping of a specific `JobCriterion` against candidate evidence.
- **MVP Status**: **MANDATORY (MVP)**
- **Important Fields**:
  - `id`: UUID (Primary Key)
  - `candidateId`: UUID (Foreign Key -> Candidate)
  - `criterionId`: UUID (Foreign Key -> JobCriterion)
  - `status`: Enum (`FOUND`, `NOT_FOUND`, `UNCLEAR`)
  - `evidenceQuote`: Text (Verbatim quotation proving presence, or null)
  - `reasoning`: Text (Objective explanation of why it was categorized as such)
  - `isHumanOverridden`: Boolean (Default: `false`)
  - `humanOverrideNotes`: Text (Recruiter justification if status is manually altered)
  - `createdAt`: DateTime
  - `updatedAt`: DateTime
- **Relationships**:
  - Belongs to `Candidate` (N:1, with cascade deletion)
  - Belongs to `JobCriterion` (N:1)

### 2.7 `Interview`
- **Purpose**: Record of a scheduled recruitment interview meeting.
- **MVP Status**: **MANDATORY (MVP)**
- **Important Fields**:
  - `id`: UUID (Primary Key)
  - `candidateId`: UUID (Foreign Key -> Candidate)
  - `title`: String (e.g., "Technical Architecture Interview")
  - `scheduledAt`: DateTime
  - `durationMinutes`: Integer (e.g., 45)
  - `format`: Enum (`SCREENING`, `TECHNICAL`, `FINAL`)
  - `meetingUrl`: String (e.g., Google Meet link)
  - `status`: Enum (`SCHEDULED`, `COMPLETED`, `CANCELLED`, `DECLINED`)
  - `createdAt`: DateTime
  - `updatedAt`: DateTime
- **Relationships**:
  - Belongs to `Candidate` (N:1)
  - Has many `InterviewParticipant` (1:N)

### 2.8 `InterviewParticipant`
- **Purpose**: Attendee listed on an interview schedule.
- **MVP Status**: **MANDATORY (MVP)**
- **Important Fields**:
  - `id`: UUID (Primary Key)
  - `interviewId`: UUID (Foreign Key -> Interview)
  - `email`: String
  - `name`: String
  - `role`: Enum (`INTERVIEWER`, `CANDIDATE`, `ORGANIZER`)
- **Relationships**:
  - Belongs to `Interview` (N:1, with cascade deletion)

### 2.9 `Note`
- **Purpose**: Private qualitative recruiter observations and evaluation notes.
- **MVP Status**: **MANDATORY (MVP)**
- **Important Fields**:
  - `id`: UUID (Primary Key)
  - `candidateId`: UUID (Foreign Key -> Candidate)
  - `authorName`: String (Recruiter name)
  - `content`: Text (Human commentary)
  - `createdAt`: DateTime
  - `updatedAt`: DateTime
- **Relationships**:
  - Belongs to `Candidate` (N:1, with cascade deletion)

### 2.10 `WorkflowEvent`
- **Purpose**: Operational trace of external automations (n8n webhooks, email drafts, reminders).
- **MVP Status**: **MANDATORY (MVP)**
- **Important Fields**:
  - `id`: UUID (Primary Key)
  - `candidateId`: UUID (Foreign Key -> Candidate)
  - `workflowType`: Enum (`APPLICATION_INGESTION`, `INTERVIEW_SCHEDULED`, `SLA_REMINDER`)
  - `status`: Enum (`PENDING_HUMAN_APPROVAL`, `DISPATCHED`, `COMPLETED`, `FAILED`)
  - `payload`: JSON (Serialized event data, drafted subject & body)
  - `createdAt`: DateTime
- **Relationships**:
  - Belongs to `Candidate` (N:1, with cascade deletion)

### 2.11 `CandidateConsent`
- **Purpose**: GDPR legal processing record tracking applicant consent.
- **MVP Status**: **MANDATORY (MVP)**
- **Important Fields**:
  - `id`: UUID (Primary Key)
  - `candidateId`: UUID (Foreign Key -> Candidate, Unique)
  - `hasConsented`: Boolean
  - `consentSource`: String (e.g., "Direct Recruiter Upload")
  - `consentedAt`: DateTime
- **Relationships**:
  - Belongs to `Candidate` (1:1, with cascade deletion)

### 2.12 `AuditEvent`
- **Purpose**: Non-repudiation audit trail for sensitive mutations (views, overrides, purges).
- **MVP Status**: **MANDATORY (MVP)**
- **Important Fields**:
  - `id`: UUID (Primary Key)
  - `actorEmail`: String
  - `action`: String (e.g., `CANDIDATE_PURGED`, `CRITERIA_OVERRIDDEN`, `EMAIL_APPROVED`)
  - `targetEntity`: String
  - `targetId`: String
  - `metadata`: JSON
  - `timestamp`: DateTime

---

## 3. Entity Classification Summary

| Entity | Category | MVP Inclusion | Human vs. AI Authority |
| :--- | :--- | :---: | :--- |
| `Job` | Business Context | **YES** | 100% Human Created |
| `JobCriterion` | Business Context | **YES** | 100% Human Created |
| `Candidate` | Core Aggregate | **YES** | Human Controls Status & Decision |
| `CandidateDocument` | Asset / Raw Text | **YES** | Automated Parser |
| `CandidateFact` | Extracted Fact | **YES** | AI Extracts, Human Can Correct |
| `CriterionAssessment`| AI Analysis | **YES** | AI Suggests, Human Can Override |
| `Interview` | Scheduling | **YES** | 100% Human Scheduled |
| `InterviewParticipant`| Scheduling | **YES** | 100% Human Assigned |
| `Note` | Human Note | **YES** | 100% Human Authored |
| `WorkflowEvent` | Automation State | **YES** | Automation Prepares, Human Approves Outbound |
| `CandidateConsent` | Compliance | **YES** | Deterministic Compliance Flag |
| `AuditEvent` | Compliance | **YES** | System Automated Log |
