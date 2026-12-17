const STALE_CONNECTION_MESSAGES = ["The connection was closed.", "socket connection was closed unexpectedly"];

const isStaleConnection = (error: unknown): boolean =>
  error instanceof Error && STALE_CONNECTION_MESSAGES.some((message) => error.message.includes(message));

export const fetchWithStaleRetry = async (url: string, init: RequestInit & { timeout?: boolean }): Promise<Response> => {
  try {
    return await fetch(url, init);
  } catch (error) {
    if (!isStaleConnection(error) || init.signal?.aborted) throw error;
    return fetch(url, { ...init, keepalive: false });
  }
};
