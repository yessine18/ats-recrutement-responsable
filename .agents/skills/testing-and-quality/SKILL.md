---
name: testing-and-quality
description: >-
  Guides verification, automated testing, edge-case coverage, and quality assurance for the ATS.
  Use when writing unit or integration tests, validating edge cases, checking TypeScript compilation,
  or verifying feature completion before advancing slices.
---

# Testing & Quality Assurance Skill

## Purpose & Scope
This Skill governs verification, automated testing, and defect prevention across all implementation slices. It ensures that features are verified against both happy paths and failure scenarios before an engineering task is considered complete.

## Priority Order
When requirements appear in tension, resolve them in this order:
1. `PROJECT_SPEC.md` (Source of Truth)
2. `AI_CODING_RULES.md` (Governance Protocol)
3. `IMPLEMENTATION_PLAN.md` (Execution Checklist)
4. Specific assigned sub-task
5. This Skill guide

> **GATEKEEPER RULE**: Never claim a feature is complete or advance to the next vertical slice without executing verification checks. If tests or type checks fail, resolve the issues immediately.

---

## The 6-Step Verification Protocol

For every implementation task:
1. **Inspect Requirements**: Review the matching `FR-*`, `CASE-*`, or `NFR-*` entry in `PROJECT_SPEC.md`.
2. **Identify Happy Path**: Determine expected behavior under normal inputs and conditions.
3. **Identify Failure Paths**: Determine behavior under malformed inputs, timeouts, unreadable files, or missing data.
4. **Implement Scope Strictly**: Write the minimal code required for the assigned task.
5. **Execute Verification**: Run automated tests, type check (`tsc --noEmit`), and execute manual checks.
6. **Remediate Immediately**: Fix any detected bugs before moving to unrelated files.

---

## Critical Test Scenarios Matrix

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       CORE TEST VERIFICATION MATRIX                         │
├──────────────────────┬──────────────────────────────────────────────────────┤
│ Scenario             │ Expected Invariant / Assertions                      │
├──────────────────────┼──────────────────────────────────────────────────────┤
│ Valid CV Upload      │ S3 binary saved; raw text parsed; candidate in NEW.  │
├──────────────────────┼──────────────────────────────────────────────────────┤
│ Unreadable CV        │ parsingStatus = FAILED_EMPTY; non-blocking UI alert; │
│ (CASE-01)            │ AI pipeline safely halted without throwing 500 error.│
├──────────────────────┼──────────────────────────────────────────────────────┤
│ Duplicate Candidate  │ isDuplicate = true; duplicateOfCandidateId set;      │
│ (CASE-02)            │ No automatic deletion or merge; UI banner displayed. │
├──────────────────────┼──────────────────────────────────────────────────────┤
│ Missing Criterion    │ Evaluates to NOT_FOUND; zero negative score penalty; │
│ (CASE-03)            │ Routed into suggested interview questions list.      │
├──────────────────────┼──────────────────────────────────────────────────────┤
│ Malformed AI Output  │ Zod safeParse catches schema mismatch; record flags  │
│                      │ PARSING_ERROR; candidate record preserved.           │
├──────────────────────┼──────────────────────────────────────────────────────┤
│ Interview Scheduling │ Interview saved; n8n webhook dispatches; status      │
│                      │ remains SCHEDULED; no auto-rejection logic.          │
├──────────────────────┼──────────────────────────────────────────────────────┤
│ Declined Interview   │ Status transitions to DECLINED; future reminders     │
│ (CASE-04)            │ cancelled; candidate dossier reflects response.      │
├──────────────────────┼──────────────────────────────────────────────────────┤
│ Human Email Gate     │ Draft created with PENDING_HUMAN_APPROVAL; outbound  │
│ (FR-12)              │ dispatch blocked without explicit recruiter click.   │
├──────────────────────┼──────────────────────────────────────────────────────┤
│ Candidate Data Purge │ S3 binary deleted; DB records cascade-deleted;       │
│ (CASE-05 / FR-13)    │ Anonymized AuditEvent logged; zero orphaned files.   │
├──────────────────────┼──────────────────────────────────────────────────────┤
│ Candidate Export     │ Returns complete, valid JSON bundle with all facts,  │
│ (FR-13)              │ assessments, notes, and metadata.                    │
└──────────────────────┴──────────────────────────────────────────────────────┘
```

---

## Automated Verification Commands

When project tooling is initialized, execute these commands to validate changes:

```bash
# 1. Type Safety Check (Zero errors permitted)
npx tsc --noEmit

# 2. Linting & Formatting Check
npm run lint

# 3. Unit & Integration Test Suite
npm test

# 4. Prisma Schema Validation
npx prisma validate
```

---

## Verification Requirements
Before concluding any implementation task:
- [ ] TypeScript compilation (`tsc --noEmit`) passes with zero errors.
- [ ] Server-side inputs are validated with Zod schemas.
- [ ] Happy path and edge-case behaviors are verified against the scenarios matrix.
- [ ] No hardcoded secrets or sensitive PII are present in test scripts or logs.
- [ ] Checkbox in `IMPLEMENTATION_PLAN.md` is checked off only after verification succeeds.
