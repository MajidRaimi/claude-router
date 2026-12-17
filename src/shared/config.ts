export interface KeyedEndpoint {
  readonly baseUrl: string;
  readonly apiKey: string;
}

export interface RouterConfig {
  readonly port: number;
  readonly anthropicBaseUrl: string;
  readonly gateway: KeyedEndpoint | null;
  readonly litellm: KeyedEndpoint | null;
  readonly litellmModelPrefixes: readonly string[];
  readonly passthroughBaseUrl: string | null;
}

export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigError";
  }
}

const DEFAULT_PORT = 47821;
const DEFAULT_LITELLM_PREFIXES = ["litellm/"] as const;

const optionalEnv = (variable: string): string | null => {
  const value = Bun.env[variable]?.trim();
  return value ? value : null;
};

const optionalEndpoint = (urlVariable: string, keyVariable: string): KeyedEndpoint | null => {
  const baseUrl = optionalEnv(urlVariable);
  const apiKey = optionalEnv(keyVariable);
  if (!baseUrl && !apiKey) return null;
  if (!baseUrl || !apiKey) throw new ConfigError(`${urlVariable} and ${keyVariable} must be set together`);
  return { baseUrl, apiKey };
};

const parsePort = (value: string | null): number => {
  if (value === null) return DEFAULT_PORT;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new ConfigError(`ROUTER_PORT is not a valid port: ${value}`);
  return port;
};

export const parsePrefixes = (value: string | null): readonly string[] => {
  if (value === null) return DEFAULT_LITELLM_PREFIXES;
  return value
    .split(",")
    .map((prefix) => prefix.trim())
    .filter((prefix) => prefix.length > 0);
};

export const loadConfig = (): RouterConfig => ({
  port: parsePort(optionalEnv("ROUTER_PORT")),
  anthropicBaseUrl: optionalEnv("ANTHROPIC_UPSTREAM_URL") ?? "https://api.anthropic.com",
  gateway: optionalEndpoint("GATEWAY_BASE_URL", "GATEWAY_API_KEY"),
  litellm: optionalEndpoint("LITELLM_BASE_URL", "LITELLM_API_KEY"),
  litellmModelPrefixes: parsePrefixes(optionalEnv("LITELLM_MODEL_PREFIXES")),
  passthroughBaseUrl: optionalEnv("PASSTHROUGH_BASE_URL"),
});
