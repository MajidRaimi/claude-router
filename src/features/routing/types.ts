export type UpstreamId = "anthropic" | "gateway" | "litellm" | "passthrough";

export type CallerCredential = "anthropic" | "foreign" | "none";

export interface RouteDecision {
  readonly upstream: UpstreamId;
  readonly model: string | null;
}

export type RouteResolver = (model: unknown, caller: CallerCredential) => RouteDecision;

export const ROUTER_KEYED_UPSTREAMS: ReadonlySet<UpstreamId> = new Set(["gateway", "litellm"]);
