# Architecture de Sécurité & Confidentialité (Security Architecture)

> **Document Status**: SECURITY & PRIVACY SPECIFICATION  
> **Source of Truth Reference**: [`PROJECT_SPEC.md`](./PROJECT_SPEC.md) & [`ARCHITECTURE.md`](./ARCHITECTURE.md)  
> **Phase**: PHASE 2 — ARCHITECTURE + PROJECT SKELETON

---

## 1. Secrets Governance & Server/Client Boundaries

1. **Zero Secret Leakage**: No private API keys or credentials may ever be bundled into browser JavaScript. 
   - Variables prefixed with `NEXT_PUBLIC_` are strictly prohibited for secrets.
   - All external API communication (OpenAI, S3, n8n) executes exclusively within Node.js server runtimes.
2. **Environment Variable Inventory**:
   ```ini
   # Database (Server-side only)
   DATABASE_URL="postgresql://user:password@localhost:5432/ats_db?schema=public"

   # OpenAI (Server-side only)
   OPENAI_API_KEY="sk-..."
   OPENAI_MODEL="gpt-4o-mini"

   # S3 Object Storage (Server-side only)
   S3_ENDPOINT="http://localhost:9000"
   S3_REGION="eu-west-3"
   S3_BUCKET_NAME="ats-candidate-cvs"
   S3_ACCESS_KEY="minioadmin"
   S3_SECRET_KEY="minioadmin"
   S3_FORCE_PATH_STYLE="true"

   # n8n Webhook Integration (Server-side only)
   N8N_WEBHOOK_BASE_URL="http://localhost:5678/webhook"
   N8N_WEBHOOK_SECRET="shared-secret-key"

   # Application Configuration
   DATA_RETENTION_DAYS="730"
   ```

---

## 2. Document & CV Protection

- **Private Storage ACLs**: The S3 storage bucket is configured with strict private access. No anonymous or public HTTP GET requests are permitted.
- **Presigned URLs**: Candidate CV viewing in the recruiter browser is granted exclusively through short-lived presigned URLs:
  - Generated on-demand via `@aws-sdk/s3-request-presigner`.
  - Expiration window is strictly capped at **15 minutes** (`expiresIn: 900`).
- **No Local Filesystem Persistence**: Uploaded CV files are streamed directly from incoming multipart requests to S3 object storage; raw binaries are never stored in the web server's `/tmp` or public folders.

---

## 3. Boundary Validation & Injection Prevention

1. **Input Sanitization with Zod**: Every API route and Server Action parses incoming parameters through strict Zod schemas. Untyped or malicious payloads are rejected with `400 Bad Request` prior to business logic execution.
2. **File Ingestion Guards**:
   - Hard file size limit: **10 MB**.
   - Strict MIME-type allowlist: `application/pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`.
   - File extensions are sanitized and rewritten to deterministic UUID keys in S3: `cvs/{candidateId}/{uuid}.pdf`.
3. **SQL Injection Immunization**: All PostgreSQL interactions occur through Prisma ORM, utilizing parameterized queries by default. Raw SQL execution (`$queryRawUnsafe`) is strictly prohibited.

---

## 4. Privacy, GDPR Compliance & Data Lifecycle

### 4.1 Right to Portability (JSON Export)
- Recruiter can trigger `GET /api/candidates/:id/export` to download a standardized, machine-readable JSON bundle containing all stored metadata, parsed facts, criteria assessments, and interview records.

### 4.2 Right to Erasure (Permanent Cascade Purge)
- Triggering `DELETE /api/candidates/:id` initiates an atomic two-step permanent purge:
  1. Synchronous deletion of all associated S3 binary documents (`s3Client.send(new DeleteObjectCommand(...))`).
  2. Database cascade deletion purging `Candidate`, `CandidateDocument`, `CandidateFact`, `CriterionAssessment`, `Interview`, `Note`, `WorkflowEvent`, and `CandidateConsent`.
  3. Anonymized entry written to `AuditEvent` (`Candidate [hash] purged on [timestamp]`).

### 4.3 Configurable Data Retention
- Candidate profiles are assigned a `retentionExpiresAt` timestamp calculated at ingestion (`createdAt + DATA_RETENTION_DAYS`).
- Records exceeding the threshold are automatically surfaced on `/settings/privacy` for recruiter-approved batch purge.

---

## 5. Privacy-Preserving Logging

To prevent accidental data exposure in log aggregation tools:
- **Masked Data**: Candidate names, email addresses, phone numbers, and raw CV texts are strictly excluded from server log outputs.
- **Permitted Log Items**: Operation name, candidate UUID, status codes, OpenAI token counts, and execution latency.
- **Zero Secret Output**: Headers containing `Authorization` or `x-n8n-webhook-secret` are stripped prior to error logging.

---

## 6. Prohibited Client-Exposed Data Matrix

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       DATA EXPOSURE BOUNDARY MATRIX                         │
├─────────────────────────────────────────┬───────────────────────────────────┤
│    DATA THAT MUST NEVER REACH CLIENT    │     DATA PERMITTED ON CLIENT      │
├─────────────────────────────────────────┼───────────────────────────────────┤
│ ❌ OPENAI_API_KEY                       │ ✅ Candidate full name & email    │
│ ❌ S3_ACCESS_KEY & S3_SECRET_KEY        │ ✅ Temporary presigned CV URL     │
│ ❌ N8N_WEBHOOK_SECRET                   │ ✅ Extracted facts & evidence     │
│ ❌ DATABASE_URL                         │ ✅ Criteria match status & quotes │
│ ❌ Raw S3 permanent bucket paths        │ ✅ Suggested interview questions  │
│ ❌ Internal server stack traces         │ ✅ Recruiter internal notes       │
│ ❌ Other candidates' PII                │ ✅ Normalized error messages      │
└─────────────────────────────────────────┴───────────────────────────────────┘
```
