import type { KeyedEndpoint, RouterConfig } from "../../shared/config";
import type { UpstreamId } from "../routing/types";
import { callerKeyedHeaders, forwardedHeaders, routerKeyedHeaders } from "./headers";
import type { Upstream } from "./types";

const joinUrl = (base: string, path: string): string => `${base.replace(/\/+$/, "")}${path}`;

const anthropicUpstream = (baseUrl: string): Upstream => ({
  prepare: (path, incoming) => ({ url: joinUrl(baseUrl, path), headers: forwardedHeaders(incoming) }),
});

const passthroughUpstream = (baseUrl: string): Upstream => ({
  prepare: (path, incoming) => ({ url: joinUrl(baseUrl, path), headers: callerKeyedHeaders(incoming) }),
});

const routerKeyedUpstream = ({ baseUrl, apiKey }: KeyedEndpoint): Upstream => ({
  prepare: (path, incoming) => ({ url: joinUrl(baseUrl, path), headers: routerKeyedHeaders(incoming, apiKey) }),
});

export type Upstreams = Readonly<Record<UpstreamId, Upstream | null>>;

export const createUpstreams = (config: RouterConfig): Upstreams => ({
  anthropic: anthropicUpstream(config.anthropicBaseUrl),
  gateway: config.gateway ? routerKeyedUpstream(config.gateway) : null,
  litellm: config.litellm ? routerKeyedUpstream(config.litellm) : null,
  passthrough: config.passthroughBaseUrl ? passthroughUpstream(config.passthroughBaseUrl) : null,
});

export const UPSTREAM_SETTING: Readonly<Record<UpstreamId, string>> = {
  anthropic: "ANTHROPIC_UPSTREAM_URL",
  gateway: "GATEWAY_BASE_URL and GATEWAY_API_KEY",
  litellm: "LITELLM_BASE_URL and LITELLM_API_KEY",
  passthrough: "PASSTHROUGH_BASE_URL",
};
