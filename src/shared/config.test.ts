import { describe, expect, test } from "bun:test";
import { parsePrefixes } from "./config";

describe("parsePrefixes", () => {
  test("defaults to the litellm/ prefix", () => {
    expect(parsePrefixes(null)).toEqual(["litellm/"]);
  });

  test("splits and trims a comma-separated list", () => {
    expect(parsePrefixes(" vertex/, chatgpt/ ,,")).toEqual(["vertex/", "chatgpt/"]);
  });
});
