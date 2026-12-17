const HOP_BY_HOP = [
  "host",
  "connection",
  "content-length",
  "content-encoding",
  "transfer-encoding",
  "keep-alive",
  "accept-encoding",
  "te",
  "upgrade",
  "proxy-authorization",
  "proxy-connection",
];
const CREDENTIALS = ["authorization", "x-api-key", "cookie", "anthropic-dangerous-direct-browser-access"];
const RESPONSE_DROPPED = ["content-encoding", "content-length", "transfer-encoding", "connection"];
const ANTHROPIC_KEY_PREFIX = "sk-ant-";
const ANTHROPIC_ONLY_BETA = /^oauth-/;

const without = (source: Headers, names: readonly string[]): Headers => {
  const result = new Headers(source);
  for (const name of names) result.delete(name);
  return result;
};

const withoutAnthropicOnlyBetas = (headers: Headers): Headers => {
  const betas = headers.get("anthropic-beta");
  if (!betas) return headers;
  const kept = betas
    .split(",")
    .map((beta) => beta.trim())
    .filter((beta) => beta.length > 0 && !ANTHROPIC_ONLY_BETA.test(beta));
  if (kept.length > 0) headers.set("anthropic-beta", kept.join(","));
  else headers.delete("anthropic-beta");
  return headers;
};

const withoutAnthropicCredentials = (headers: Headers): Headers => {
  const authorization = headers.get("authorization") ?? "";
  if (authorization.includes(ANTHROPIC_KEY_PREFIX)) headers.delete("authorization");
  if ((headers.get("x-api-key") ?? "").startsWith(ANTHROPIC_KEY_PREFIX)) headers.delete("x-api-key");
  return headers;
};

export const forwardedHeaders = (incoming: Headers): Headers => without(incoming, HOP_BY_HOP);

export const callerKeyedHeaders = (incoming: Headers): Headers =>
  withoutAnthropicOnlyBetas(withoutAnthropicCredentials(without(incoming, [...HOP_BY_HOP, "cookie"])));

export const routerKeyedHeaders = (incoming: Headers, apiKey: string): Headers => {
  const headers = withoutAnthropicOnlyBetas(without(incoming, [...HOP_BY_HOP, ...CREDENTIALS]));
  headers.set("x-api-key", apiKey);
  headers.set("authorization", `Bearer ${apiKey}`);
  return headers;
};

export const clientResponseHeaders = (upstream: Headers): Headers => without(upstream, RESPONSE_DROPPED);
