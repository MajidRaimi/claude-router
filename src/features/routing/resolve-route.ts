import type { CallerCredential, RouteDecision, RouteResolver, UpstreamId } from "./types";

const CONTEXT_SUFFIX = /\[\d+[km]\]$/i;

export const normalizeModel = (model: string): string => model.replace(CONTEXT_SUFFIX, "");

const upstreamFor = (model: string, litellmPrefixes: readonly string[]): UpstreamId => {
  if (litellmPrefixes.some((prefix) => model.startsWith(prefix))) return "litellm";
  return model.includes("/") ? "gateway" : "anthropic";
};

export const createRouteResolver =
  (litellmPrefixes: readonly string[]): RouteResolver =>
  (model: unknown, caller: CallerCredential): RouteDecision => {
    const normalized = typeof model === "string" && model.length > 0 ? normalizeModel(model) : null;
    if (caller === "foreign") return { upstream: "passthrough", model: normalized };
    if (!normalized) return { upstream: "anthropic", model: null };
    return { upstream: upstreamFor(normalized, litellmPrefixes), model: normalized };
  };
