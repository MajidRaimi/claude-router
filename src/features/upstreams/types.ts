export interface UpstreamRequest {
  readonly url: string;
  readonly headers: Headers;
}

export interface Upstream {
  readonly prepare: (path: string, incoming: Headers) => UpstreamRequest;
}
