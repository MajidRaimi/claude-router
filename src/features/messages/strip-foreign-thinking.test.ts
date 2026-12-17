import { describe, expect, test } from "bun:test";
import { hasForeignThinking, stripForeignThinking } from "./strip-foreign-thinking";
import type { MessagesRequestBody } from "./types";

const body: MessagesRequestBody = {
  model: "claude-opus-5-5",
  messages: [
    { role: "user", content: "hi" },
    {
      role: "assistant",
      content: [
        { type: "thinking", thinking: "from kimi" },
        { type: "text", text: "hello" },
      ],
    },
    {
      role: "assistant",
      content: [
        { type: "thinking", thinking: "from claude", signature: "sig" },
        { type: "tool_use", id: "t1", name: "read", input: {} },
      ],
    },
    { role: "assistant", content: [{ type: "thinking", thinking: "only thinking" }] },
  ],
};

describe("stripForeignThinking", () => {
  test("removes unsigned thinking and keeps signed thinking", () => {
    const result = stripForeignThinking(body);
    expect(result.messages?.[1]?.content).toEqual([{ type: "text", text: "hello" }]);
    expect(result.messages?.[2]).toBe(body.messages?.[2]);
    expect(hasForeignThinking(result)).toBe(false);
  });

  test("keeps an assistant turn non-empty", () => {
    expect(stripForeignThinking(body).messages?.[3]?.content).toEqual([{ type: "text", text: "(continued)" }]);
  });

  test("drops thinking when an open tool loop lost its leading thinking block", () => {
    const loop: MessagesRequestBody = {
      model: "claude-opus-5-5",
      thinking: { type: "adaptive" },
      messages: [
        { role: "user", content: "go" },
        { role: "assistant", content: [{ type: "thinking", thinking: "kimi" }, { type: "tool_use", id: "t", name: "x", input: {} }] },
        { role: "user", content: [{ type: "tool_result", tool_use_id: "t", content: "ok" }] },
      ],
    };
    expect(stripForeignThinking(loop).thinking).toBeUndefined();
  });
});
