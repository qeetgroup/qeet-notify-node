import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/http.js";
import type { CreatedResource } from "../types/common.js";
import { required } from "../utils/validation.js";

/** A registered India TRAI DLT template. */
export interface DltTemplate {
  id: string;
  carrier: string;
  channel: string;
  template_id_ext: string;
  template_name: string;
  pe_id?: string;
  sender_id?: string;
  category: string;
  body_regex: string;
  status: string;
  metadata?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

/** The body of `dlt.register`. Carrier, template_id_ext, template_name, and body_regex are required. */
export interface RegisterDltTemplateInput {
  carrier: string;
  channel?: string;
  template_id_ext: string;
  template_name: string;
  pe_id?: string;
  sender_id?: string;
  category?: string;
  body_regex: string;
  metadata?: Record<string, unknown>;
}

/** The body of `dlt.update`. Omitted fields are left unchanged. */
export interface UpdateDltTemplateInput {
  status?: string;
  pe_id?: string;
  sender_id?: string;
}

/** Narrows a `dlt.list` call. */
export interface DltListParams {
  channel?: string;
  carrier?: string;
  status?: string;
}

/** Manages India TRAI DLT template registrations — every outbound SMS body must match a registered template's regex. */
export class DLTService {
  constructor(private readonly t: Transport) {}

  async list(params: DltListParams = {}, opts?: RequestOpts): Promise<DltTemplate[]> {
    const env = await this.t.get<{ dlt_templates?: DltTemplate[] }>("/v1/dlt/templates", {
      ...opts,
      query: { channel: params.channel, carrier: params.carrier, status: params.status },
    });
    return env.dlt_templates ?? [];
  }

  /** Registers a new DLT template (starts in status "pending"); resolves with its new ID. */
  register(input: RegisterDltTemplateInput, opts?: RequestOpts): Promise<CreatedResource> {
    required("carrier", input.carrier);
    required("template_id_ext", input.template_id_ext);
    required("template_name", input.template_name);
    required("body_regex", input.body_regex);
    return this.t.post<CreatedResource>("/v1/dlt/templates", input, opts);
  }

  update(id: string, input: UpdateDltTemplateInput, opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.put(`/v1/dlt/templates/${encodeURIComponent(id)}`, input, opts);
  }

  delete(id: string, opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.delete(`/v1/dlt/templates/${encodeURIComponent(id)}`, opts);
  }
}
