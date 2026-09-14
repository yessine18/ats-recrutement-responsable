# Spécification des Intégrations Externes (Integrations)

> **Document Status**: EXTERNAL INTEGRATION SPECIFICATION  
> **Source of Truth Reference**: [`PROJECT_SPEC.md`](./PROJECT_SPEC.md) & [`ARCHITECTURE.md`](./ARCHITECTURE.md)  
> **Phase**: PHASE 2 — ARCHITECTURE + PROJECT SKELETON

---

## 1. OpenAI API Integration

- **Responsibility**: Provides LLM capabilities for structured fact extraction (`AI-01`), criteria analysis (`AI-02`), neutral factual summary (`AI-03`), and grounded interview question generation (`AI-04`).
- **Authentication Method**: Bearer token authentication via HTTP header (`Authorization: Bearer $OPENAI_API_KEY`).
- **Environment Variables**:
  - `OPENAI_API_KEY`: Secret API key (Never exposed to client).
  - `OPENAI_MODEL`: Model identifier (Default: `gpt-4o-mini`).
- **Expected Inputs**: Structured system prompt, developer instructions, candidate text/facts, and strict JSON Schema.
- **Expected Outputs**: Validated JSON payload conforming to the provided schema.
- **Failure Behavior**:
  - Timeout after 25s.
  - Automatic retry with exponential backoff on HTTP 429/503 (max 2 retries).
  - On persistent failure: Logs error context (without PII), flags record as `PARSING_ERROR`, and leaves candidate record intact for manual recruiter entry.

---

## 2. S3-Compatible Object Storage Integration

- **Responsibility**: Secure, private binary storage for candidate CV documents (PDF/DOCX). Generates short-lived presigned download URLs for recruiter viewing and handles permanent binary deletion upon GDPR erasure.
- **Provider Support**: AWS S3, MinIO (local dev / Docker), or Cloudflare R2.
- **Authentication Method**: AWS Signature Version 4 via Access Key ID & Secret Access Key.
- **Environment Variables**:
  - `S3_ENDPOINT`: Endpoint URL (e.g., `http://localhost:9000` for MinIO or `https://s3.amazonaws.com`).
  - `S3_REGION`: Region identifier (e.g., `eu-west-3` or `us-east-1`).
  - `S3_BUCKET_NAME`: Target private bucket (e.g., `ats-candidate-cvs`).
  - `S3_ACCESS_KEY`: Access key credential.
  - `S3_SECRET_KEY`: Secret access key credential.
  - `S3_FORCE_PATH_STYLE`: Boolean flag (`true` for local MinIO).
- **Expected Inputs**: File stream, MIME type, unique object key (`cvs/{candidateId}/{uuid}.pdf`).
- **Expected Outputs**: Confirmed upload metadata; presigned GET URL with 15-minute expiration window.
- **Failure Behavior**: Upload failures return HTTP 500 to the client with a retry prompt. No orphan candidate database records are created if the storage upload fails.

---

## 3. n8n Workflow Automation Integration

- **Responsibility**: External orchestration of the 3 business workflows:
  - `W1 — Candidature reçue`: Ingestion notification and duplicate alerting.
  - `W2 — Entretien planifié`: Calendar invite dispatch, J-1 reminder scheduling, and post-interview feedback task creation.
  - `W3 — Délai dépassé`: 5-day inactivity SLA monitoring and follow-up draft creation.
- **Authentication Method**: Signed shared secret webhook header (`x-n8n-webhook-secret: $N8N_WEBHOOK_SECRET`).
- **Environment Variables**:
  - `N8N_WEBHOOK_BASE_URL`: Base URL of the n8n instance (e.g., `http://localhost:5678/webhook`).
  - `N8N_WEBHOOK_SECRET`: Shared secret for payload signing.
- **Expected Inputs**: Standardized JSON webhook event payloads emitted by Next.js:
  ```json
  {
    "eventId": "uuid",
    "eventType": "INTERVIEW_SCHEDULED",
    "timestamp": "2026-09-14T12:00:00Z",
    "candidateId": "uuid",
    "payload": { ... }
  }
  ```
- **Expected Outputs**: HTTP 200/202 acknowledgment from n8n; callback to Next.js API for drafted follow-up messages.
- **Failure Behavior**: If n8n is unreachable, Next.js logs the failure and updates `WorkflowEvent` status to `FAILED`. Core recruitment operations (viewing dossiers, moving statuses) remain fully operational.

---

## 4. Calendar Integration

- **Responsibility**: Delivery of calendar meeting invitations to recruiters and candidates upon interview scheduling.
- **Integration Approach**: Dual-mode architectural design:
  1. **Direct ICS Generation (Native MVP)**: Next.js generates RFC-5545 compliant `.ics` calendar invitation payloads directly, attached to outgoing meeting payloads.
  2. **n8n Calendar Node (Workflow W2)**: n8n receives interview metadata via webhook and can route directly to Google Calendar or Microsoft 365 OAuth nodes if configured.
- **Configuration / Environment Variables**:
  - `CALENDAR_ORGANIZER_EMAIL`: Default sender email (e.g., `recruitment@zen.com`).
  - `CALENDAR_ORGANIZER_NAME`: Display name (e.g., `ZEN Talent Team`).
- **Expected Inputs**: Interview start/end timestamps, meeting URL, attendee emails, meeting title and agenda.
- **Expected Outputs**: Standardized `.ics` MIME calendar stream and external event ID.
- **Failure Behavior**: If external calendar synchronization fails, the platform generates a downloadable `.ics` file directly within the Candidate Dossier UI.
