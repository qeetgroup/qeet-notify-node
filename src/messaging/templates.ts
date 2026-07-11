import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/http.js";
import { paginate } from "../transport/pagination.js";
import type { CreatedResource, ListParams } from "../types/common.js";
import { required } from "../utils/validation.js";

/** A channel/locale-specific Handlebars message template. */
export interface Template {
  id: string;
  name: string;
  channel: string;
  locale: string;
  subject?: string;
  body: string;
  metadata?: Record<string, unknown>;
  is_active: boolean;
  version: number;
  created_at: string;
  updated_at: string;
}

/** The body of `templates.create`. Name, channel, and body are required. */
export interface CreateTemplateInput {
  name: string;
  channel: string;
  locale?: string;
  subject?: string;
  body: string;
  metadata?: Record<string, unknown>;
}

/** The body of `templates.update`. Omitted fields are left unchanged. */
export interface UpdateTemplateInput {
  name?: string;
  subject?: string;
  body?: string;
  locale?: string;
  metadata?: Record<string, unknown>;
  is_active?: boolean;
}

/** Narrows a `templates.list` call. */
export interface TemplateListParams extends ListParams {
  channel?: string;
}

/** One page of a `templates.list` call. */
export interface TemplatePage {
  data: Template[];
  total: number;
}

/** Manages Handlebars notification templates (per channel and locale). */
export class TemplatesService {
  constructor(private readonly t: Transport) {}

  async list(params: TemplateListParams = {}, opts?: RequestOpts): Promise<TemplatePage> {
    const env = await this.t.get<{ templates?: Template[]; total?: number }>("/v1/templates", {
      ...opts,
      query: { limit: params.limit, offset: params.offset, channel: params.channel },
    });
    return { data: env.templates ?? [], total: env.total ?? 0 };
  }

  /** Iterates every template across pages lazily. */
  all(params: TemplateListParams = {}, opts?: RequestOpts): AsyncGenerator<Template, void, void> {
    return paginate((limit, offset) => this.list({ ...params, limit, offset }, opts), params.limit ?? 50, params.offset);
  }

  get(id: string, opts?: RequestOpts): Promise<Template> {
    required("id", id);
    return this.t.get<Template>(`/v1/templates/${encodeURIComponent(id)}`, opts);
  }

  /** Adds a template; resolves with its new ID. */
  create(input: CreateTemplateInput, opts?: RequestOpts): Promise<CreatedResource> {
    return this.t.post<CreatedResource>("/v1/templates", input, opts);
  }

  /** Edits a template; resolves with the bumped version. */
  update(id: string, input: UpdateTemplateInput, opts?: RequestOpts): Promise<{ id: string; version: number }> {
    required("id", id);
    return this.t.put<{ id: string; version: number }>(`/v1/templates/${encodeURIComponent(id)}`, input, opts);
  }

  /** Soft-deletes a template (sets it inactive). */
  delete(id: string, opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.delete(`/v1/templates/${encodeURIComponent(id)}`, opts);
  }

  /** Marks the current version published; resolves with that version number. */
  publish(id: string, opts?: RequestOpts): Promise<{ id: string; published_version: number }> {
    required("id", id);
    return this.t.post<{ id: string; published_version: number }>(`/v1/templates/${encodeURIComponent(id)}/publish`, undefined, opts);
  }
}
