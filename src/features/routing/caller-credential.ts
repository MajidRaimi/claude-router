import type { CallerCredential } from "./types";

const ANTHROPIC_KEY_PREFIX = "sk-ant-";

const bearerToken = (headers: Headers): string | null => {
  const authorization = headers.get("authorization");
  if (!authorization) return null;
  const [scheme, token] = authorization.split(" ");
  return scheme?.toLowerCase() === "bearer" && token ? token : null;
};

export const callerCredential = (headers: Headers): CallerCredential => {
  const credentials = [bearerToken(headers), headers.get("x-api-key")].filter((value): value is string => Boolean(value));
  if (credentials.length === 0) return "none";
  return credentials.every((value) => value.startsWith(ANTHROPIC_KEY_PREFIX)) ? "anthropic" : "foreign";
};
