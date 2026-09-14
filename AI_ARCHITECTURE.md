# Architecture de la Couche IA (AI Architecture)

> **Document Status**: AI SUBSYSTEM SPECIFICATION  
> **Source of Truth Reference**: [`PROJECT_SPEC.md`](./PROJECT_SPEC.md) & [`AI_CODING_RULES.md`](./AI_CODING_RULES.md)  
> **Provider**: OpenAI API (`gpt-4o-mini` / `gpt-4o`) via Structured Outputs (`response_format: { type: "json_schema" }`)

---

## 1. Architectural Isolation & Posture

The AI layer is strictly modeled as an **untrusted external service**. It operates under an adversarial engineering paradigm:
1. **Zero Direct Database Writes**: AI service methods return validated in-memory TypeScript objects; they possess zero access to the Prisma client and cannot mutate database records directly.
2. **Four Decoupled Services**: Instead of an unconstrained multi-turn agent or monolithic prompt, the system exposes four narrow, single-purpose services.
3. **Structured Schemas**: Every operation enforces native JSON Schema constraints at the OpenAI API level, followed by runtime Zod validation in the Node.js process.
4. **Verbatim Provenance**: Extracted facts and criteria assessments must include exact textual quotes from the original CV document.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                             AI SERVICE BOUNDARY                             │
│                                                                             │
│   Domain Controller                                                         │
│          │                                                                  │
│          ├──────────────► [ CVExtractionService (AI-01) ]                   │
│          │                 Input: Raw CV Text                               │
│          │                 Output: FactExtractionSchema (Experiences, etc.) │
│          │                                                                  │
│          ├──────────────► [ CriteriaAnalysisService (AI-02) ]               │
│          │                 Input: Facts + Job Criteria                      │
│          │                 Output: CriteriaAssessmentSchema (FOUND, etc.)   │
│          │                                                                  │
│          ├──────────────► [ CandidateSummaryService (AI-03) ]               │
│          │                 Input: Extracted Facts                           │
│          │                 Output: Objective 3-4 sentence text              │
│          │                                                                  │
│          └──────────────► [ InterviewQuestionService (AI-04) ]              │
│                            Input: Assessments + Missing Criteria            │
│                            Output: InterviewQuestionSchema (Questions)      │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Decoupled Service Specifications

### 2.1 `CVExtractionService` (AI-01: Factual Extraction)
- **Purpose**: Parse unstructured CV text into discrete, verifiable facts without inference.
- **Input**: `rawText: string` (Extracted document text from `pdf-parse`).
- **Output Schema**:
  ```typescript
  export const FactExtractionSchema = z.object({
    fullName: z.string(),
    email: z.string().nullable(),
    phone: z.string().nullable(),
    location: z.string().nullable(),
    experiences: z.array(z.object({
      role: z.string(),
      company: z.string(),
      startDate: z.string().nullable(),
      endDate: z.string().nullable(),
      description: z.string().nullable(),
      technologies: z.array(z.string()),
      sourceEvidence: z.string().describe('Verbatim quote from the CV proving this role')
    })),
    education: z.array(z.object({
      degree: z.string(),
      institution: z.string(),
      year: z.string().nullable(),
      sourceEvidence: z.string().describe('Verbatim quote from the CV proving this degree')
    })),
    skills: z.array(z.object({
      name: z.string(),
      sourceEvidence: z.string().describe('Verbatim quote from the CV proving this skill')
    })),
    certifications: z.array(z.string()),
    languages: z.array(z.string())
  });
  ```
- **Validation**: Strict Zod parse. Rejects if source evidence strings are empty.
- **Failure Behavior**: On syntax error or timeout, throws `AIExtractionError`. Caller marks document as `PARSING_ERROR` without terminating the candidate record.
- **Evidence Handling**: Every fact object mandates a non-empty `sourceEvidence` quotation.

---

### 2.2 `CriteriaAnalysisService` (AI-02: Criteria Evaluation)
- **Purpose**: Objectively map candidate facts against required and preferred job criteria.
- **Input**:
  - `candidateFacts: CandidateFactDTO[]`
  - `jobCriteria: JobCriterionDTO[]`
- **Output Schema**:
  ```typescript
  export const CriteriaAnalysisSchema = z.object({
    assessments: z.array(z.object({
      criterionId: z.string().uuid(),
      status: z.enum(['FOUND', 'NOT_FOUND', 'UNCLEAR']),
      evidenceQuote: z.string().nullable().describe('Verbatim quote proving FOUND, or null if NOT_FOUND'),
      reasoning: z.string().describe('Objective explanation of the assessment')
    }))
  });
  ```
- **Validation**: Checks that every `criterionId` in the input has an assessment in the output.
- **Hard Constraints**:
  - If evidence is absent, status must be `NOT_FOUND` and `evidenceQuote` must be `null`.
  - Zero numeric scoring or weighting.
- **Failure Behavior**: Returns default fallback with all criteria set to `UNCLEAR` with reasoning *"Automated analysis temporarily unavailable"*.

---

### 2.3 `CandidateSummaryService` (AI-03: Factual Synthesis)
- **Purpose**: Synthesize an objective, neutral 3–4 sentence executive summary for the recruiter.
- **Input**: `candidateFacts: CandidateFactDTO[]`
- **Output Format**: Plain text string (length 150–600 characters).
- **Prompt Constraints**:
  > *"Synthesize 3-4 factual sentences summarizing verified career timeline, companies, and technical stack. Do NOT include subjective evaluation, qualitative praises (e.g., 'exceptional candidate'), or negative judgements (e.g., 'unqualified')."*
- **Validation**: Regex checks that evaluative phrases like "strong hire", "weak candidate", or "unsuitable" are completely absent.
- **Failure Behavior**: Falls back to template string: *"Candidate [Name] with experience at [Company 1] and [Company 2]."*

---

### 2.4 `InterviewQuestionService` (AI-04: Grounded Questions)
- **Purpose**: Formulate 4–6 deep-dive interview questions tailored to candidate evidence gaps and project complexities.
- **Input**:
  - `assessments: CriterionAssessmentDTO[]` (prioritizing `NOT_FOUND` and `UNCLEAR` items)
  - `candidateFacts: CandidateFactDTO[]`
- **Output Schema**:
  ```typescript
  export const InterviewQuestionSchema = z.object({
    questions: z.array(z.object({
      targetCriterion: z.string(),
      focusArea: z.enum(['VERIFY_MISSING', 'DEEP_DIVE_FOUND', 'CLARIFY_AMBIGUITY']),
      questionText: z.string().describe('The interview question to ask the candidate'),
      contextReasoning: z.string().describe('Why this question is recommended based on CV evidence')
    }))
  });
  ```
- **Validation**: Enforce array length between 3 and 6 items.
- **Failure Behavior**: Yields standard template questions for the job's required criteria.

---

## 3. Resilience, Logging & Token Optimization

1. **Timeout & Retries**: All OpenAI client calls execute with a 25-second `AbortController` signal and exponential backoff retry on 429/503 responses (2 attempts max).
2. **Temperature Control**: Configured at `temperature: 0.1` across all operations to guarantee deterministic factual adherence and suppress creative hallucinations.
3. **Log Sanitization**:
   - Technical metadata logged: `model`, `promptTokens`, `completionTokens`, `latencyMs`.
   - Never logged: Raw CV text, candidate names, phone numbers, or emails.
