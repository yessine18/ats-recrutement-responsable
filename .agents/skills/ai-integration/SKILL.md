---
name: ai-integration
description: >-
  Guides OpenAI LLM integration and prompt engineering for the ATS de recrutement responsable.
  Use when implementing or modifying AI operations, prompt templates, structured output schemas,
  or OpenAI API client integrations.
---

# AI Integration & Structured Operations Skill

## Purpose & Scope
This Skill governs all integrations with the OpenAI API. It establishes an adversarial engineering posture: **the AI is an external, non-deterministic system whose output must never be trusted blindly.** Every AI interaction is isolated into a focused operation backed by strict JSON schema validation.

## Priority Order
When requirements appear in tension, resolve them in this order:
1. `PROJECT_SPEC.md` (Source of Truth)
2. `AI_CODING_RULES.md` (Governance Protocol)
3. `IMPLEMENTATION_PLAN.md` (Execution Checklist)
4. Specific assigned sub-task
5. This Skill guide

---

## Core Operational Rules

### 1. Decoupled Operations Over Giant Prompts
Never combine extraction, summary, criteria matching, and interview questioning into a single massive prompt. Implement four strictly separated operations:

| Operation ID | Operation Name | Input | Output Format | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **AI-01** | CV Fact Extraction | CV Raw Text | Strict JSON Schema | Extract verified facts (experience, education, skills) with verbatim source quotes. |
| **AI-02** | Criteria Analysis | Extracted Facts + Job Criteria | Strict JSON Schema | Evaluate criteria into `FOUND`, `NOT_FOUND`, or `UNCLEAR` with source quotes. |
| **AI-03** | Factual Summary | Extracted Facts | Plain Text (3–4 sentences) | Neutral career summary with zero evaluative adjectives. |
| **AI-04** | Interview Questions | Assessments + Criteria | Strict JSON Schema | Formulate 4–6 targeted questions targeting gaps and technical depth. |

### 2. OpenAI Structured Outputs (`json_schema`)
Always leverage OpenAI's native Structured Outputs feature:
```typescript
const response = await openai.chat.completions.create({
  model: 'gpt-4o-mini',
  messages: [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userContent }
  ],
  response_format: {
    type: 'json_schema',
    json_schema: {
      name: 'extracted_facts_schema',
      strict: true,
      schema: zodToJsonSchema(FactExtractionSchema),
    },
  },
  temperature: 0.1, // Low temperature for factual fidelity
});
```

### 3. Mandatory Output Validation Before Persistence
- Never store raw LLM responses directly into the database.
- Parse the parsed JSON response through a runtime Zod schema (`Schema.safeParse(json)`).
- If validation fails, log the schema mismatch and transition the record to `PARSING_ERROR` without corrupting the candidate dossier.

### 4. Zero Inference & Verbatim Traceability
- System prompts must strictly instruct: *"Extract only facts explicitly stated. Do not infer, assume, or extrapolate unmentioned skills."*
- If a criterion is not mentioned in the CV text, classify it strictly as:
  ```json
  { "status": "NOT_FOUND", "evidenceQuote": null, "reasoning": "Criterion not mentioned in submitted CV text." }
  ```
- **Never convert `NOT_FOUND` into negative evaluation.** The absence of mention is not proof of absence of skill.

### 5. Resilient Error & Timeout Handling
- Wrap all OpenAI calls with a 25-second timeout.
- Implement exponential backoff for HTTP 429 (Rate Limit) and 503 (Provider Unavailable) responses (up to 2 retries).
- Provide clean fallback error messages to the UI; never allow an AI outage to crash the candidate creation process.
- **Log Sanitization**: Log token usage, model name, and execution duration. Never log candidate PII or raw CV contents in monitoring logs.

---

## Verification Requirements
Before concluding any AI integration task:
- [ ] Verify that the operation uses a dedicated, narrow prompt and strict JSON schema.
- [ ] Confirm that `temperature` is configured low (<= 0.2) for deterministic extraction.
- [ ] Verify that missing criteria evaluate to `NOT_FOUND` without applying negative scores.
- [ ] Confirm runtime Zod validation guards database writes.
- [ ] Verify that API keys are accessed exclusively via `process.env.OPENAI_API_KEY`.
