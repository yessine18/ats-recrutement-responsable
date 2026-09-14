# Conception de la Base de Données (Database Design)

> **Document Status**: RELATIONAL SCHEMA SPECIFICATION  
> **Source of Truth Reference**: [`PROJECT_SPEC.md`](./PROJECT_SPEC.md) & [`DOMAIN_MODEL.md`](./DOMAIN_MODEL.md)  
> **Target Database Engine**: PostgreSQL 15+ (Managed via Prisma ORM)

---

## 1. Design Invariants & Conventions

1. **Primary Keys**: Universally use UUIDv4 (`gen_random_uuid()` or `@default(uuid())`) to prevent enumeration attacks and facilitate distributed record creation.
2. **Timestamps**: All mutable entities track `createdAt` (`@default(now())`) and `updatedAt` (`@updatedAt`).
3. **Cascading Erasure (`onDelete: Cascade`)**: In compliance with GDPR Right to Erasure (`FR-13` / `CASE-05`), deleting a `Candidate` must atomically cascade delete all associated `CandidateDocument`, `CandidateFact`, `CriterionAssessment`, `Interview`, `Note`, `WorkflowEvent`, and `CandidateConsent` records.
4. **Zero Global Score Invariant**: The schema contains zero columns for numerical ratings, match scores, or fit percentages.
5. **Assessment States**: Criteria assessments strictly evaluate to the enum `FOUND`, `NOT_FOUND`, or `UNCLEAR`.

---

## 2. Enumerations

```prisma
enum JobStatus {
  DRAFT
  OPEN
  CLOSED
}

enum CriterionCategory {
  TECHNICAL_SKILL
  AUTOMATION
  ARCHITECTURE
  EXPERIENCE
  LANGUAGE
}

enum CriterionImportance {
  REQUIRED
  PREFERRED
}

enum PipelineStatus {
  NEW
  TO_REVIEW
  INTERVIEW
  DECISION
}

enum HiringDecision {
  PENDING
  OFFER_EXTENDED
  HIRED
  REJECTED
  WITHDRAWN
}

enum DocumentParsingStatus {
  PENDING
  SUCCESS
  FAILED_EMPTY
  FAILED_CORRUPT
}

enum FactType {
  EXPERIENCE
  EDUCATION
  SKILL
  PROJECT
  CERTIFICATION
  LANGUAGE
}

enum AssessmentStatus {
  FOUND
  NOT_FOUND
  UNCLEAR
}

enum InterviewFormat {
  SCREENING
  TECHNICAL
  FINAL
}

enum InterviewStatus {
  SCHEDULED
  COMPLETED
  CANCELLED
  DECLINED
}

enum ParticipantRole {
  INTERVIEWER
  CANDIDATE
  ORGANIZER
}

enum WorkflowType {
  APPLICATION_INGESTION
  INTERVIEW_SCHEDULED
  SLA_REMINDER
}

enum WorkflowStatus {
  PENDING_HUMAN_APPROVAL
  DISPATCHED
  COMPLETED
  FAILED
}
```

---

## 3. Relational Table Specifications

### 3.1 `jobs`
| Column | Type | Constraints / Attributes | Description |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PK, `@default(uuid())` | Unique job identifier |
| `title` | VARCHAR(255) | NOT NULL | Job opening title |
| `department` | VARCHAR(100) | NOT NULL | Engineering, Product, etc. |
| `location` | VARCHAR(150) | NOT NULL | Paris, Hybrid, Remote, etc. |
| `description` | TEXT | NOT NULL | Complete job description |
| `status` | `JobStatus` | NOT NULL, DEFAULT `'OPEN'` | Pipeline availability |
| `createdAt` | TIMESTAMPTZ | NOT NULL, DEFAULT `now()` | Creation timestamp |
| `updatedAt` | TIMESTAMPTZ | NOT NULL | Update timestamp |

- **Indexes**: `INDEX idx_jobs_status (status)`

---

### 3.2 `job_criteria`
| Column | Type | Constraints / Attributes | Description |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PK, `@default(uuid())` | Unique criterion identifier |
| `jobId` | UUID | FK -> `jobs.id` ON DELETE CASCADE | Parent job reference |
| `title` | VARCHAR(255) | NOT NULL | Specific skill or experience |
| `category` | `CriterionCategory`| NOT NULL | Technical, Automation, etc. |
| `importance` | `CriterionImportance`| NOT NULL, DEFAULT `'REQUIRED'`| Required vs. Preferred |
| `createdAt` | TIMESTAMPTZ | NOT NULL, DEFAULT `now()` | Creation timestamp |

- **Indexes**: `INDEX idx_job_criteria_job_id (jobId)`

---

### 3.3 `candidates`
| Column | Type | Constraints / Attributes | Description |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PK, `@default(uuid())` | Unique candidate identifier |
| `jobId` | UUID | FK -> `jobs.id` ON DELETE RESTRICT | Target job opening |
| `fullName` | VARCHAR(255) | NOT NULL | Candidate full name |
| `email` | VARCHAR(255) | NOT NULL | Primary contact email |
| `phone` | VARCHAR(50) | NULL | Optional telephone number |
| `location` | VARCHAR(150) | NULL | Candidate geographic location |
| `pipelineStatus` | `PipelineStatus` | NOT NULL, DEFAULT `'NEW'` | Current recruitment stage |
| `hiringDecision` | `HiringDecision` | NOT NULL, DEFAULT `'PENDING'` | Final human decision |
| `isDuplicate` | BOOLEAN | NOT NULL, DEFAULT `false` | Duplicate detection flag |
| `duplicateOfId` | UUID | NULL, FK -> `candidates.id` | Prior candidate if duplicate |
| `factualSummary` | TEXT | NULL | AI objective career summary |
| `retentionExpiresAt` | TIMESTAMPTZ | NOT NULL | GDPR 24-month retention gate |
| `createdAt` | TIMESTAMPTZ | NOT NULL, DEFAULT `now()` | Application receipt timestamp |
| `updatedAt` | TIMESTAMPTZ | NOT NULL | Update timestamp |

- **Indexes**:
  - `INDEX idx_candidates_job_id (jobId)`
  - `INDEX idx_candidates_email (email)`
  - `INDEX idx_candidates_pipeline_status (pipelineStatus)`
  - `INDEX idx_candidates_retention (retentionExpiresAt)`

---

### 3.4 `candidate_documents`
| Column | Type | Constraints / Attributes | Description |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PK, `@default(uuid())` | Unique document identifier |
| `candidateId` | UUID | FK -> `candidates.id` ON DELETE CASCADE | Parent candidate |
| `fileKey` | VARCHAR(500) | NOT NULL, UNIQUE | Private S3 object storage key |
| `fileName` | VARCHAR(255) | NOT NULL | Original uploaded filename |
| `mimeType` | VARCHAR(100) | NOT NULL | `application/pdf`, etc. |
| `fileSize` | INTEGER | NOT NULL | Byte length of file |
| `rawText` | TEXT | NOT NULL | Extracted textual content |
| `parsingStatus` | `DocumentParsingStatus` | NOT NULL, DEFAULT `'PENDING'` | State of text extractor |
| `parsingError` | TEXT | NULL | Error details if failed |
| `createdAt` | TIMESTAMPTZ | NOT NULL, DEFAULT `now()` | Ingestion timestamp |

- **Indexes**: `INDEX idx_documents_candidate_id (candidateId)`

---

### 3.5 `candidate_facts`
| Column | Type | Constraints / Attributes | Description |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PK, `@default(uuid())` | Unique fact identifier |
| `candidateId` | UUID | FK -> `candidates.id` ON DELETE CASCADE | Parent candidate |
| `factType` | `FactType` | NOT NULL | Experience, Education, Skill |
| `title` | VARCHAR(255) | NOT NULL | Role title, degree, skill name |
| `organization` | VARCHAR(255) | NULL | Company or institution name |
| `startDate` | VARCHAR(50) | NULL | Explicitly stated start date |
| `endDate` | VARCHAR(50) | NULL | Explicitly stated end date |
| `description` | TEXT | NULL | Associated details from CV |
| `sourceEvidence` | TEXT | NOT NULL | Exact verbatim quote from CV |
| `isVerifiedByHuman` | BOOLEAN | NOT NULL, DEFAULT `false` | Human confirmation flag |
| `createdAt` | TIMESTAMPTZ | NOT NULL, DEFAULT `now()` | Extraction timestamp |

- **Indexes**: `INDEX idx_facts_candidate_id (candidateId)`

---

### 3.6 `criterion_assessments`
| Column | Type | Constraints / Attributes | Description |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PK, `@default(uuid())` | Unique assessment identifier |
| `candidateId` | UUID | FK -> `candidates.id` ON DELETE CASCADE | Parent candidate |
| `criterionId` | UUID | FK -> `job_criteria.id` ON DELETE CASCADE | Assessed job criterion |
| `status` | `AssessmentStatus`| NOT NULL | `FOUND`, `NOT_FOUND`, `UNCLEAR` |
| `evidenceQuote` | TEXT | NULL | Verbatim quote proving match |
| `reasoning` | TEXT | NOT NULL | Objective mapping explanation |
| `isHumanOverridden` | BOOLEAN | NOT NULL, DEFAULT `false` | Human override indicator |
| `humanOverrideNotes`| TEXT | NULL | Recruiter justification notes |
| `createdAt` | TIMESTAMPTZ | NOT NULL, DEFAULT `now()` | Assessment timestamp |
| `updatedAt` | TIMESTAMPTZ | NOT NULL | Modification timestamp |

- **Indexes**:
  - `INDEX idx_assessments_candidate_id (candidateId)`
  - `INDEX idx_assessments_criterion_id (criterionId)`
  - `UNIQUE CONSTRAINT uq_candidate_criterion (candidateId, criterionId)`

---

### 3.7 `interviews`
| Column | Type | Constraints / Attributes | Description |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PK, `@default(uuid())` | Unique interview identifier |
| `candidateId` | UUID | FK -> `candidates.id` ON DELETE CASCADE | Candidate attending |
| `title` | VARCHAR(255) | NOT NULL | Meeting title |
| `scheduledAt` | TIMESTAMPTZ | NOT NULL | Meeting start timestamp |
| `durationMinutes`| INTEGER | NOT NULL, DEFAULT `45` | Meeting duration |
| `format` | `InterviewFormat` | NOT NULL, DEFAULT `'TECHNICAL'` | Screening, Technical, Final |
| `meetingUrl` | VARCHAR(500) | NULL | Video call link |
| `status` | `InterviewStatus` | NOT NULL, DEFAULT `'SCHEDULED'` | Lifecycle status |
| `createdAt` | TIMESTAMPTZ | NOT NULL, DEFAULT `now()` | Booking timestamp |
| `updatedAt` | TIMESTAMPTZ | NOT NULL | Modification timestamp |

- **Indexes**: `INDEX idx_interviews_candidate_id (candidateId)`

---

### 3.8 `interview_participants`
| Column | Type | Constraints / Attributes | Description |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PK, `@default(uuid())` | Unique participant record |
| `interviewId` | UUID | FK -> `interviews.id` ON DELETE CASCADE | Parent interview |
| `email` | VARCHAR(255) | NOT NULL | Attendee email |
| `name` | VARCHAR(255) | NOT NULL | Attendee display name |
| `role` | `ParticipantRole` | NOT NULL, DEFAULT `'INTERVIEWER'` | Role in the meeting |

- **Indexes**: `INDEX idx_participants_interview_id (interviewId)`

---

### 3.9 `notes`
| Column | Type | Constraints / Attributes | Description |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PK, `@default(uuid())` | Unique note identifier |
| `candidateId` | UUID | FK -> `candidates.id` ON DELETE CASCADE | Subject candidate |
| `authorName` | VARCHAR(255) | NOT NULL | Recruiter name |
| `content` | TEXT | NOT NULL | Private internal notes |
| `createdAt` | TIMESTAMPTZ | NOT NULL, DEFAULT `now()` | Entry timestamp |
| `updatedAt` | TIMESTAMPTZ | NOT NULL | Modification timestamp |

- **Indexes**: `INDEX idx_notes_candidate_id (candidateId)`

---

### 3.10 `workflow_events`
| Column | Type | Constraints / Attributes | Description |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PK, `@default(uuid())` | Unique event record |
| `candidateId` | UUID | FK -> `candidates.id` ON DELETE CASCADE | Target candidate |
| `workflowType` | `WorkflowType` | NOT NULL | Ingestion, Interview, SLA |
| `status` | `WorkflowStatus`| NOT NULL, DEFAULT `'PENDING_HUMAN_APPROVAL'` | Execution state |
| `payload` | JSONB | NOT NULL | Event data / drafted email |
| `createdAt` | TIMESTAMPTZ | NOT NULL, DEFAULT `now()` | Trigger timestamp |

- **Indexes**: `INDEX idx_workflow_events_candidate_id (candidateId)`

---

### 3.11 `candidate_consents`
| Column | Type | Constraints / Attributes | Description |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PK, `@default(uuid())` | Unique consent record |
| `candidateId` | UUID | UNIQUE, FK -> `candidates.id` ON DELETE CASCADE | 1:1 Candidate reference |
| `hasConsented` | BOOLEAN | NOT NULL, DEFAULT `true` | Legal processing consent |
| `consentSource`| VARCHAR(100) | NOT NULL | Application method |
| `consentedAt` | TIMESTAMPTZ | NOT NULL, DEFAULT `now()` | Consent timestamp |

---

### 3.12 `audit_events`
| Column | Type | Constraints / Attributes | Description |
| :--- | :--- | :--- | :--- |
| `id` | UUID | PK, `@default(uuid())` | Unique audit log entry |
| `actorEmail` | VARCHAR(255) | NOT NULL | Operator identity |
| `action` | VARCHAR(100) | NOT NULL | `PURGE`, `OVERRIDE`, etc. |
| `targetEntity` | VARCHAR(100) | NOT NULL | `Candidate`, `Assessment` |
| `targetId` | VARCHAR(100) | NOT NULL | Affected entity ID |
| `metadata` | JSONB | NULL | Operational context |
| `timestamp` | TIMESTAMPTZ | NOT NULL, DEFAULT `now()` | Immutable event timestamp |

- **Indexes**:
  - `INDEX idx_audit_target (targetEntity, targetId)`
  - `INDEX idx_audit_timestamp (timestamp)`
