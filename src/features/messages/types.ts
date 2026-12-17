export interface ContentBlock {
  readonly type: string;
  readonly signature?: unknown;
  readonly [key: string]: unknown;
}

export interface Message {
  readonly role: string;
  readonly content: string | readonly ContentBlock[];
}

export interface MessagesRequestBody {
  readonly model?: unknown;
  readonly messages?: readonly Message[];
  readonly [key: string]: unknown;
}
