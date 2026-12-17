import { anthropicError } from "../../shared/errors";
import { log } from "../../shared/log";
import { hasForeignThinking, stripForeignThinking } from "../messages/strip-foreign-thinking";
import { hasProviderSpecificFields, stripProviderSpecificFields } from "../messages/strip-provider-fields";
import type { MessagesRequestBody } from "../messages/types";
import { callerCredential } from "../routing/caller-credential";
import { ROUTER_KEYED_UPSTREAMS, type CallerCredential, type RouteDecision, type RouteResolver } from "../routing/types";
import { UPSTREAM_SETTING, type Upstreams } from "../upstreams/create-upstreams";
import { clientResponseHeaders } from "../upstreams/headers";
import { InvalidRequestBodyError, readBody, type IncomingBody } from "./read-body";
import { fetchWithStaleRetry } from "./fetch-with-stale-retry";
import { isTrustedLocalRequest } from "./request-guard";

const keepsProviderFields = (route: RouteDecision): boolean => route.upstream === "litellm";

const prepareJsonBody = (body: MessagesRequestBody, route: RouteDecision): MessagesRequestBody => {
  const withModel = route.model ? { ...body, model: route.model } : body;
  const cleaned = keepsProviderFields(route) ? withModel : stripProviderSpecificFields(withModel);
  return route.upstream === "anthropic" ? stripForeignThinking(cleaned) : cleaned;
};

const needsRewrite = (body: MessagesRequestBody, route: RouteDecision): boolean =>
  (route.model !== null && body.model !== route.model) ||
  (!keepsProviderFields(route) && hasProviderSpecificFields(body)) ||
  (route.upstream === "anthropic" && hasForeignThinking(body));

const outgoingBody = (incoming: IncomingBody, route: RouteDecision): string | ArrayBuffer | null => {
  if (incoming.kind === "raw") return incoming.body;
  return needsRewrite(incoming.body, route) ? JSON.stringify(prepareJsonBody(incoming.body, route)) : incoming.raw;
};

const routeFor = (resolveRoute: RouteResolver, incoming: IncomingBody, caller: CallerCredential): RouteDecision =>
  resolveRoute(incoming.kind === "json" ? incoming.body.model : null, caller);

const notConfiguredMessage = (route: RouteDecision): string =>
  `claude-router has no ${route.upstream} configured for ${route.model ?? "this request"}: set ${UPSTREAM_SETTING[route.upstream]}`;

const errorMessage = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export const createHandler =
  (upstreams: Upstreams, resolveRoute: RouteResolver) =>
  async (request: Request): Promise<Response> => {
    const startedAt = performance.now();
    const url = new URL(request.url);
    if (!isTrustedLocalRequest(request)) {
      return anthropicError(403, "invalid_request_error", "claude-router only serves local clients");
    }
    if (url.pathname === "/router/health") return Response.json({ ok: true });

    const caller = callerCredential(request.headers);
    let route: RouteDecision = { upstream: "anthropic", model: null };
    try {
      const incoming = await readBody(request, url.pathname);
      route = routeFor(resolveRoute, incoming, caller);
      if (ROUTER_KEYED_UPSTREAMS.has(route.upstream) && caller !== "anthropic") {
        return anthropicError(401, "invalid_request_error", "claude-router needs a Claude login for this model");
      }
      const upstream = upstreams[route.upstream];
      if (!upstream) return anthropicError(400, "invalid_request_error", notConfiguredMessage(route));
      const target = upstream.prepare(`${url.pathname}${url.search}`, request.headers);
      const encoding = request.headers.get("content-encoding");
      if (incoming.kind === "raw" && incoming.encoded && encoding) target.headers.set("content-encoding", encoding);

      const response = await fetchWithStaleRetry(target.url, {
        method: request.method,
        headers: target.headers,
        body: outgoingBody(incoming, route),
        signal: request.signal,
        redirect: "manual",
        timeout: false,
      });
      log({ upstream: route.upstream, model: route.model, path: url.pathname, status: response.status, ms: Math.round(performance.now() - startedAt) });
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers: clientResponseHeaders(response.headers),
      });
    } catch (error) {
      const message = errorMessage(error);
      if (error instanceof InvalidRequestBodyError) return anthropicError(400, "invalid_request_error", message);
      log({ upstream: route.upstream, model: route.model, path: url.pathname, status: 502, error: message });
      return anthropicError(502, "api_error", `claude-router could not reach ${route.upstream}: ${message}`);
    }
  };
