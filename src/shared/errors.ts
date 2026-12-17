export type AnthropicErrorType = "invalid_request_error" | "api_error" | "overloaded_error";

export const anthropicError = (status: number, type: AnthropicErrorType, message: string): Response =>
  Response.json({ type: "error", error: { type, message } }, { status });
