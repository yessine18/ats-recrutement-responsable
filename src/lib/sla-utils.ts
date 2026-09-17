/**
 * Utility functions for formatting Interview Feedback SLA durations and statuses.
 * Respects dynamic persisted feedbackDueAt without hardcoding durations.
 */

export interface SlaBreakdown {
  isOverdue: boolean;
  days: number;
  hours: number;
  minutes: number;
  totalMinutes: number;
}

export function calculateSlaBreakdown(
  dueAt: Date | string,
  now: Date | string = new Date()
): SlaBreakdown {
  const targetDate = typeof dueAt === "string" ? new Date(dueAt) : dueAt;
  const nowDate = typeof now === "string" ? new Date(now) : now;

  const diffMs = targetDate.getTime() - nowDate.getTime();
  const isOverdue = diffMs < 0;
  const absMs = Math.abs(diffMs);

  const totalMinutes = Math.floor(absMs / 60000);
  const days = Math.floor(totalMinutes / (24 * 60));
  const hours = Math.floor((totalMinutes % (24 * 60)) / 60);
  const minutes = totalMinutes % 60;

  return {
    isOverdue,
    days,
    hours,
    minutes,
    totalMinutes,
  };
}

/**
 * Formats the remaining time until SLA deadline.
 * Examples: "9 min restantes", "2 h restantes", "1 j 30 min restantes", "1 j 4 h restantes"
 */
export function formatSlaRemaining(
  dueAt: Date | string,
  now: Date | string = new Date()
): string {
  const { isOverdue, days, hours, minutes } = calculateSlaBreakdown(dueAt, now);

  if (isOverdue) {
    return "Délai dépassé";
  }

  // Under 60 minutes
  if (days === 0 && hours === 0) {
    const m = Math.max(1, minutes);
    return `${m} min restante${m > 1 ? "s" : ""}`;
  }

  // Under 24 hours
  if (days === 0) {
    if (minutes === 0) {
      return `${hours} h restante${hours > 1 ? "s" : ""}`;
    }
    return `${hours} h ${minutes} min restante${hours > 1 || minutes > 1 ? "s" : ""}`;
  }

  // 1 day or more
  const dayStr = `${days} j`;
  if (hours === 0 && minutes > 0) {
    return `${dayStr} ${minutes} min restantes`;
  }
  if (hours > 0) {
    return `${dayStr} ${hours} h restantes`;
  }
  return `${dayStr} restant${days > 1 ? "s" : ""}`;
}

/**
 * Formats the elapsed overdue duration.
 * Examples: "15 min de retard", "3 h de retard", "1 j 4 h de retard", "2 j de retard"
 */
export function formatSlaOverdue(
  dueAt: Date | string,
  now: Date | string = new Date()
): string {
  const { isOverdue, days, hours, minutes } = calculateSlaBreakdown(dueAt, now);

  if (!isOverdue) {
    return "Dans les délais";
  }

  // Under 60 minutes
  if (days === 0 && hours === 0) {
    const m = Math.max(1, minutes);
    return `${m} min de retard`;
  }

  // Under 24 hours
  if (days === 0) {
    if (minutes === 0) {
      return `${hours} h de retard`;
    }
    return `${hours} h ${minutes} min de retard`;
  }

  // 1 day or more
  const dayStr = `${days} j`;
  if (hours > 0) {
    return `${dayStr} ${hours} h de retard`;
  }
  if (minutes > 0) {
    return `${dayStr} ${minutes} min de retard`;
  }
  return `${dayStr} de retard`;
}
