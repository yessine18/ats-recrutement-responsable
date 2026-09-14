---
name: responsible-recruitment-ai
description: >-
  Enforces ethical AI constraints, anti-bias controls, and human-in-the-loop governance for the ATS.
  Use when designing prompts, implementing candidate evaluation logic, building UI scoring elements,
  or writing candidate communication workflows.
---

# Responsible Recruitment AI Skill

## Purpose & Scope
This Skill codifies the non-negotiable ethical, legal, and product boundaries of the **ATS de recrutement responsable**. The core principle is absolute: **The AI is an assistant, NEVER a decision-maker.**

## Priority Order
When requirements appear in tension, resolve them in this order:
1. `PROJECT_SPEC.md` (Source of Truth)
2. `AI_CODING_RULES.md` (Governance Protocol)
3. `IMPLEMENTATION_PLAN.md` (Execution Checklist)
4. Specific assigned sub-task
5. This Skill guide

> **STOP RULE**: If an implementation task or prompt asks you to compute a match score, rank candidates algorithmically, automate rejection, or send emails without human validation, **YOU MUST STOP AND EXPLAIN THE ETHICAL CONFLICT.**

---

## The Boundary Matrix (Hard Rules)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       RESPONSIBLE RECRUITMENT MATRIX                        │
├─────────────────────────────────────────┬───────────────────────────────────┤
│         STRICTLY PROHIBITED (NEVER)     │        PERMITTED CAPABILITIES     │
├─────────────────────────────────────────┼───────────────────────────────────┤
│ ❌ Automatically reject a candidate     │ ✅ Extract verbatim factual data  │
│ ❌ Automatically accept a candidate     │ ✅ Summarize career history       │
│ ❌ Make final hiring decisions          │ ✅ Link facts to CV source quotes │
│ ❌ Generate a global score / % match    │ ✅ Mark criteria: FOUND           │
│ ❌ Rank candidates by hidden score      │ ✅ Mark criteria: NOT_FOUND       │
│ ❌ Infer unstated skills or experience  │ ✅ Mark criteria: UNCLEAR         │
│ ❌ Infer demographic/sensitive traits   │ ✅ Propose interview questions    │
│ ❌ Treat NOT_FOUND as negative evidence │ ✅ Generate email drafts          │
│ ❌ Send emails without human validation │ ✅ Provide manual override tools  │
└─────────────────────────────────────────┴───────────────────────────────────┘
```

---

## 4-Tier Information Separation

The data model and user interface must visibly separate information into four discrete tiers:

| Tier | Category | Provenance | UI Presentation | Mutability |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **EXTRACTED FACT** | Direct from candidate document | Enclosed in quotes with badge linked to CV source passage. | Recruiter can correct or delete. |
| **2** | **AI-GENERATED ANALYSIS** | Synthesized by OpenAI | Distinct styled card labeled *"AI Assistant Suggestion"*; includes disclaimer. | Recruiter can override status (`FOUND`/`NOT_FOUND`/`UNCLEAR`). |
| **3** | **HUMAN NOTE** | Authored by hiring team | Chronological note log with author avatar and timestamp. | Authored exclusively by authenticated recruiters. |
| **4** | **HUMAN DECISION** | Pipeline / Hiring stage | Kanban stage selector (`NEW`, `TO_REVIEW`, `INTERVIEW`, `DECISION`). | Mutated exclusively by human recruiter action. |

---

## Criteria Evaluation Semantics

Every criterion must be evaluated independently without aggregating into a single number:

- **`FOUND`**: The submitted document contains direct, unambiguous evidence of the skill or requirement. Always include the verbatim quote.
- **`NOT_FOUND`**: The submitted document contains no mention of this skill.
  - *UI Requirement*: Render in neutral gray/slate (never red or error colors). Label: *"Not mentioned in submitted CV"*.
  - *Semantic Rule*: Missing documentary evidence must never be treated as candidate disqualification.
- **`UNCLEAR`**: The document mentions adjacent or ambiguous experience without sufficient detail to verify.
  - *Action*: Flag for interview clarification.

---

## Mandatory Human-in-the-Loop Communication Gate

```
[ Automation / AI Engine ] ──► Generates Follow-up Message
                                      │
                                      ▼
                        [ Status: PENDING_HUMAN_APPROVAL ]
                                      │
                                      ▼
                       [ Recruiter Communication Drawer ]
                       - Recruiter previews subject & body
                       - Recruiter edits content if desired
                                      │
                      ┌───────────────┴───────────────┐
                      ▼                               ▼
             [ Clicks "Approve & Send" ]     [ Clicks "Discard" ]
                      │                               │
                      ▼                               ▼
         Email Transmitted via Relay         Draft Permanently Deleted
```

- **Architectural Rule**: No API route, webhook, or background worker may call an email sending utility without an explicit user-initiated authorization payload (`POST /api/communications/:id/approve`).

---

## Verification Requirements
Before concluding any feature involving AI evaluation or candidate presentation:
- [ ] Verify that no global percentage, star rating, or numeric score is rendered in the UI or stored in the database.
- [ ] Confirm that `NOT_FOUND` criteria display neutral explanatory messaging without negative penalties.
- [ ] Verify that candidate-facing communications require explicit recruiter preview and approval before dispatch.
- [ ] Verify that candidate pipeline status transitions cannot be triggered automatically by AI or external webhooks.
