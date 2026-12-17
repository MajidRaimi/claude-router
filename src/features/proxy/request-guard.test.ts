import { describe, expect, test } from "bun:test";
import { isTrustedLocalRequest } from "./request-guard";

const request = (headers: Record<string, string>): Request => new Request("http://127.0.0.1:47821/v1/messages", { headers });

describe("isTrustedLocalRequest", () => {
  test("accepts local hosts without an origin", () => {
    expect(isTrustedLocalRequest(request({ host: "127.0.0.1:47821" }))).toBe(true);
    expect(isTrustedLocalRequest(request({ host: "localhost:47821" }))).toBe(true);
  });

  test("rejects browser and rebinding requests", () => {
    expect(isTrustedLocalRequest(request({ host: "127.0.0.1:47821", origin: "https://evil.example" }))).toBe(false);
    expect(isTrustedLocalRequest(request({ host: "evil.example:47821" }))).toBe(false);
  });
});
