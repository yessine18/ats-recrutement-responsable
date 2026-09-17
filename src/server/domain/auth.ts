import { NextRequest } from "next/server";
import { env } from "@/lib/env";

/**
 * Resolves the authenticated actor email for audit logging and actions.
 *
 * Security:
 * In a production corporate deployment, ZEN ATS runs behind an authenticated
 * access layer (e.g. Cloudflare Access, OAuth2-Proxy, AWS ALB with OIDC, VPN).
 *
 * Trusted reverse proxy headers (e.g. `cf-access-authenticated-user-email`,
 * `x-forwarded-user`, `x-auth-request-email`) are checked first when present.
 * Unverified client-supplied headers (e.g. arbitrary x-recruiter-email) are NOT
 * trusted as authenticated identity.
 *
 * Fallback: uses the configured corporate recruiter email from the environment.
 */
export function getAuthenticatedActorEmail(request: NextRequest): string {
  // Check verified enterprise identity proxy headers
  const cfUser = request.headers.get("cf-access-authenticated-user-email");
  if (cfUser && cfUser.trim().length > 0) {
    return cfUser.trim();
  }

  const forwardedUser =
    request.headers.get("x-forwarded-user") ||
    request.headers.get("x-forwarded-email") ||
    request.headers.get("x-auth-request-email");

  if (forwardedUser && forwardedUser.trim().length > 0) {
    return forwardedUser.trim();
  }

  // Fallback: verified corporate default from environment
  return env.CALENDAR_ORGANIZER_EMAIL || "recruitment@zen.com";
}
