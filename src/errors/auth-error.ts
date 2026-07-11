/**
 * Thrown by local verification helpers (webhook signature checks) when input
 * is untrusted — a client-side check, not a server response. Distinct from
 * `ApiError` so a bad webhook signature never looks like an API failure.
 */
export class AuthError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    Object.setPrototypeOf(this, AuthError.prototype);
  }
}
