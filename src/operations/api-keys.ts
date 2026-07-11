import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/http.js";
import { required } from "../utils/validation.js";

/** An API-key scope. */
export type ApiKeyScope = "full" | "read" | "send";

/** An API-key record (the secret itself is never returned after creation). */
export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  scope: string;
  created_at: string;
  revoked_at?: string;
}

/** The body of `apiKeys.create`. Name is required; scope defaults to "full". */
export interface CreateApiKeyInput {
  name: string;
  scope?: ApiKeyScope;
}

/** The one-time result of `apiKeys.create` — `key` is the raw secret, shown only here. */
export interface CreatedApiKey {
  id: string;
  key: string;
  prefix: string;
  scope: string;
  warning: string;
}

/** Manages the tenant's scoped API keys. */
export class APIKeysService {
  constructor(private readonly t: Transport) {}

  async list(opts?: RequestOpts): Promise<ApiKey[]> {
    const env = await this.t.get<{ api_keys?: ApiKey[] }>("/v1/api-keys", opts);
    return env.api_keys ?? [];
  }

  /** Generates a new scoped API key. The raw `key` in the result is returned only once — store it securely. */
  create(input: CreateApiKeyInput, opts?: RequestOpts): Promise<CreatedApiKey> {
    required("name", input.name);
    return this.t.post<CreatedApiKey>("/v1/api-keys", input, opts);
  }

  /** Immediately revokes an API key. */
  revoke(id: string, opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.delete(`/v1/api-keys/${encodeURIComponent(id)}`, opts);
  }
}
