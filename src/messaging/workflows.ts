import type { RequestOpts } from "../client/options.js";
import type { Transport } from "../transport/http.js";
import { paginate } from "../transport/pagination.js";
import type { CreatedResource, ListParams } from "../types/common.js";
import { required } from "../utils/validation.js";

/** A named, event-triggered DAG of steps. */
export interface Workflow {
  id: string;
  name: string;
  trigger_event: string;
  steps: Record<string, unknown>[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/** One execution of a workflow for a subscriber. */
export interface WorkflowRun {
  id: string;
  workflow_id: string;
  subscriber_id?: string;
  trigger_event: string;
  status: string;
  current_step_index: number;
  error?: string;
  created_at: string;
  updated_at: string;
}

/** The body of `workflows.create`. Name and trigger_event are required. */
export interface CreateWorkflowInput {
  name: string;
  trigger_event: string;
  steps?: Record<string, unknown>[];
}

/** The body of `workflows.update`. Omitted fields are left unchanged. */
export interface UpdateWorkflowInput {
  name?: string;
  trigger_event?: string;
  steps?: Record<string, unknown>[];
}

/** One page of a `workflows.list` call. */
export interface WorkflowPage {
  data: Workflow[];
  total: number;
}

/** Manages workflow definitions — the DAG journeys an event fans out into. */
export class WorkflowsService {
  constructor(private readonly t: Transport) {}

  async list(params: ListParams = {}, opts?: RequestOpts): Promise<WorkflowPage> {
    const env = await this.t.get<{ workflows?: Workflow[]; total?: number }>("/v1/workflows", {
      ...opts,
      query: { limit: params.limit, offset: params.offset },
    });
    return { data: env.workflows ?? [], total: env.total ?? 0 };
  }

  /** Iterates every workflow across pages lazily. */
  all(params: ListParams = {}, opts?: RequestOpts): AsyncGenerator<Workflow, void, void> {
    return paginate((limit, offset) => this.list({ ...params, limit, offset }, opts), params.limit ?? 50, params.offset);
  }

  get(id: string, opts?: RequestOpts): Promise<Workflow> {
    required("id", id);
    return this.t.get<Workflow>(`/v1/workflows/${encodeURIComponent(id)}`, opts);
  }

  /** Adds a workflow; resolves with its new ID. */
  create(input: CreateWorkflowInput, opts?: RequestOpts): Promise<CreatedResource> {
    return this.t.post<CreatedResource>("/v1/workflows", input, opts);
  }

  update(id: string, input: UpdateWorkflowInput, opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.put(`/v1/workflows/${encodeURIComponent(id)}`, input, opts);
  }

  /** Archives a workflow (sets it inactive). */
  delete(id: string, opts?: RequestOpts): Promise<void> {
    required("id", id);
    return this.t.delete(`/v1/workflows/${encodeURIComponent(id)}`, opts);
  }

  /** Activates a workflow so it processes new events. */
  activate(id: string, opts?: RequestOpts): Promise<{ id: string; status: string }> {
    required("id", id);
    return this.t.post<{ id: string; status: string }>(`/v1/workflows/${encodeURIComponent(id)}/activate`, undefined, opts);
  }

  /** Pauses a workflow. */
  pause(id: string, opts?: RequestOpts): Promise<{ id: string; status: string }> {
    required("id", id);
    return this.t.post<{ id: string; status: string }>(`/v1/workflows/${encodeURIComponent(id)}/pause`, undefined, opts);
  }

  /** Returns the most recent runs of a workflow (backend default 20, max 100). */
  async runs(id: string, limit?: number, opts?: RequestOpts): Promise<WorkflowRun[]> {
    required("id", id);
    const env = await this.t.get<{ runs?: WorkflowRun[] }>(`/v1/workflows/${encodeURIComponent(id)}/runs`, { ...opts, query: { limit } });
    return env.runs ?? [];
  }
}
