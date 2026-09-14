# Spécification du Contrat API (API Contract)

> **Document Status**: REST & ACTION CONTRACT SPECIFICATION  
> **Source of Truth Reference**: [`PROJECT_SPEC.md`](./PROJECT_SPEC.md) & [`DATABASE_DESIGN.md`](./DATABASE_DESIGN.md)  
> **Format**: Next.js App Router Route Handlers (`src/app/api/*`) & Server Actions

---

## 1. Global API Standards

- **Content-Type**: `application/json` (except file uploads which use `multipart/form-data`).
- **Validation**: Strict server-side Zod validation on every request body, query parameter, and path variable.
- **Error Format**: All errors return a standardized JSON structure:
  ```json
  {
    "success": false,
    "error": {
      "code": "VALIDATION_ERROR | NOT_FOUND | INTERNAL_ERROR",
      "message": "Human-readable description",
      "details": []
    }
  }
  ```
- **Authentication**: For MVP demonstration purposes, recruiter identity is simulated via session header `x-recruiter-email` (defaulting to `recruiter@zen.com`).

---

## 2. Endpoints Specification

### 2.1 Job Management

#### `POST /api/jobs`
- **Purpose**: Create a new recruitment position with required and preferred criteria.
- **Request Body**:
  ```json
  {
    "title": "Lead Fullstack & AI Automation Engineer",
    "department": "Engineering",
    "location": "Paris, France (Hybrid)",
    "description": "Seeking an engineer to build scalable Next.js applications and n8n workflows.",
    "criteria": [
      { "title": "3+ years Next.js / TypeScript", "category": "TECHNICAL_SKILL", "importance": "REQUIRED" },
      { "title": "n8n workflow orchestration", "category": "AUTOMATION", "importance": "REQUIRED" },
      { "title": "Docker containerization", "category": "ARCHITECTURE", "importance": "PREFERRED" }
    ]
  }
  ```
- **Validation**: Title length 3–255 chars; criteria array must have >= 1 item; importance must be `REQUIRED` or `PREFERRED`.
- **Response**: `201 Created`
  ```json
  {
    "success": true,
    "data": { "id": "uuid", "title": "...", "status": "OPEN", "criteria": [...] }
  }
  ```
- **Errors**: `400 Bad Request` (Zod error).
- **Side Effects**: Inserts 1 `Job` record and N `JobCriterion` records atomically.

#### `GET /api/jobs`
- **Purpose**: Retrieve list of active and closed jobs with candidate pipeline distribution counts.
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "data": [
      {
        "id": "uuid",
        "title": "Lead Fullstack & AI Automation Engineer",
        "status": "OPEN",
        "candidateCounts": { "NEW": 2, "TO_REVIEW": 4, "INTERVIEW": 1, "DECISION": 0 }
      }
    ]
  }
  ```

#### `GET /api/jobs/:id`
- **Purpose**: Retrieve single job opening including full description and criteria list.
- **Response**: `200 OK` or `404 Not Found`.

---

### 2.2 Candidate Ingestion & Pipeline

#### `POST /api/candidates`
- **Purpose**: Primary ingestion endpoint. Receives candidate CV, uploads to S3, extracts text, triggers duplicate check, runs AI extraction, and creates pipeline record.
- **Content-Type**: `multipart/form-data`
- **Request Fields**:
  - `jobId`: String (UUID)
  - `cvFile`: Binary File (PDF / DOCX, max 10MB)
  - `fullName`: String (Optional fallback)
  - `email`: String (Optional fallback)
- **Validation**: `jobId` must exist; `cvFile` MIME must be PDF/DOCX; file size <= 10MB.
- **Response**: `201 Created`
  ```json
  {
    "success": true,
    "data": {
      "candidateId": "uuid",
      "fullName": "Alexandre Dupont",
      "email": "alex.dupont@example.com",
      "pipelineStatus": "NEW",
      "isDuplicate": false,
      "parsingStatus": "SUCCESS"
    }
  }
  ```
- **Errors**: `400 Bad Request` (Invalid file type/size), `422 Unprocessable Entity` (Empty text - CASE-01).
- **Side Effects**: Uploads binary to S3, inserts `CandidateDocument`, inserts `Candidate`, runs AI-01, dispatches n8n W1 webhook.

#### `GET /api/candidates`
- **Purpose**: Search and filter candidates by `jobId` and `pipelineStatus`.
- **Query Params**: `jobId` (optional), `status` (optional), `search` (optional).
- **Response**: `200 OK` array of candidate cards.

#### `GET /api/candidates/:id`
- **Purpose**: Fetch complete Candidate Dossier bundle.
- **Response**: `200 OK`
  ```json
  {
    "success": true,
    "data": {
      "id": "uuid",
      "fullName": "Alexandre Dupont",
      "email": "alex.dupont@example.com",
      "pipelineStatus": "TO_REVIEW",
      "isDuplicate": false,
      "factualSummary": "Fullstack developer with 4 years...",
      "document": { "fileName": "cv.pdf", "signedUrl": "https://s3.bucket/presigned?..." },
      "facts": [
        { "id": "uuid", "factType": "SKILL", "title": "Next.js", "sourceEvidence": "Built apps with Next.js 14..." }
      ],
      "criteriaAssessments": [
        { "criterionId": "uuid", "title": "Next.js", "status": "FOUND", "evidenceQuote": "..." }
      ],
      "suggestedQuestions": [
        { "targetCriterion": "Docker", "questionText": "How have you approached containerization?" }
      ],
      "notes": [...]
    }
  }
  ```
- **Errors**: `404 Not Found`.

#### `PATCH /api/candidates/:id/status`
- **Purpose**: Recruiter manual advancement of recruitment pipeline stage.
- **Request Body**:
  ```json
  { "status": "INTERVIEW" }
  ```
- **Validation**: Enforce enum (`NEW`, `TO_REVIEW`, `INTERVIEW`, `DECISION`).
- **Response**: `200 OK` with updated candidate.
- **Side Effects**: Logs `AuditEvent` with recruiter identity and timestamp.

---

### 2.3 AI Operations & Human Overrides

#### `POST /api/candidates/:id/extract`
- **Purpose**: Re-trigger AI-01 Fact Extraction on an existing stored CV document.
- **Response**: `200 OK` with refreshed `CandidateFact` records.

#### `POST /api/candidates/:id/analyze`
- **Purpose**: Re-evaluate candidate facts against current job criteria (AI-02).
- **Response**: `200 OK` with updated `CriterionAssessment` records.

#### `PATCH /api/criteria-assessments/:id`
- **Purpose**: Recruiter manual override of an AI criterion evaluation.
- **Request Body**:
  ```json
  {
    "status": "FOUND",
    "humanOverrideNotes": "Candidate confirmed hands-on Docker experience in telephone screening."
  }
  ```
- **Response**: `200 OK` with updated record and `isHumanOverridden: true`.
- **Side Effects**: Logs `AuditEvent`.

---

### 2.4 Interview Planning & Workflows

#### `POST /api/interviews`
- **Purpose**: Schedule an interview meeting and dispatch n8n Workflow 2.
- **Request Body**:
  ```json
  {
    "candidateId": "uuid",
    "title": "Technical Assessment Interview",
    "scheduledAt": "2026-09-20T14:00:00Z",
    "durationMinutes": 45,
    "format": "TECHNICAL",
    "meetingUrl": "https://meet.google.com/xyz-abcd-efg",
    "participantEmails": ["recruiter@zen.com", "tech-lead@zen.com", "alex.dupont@example.com"]
  }
  ```
- **Validation**: Date must be in future; duration >= 15; participantEmails must contain >= 1 valid email.
- **Response**: `201 Created` with `Interview` record.
- **Side Effects**: Emits webhook to n8n W2 (`/webhook/interview-scheduled`).

---

### 2.5 Human-in-the-Loop Communication Approval

#### `POST /api/communications/:workflowEventId/approve`
- **Purpose**: Recruiter authorization gate for outbound candidate emails.
- **Request Body**:
  ```json
  {
    "recipientEmail": "alex.dupont@example.com",
    "subject": "Suivi de votre candidature - ZEN Technologies",
    "body": "Bonjour Alexandre, nous faisons suite..."
  }
  ```
- **Response**: `200 OK` with status updated to `DISPATCHED`.
- **Enforcement**: This is the ONLY mechanism through which an email can be released.

---

### 2.6 Privacy, Export & Erasure (GDPR)

#### `GET /api/candidates/:id/export`
- **Purpose**: GDPR data portability export (`FR-13`).
- **Response**: `200 OK` with `Content-Disposition: attachment; filename="candidate-export-[id].json"` containing complete normalized JSON payload of all facts, documents, assessments, and notes.

#### `DELETE /api/candidates/:id`
- **Purpose**: GDPR Right to Erasure (`CASE-05` / `FR-13`).
- **Request Body**: `{ "confirm": true }`
- **Response**: `204 No Content`.
- **Side Effects**: Deletes S3 binary documents, cascade deletes all database rows, inserts anonymized `AuditEvent`.
