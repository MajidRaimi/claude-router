const LOCAL_HOSTNAMES = new Set(["127.0.0.1", "localhost", "[::1]"]);

export const isTrustedLocalRequest = (request: Request): boolean => {
  if (request.headers.has("origin")) return false;
  const host = request.headers.get("host");
  if (!host) return false;
  const hostname = host.startsWith("[") ? host.slice(0, host.indexOf("]") + 1) : host.split(":")[0];
  return hostname !== undefined && LOCAL_HOSTNAMES.has(hostname);
};
