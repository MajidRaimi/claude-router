import type { ContentBlock, Message, MessagesRequestBody } from "./types";

const PROVIDER_FIELDS = "provider_specific_fields";

const hasProviderFields = (block: ContentBlock): boolean => PROVIDER_FIELDS in block;

const withoutProviderFields = (block: ContentBlock): ContentBlock => {
  if (!hasProviderFields(block)) return block;
  const { [PROVIDER_FIELDS]: _dropped, ...rest } = block;
  return rest as ContentBlock;
};

const cleanMessage = (message: Message): Message =>
  typeof message.content === "string" || !message.content.some(hasProviderFields)
    ? message
    : { ...message, content: message.content.map(withoutProviderFields) };

export const hasProviderSpecificFields = (body: MessagesRequestBody): boolean =>
  (body.messages ?? []).some((message) => typeof message.content !== "string" && message.content.some(hasProviderFields));

export const stripProviderSpecificFields = (body: MessagesRequestBody): MessagesRequestBody =>
  body.messages ? { ...body, messages: body.messages.map(cleanMessage) } : body;
