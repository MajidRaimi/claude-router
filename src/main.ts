import { createHandler } from "./features/proxy/create-handler";
import { createRouteResolver } from "./features/routing/resolve-route";
import { createUpstreams } from "./features/upstreams/create-upstreams";
import { loadConfig } from "./shared/config";
import { log } from "./shared/log";

const config = loadConfig();

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: config.port,
  idleTimeout: 0,
  fetch: createHandler(createUpstreams(config), createRouteResolver(config.litellmModelPrefixes)),
});

log({
  event: "listening",
  url: server.url.toString(),
  gateway: config.gateway ? "on" : "off",
  litellm: config.litellm ? config.litellmModelPrefixes.join(",") : "off",
  passthrough: config.passthroughBaseUrl ? "on" : "off",
});
