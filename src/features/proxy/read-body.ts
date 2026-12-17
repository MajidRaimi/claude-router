import { brotliDecompressSync, gunzipSync, inflateSync, zstdDecompressSync } from "node:zlib";
import type { MessagesRequestBody } from "../messages/types";

const MODEL_ROUTED_PATHS = new Set(["/v1/messages", "/v1/messages/count_tokens"]);

const DECODERS: Readonly<Record<string, (input: Uint8Array) => Uint8Array>> = {
  gzip: gunzipSync,
  "x-gzip": gunzipSync,
  deflate: inflateSync,
  br: brotliDecompressSync,
  zstd: zstdDecompressSync,
};

export class InvalidRequestBodyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidRequestBodyError";
  }
}

export type IncomingBody =
  | { readonly kind: "json"; readonly body: MessagesRequestBody; readonly raw: ArrayBuffer }
  | { readonly kind: "raw"; readonly body: ArrayBuffer | null; readonly encoded: boolean };

const isObject = (value: unknown): value is MessagesRequestBody =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const toArrayBuffer = (bytes: Uint8Array): ArrayBuffer =>
  bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

const decode = (raw: ArrayBuffer, encoding: string | null): ArrayBuffer => {
  if (!encoding || encoding === "identity") return raw;
  const decoder = DECODERS[encoding.toLowerCase()];
  if (!decoder) throw new InvalidRequestBodyError(`unsupported request content-encoding: ${encoding}`);
  try {
    return toArrayBuffer(decoder(new Uint8Array(raw)));
  } catch {
    throw new InvalidRequestBodyError(`request body is not valid ${encoding}`);
  }
};

export const readBody = async (request: Request, pathname: string): Promise<IncomingBody> => {
  if (request.method === "GET" || request.method === "HEAD") return { kind: "raw", body: null, encoded: false };
  const received = await request.arrayBuffer();
  const encoding = request.headers.get("content-encoding");
  if (request.method !== "POST" || !MODEL_ROUTED_PATHS.has(pathname)) {
    return { kind: "raw", body: received, encoded: Boolean(encoding) };
  }
  const raw = decode(received, encoding);
  try {
    const parsed: unknown = JSON.parse(new TextDecoder().decode(raw));
    if (isObject(parsed)) return { kind: "json", body: parsed, raw };
  } catch {
    return { kind: "raw", body: raw, encoded: false };
  }
  return { kind: "raw", body: raw, encoded: false };
};
