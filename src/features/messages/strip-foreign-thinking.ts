import type { ContentBlock, Message, MessagesRequestBody } from "./types";

const isForeignThinking = (block: ContentBlock): boolean =>
  block.type === "thinking" &&
  (typeof block.signature !== "string" || block.signature.length === 0);

const withoutForeignThinking = (message: Message): Message => {
  if (message.role !== "assistant" || typeof message.content === "string") return message;
  const kept = message.content.filter((block) => !isForeignThinking(block));
  if (kept.length === message.content.length) return message;
  return { ...message, content: kept.length > 0 ? kept : [{ type: "text", text: "(continued)" }] };
};

const lastAssistantIndex = (messages: readonly Message[]): number =>
  messages.findLastIndex((message) => message.role === "assistant");

const endsWithToolResult = (messages: readonly Message[]): boolean => {
  const last = messages.at(-1);
  return (
    last?.role === "user" &&
    typeof last.content !== "string" &&
    last.content.some((block) => block.type === "tool_result")
  );
};

const startsWithThinking = (message: Message | undefined): boolean =>
  message !== undefined &&
  typeof message.content !== "string" &&
  ["thinking", "redacted_thinking"].includes(message.content[0]?.type ?? "");

export const hasForeignThinking = (body: MessagesRequestBody): boolean =>
  (body.messages ?? []).some(
    (message) => typeof message.content !== "string" && message.content.some(isForeignThinking),
  );

export const stripForeignThinking = (body: MessagesRequestBody): MessagesRequestBody => {
  if (!body.messages) return body;
  const messages = body.messages.map(withoutForeignThinking);
  const openToolLoopLostThinking =
    endsWithToolResult(messages) && !startsWithThinking(messages[lastAssistantIndex(messages)]);
  if (!openToolLoopLostThinking || body.thinking === undefined) return { ...body, messages };
  const { thinking: _thinking, ...rest } = body;
  return { ...rest, messages };
};
