import { describe, expect, test } from "bun:test";
import { gzipSync } from "node:zlib";
import { InvalidRequestBodyError, readBody } from "./read-body";

const post = (body: Uint8Array, encoding: string): Request =>
  new Request("http://127.0.0.1:47821/v1/messages", { method: "POST", body, headers: { "content-encoding": encoding } });

describe("readBody", () => {
  test("decodes a compressed JSON body", async () => {
    const body = await readBody(post(gzipSync(JSON.stringify({ model: "opus" })), "gzip"), "/v1/messages");
    expect(body.kind === "json" && body.body.model).toBe("opus");
  });

  test("rejects a corrupt compressed body as a client error", async () => {
    await expect(readBody(post(new TextEncoder().encode("not gzip"), "gzip"), "/v1/messages")).rejects.toBeInstanceOf(InvalidRequestBodyError);
  });

  test("rejects an unknown encoding as a client error", async () => {
    await expect(readBody(post(new TextEncoder().encode("{}"), "lzma"), "/v1/messages")).rejects.toBeInstanceOf(InvalidRequestBodyError);
  });
});
