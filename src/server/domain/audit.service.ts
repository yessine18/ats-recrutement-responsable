import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export const AuditAction = {
  // Candidate lifecycle
  CANDIDATE_CREATED: "CANDIDATE_CREATED",
  CANDIDATE_UPDATED: "CANDIDATE_UPDATED",
  CANDIDATE_DELETED: "CANDIDATE_DELETED",

  // Application & Pipeline
  APPLICATION_STATUS_CHANGED: "APPLICATION_STATUS_CHANGED",
  HIRING_DECISION_UPDATED: "HIRING_DECISION_UPDATED",

  // Interview lifecycle
  INTERVIEW_CREATED: "INTERVIEW_CREATED",
  INTERVIEW_RESCHEDULED: "INTERVIEW_RESCHEDULED",
  INTERVIEW_CANCELLED: "INTERVIEW_CANCELLED",
  INTERVIEW_COMPLETED: "INTERVIEW_COMPLETED",

  // Interview Feedback Governance (Slice 3D)
  FEEDBACK_REMINDER_REQUESTED: "FEEDBACK_REMINDER_REQUESTED",
  FEEDBACK_RESOLVED_MANUALLY: "FEEDBACK_MANUALLY_RESOLVED",
  FEEDBACK_MANUALLY_RESOLVED: "FEEDBACK_MANUALLY_RESOLVED",
  FEEDBACK_SLA_EXTENDED: "FEEDBACK_SLA_EXTENDED",
  INTERVIEW_FEEDBACK_OVERDUE: "INTERVIEW_FEEDBACK_OVERDUE",

  // Job lifecycle
  JOB_CREATED: "JOB_CREATED",
  JOB_UPDATED: "JOB_UPDATED",
  JOB_ARCHIVED: "JOB_ARCHIVED",
  JOB_DELETED: "JOB_DELETED",
} as const;

export type AuditActionType = (typeof AuditAction)[keyof typeof AuditAction] | string;

export interface LogAuditOptions {
  actorEmail?: string | null;
  action: AuditActionType;
  targetEntity: "Candidate" | "Interview" | "Job" | "Application" | "Document" | string;
  targetId: string;
  metadata?: Record<string, any> | null;
  throwOnError?: boolean;
}

const SENSITIVE_KEY_PATTERNS = [
  "password",
  "secret",
  "token",
  "apikey",
  "api_key",
  "cron_secret",
  "authorization",
  "bearer",
  "filebuffer",
  "rawbuffer",
  "cvcontent",
  "buffer",
];

/**
 * Sanitizes metadata to guarantee that passwords, secrets, tokens, API keys,
 * raw CV buffers, and oversized text payloads are NEVER written to the audit log.
 */
export function sanitizeAuditMetadata(obj: any, depth = 0): any {
  if (obj === null || obj === undefined) return obj;
  if (depth > 5) return "[DEPTH_LIMIT_EXCEEDED]";

  if (Buffer.isBuffer(obj) || obj instanceof Uint8Array) {
    return `[BINARY_DATA_${obj.length}_BYTES]`;
  }

  if (typeof obj === "string") {
    // Truncate overly long text payloads (such as raw CV parsing output)
    if (obj.length > 500) {
      return `${obj.slice(0, 500)}... [truncated]`;
    }
    return obj;
  }

  if (typeof obj !== "object") {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.slice(0, 50).map((item) => sanitizeAuditMetadata(item, depth + 1));
  }

  const sanitized: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    const lowerKey = key.toLowerCase();
    const isSensitive = SENSITIVE_KEY_PATTERNS.some((pattern) => lowerKey.includes(pattern));

    if (isSensitive) {
      sanitized[key] = "[REDACTED]";
    } else {
      sanitized[key] = sanitizeAuditMetadata(value, depth + 1);
    }
  }

  return sanitized;
}

export class AuditService {
  /**
   * Records a business audit event in the AuditEvent table.
   * Safe and non-blocking by default: errors are logged to console without breaking primary operations,
   * unless `throwOnError: true` is passed or executed within a required transaction.
   */
  async log(
    options: LogAuditOptions,
    tx?: Prisma.TransactionClient
  ): Promise<{ success: boolean; eventId?: string; error?: string }> {
    const {
      actorEmail,
      action,
      targetEntity,
      targetId,
      metadata,
      throwOnError = false,
    } = options;

    const resolvedActor =
      actorEmail && actorEmail.trim().length > 0
        ? actorEmail.trim()
        : "system@ats.local";

    const cleanMetadata = metadata ? sanitizeAuditMetadata(metadata) : undefined;
    const client = tx || prisma;

    try {
      const event = await client.auditEvent.create({
        data: {
          actorEmail: resolvedActor,
          action,
          targetEntity,
          targetId,
          metadata: cleanMetadata as Prisma.InputJsonValue | undefined,
        },
      });

      return { success: true, eventId: event.id };
    } catch (err: any) {
      console.error(
        `[AuditService] Failed to record audit event for ${action} on ${targetEntity}:${targetId}:`,
        err?.message || err
      );

      if (throwOnError) {
        throw err;
      }

      return { success: false, error: err?.message || "Erreur audit inconnue." };
    }
  }

  /**
   * Retrieves audit events for an entity or actor.
   */
  async getAuditTrail(filter: {
    targetEntity?: string;
    targetId?: string;
    actorEmail?: string;
    limit?: number;
  }) {
    const { targetEntity, targetId, actorEmail, limit = 50 } = filter;
    const where: Prisma.AuditEventWhereInput = {};

    if (targetEntity) where.targetEntity = targetEntity;
    if (targetId) where.targetId = targetId;
    if (actorEmail) where.actorEmail = actorEmail;

    return prisma.auditEvent.findMany({
      where,
      orderBy: { timestamp: "desc" },
      take: Math.min(limit, 100),
    });
  }
}

export const auditService = new AuditService();
