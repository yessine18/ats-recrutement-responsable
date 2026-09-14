---
name: n8n-automation
description: >-
  Guides external business workflow automation using n8n for the ATS de recrutement responsable.
  Use when designing, configuring, or exporting n8n workflows, implementing webhook triggers,
  or managing asynchronous recruitment lifecycle events.
---

# n8n Workflow Automation Skill

## Purpose & Scope
This Skill governs the design, execution, and integration of external business automations powered by n8n. It ensures clean contract definitions between Next.js and n8n, reliable webhook delivery, explicit human validation gates, and version-controlled workflow exports.

## Priority Order
When requirements appear in tension, resolve them in this order:
1. `PROJECT_SPEC.md` (Source of Truth)
2. `AI_CODING_RULES.md` (Governance Protocol)
3. `IMPLEMENTATION_PLAN.md` (Execution Checklist)
4. Specific assigned sub-task
5. This Skill guide

---

## The Three Core Workflows

Implement **only** these three dedicated workflows for the MVP:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ W1: Candidature Reçue (Application Ingestion)                               │
│ Trigger: Webhook POST /webhook/application-received                         │
│ Flow: Verify S3 Storage ──► Callback to Trigger Fact Extraction ──►          │
│       Check Duplicates ──► Assign Initial Pipeline Status: 'NEW'            │
├─────────────────────────────────────────────────────────────────────────────┤
│ W2: Entretien Planifié (Interview Scheduling)                               │
│ Trigger: Webhook POST /webhook/interview-scheduled                          │
│ Flow: Format Calendar Invite (.ics payload) ──► Schedule J-1 Reminder ──►   │
│       Schedule Post-Interview Feedback Task in Recruiter Queue              │
├─────────────────────────────────────────────────────────────────────────────┤
│ W3: Délai Dépassé (5-Day Inactivity SLA)                                    │
│ Trigger: Cron Trigger (Daily at 08:00 AM)                                   │
│ Flow: Query Candidates in TO_REVIEW > 5 Days ──► Generate Dashboard Alert ──►│
│       Prepare Follow-up Email Draft ──► [MANDATORY HUMAN APPROVAL GATE]     │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Workflow Design Standards

### 1. Strict Contract & Payload Definitions
- Every webhook payload dispatched by Next.js must include standard metadata:
  ```json
  {
    "eventId": "uuid",
    "eventType": "CANDIDATE_INGESTED | INTERVIEW_SCHEDULED",
    "timestamp": "ISO-8601-String",
    "candidateId": "uuid",
    "data": { ... }
  }
  ```

### 2. Idempotency & Duplicate Prevention
- Include a unique `eventId` or `idempotencyKey` in all webhook calls.
- n8n workflows should verify that an incoming event has not already been processed to prevent duplicate calendar invitations or repeated reminder queues.

### 3. Human Gate on All Outbound Messages
- In Workflow 3 (`W3 — Délai dépassé`), n8n may generate or format a follow-up draft, but it **MUST POST THE DRAFT BACK TO NEXT.JS** with status `PENDING_HUMAN_APPROVAL`.
- **Absolute Rule**: n8n must never connect directly to an outbound SMTP node or email API for candidate-facing messages without human recruiter authorization.

### 4. Resilient Error Handling
- Use n8n Error Trigger nodes (`Error Trigger`) to catch failed HTTP requests or timeout events.
- On failure, emit an error callback to Next.js (`POST /api/webhooks/workflow-failure`) so the candidate dossier displays a non-blocking `AUTOMATION_WARNING` banner.

### 5. Export & Version Control
- All completed workflows must be exported as clean JSON files and saved in the repository at:
  - `workflows/n8n/w1-candidature-recue.json`
  - `workflows/n8n/w2-entretien-planifie.json`
  - `workflows/n8n/w3-delai-depasse.json`
- Remove all production credentials, OAuth tokens, and secrets from exported JSON files.

---

## Verification Requirements
Before concluding any n8n workflow task:
- [ ] Test webhook delivery with a mock payload and confirm HTTP 200 response.
- [ ] Verify that calendar invitation generation outputs valid RFC-5545 `.ics` data.
- [ ] Confirm that Workflow 3 places drafted emails in `PENDING_HUMAN_APPROVAL` status.
- [ ] Verify exported JSON files are saved to `workflows/n8n/` with zero hardcoded credentials.
