# Règles de Développement & Gouvernance pour IA Génératrice de Code

> **Document Status**: MANDATORY PROTOCOL  
> **Target Audience**: AI Coding Assistants, Lead Engineers, and Pair Programmers  
> **Source of Truth Reference**: [`PROJECT_SPEC.md`](./PROJECT_SPEC.md) & [`IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md)

---

## 1. Golden Rule of Development: Strict Scope Isolation

Every AI-assisted coding session must operate under strict scope boundaries:

> **"Implement ONLY the explicitly assigned sub-task or vertical slice. DO NOT begin subsequent slices, refactor unrelated modules, or add speculative features."**

### Example of Compliant Prompting
```text
Task: "Implement Phase 2: Slice 1 — Candidate Ingestion (Prisma models and S3 StorageService). 
Reference: IMPLEMENTATION_PLAN.md lines 45-56.
Do NOT start Slice 2 or build the interview scheduler."
```

If an AI agent attempts to implement features beyond the assigned slice, the prompt has failed and the output must be rejected.

---

## 2. Pre-Coding Protocol: Inspect Before Modifying

Before creating or editing any code, the AI agent **MUST** perform the following steps:
1. **Check the Source of Truth**: Verify that the proposed changes strictly adhere to `PROJECT_SPEC.md`.
2. **Inspect Existing Code**: View existing schemas (`schema.prisma`), TypeScript types, and utility functions using inspection tools before authoring new implementations.
3. **Verify Dependencies**: Check `package.json` to ensure required libraries are already present. Never attempt to import uninstalled modules.
4. **Never Overwrite Working Code**: If a function works, enhance or compose it. Do not rewrite functioning modules from scratch.

---

## 3. Task Size Limits & Granularity

1. **Single-Slice Constraint**: An AI coding task must never exceed one vertical slice or one discrete subsystem (e.g., "Implement S3 client", "Create criteria assessment prompt", "Build interview modal").
2. **File Mutation Ceiling**: A single AI task should ideally modify or create no more than 3–6 closely related files.
3. **Continuous Compilation**: Every task must leave the codebase in a compilable state (`tsc --noEmit` passes with 0 errors).

---

## 4. Context Required for Future Coding Prompts

When briefing an AI coding agent for a new task, the human engineer should supply:
- The exact task checkbox from `IMPLEMENTATION_PLAN.md`.
- Target files to create or modify.
- Relevant existing file paths to inspect first (e.g., `src/types/candidate.ts`, `prisma/schema.prisma`).
- Any specific error states or edge cases to handle (referencing `PROJECT_SPEC.md` Section 6).

---

## 5. When the AI Must Stop and Ask for Clarification

The AI agent must immediately halt execution and request human direction if:
1. **Ambiguous Business Requirement**: A requested feature contradicts `PROJECT_SPEC.md` or lacks sufficient specification to implement deterministically.
2. **Schema Conflict**: A requested change requires altering an existing Prisma model in a way that risks data loss or breaks established foreign key cascades.
3. **Architectural Deviation**: The requested implementation introduces unauthorized technologies (e.g., Redis, microservices, vector databases, autonomous agent loops).
4. **Ethical Conflict**: Any request that would compute a global candidate score, automate candidate rejection, or bypass human email validation.

---

## 6. Responsible AI Guardrails (Non-Negotiable Constraints)

The AI coding agent must strictly enforce the following invariants in all generated code:

1. **Zero Global Scoring**:
   - Never add a `score`, `fitPercentage`, `rating`, or numeric ranking field to the `Candidate`, `Job`, or `Assessment` models.
   - Criteria matching must only evaluate to `FOUND`, `NOT_FOUND`, or `UNCLEAR`.
2. **No Automated Rejections**:
   - The recruitment status `DECISION` (or `REJECTED`) must **never** be triggered by an automated script, AI output, or webhook callback.
   - Only an authenticated human recruiter can transition a candidate into an offer or rejection state.
3. **Zero Autonomous Outbound Emails**:
   - All candidate-facing communication workflows must create drafts with status `PENDING_HUMAN_APPROVAL`.
   - Never implement an endpoint or worker that dispatches candidate emails without requiring an explicit human recruiter action (`POST /api/communications/:id/approve`).
4. **Verbatim Evidence Preservation**:
   - Fact extraction and criteria matching algorithms must extract and store verbatim textual quotations from the original document in `sourceEvidence` and `evidenceQuote`.
   - The AI must never invent, infer, or extrapolate candidate skills that are absent from the document.
5. **No Demographic Inferences**:
   - Prompts must instruct models to disregard candidate age, gender, race, nationality, religion, disability, marital status, or political affiliation.

---

## 7. Database Modification Protocol (Prisma)

1. **Declarative First**: All schema updates must be written cleanly in `prisma/schema.prisma`.
2. **Safe Migrations**: Use `npx prisma migrate dev --name <descriptive_name>` during development.
3. **Never Use `prisma db push --force-reset`** if test candidate data has been accumulated, unless explicitly instructed.
4. **Referential Integrity**: Always define appropriate `onDelete: Cascade` rules for child records (e.g., deleting a `Candidate` cascades to `CandidateDocument`, `CandidateFact`, `CriterionAssessment`, `Note`, `WorkflowEvent`).

---

## 8. Error Handling & Edge Case Standards

Every API handler, Server Action, and service method must incorporate robust error handling:

1. **Zod Validation**: Parse all incoming request bodies and query parameters with Zod schemas. Return `400 Bad Request` with structured error details on failure.
2. **No Silent Failures**: Never swallow exceptions with empty `catch {}` blocks. Log the error with structured context and return an appropriate HTTP status.
3. **External Service Resilience**:
   - Wrap OpenAI API calls in try/catch blocks with timeout handling (max 25s) and user-friendly fallback error messages.
   - Handle S3 connection failures gracefully, informing the user of storage unavailability without corrupting database records.
4. **Edge Case Defensiveness**:
   - Handle unreadable/empty CVs (`CASE-01`) by setting `parsingStatus = FAILED_EMPTY` and rendering a helpful UI banner.
   - Handle duplicate candidate matches (`CASE-02`) by flagging `isDuplicate = true` without deleting or merging data.
   - Handle missing criteria (`CASE-03`) by assigning `NOT_FOUND` without applying negative penalties.

---

## 9. Security & Secret Governance

1. **Absolute Zero Secrets in Code**:
   - Never hard-code API keys, passwords, connection strings, or JWT secrets in application source code.
   - Load all credentials exclusively via `process.env`.
   - Keep `.env` in `.gitignore`. Provide empty placeholders exclusively in `.env.example`.
2. **Private Document Storage**:
   - S3 buckets must be configured with private ACLs.
   - Generate short-lived presigned URLs (expiration <= 15 minutes) for CV viewing and downloading.
   - Never serve raw candidate CVs from the `/public` Next.js folder.
3. **Sanitized Logs**:
   - Never output raw CV texts, candidate PII, or authorization headers into console logs or monitoring streams.

---

## 10. Package Dependency Rules

1. **Minimal Footprint**: Use standard Node.js built-in utilities and lightweight libraries wherever possible.
2. **Prohibited Packages**:
   - Do NOT install LangChain, LlamaIndex, AutoGPT, CrewAI, or similar heavy agentic frameworks. Use the native `openai` SDK with Structured Outputs.
   - Do NOT install heavy vector databases (`@pinecone-database/pinecone`, `chromadb`).
   - Do NOT install stateful job queues requiring Redis (`bull`, `bullmq`).
3. **Approved Packages**:
   - Framework: `next`, `react`, `react-dom`
   - Language/Types: `typescript`, `@types/*`
   - Styling: `tailwindcss`, `postcss`, `autoprefixer`, `lucide-react`, `class-variance-authority`, `clsx`, `tailwind-merge`
   - UI Components: `@radix-ui/*` (via shadcn/ui)
   - Database: `@prisma/client`, `prisma` (dev)
   - AI: `openai`
   - Document Parsing: `pdf-parse`, `mammoth`
   - Storage: `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`
   - Validation: `zod`

---

## 11. Git Commit & Version Control Standards

Every AI coding session must conclude with structured, atomic Git commits following standard Conventional Commits:

- `feat(slice-1): add prisma models and s3 storage service for cv ingestion`
- `feat(slice-2): implement criteria analysis engine with openai structured outputs`
- `fix(ingestion): handle unreadable pdf error state gracefully`
- `test(criteria): add unit tests for found vs not-found criteria evaluations`
- `docs: update implementation plan checklist for slice 3`

**Rules**:
- Never commit broken code (`tsc --noEmit` must pass before every commit).
- Never commit `.env`, `node_modules/`, or build artifacts.
