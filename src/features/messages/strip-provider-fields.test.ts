import { describe, expect, test } from "bun:test";
import { hasProviderSpecificFields, stripProviderSpecificFields } from "./strip-provider-fields";
import type { MessagesRequestBody } from "./types";

const body: MessagesRequestBody = {
  messages: [
    {
      role: "assistant",
      content: [{ type: "tool_use", id: "t", name: "Read", input: {}, provider_specific_fields: { thought_signature: "x" } }],
    },
  ],
};

describe("stripProviderSpecificFields", () => {
  test("removes LiteLLM fields that Anthropic rejects", () => {
    const result = stripProviderSpecificFields(body);
    expect(result.messages?.[0]?.content).toEqual([{ type: "tool_use", id: "t", name: "Read", input: {} }]);
    expect(hasProviderSpecificFields(result)).toBe(false);
  });
});
