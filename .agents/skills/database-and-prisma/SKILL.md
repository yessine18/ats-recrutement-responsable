---
name: database-and-prisma
description: >-
  Guides PostgreSQL database design and Prisma ORM implementation for the ATS de recrutement responsable.
  Use when designing schemas, writing migrations, executing database queries, or managing data relationships.
---

# Database & Prisma Development Skill

## Purpose & Scope
This Skill governs all data modeling, database migrations, and queries using PostgreSQL and Prisma ORM. It ensures relational integrity, ethical compliance in schema design, and intentional, safe migrations aligned with vertical slices.

## Priority Order
When requirements appear in tension, resolve them in this order:
1. `PROJECT_SPEC.md` (Source of Truth)
2. `AI_CODING_RULES.md` (Governance Protocol)
3. `IMPLEMENTATION_PLAN.md` (Execution Checklist)
4. Specific assigned sub-task
5. This Skill guide

---

## Non-Negotiable Schema Invariants

### 1. Ethical Constraints Embedded in Data
- **NO Score Column**: Never create fields such as `score`, `fitPercentage`, `matchScore`, `rating`, or numeric ranks on `Candidate`, `Job`, or `CriterionAssessment`.
- **NO Automated Decision States**: The `pipelineStatus` and `hiringDecision` fields must reflect manual recruitment milestones only. Never create triggers or default functions that auto-reject or auto-accept.
- **Criteria Assessment Enum**: The assessment status must be strictly:
  ```prisma
  enum AssessmentStatus {
    FOUND
    NOT_FOUND
    UNCLEAR
  }
  ```
- **Provenance & Human Verification Tracking**:
  - `CandidateFact` must include `sourceEvidence String` (exact CV quote) and `isVerifiedByHuman Boolean @default(false)`.
  - `CriterionAssessment` must include `evidenceQuote String?`, `isHumanOverridden Boolean @default(false)`, and `humanOverrideNotes String?`.
  - Human notes must be kept distinct in a dedicated `Note` table.

---

## Core Domain Entities & Progressive Introduction

Do NOT generate all models upfront in a single massive migration. Introduce models progressively as dictated by the vertical slices in `IMPLEMENTATION_PLAN.md`:

```
Phase 2 (Slice 1 - Ingestion):
  ├── User (Recruiter/Hiring Manager)
  ├── Job (Basic title, description)
  ├── Candidate (Full name, email, phone, pipeline status)
  ├── CandidateDocument (S3 key, file metadata, raw text, parsing status)
  ├── CandidateFact (Extracted fact type, title, organization, dates, source evidence)
  └── CandidateConsent (GDPR consent source, timestamp)

Phase 3 (Slice 2 - Dossier & Criteria):
  ├── JobCriterion (Job FK, title, category, importance: REQUIRED/PREFERRED)
  ├── CriterionAssessment (Candidate FK, Criterion FK, status, evidenceQuote, reasoning)
  └── Note (Candidate FK, Author FK, content, timestamps)

Phase 4 (Slice 3 - Interview & Automation):
  ├── Interview (Candidate FK, Recruiter FK, scheduledAt, duration, format, status)
  ├── InterviewParticipant (Interview FK, name, email, role)
  └── WorkflowEvent (Candidate FK, workflowType, status, payload)

Phase 5 (Slice 4 - Privacy & Audit):
  └── AuditEvent (Actor, action, targetEntity, targetId, metadata, timestamp)
```

---

## Migration & Data Safety Rules

1. **Inspect Schema First**: Always view `prisma/schema.prisma` before editing.
2. **Intentional Migrations**:
   - Run `npx prisma migrate dev --name <descriptive_step_name>`.
   - Never use `prisma db push --force-reset` when existing candidate records or sample data are present, unless explicitly instructed.
3. **Referential Integrity & Cascades**:
   - When a candidate is permanently deleted under GDPR (`FR-13`), configure cascading deletion on child records:
     ```prisma
     candidate   Candidate @relation(fields: [candidateId], references: [id], onDelete: Cascade)
     ```
4. **Use Transactions for Atomic Operations**:
   - When creating a candidate along with document records and initial extracted facts, wrap the operations in `prisma.$transaction([ ... ])` to prevent orphaned partial records.
5. **No Sensitive Data in Database Logs**:
   - Do not log raw database query parameters containing candidate PII or CV text.

---

## Verification Requirements
Before concluding any database task:
- [ ] Run `npx prisma validate` to confirm schema validity.
- [ ] Run `npx prisma generate` to update the TypeScript client.
- [ ] Verify that child relations define appropriate `onDelete` behaviors.
- [ ] Confirm no score, percentage, or automatic decision columns were added.
- [ ] Confirm migrations apply cleanly without data loss.
