import { env } from "@/lib/env";
import {
  N8nInterviewScheduledPayload,
  n8nInterviewScheduledPayloadSchema,
  N8nInterviewCompletedPayload,
  n8nInterviewCompletedPayloadSchema,
  N8nInterviewCancelledPayload,
  n8nInterviewCancelledPayloadSchema,
  N8nInterviewRescheduledPayload,
  n8nInterviewRescheduledPayloadSchema,
  N8nInterviewFeedbackOverduePayload,
  n8nInterviewFeedbackOverduePayloadSchema,
  N8nDispatchResult,
} from "@/types/interview";
import { WorkflowStatus } from "@prisma/client";

/**
 * Server-side service handling external business automation dispatches to n8n.
 * Browser client components MUST NEVER import or call this service directly.
 */
export class N8nService {
  private getWebhookUrl(): string | undefined {
    const directUrl = process.env.N8N_INTERVIEW_SCHEDULED_WEBHOOK_URL;
    if (directUrl && directUrl.trim().length > 0) {
      return directUrl.trim();
    }

    const baseUrl = process.env.N8N_WEBHOOK_BASE_URL;
    if (baseUrl && baseUrl.trim().length > 0) {
      return `${baseUrl.replace(/\/$/, "")}/interview-scheduled`;
    }

    return undefined;
  }

  private getCompletedWebhookUrl(): string | undefined {
    const directUrl = process.env.N8N_INTERVIEW_COMPLETED_WEBHOOK_URL;
    if (directUrl && directUrl.trim().length > 0) {
      return directUrl.trim();
    }

    const baseUrl = process.env.N8N_WEBHOOK_BASE_URL;
    if (baseUrl && baseUrl.trim().length > 0) {
      return `${baseUrl.replace(/\/$/, "")}/ats/interviews/completed`;
    }

    return undefined;
  }

  private getCancelledWebhookUrl(): string | undefined {
    const directUrl = process.env.N8N_INTERVIEW_CANCELLED_WEBHOOK_URL;
    if (directUrl && directUrl.trim().length > 0) {
      return directUrl.trim();
    }

    // Default: use the same router webhook endpoint as interview scheduled
    return this.getWebhookUrl();
  }

  private getRescheduledWebhookUrl(): string | undefined {
    const directUrl = process.env.N8N_INTERVIEW_RESCHEDULED_WEBHOOK_URL;
    if (directUrl && directUrl.trim().length > 0) {
      return directUrl.trim();
    }

    // Default: use the same router webhook endpoint as interview scheduled
    return this.getWebhookUrl();
  }

  private getFeedbackOverdueWebhookUrl(): string | undefined {
    const directUrl = process.env.N8N_INTERVIEW_OVERDUE_WEBHOOK_URL;
    if (directUrl && directUrl.trim().length > 0) {
      return directUrl.trim();
    }

    const baseUrl = process.env.N8N_WEBHOOK_BASE_URL;
    if (baseUrl && baseUrl.trim().length > 0) {
      return `${baseUrl.replace(/\/$/, "")}/ats/interviews/overdue`;
    }

    // Fallback: router webhook
    return this.getWebhookUrl();
  }

  /**
   * Dispatches an INTERVIEW_SCHEDULED payload to the n8n webhook.
   * Enforces payload schema validation and provides resilient error handling.
   */
  async dispatchInterviewScheduled(
    payload: N8nInterviewScheduledPayload
  ): Promise<N8nDispatchResult> {
    // 1. Validate payload against contract schema
    const validation = n8nInterviewScheduledPayloadSchema.safeParse(payload);
    if (!validation.success) {
      const errorMsg = `Contrat de payload n8n invalide: ${validation.error.issues.map((i) => i.message).join(", ")}`;
      console.error("[n8nService] Validation error:", errorMsg);
      return {
        success: false,
        status: WorkflowStatus.FAILED,
        error: errorMsg,
      };
    }

    // 2. Validate webhook URL availability
    const webhookUrl = this.getWebhookUrl();
    if (!webhookUrl || webhookUrl.trim().length === 0) {
      const errorMsg =
        "URL webhook n8n non configurée. Veuillez définir N8N_INTERVIEW_SCHEDULED_WEBHOOK_URL dans les variables d'environnement serveur.";
      console.warn("[n8nService] Missing webhook URL:", errorMsg);
      return {
        success: false,
        status: WorkflowStatus.FAILED,
        error: errorMsg,
      };
    }

    // 3. Dispatch POST request with timeout
    try {
      // 10 second timeout using AbortSignal
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (process.env.N8N_WEBHOOK_SECRET) {
        headers["x-n8n-webhook-secret"] = process.env.N8N_WEBHOOK_SECRET;
      }

      console.info(
        `[n8nService] Dispatching INTERVIEW_SCHEDULED for candidate=${payload.candidate.id}, interview=${payload.interviewId}`
      );

      const response = await fetch(webhookUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(validation.data),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let responseBody = "";
        try {
          responseBody = await response.text();
        } catch {
          // ignore body read error
        }

        const sanitizedError = `Le serveur n8n a retourné un statut HTTP ${response.status}${
          responseBody ? `: ${responseBody.slice(0, 150)}` : ""
        }`;

        console.error(`[n8nService] HTTP error from n8n (${response.status}):`, sanitizedError);

        return {
          success: false,
          status: WorkflowStatus.FAILED,
          statusCode: response.status,
          error: sanitizedError,
        };
      }

      let responseData: any = null;
      try {
        const text = await response.text();
        if (text) {
          responseData = JSON.parse(text);
        }
      } catch {
        // ignore parse error
      }

      console.info(
        `[n8nService] Successfully dispatched to n8n (HTTP ${response.status}) for interview=${payload.interviewId}`
      );

      return {
        success: true,
        status: WorkflowStatus.DISPATCHED,
        statusCode: response.status,
        dispatchedAt: new Date().toISOString(),
        calendarEventId: responseData?.calendarEventId || null,
        meetUrl: responseData?.meetUrl || null,
        rawResponse: responseData,
      };
    } catch (err: any) {
      const isAbort = err?.name === "AbortError";
      const errorMsg = isAbort
        ? "Délai de connexion n8n dépassé (timeout 10s). Le webhook distant ne répond pas."
        : `Erreur réseau lors de l'appel au webhook n8n: ${err?.message || "Connexion refusée"}`;

      console.error("[n8nService] Network/dispatch failure:", errorMsg);

      return {
        success: false,
        status: WorkflowStatus.FAILED,
        error: errorMsg,
      };
    }
  }

  /**
   * Dispatches an INTERVIEW_COMPLETED payload to the n8n webhook.
   * Enforces payload schema validation and provides resilient error handling.
   */
  async dispatchInterviewCompleted(
    payload: N8nInterviewCompletedPayload
  ): Promise<N8nDispatchResult> {
    // 1. Validate payload against contract schema
    const validation = n8nInterviewCompletedPayloadSchema.safeParse(payload);
    if (!validation.success) {
      const errorMsg = `Contrat de payload n8n INTERVIEW_COMPLETED invalide: ${validation.error.issues.map((i) => i.message).join(", ")}`;
      console.error("[n8nService] Validation error:", errorMsg);
      return {
        success: false,
        status: WorkflowStatus.FAILED,
        error: errorMsg,
      };
    }

    // 2. Validate webhook URL availability
    const webhookUrl = this.getCompletedWebhookUrl();
    if (!webhookUrl || webhookUrl.trim().length === 0) {
      const errorMsg =
        "URL webhook n8n non configurée. Veuillez définir N8N_INTERVIEW_COMPLETED_WEBHOOK_URL dans les variables d'environnement serveur.";
      console.warn("[n8nService] Missing webhook URL:", errorMsg);
      return {
        success: false,
        status: WorkflowStatus.FAILED,
        error: errorMsg,
      };
    }

    // 3. Dispatch POST request with timeout
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (process.env.N8N_WEBHOOK_SECRET) {
        headers["x-n8n-webhook-secret"] = process.env.N8N_WEBHOOK_SECRET;
      }

      console.info(
        `[n8nService] Dispatching INTERVIEW_COMPLETED for candidate=${payload.candidate.id}, interview=${payload.interviewId}`
      );

      const response = await fetch(webhookUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(validation.data),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let responseBody = "";
        try {
          responseBody = await response.text();
        } catch {
          // ignore body read error
        }

        const sanitizedError = `Le serveur n8n a retourné un statut HTTP ${response.status}${
          responseBody ? `: ${responseBody.slice(0, 150)}` : ""
        }`;

        console.error(`[n8nService] HTTP error from n8n (${response.status}):`, sanitizedError);

        return {
          success: false,
          status: WorkflowStatus.FAILED,
          statusCode: response.status,
          error: sanitizedError,
        };
      }

      console.info(
        `[n8nService] Successfully dispatched INTERVIEW_COMPLETED to n8n (HTTP ${response.status}) for interview=${payload.interviewId}`
      );

      return {
        success: true,
        status: WorkflowStatus.DISPATCHED,
        statusCode: response.status,
        dispatchedAt: new Date().toISOString(),
      };
    } catch (err: any) {
      const isAbort = err?.name === "AbortError";
      const errorMsg = isAbort
        ? "Délai de connexion n8n dépassé (timeout 10s). Le webhook distant ne répond pas."
        : `Erreur réseau lors de l'appel au webhook n8n: ${err?.message || "Connexion refusée"}`;

      console.error("[n8nService] Network/dispatch failure:", errorMsg);

      return {
        success: false,
        status: WorkflowStatus.FAILED,
        error: errorMsg,
      };
    }
  }

  /**
   * Dispatches an INTERVIEW_CANCELLED payload to the n8n webhook.
   * Enforces payload schema validation and provides resilient error handling.
   */
  async dispatchInterviewCancelled(
    payload: N8nInterviewCancelledPayload
  ): Promise<N8nDispatchResult> {
    // 1. Validate payload against contract schema
    const validation = n8nInterviewCancelledPayloadSchema.safeParse(payload);
    if (!validation.success) {
      const errorMsg = `Contrat de payload n8n INTERVIEW_CANCELLED invalide: ${validation.error.issues.map((i) => i.message).join(", ")}`;
      console.error("[n8nService] Validation error:", errorMsg);
      return {
        success: false,
        status: WorkflowStatus.FAILED,
        error: errorMsg,
      };
    }

    // 2. Validate webhook URL availability
    const webhookUrl = this.getCancelledWebhookUrl();
    if (!webhookUrl || webhookUrl.trim().length === 0) {
      const errorMsg =
        "URL webhook n8n non configurée. Veuillez définir N8N_INTERVIEW_SCHEDULED_WEBHOOK_URL ou N8N_INTERVIEW_CANCELLED_WEBHOOK_URL dans les variables d'environnement serveur.";
      console.warn("[n8nService] Missing webhook URL:", errorMsg);
      return {
        success: false,
        status: WorkflowStatus.FAILED,
        error: errorMsg,
      };
    }

    // 3. Dispatch POST request with timeout
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (process.env.N8N_WEBHOOK_SECRET) {
        headers["x-n8n-webhook-secret"] = process.env.N8N_WEBHOOK_SECRET;
      }

      console.info(
        `[n8nService] Dispatching INTERVIEW_CANCELLED for candidate=${payload.candidate.id}, interview=${payload.interviewId}`
      );

      const response = await fetch(webhookUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(validation.data),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let responseBody = "";
        try {
          responseBody = await response.text();
        } catch {
          // ignore body read error
        }

        const sanitizedError = `Le serveur n8n a retourné un statut HTTP ${response.status}${
          responseBody ? `: ${responseBody.slice(0, 150)}` : ""
        }`;

        console.error(`[n8nService] HTTP error from n8n (${response.status}):`, sanitizedError);

        return {
          success: false,
          status: WorkflowStatus.FAILED,
          statusCode: response.status,
          error: sanitizedError,
        };
      }

      let responseData: any = null;
      try {
        const text = await response.text();
        if (text) {
          responseData = JSON.parse(text);
        }
      } catch {
        // ignore parse error
      }

      console.info(
        `[n8nService] Successfully dispatched INTERVIEW_CANCELLED to n8n (HTTP ${response.status}) for interview=${payload.interviewId}`
      );

      return {
        success: true,
        status: WorkflowStatus.DISPATCHED,
        statusCode: response.status,
        dispatchedAt: new Date().toISOString(),
        calendarEventId: responseData?.calendarEventId || null,
        meetUrl: responseData?.meetUrl || null,
        rawResponse: responseData,
      };
    } catch (err: any) {
      const isAbort = err?.name === "AbortError";
      const errorMsg = isAbort
        ? "Délai de connexion n8n dépassé (timeout 10s). Le webhook distant ne répond pas."
        : `Erreur réseau lors de l'appel au webhook n8n: ${err?.message || "Connexion refusée"}`;

      console.error("[n8nService] Network/dispatch failure:", errorMsg);

      return {
        success: false,
        status: WorkflowStatus.FAILED,
        error: errorMsg,
      };
    }
  }

  /**
   * Dispatches an INTERVIEW_RESCHEDULED payload to the n8n webhook.
   * Enforces payload schema validation and provides resilient error handling.
   */
  async dispatchInterviewRescheduled(
    payload: N8nInterviewRescheduledPayload
  ): Promise<N8nDispatchResult> {
    // 1. Validate payload against contract schema
    const validation = n8nInterviewRescheduledPayloadSchema.safeParse(payload);
    if (!validation.success) {
      const errorMsg = `Contrat de payload n8n INTERVIEW_RESCHEDULED invalide: ${validation.error.issues.map((i) => i.message).join(", ")}`;
      console.error("[n8nService] Validation error:", errorMsg);
      return {
        success: false,
        status: WorkflowStatus.FAILED,
        error: errorMsg,
      };
    }

    // 2. Validate webhook URL availability
    const webhookUrl = this.getRescheduledWebhookUrl();
    if (!webhookUrl || webhookUrl.trim().length === 0) {
      const errorMsg =
        "URL webhook n8n non configurée. Veuillez définir N8N_INTERVIEW_SCHEDULED_WEBHOOK_URL ou N8N_INTERVIEW_RESCHEDULED_WEBHOOK_URL dans les variables d'environnement serveur.";
      console.warn("[n8nService] Missing webhook URL:", errorMsg);
      return {
        success: false,
        status: WorkflowStatus.FAILED,
        error: errorMsg,
      };
    }

    // 3. Dispatch POST request with timeout
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (process.env.N8N_WEBHOOK_SECRET) {
        headers["x-n8n-webhook-secret"] = process.env.N8N_WEBHOOK_SECRET;
      }

      console.info(
        `[n8nService] Dispatching INTERVIEW_RESCHEDULED for candidate=${payload.candidate.id}, interview=${payload.interviewId}`
      );

      const response = await fetch(webhookUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(validation.data),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let responseBody = "";
        try {
          responseBody = await response.text();
        } catch {
          // ignore body read error
        }

        const sanitizedError = `Le serveur n8n a retourné un statut HTTP ${response.status}${
          responseBody ? `: ${responseBody.slice(0, 150)}` : ""
        }`;

        console.error(`[n8nService] HTTP error from n8n (${response.status}):`, sanitizedError);

        return {
          success: false,
          status: WorkflowStatus.FAILED,
          statusCode: response.status,
          error: sanitizedError,
        };
      }

      let responseData: any = null;
      try {
        const text = await response.text();
        if (text) {
          responseData = JSON.parse(text);
        }
      } catch {
        // ignore parse error
      }

      console.info(
        `[n8nService] Successfully dispatched INTERVIEW_RESCHEDULED to n8n (HTTP ${response.status}) for interview=${payload.interviewId}`
      );

      return {
        success: true,
        status: WorkflowStatus.DISPATCHED,
        statusCode: response.status,
        dispatchedAt: new Date().toISOString(),
        calendarEventId: responseData?.calendarEventId || null,
        meetUrl: responseData?.meetUrl || null,
        rawResponse: responseData,
      };
    } catch (err: any) {
      const isAbort = err?.name === "AbortError";
      const errorMsg = isAbort
        ? "Délai de connexion n8n dépassé (timeout 10s). Le webhook distant ne répond pas."
        : `Erreur réseau lors de l'appel au webhook n8n: ${err?.message || "Connexion refusée"}`;

      console.error("[n8nService] Network/dispatch failure:", errorMsg);

      return {
        success: false,
        status: WorkflowStatus.FAILED,
        error: errorMsg,
      };
    }
  }

  /**
   * Dispatches an INTERVIEW_FEEDBACK_OVERDUE payload to the n8n webhook.
   * Enforces payload schema validation and provides resilient error handling.
   */
  async dispatchInterviewFeedbackOverdue(
    payload: N8nInterviewFeedbackOverduePayload
  ): Promise<N8nDispatchResult> {
    // 1. Validate payload against contract schema
    const validation = n8nInterviewFeedbackOverduePayloadSchema.safeParse(payload);
    if (!validation.success) {
      const errorMsg = `Contrat de payload n8n INTERVIEW_FEEDBACK_OVERDUE invalide: ${validation.error.issues.map((i) => i.message).join(", ")}`;
      console.error("[n8nService] Validation error:", errorMsg);
      return {
        success: false,
        status: WorkflowStatus.FAILED,
        error: errorMsg,
      };
    }

    // 2. Validate webhook URL availability
    const webhookUrl = this.getFeedbackOverdueWebhookUrl();
    if (!webhookUrl || webhookUrl.trim().length === 0) {
      const errorMsg =
        "URL webhook n8n non configurée. Veuillez définir N8N_INTERVIEW_SCHEDULED_WEBHOOK_URL ou N8N_INTERVIEW_OVERDUE_WEBHOOK_URL dans les variables d'environnement serveur.";
      console.warn("[n8nService] Missing webhook URL:", errorMsg);
      return {
        success: false,
        status: WorkflowStatus.FAILED,
        error: errorMsg,
      };
    }

    // 3. Dispatch POST request with timeout
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (process.env.N8N_WEBHOOK_SECRET) {
        headers["x-n8n-webhook-secret"] = process.env.N8N_WEBHOOK_SECRET;
      }

      console.info(
        `[n8nService] Dispatching INTERVIEW_FEEDBACK_OVERDUE for candidate=${payload.candidateId}, interview=${payload.interviewId}`
      );

      const response = await fetch(webhookUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(validation.data),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let responseBody = "";
        try {
          responseBody = await response.text();
        } catch {
          // ignore body read error
        }

        const sanitizedError = `Le serveur n8n a retourné un statut HTTP ${response.status}${
          responseBody ? `: ${responseBody.slice(0, 150)}` : ""
        }`;

        console.error(`[n8nService] HTTP error from n8n (${response.status}):`, sanitizedError);

        return {
          success: false,
          status: WorkflowStatus.FAILED,
          statusCode: response.status,
          error: sanitizedError,
        };
      }

      let responseData: any = null;
      try {
        const text = await response.text();
        if (text) {
          responseData = JSON.parse(text);
        }
      } catch {
        // ignore parse error
      }

      console.info(
        `[n8nService] Successfully dispatched INTERVIEW_FEEDBACK_OVERDUE to n8n (HTTP ${response.status}) for interview=${payload.interviewId}`
      );

      return {
        success: true,
        status: WorkflowStatus.DISPATCHED,
        statusCode: response.status,
        dispatchedAt: new Date().toISOString(),
        calendarEventId: responseData?.calendarEventId || null,
        meetUrl: responseData?.meetUrl || null,
        rawResponse: responseData,
      };
    } catch (err: any) {
      const isAbort = err?.name === "AbortError";
      const errorMsg = isAbort
        ? "Délai de connexion n8n dépassé (timeout 10s). Le webhook distant ne répond pas."
        : `Erreur réseau lors de l'appel au webhook n8n: ${err?.message || "Connexion refusée"}`;

      console.error("[n8nService] Network/dispatch failure:", errorMsg);

      return {
        success: false,
        status: WorkflowStatus.FAILED,
        error: errorMsg,
      };
    }
  }
}

export const n8nService = new N8nService();
