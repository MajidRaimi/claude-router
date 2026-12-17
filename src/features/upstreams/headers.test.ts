import { describe, expect, test } from "bun:test";
import { callerKeyedHeaders, routerKeyedHeaders } from "./headers";

describe("callerKeyedHeaders", () => {
  test("never forwards a Claude credential to the passthrough host", () => {
    const headers = callerKeyedHeaders(
      new Headers({ authorization: "Bearer sk-ant-oat01-x", "x-api-key": "sk-or-own", cookie: "a=b", "anthropic-beta": "oauth-2025-04-20" }),
    );
    expect(headers.get("authorization")).toBeNull();
    expect(headers.get("cookie")).toBeNull();
    expect(headers.get("anthropic-beta")).toBeNull();
    expect(headers.get("x-api-key")).toBe("sk-or-own");
  });
});

describe("routerKeyedHeaders", () => {
  test("replaces the caller's credentials with the router key and drops Anthropic-only betas", () => {
    const headers = routerKeyedHeaders(
      new Headers({ authorization: "Bearer sk-ant-oat01-x", cookie: "a=b", "anthropic-beta": "oauth-2025-04-20, effort-2025-11-24" }),
      "router-key",
    );
    expect(headers.get("authorization")).toBe("Bearer router-key");
    expect(headers.get("x-api-key")).toBe("router-key");
    expect(headers.get("cookie")).toBeNull();
    expect(headers.get("anthropic-beta")).toBe("effort-2025-11-24");
  });
});
