# claude-router

Use Claude, Kimi, DeepSeek, GLM, Gemini, GPT and other models side by side in one Claude Code session. You pick them from `/model` like any Claude model and can switch mid-conversation, while keeping every Claude Code feature: tools, subagents, skills, hooks, MCP and workflows.

Claude Code only speaks Anthropic's Messages API, but it lets you change where it sends requests (`ANTHROPIC_BASE_URL`). claude-router is a small local server you point it at. It looks at the model name in each request and forwards the request to the right provider:

```
                                 ┌──────────────────────────────────────────────┐
Claude Code ──► claude-router ──►│ claude-*, opus, fable   ─► Anthropic           │  your Claude login, unchanged
               127.0.0.1:47821   │ org/model (has a "/")   ─► your gateway        │  e.g. OpenRouter
                                 │ litellm/...             ─► LiteLLM ─► Gemini,  │  OpenAI, Vertex, Bedrock, ...
                                 └──────────────────────────────────────────────┘
```

- **No restart to switch models.** Every running session talks to the same address, so `/model` can move between providers at any point.
- **Your Claude login stays with Anthropic.** Claude requests pass through untouched, with your Pro or Max subscription or your API key. Requests for other providers never carry it: the router strips it and sends its own provider key instead.
- **Mid-session switches don't break.** Moving from a non-Claude model back to Claude used to fail with 400 errors, because other providers leave fields in the history that Anthropic rejects: thinking blocks without a signature and LiteLLM's `provider_specific_fields`. The router removes them on the way in. A provider that returns thinking with a signature of its own is not handled yet; if switching back to Claude then fails with a 400 about a signature, run `/clear` or start a new session.

## What you need

- [Bun](https://bun.sh), tested with 1.4.4
- [Claude Code](https://code.claude.com), tested with 2.1.351, logged in with a Claude subscription or an Anthropic API key
- At least one other provider:
  - **An Anthropic-compatible gateway** such as [OpenRouter](https://openrouter.ai), which gives you hundreds of models with one key. Any endpoint that accepts `POST /v1/messages` works.
  - **[LiteLLM](https://docs.litellm.ai)** for providers that don't speak Anthropic's API: the Gemini API, OpenAI, Vertex AI, Bedrock and others. Install it with [uv](https://docs.astral.sh/uv/): `uv tool install 'litellm[proxy]'`.

You can use one, both or neither. With neither, the router just passes Claude traffic through.

## Setup

### 1. Install

```sh
git clone https://github.com/MajidRaimi/claude-router.git ~/claude-router
cd ~/claude-router
bun install
bun test
```

### 2. Configure

```sh
cp .env.example .env
```

Fill in what you use and leave the rest empty. A URL and its key must be set together. Bun reads `.env` on its own.

| Variable | What it is |
|---|---|
| `GATEWAY_BASE_URL`, `GATEWAY_API_KEY` | Your Anthropic-compatible gateway. For OpenRouter, the URL is `https://openrouter.ai/api` (no `/v1`) and the key comes from [openrouter.ai/settings/keys](https://openrouter.ai/settings/keys). |
| `LITELLM_BASE_URL`, `LITELLM_API_KEY` | Where LiteLLM listens (`http://127.0.0.1:47822` if you follow step 3), plus a password you make up. The router sends it to LiteLLM, and LiteLLM accepts it as its master key. |
| `LITELLM_MODEL_PREFIXES` | Model names starting with these go to LiteLLM. The default is `litellm/`, and you can give a comma-separated list. |
| `GEMINI_API_KEY`, `OPENAI_API_KEY` | Provider keys LiteLLM reads, as named in its config. |
| `PASSTHROUGH_BASE_URL` | Optional. See [Passthrough](#passthrough). |
| `ROUTER_PORT` | Defaults to `47821`. |
| `ANTHROPIC_UPSTREAM_URL` | Where Claude requests go. Defaults to `https://api.anthropic.com`. |

The router only listens on `127.0.0.1`.

### 3. Set up LiteLLM (optional)

```sh
cp deploy/litellm/config.example.yaml deploy/litellm/config.yaml
```

Each `model_name` is what you will type in Claude Code. Start it with your prefix (`litellm/` by default) so the router knows to send it to LiteLLM. `model` is LiteLLM's own provider/model id; see [LiteLLM's provider list](https://docs.litellm.ai/docs/providers).

Run it in its own terminal:

```sh
set -a; . ./.env; set +a
LITELLM_MASTER_KEY="$LITELLM_API_KEY" litellm --config deploy/litellm/config.yaml --host 127.0.0.1 --port 47822
```

### 4. Run the router

```sh
bun run start
```

It prints a line saying which routes are on:

```json
{"at":"2026-12-17T09:00:00.000Z","event":"listening","url":"http://127.0.0.1:47821/","gateway":"on","litellm":"litellm/","passthrough":"off"}
```

To keep it running in the background on Linux, use the systemd user units in `deploy/systemd`. They assume the repo is at `~/claude-router`, Bun at `~/.bun/bin/bun` and LiteLLM at `~/.local/bin/litellm`; edit the paths if yours differ.

```sh
mkdir -p ~/.config/systemd/user
cp deploy/systemd/claude-router.service ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now claude-router
loginctl enable-linger "$USER"
```

If you set up LiteLLM in step 3, add its unit too:

```sh
cp deploy/systemd/claude-router-litellm.service ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now claude-router-litellm
```

`enable-linger` keeps both running after you log out.

On macOS, keep it running in a terminal tab, or wrap the same command in a LaunchAgent.

### 5. Point Claude Code at it

Add this to `~/.claude/settings.json`. Merge it with what's already there rather than replacing the file:

```json
{
  "env": {
    "ANTHROPIC_BASE_URL": "http://127.0.0.1:47821"
  },
  "modelPicker": {
    "options": [
      { "model": "moonshotai/kimi-k3", "label": "Kimi K3", "description": "OpenRouter" },
      { "model": "deepseek/deepseek-v4-pro", "label": "DeepSeek V4 Pro", "description": "OpenRouter" },
      { "model": "litellm/gemini-3.8-flash", "label": "Gemini 3.8 Flash", "description": "LiteLLM" },
      { "model": "litellm/gpt-6.1-sol", "label": "GPT 6.1 Sol", "description": "LiteLLM" }
    ]
  }
}
```

Use the exact model ids your gateway lists; the OpenRouter ids above are examples. Sessions already running pick up the new settings file and use the router for their next request, so you don't need to restart them.

### 6. Use it

- Type `/model` and pick a model, or type `/model moonshotai/kimi-k3`.
- Start a session on a model: `claude --model litellm/gemini-3.8-flash`.
- Switch back to `opus` or `fable` whenever you like.
- Subagents and workflows can run on other models too, by passing the model id where they accept one.

## How it picks a provider

| Model name | Goes to | Example |
|---|---|---|
| Starts with a `LITELLM_MODEL_PREFIXES` prefix | LiteLLM | `litellm/gemini-3.8-flash` |
| Contains a `/` | Your gateway | `moonshotai/kimi-k3`, `openai/gpt-6.1-sol` on OpenRouter |
| Anything else | Anthropic | `opus`, `claude-opus-5-5`, `fable` |

Claude Code sometimes adds a context-size suffix such as `[1m]`. The router removes it before forwarding.

The router decides whether a request carries a Claude login by its key: Claude subscription logins and Anthropic API keys both start with `sk-ant-`. A request with any other key goes to [passthrough](#passthrough) whatever the model, so if you sign Claude Code in with a key that doesn't start with `sk-ant-` (for example through `apiKeyHelper`), the router won't work for you as is.

If a request needs a route you haven't configured, you get a clear error instead of a hang, for example: `claude-router has no gateway configured for moonshotai/kimi-k3: set GATEWAY_BASE_URL and GATEWAY_API_KEY`.

## Security

- The router only accepts requests from this machine. It refuses requests whose `Host` isn't `127.0.0.1`, `localhost` or `[::1]`, and any request with an `Origin` header, so a web page can't use it.
- Your Claude credential is only ever sent to Anthropic.
- The gateway and LiteLLM keys are only used for requests whose key looks like a Claude login (starts with `sk-ant-`). That stops tools that send no key or their own key, but it is a prefix check, not a real login check: any program on your machine that sends a made-up `sk-ant-` key can spend your provider keys. Only run it on a machine you trust.
- Keep `.env` private (`chmod 600 .env`). It is gitignored.

## Good to know

- **Silent thinking.** Some providers, such as Gemini and Grok, don't stream their thinking. The token counter can sit still for a while and then the answer arrives at once. Nothing is stuck; it is the model thinking.
- **Output limit.** Claude Code sends `max_tokens: 32000` for model ids it doesn't know. Thinking counts against that limit, so a model thinking hard on a long answer can get cut off. The Claude Code docs say `CLAUDE_CODE_MAX_OUTPUT_TOKENS` raises it, up to 128000 for unknown ids.
- **`[claude-code:unrecognized_model]`** can show in `claude -p` output for non-Claude ids. It is a warning, and the request still goes through.
- **Rate limits and errors** come from the provider as-is, in Anthropic's error format.

## Passthrough

If some tool on your machine already calls claude-router with its own key for another provider (not a Claude login), set `PASSTHROUGH_BASE_URL` to that provider. The router then forwards those requests with the caller's key untouched, and removes any Claude credential first. Most people don't need this.

## What has been tested

- Claude passthrough with a Max subscription login, including switches mid-session between Claude and other providers, with thinking and in the middle of tool calls.
- An Anthropic-compatible gateway, tested with a private endpoint (Kimi, DeepSeek, GLM). OpenRouter has not been tested with this router; its docs describe it as Anthropic-compatible at `https://openrouter.ai/api`.
- LiteLLM with Vertex AI (Gemini and Grok). The `gemini/` and `openai/` entries in the example config follow LiteLLM's docs but have not been run against real keys.

## Undo

Remove `ANTHROPIC_BASE_URL` from the `env` block in `~/.claude/settings.json`. Claude Code goes straight to Anthropic again on its next request.

## Development

```sh
bun run dev
bun test
bun run typecheck
```

The code is organized by feature under `src/features`:

- `routing`: decides the provider from the model name and the caller's key
- `upstreams`: builds the request to each provider and its headers
- `messages`: cleans up history before it goes to Anthropic
- `proxy`: the HTTP handler

## License

MIT
