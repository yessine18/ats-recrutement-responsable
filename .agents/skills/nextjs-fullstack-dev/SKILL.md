---
name: nextjs-fullstack-dev
description: >-
  Guides fullstack Next.js development for the ATS de recrutement responsable.
  Use when implementing or modifying React components, App Router pages, Server Actions,
  Route Handlers, state management, or UI layouts.
---

# Next.js Fullstack Development Skill

## Purpose & Scope
This Skill governs all Next.js App Router fullstack development. It ensures clean separation between client and server layers, strict TypeScript typing, robust UI state handling, and zero unauthorized architectural complexity.

## Priority Order
When requirements appear in tension, resolve them in this order:
1. `PROJECT_SPEC.md` (Source of Truth)
2. `AI_CODING_RULES.md` (Governance Protocol)
3. `IMPLEMENTATION_PLAN.md` (Execution Checklist)
4. Specific assigned sub-task
5. This Skill guide

---

## Mandatory Engineering Rules

### 1. Scope Isolation & Pre-Inspection
- **Strict Scope**: Implement ONLY the discrete task or vertical slice currently assigned. Never begin subsequent slices or refactor unrelated components.
- **Inspect First**: Always inspect existing components, utility hooks, and route files before creating new ones.
- **No Unnecessary Rewrites**: Do not replace functioning code. Compose, extend, or update minimally.

### 2. Client vs. Server Separation
- **Server Components by Default**: Keep pages and data-fetching components as React Server Components (RSC) to minimize client bundle size.
- **Client Components (`'use client'`)**: Use client components strictly when interactive state (`useState`, `useEffect`), browser events (`onClick`, `onChange`), or DOM APIs are required.
- **Server Actions & Route Handlers**:
  - Encapsulate mutations and form submissions in Server Actions or `/api/*` Route Handlers.
  - Never execute direct Prisma queries or S3 storage calls inside Client Components.
- **Secrets Isolation**: Never prefix private API keys with `NEXT_PUBLIC_`. Environment variables like `OPENAI_API_KEY`, `DATABASE_URL`, and `S3_SECRET_KEY` must remain strictly server-side.

### 3. Input Validation & Type Safety
- **Zod on Ingestion**: Every Server Action and Route Handler must validate incoming payloads with a Zod schema before executing business logic.
- **Strict TypeScript**: Never use `any`. Define and export clean domain interfaces in `src/types/`.
- **Compile Verification**: Verify that code passes type-checking (`tsc --noEmit`) without errors.

### 4. UI State Handling (The 4 States Rule)
Every data-dependent view (Dossier, Pipeline, Jobs list) must explicitly handle:
1. **Loading State**: Render skeleton screens (`Skeleton`) or contextual spinners during data fetches.
2. **Empty State**: Render clear, helpful empty state messages with call-to-action buttons when no data exists.
3. **Error State**: Render informative, non-blocking error alerts with retry capabilities when operations fail.
4. **Data State**: Render clean, accessible UI built with Tailwind CSS and shadcn/ui primitives.

### 5. Architectural Simplicity
- Use the unified Next.js fullstack structure. Do NOT introduce external backend microservices, Redis caching layers, or custom Node.js Express servers.
- Keep components modular (under 250 lines where practical). Extract reusable sub-components (e.g., `CriteriaBadge`, `EvidencePopover`, `NotesCard`).

---

## Implementation Workflow for Next.js Tasks

1. **Check Assigned Task**: Identify the exact checkbox in `IMPLEMENTATION_PLAN.md`.
2. **Inspect Existing Files**: Check `src/app/`, `src/components/`, `src/lib/`, and `prisma/schema.prisma`.
3. **Define Types & Zod Schemas**: Declare data transfer objects and validation schemas in `src/types/` or `src/lib/validations/`.
4. **Build Server Logic**: Implement the Server Action or Route Handler with error handling and logging.
5. **Assemble Component**: Build or update the UI component utilizing shadcn/ui and Tailwind CSS.
6. **Verify UI States**: Test loading, empty, and error scenarios.

---

## Verification Requirements
Before concluding any Next.js task:
- [ ] Run `tsc --noEmit` and confirm 0 type errors.
- [ ] Ensure all form inputs have server-side Zod validation.
- [ ] Verify that no API keys or secrets are exposed to client bundles.
- [ ] Confirm no features outside the assigned task were created or modified.
