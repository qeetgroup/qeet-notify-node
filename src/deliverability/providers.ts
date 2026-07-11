import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/http.js";
import type { CreatedResource } from "../types/common.js";
import { required } from "../utils/validation.js";

/** A channel→vendor configuration (credentials masked). */
export interface Provider {
  id: string;
  channel: string;
  provider: string;
  priority: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/** The body of `providers.create`. Channel, provider, and config are required; config is stored encrypted. */
export interface CreateProviderInput {
  channel: string;
  provider: string;
  priority?: number;
  config: Record<string, unknown>;
}

/** The body of `providers.update`. Omitted fields are left unchanged. */
export interface UpdateProviderInput {
  priority?: number;
  is_active?: boolean;
  config?: Record<string, unknown>;
}

/** Manages per-channel vendor configurations (encrypted credentials). */
export class ProvidersService {
  constructor(private readonly t: Transport) {}

  async list(opts?: RequestOpts): Promise<Provider[]> {
    const env = await this.t.get<{ providers?: Provider[] }>("/v1/providers", opts);
    return env.providers ?? [];
  }

  /** Stores a new provider config; resolves with its new ID. */
  create(input: CreateProviderInput, opts?: RequestOpts): Promise<CreatedResource> {
    required("channel", input.channel);
    required("provider", input.provider);
    if (!input.config) required("config", "");
    return this.t.post<CreatedResource>("/v1/providers", input, opts);
  }

  update(id: string, input: UpdateProviderInput, opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.put(`/v1/providers/${encodeURIComponent(id)}`, input, opts);
  }

  delete(id: string, opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.delete(`/v1/providers/${encodeURIComponent(id)}`, opts);
  }
}
