import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/http.js";
import { paginate } from "../transport/pagination.js";
import type { CreatedResource, ListParams } from "../types/common.js";
import { required } from "../utils/validation.js";

/** A push-token provider. */
export type PushProvider = "fcm" | "apns" | "webpush";

/** A notification recipient. Email/phone are never returned by the standard read endpoints (encrypted at rest) — use `exportData` for the decrypted DPDP view. */
export interface Subscriber {
  id: string;
  external_id: string;
  locale: string;
  timezone: string;
  metadata?: Record<string, unknown>;
  is_deleted: boolean;
  created_at: string;
  updated_at: string;
}

/** The body of `subscribers.create`. `external_id` is required. */
export interface CreateSubscriberInput {
  external_id: string;
  email?: string;
  phone?: string;
  whatsapp_id?: string;
  locale?: string;
  timezone?: string;
  metadata?: Record<string, unknown>;
}

/** The body of `subscribers.update`. Omitted fields are left unchanged; metadata is shallow-merged. */
export interface UpdateSubscriberInput {
  locale?: string;
  timezone?: string;
  metadata?: Record<string, unknown>;
}

/** One channel+category opt-in row. */
export interface Preference {
  channel: string;
  category: string;
  is_opted_in: boolean;
}

/** A registered push token on a subscriber. */
export interface Device {
  provider?: PushProvider;
  token: string;
  platform?: string;
  p256dh?: string;
  auth?: string;
}

/** The body of `subscribers.registerDevice`. `token` is required. For provider "webpush", `p256dh` and `auth` are required by the backend. */
export interface RegisterDeviceInput {
  provider?: PushProvider;
  token: string;
  platform?: string;
  p256dh?: string;
  auth?: string;
}

/** One row in the append-only DPDP consent ledger. */
export interface Consent {
  channel: string;
  category: string;
  opted_in: boolean;
  source: string;
  purpose?: string;
  version?: string;
  actor?: string;
  created_at: string;
}

/** The body of `subscribers.recordConsent`. `channel` and `opted_in` are required. */
export interface RecordConsentInput {
  channel: string;
  opted_in: boolean;
  category?: string;
  source?: string;
  purpose?: string;
  version?: string;
}

/** The decrypted profile in a DPDP export — unlike `Subscriber`, email/phone are present (null when unset or erased). */
export interface SubscriberExport {
  id: string;
  external_id: string;
  email: string | null;
  phone: string | null;
  whatsapp_id: string | null;
  locale: string;
  timezone: string;
  metadata: Record<string, unknown>;
  is_deleted: boolean;
  created_at: string;
}

/** The full DPDP data-subject export for one subscriber. */
export interface SubscriberData {
  subscriber: SubscriberExport;
  preferences: Preference[];
  consent_history: Consent[];
}

/** One page of a `subscribers.list` call. */
export interface SubscriberPage {
  data: Subscriber[];
  total: number;
}

/** Manages recipients — profiles, channel preferences, push devices, and the DPDP consent ledger. */
export class SubscribersService {
  constructor(private readonly t: Transport) {}

  async list(params: ListParams = {}, opts?: RequestOpts): Promise<SubscriberPage> {
    const env = await this.t.get<{ subscribers?: Subscriber[]; total?: number }>("/v1/subscribers", {
      ...opts,
      query: { limit: params.limit, offset: params.offset },
    });
    return { data: env.subscribers ?? [], total: env.total ?? 0 };
  }

  /** Iterates every subscriber across pages lazily. */
  all(params: ListParams = {}, opts?: RequestOpts): AsyncGenerator<Subscriber, void, void> {
    return paginate((limit, offset) => this.list({ ...params, limit, offset }, opts), params.limit ?? 50, params.offset);
  }

  /** Adds a subscriber; resolves with its new ID. */
  create(input: CreateSubscriberInput, opts?: RequestOpts): Promise<CreatedResource> {
    required("external_id", input.external_id);
    return this.t.post<CreatedResource>("/v1/subscribers", input, opts);
  }

  get(id: string, opts?: RequestOpts): Promise<Subscriber> {
    required("id", id);
    return this.t.get<Subscriber>(`/v1/subscribers/${encodeURIComponent(id)}`, opts);
  }

  update(id: string, input: UpdateSubscriberInput, opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.put(`/v1/subscribers/${encodeURIComponent(id)}`, input, opts);
  }

  /** DPDP right-to-erasure: PII is hard-deleted and the record tombstoned. Irreversible. */
  delete(id: string, opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.delete(`/v1/subscribers/${encodeURIComponent(id)}`, opts);
  }

  async getPreferences(id: string, opts?: RequestOpts): Promise<Preference[]> {
    required("id", id);
    const env = await this.t.get<{ preferences?: Preference[] }>(`/v1/subscribers/${encodeURIComponent(id)}/preferences`, opts);
    return env.preferences ?? [];
  }

  /** Sets opt-in/out for one or more channel+category pairs (each is also appended to the consent ledger). */
  updatePreferences(id: string, preferences: Preference[], opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.put(`/v1/subscribers/${encodeURIComponent(id)}/preferences`, { preferences }, opts);
  }

  /** Serves a DPDP data-subject access/export request. */
  exportData(id: string, opts?: RequestOpts): Promise<SubscriberData> {
    required("id", id);
    return this.t.get<SubscriberData>(`/v1/subscribers/${encodeURIComponent(id)}/data`, opts);
  }

  async listDevices(id: string, opts?: RequestOpts): Promise<Device[]> {
    required("id", id);
    const env = await this.t.get<{ devices?: Device[] }>(`/v1/subscribers/${encodeURIComponent(id)}/devices`, opts);
    return env.devices ?? [];
  }

  /** Adds or refreshes a push token on a subscriber (de-duplicated by token value). */
  registerDevice(id: string, input: RegisterDeviceInput, opts?: RequestOpts): Promise<void> {
    required("id", id);
    required("token", input.token);
    return this.t.post(`/v1/subscribers/${encodeURIComponent(id)}/devices`, input, opts);
  }

  /** Removes a push token (by token value) from a subscriber. */
  unregisterDevice(id: string, token: string, opts?: RequestOpts): Promise<void> {
    required("id", id);
    required("token", token);
    return this.t.delete(`/v1/subscribers/${encodeURIComponent(id)}/devices/${encodeURIComponent(token)}`, opts);
  }

  async listConsent(id: string, opts?: RequestOpts): Promise<Consent[]> {
    required("id", id);
    const env = await this.t.get<{ consent?: Consent[] }>(`/v1/subscribers/${encodeURIComponent(id)}/consent`, opts);
    return env.consent ?? [];
  }

  /** Appends a consent change to the ledger and mirrors it into the preference matrix. */
  recordConsent(id: string, input: RecordConsentInput, opts?: RequestOpts): Promise<void> {
    required("id", id);
    required("channel", input.channel);
    return this.t.post(`/v1/subscribers/${encodeURIComponent(id)}/consent`, input, opts);
  }
}
