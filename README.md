# NostrMind

<p align="center">
  <img src="docs/screenshots/nostrmind-cover.png" alt="NostrMind cover" width="100%" />
</p>

<p align="center">
  <img src="docs/screenshots/nostrmind-dashboard.png" alt="NostrMind dashboard preview" width="100%" />
</p>

NostrMind is a config-driven TypeScript worker for monitoring Nostr relay events.
It applies local watchlist filters, classifies candidate events with a configured
AI provider, stores results in SQLite, and optionally sends a Nostr DM to a
configured recipient. A local dashboard lets operators inspect and manage
watchlists and insights. AI classification is an aid to review, not independent
verification of facts or an automated endorsement of suggested actions.

## Quick start (local, no external requests to start)

Use a supported Node.js installation compatible with the dependencies (Node.js
22.12+ is recommended), npm, and a local filesystem. The example starts with
no monitored relays, inactive example watchlists, Ollama as the sole model
provider, and no notifications. It can start and display an empty dashboard
without a running Ollama server. Enable monitoring explicitly when ready.

```bash
npm ci
mkdir -p data
cp nostr-mind.config.json.example nostr-mind.config.json
chmod 600 nostr-mind.config.json
npm run build
npm start
```

Open http://127.0.0.1:3000. For development, use `npm run dev` instead.
`npm test` exercises deterministic local fixtures and mocked notification and
provider integrations. It does not prove live relay or model availability.

### Enable monitoring intentionally

1. Install and run Ollama with the model specified by `ai.ollama.model` (or
   select another model actually available on your instance). The default
   `ai.ollama.baseUrl` is `http://localhost:11434`.
2. Set `nostrRelays` to relay URLs that you intend to monitor, and enable an
   appropriate watchlist. For example, configure one or two trusted public
   relays and a kind-1 watchlist with keywords for a relevant product or topic.
3. Restart the worker after changing config. Watchlists are initially seeded
   into SQLite; existing watchlist IDs retain their dashboard-managed state,
   so change those existing entries through the dashboard. A config restart
   does not overwrite existing watchlist edits or remove entries.
4. Keep a finite `ai.rpm` (requests per minute). The queue limits concurrent
   work and sheds incoming events during overload; it does not guarantee
   complete event collection. A value of 0 disables rate limiting.

The config file is read from `NOSTR_MIND_CONFIG` or the default
`./nostr-mind.config.json`; legacy `NOSTR_CLAW_CONFIG` and `nostr-claw.config.json`
are supported. `dbPath` and `logFilePath` are relative to the config file unless
absolute; create their parent directories before startup.

## Docker

With Docker Compose installed, create the config and data directory as above;
you do not need a host npm installation for the container build. Run:

```bash
docker compose up -d --build
```

Compose mounts the config read-only and `./data` for SQLite/log storage. The
host dashboard is published only at `127.0.0.1:3000`. The worker makes the
container listener reachable through the mapped port. For a remote server,
use a controlled tunnel or private, authenticated access rather than a public
port. Docker network namespaces do not share host `localhost`: if using
Ollama in a separate container, set `ai.ollama.baseUrl` to its reachable service
address (the Compose file includes an optional Ollama service example).

## AI providers, data and alerts

The primary provider and optional ordered fallbacks use the `ai` config.
Supported adapters are Ollama, OpenAI, OpenRouter and Gemini. By default the
starter uses Ollama only. Configure cloud providers and their `apiKey` fields
only when you deliberately accept their data processing and potential charges.
The configured provider receives the watchlist prompt and event data, including
content, tags, author identifier and timestamps. Fallback providers may
receive the same data when the primary fails. Local Ollama keeps that AI step
local only if the configured endpoint is actually local; monitoring still
connects to the relays you chose.

The worker records processed-event metadata and AI decisions in SQLite, full
matching event content in insights, and evaluated event content plus decision
messages in the processing log. The dashboard and live stream display event
and classification data. Store data on a protected filesystem, restrict access
and maintain your own retention/backups; do not assume automatic purging of logs
or all insight history. Do not put secrets in watchlist prompts or monitor
private data without appropriate permission.

### DM alerts (optional)

By default the `notifications` object is empty. To enable alerts, set
`notifications.recipientNpub` to a valid public Nostr key (`npub`) belonging to
an intended, consenting recipient. The notifier creates a dedicated sender
identity and persists its private key in SQLite, unless a dedicated sender
`nsec` is supplied through `notifications.senderNsec`. Treat config files,
logs and database backups as sensitive and never commit them. Do not use a
primary personal signing key as a notifier key.

Enabling notifications can publish a sender profile when one does not exist.
For matching events, the notifier uses gift-wrapped Nostr DMs and may discover
recipient DM relays. Alerts can contain event previews, model-generated
summaries, links and suggested next steps. Relay delivery and client support
are not guaranteed; review unfamiliar links and suggestions before acting.
The worker does not independently contact authors or perform suggested actions.

## API and dashboard

The local dashboard serves operational stats, watchlists, insights and a live
stream. An integration can query stored insights through `POST /bridge/query`
with JSON such as `{ "query": "nostrmind", "limit": 10 }`. The result is
stored model-classified evidence, not a confirmed opportunity. Run the dashboard
only in a trusted access boundary; set `dashboard.enabled` to `false` if it
is not required. Public or multi-tenant deployments need separate access
control, review and operational safeguards.

## Project status and rights

This is a self-hosted worker, not a managed service. Live-provider reliability,
relay coverage, full security posture and delivery behavior depend on the
configuration and deployment and are not established by local tests alone.
The repository's package metadata names MIT, but it currently has no license
text; contact the maintainer to confirm reuse and redistribution permissions.
