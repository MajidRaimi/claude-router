import { describe, expect, test } from "bun:test";
import { createRouteResolver } from "./resolve-route";

const resolveRoute = createRouteResolver(["litellm/", "vertex/"]);

describe("resolveRoute", () => {
  test("sends Claude model ids to Anthropic", () => {
    expect(resolveRoute("claude-opus-5-5", "anthropic")).toEqual({ upstream: "anthropic", model: "claude-opus-5-5" });
  });

  test("sends org-prefixed ids to the gateway and drops the context suffix", () => {
    expect(resolveRoute("moonshotai/kimi-k3[1m]", "anthropic")).toEqual({ upstream: "gateway", model: "moonshotai/kimi-k3" });
  });

  test("sends ids with a LiteLLM prefix to LiteLLM", () => {
    expect(resolveRoute("litellm/gemini-pro", "anthropic")).toEqual({ upstream: "litellm", model: "litellm/gemini-pro" });
    expect(resolveRoute("vertex/gemini-pro", "anthropic")).toEqual({ upstream: "litellm", model: "vertex/gemini-pro" });
  });

  test("keeps callers that bring their own key on the passthrough route", () => {
    expect(resolveRoute("moonshotai/kimi-k3", "foreign")).toEqual({ upstream: "passthrough", model: "moonshotai/kimi-k3" });
    expect(resolveRoute(undefined, "foreign")).toEqual({ upstream: "passthrough", model: null });
  });

  test("falls back to Anthropic without a model", () => {
    expect(resolveRoute(undefined, "anthropic")).toEqual({ upstream: "anthropic", model: null });
  });

  test("routes nothing to LiteLLM when no prefixes are configured", () => {
    expect(createRouteResolver([])("litellm/gemini-pro", "anthropic").upstream).toBe("gateway");
  });
});
