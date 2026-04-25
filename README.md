# Snapplit

Just snap, split, and relax! Snapplit turns any receipt photo into an instant bill-splitting party. Watch expenses update in real-time as everyone picks their items — no more awkward money talks or calculator confusion. When you're ready to settle up, each person gets a card with a one-tap **Open Venmo** button, plus copy/share fallbacks, so the money side takes care of itself too.

![Landing Page](/public/screenshot_1.png)
![Split Page](/public/screenshot_2.png)

## Features

- Modern mobile-first UI built with Next.js 15 and Tailwind CSS
- Real-time collaborative item selection via Supabase Realtime
- OCR receipt scanning powered by Together AI (Llama Vision)
- Background job processing with Trigger.dev
- **Venmo settlement cards** — best-effort deep links plus Copy amount / Copy note / Share request / Mark paid fallbacks
- PWA manifest for Add to Home Screen on iPhone
- Single-command Docker Compose deployment

## Tech Stack

- **Framework**: Next.js 15.3.2 (App Router, standalone output)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **Database**: PostgreSQL via Drizzle ORM
- **Realtime**: Supabase Realtime
- **Background Jobs**: Trigger.dev
- **AI / OCR**: Together AI (Llama Vision)

---

## Quick start with Docker Compose

The fastest way to run Snapplit locally:

```bash
cp .env.example .env
# Fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
# TOGETHER_API_KEY, and optionally TRIGGER_API_KEY in .env

docker compose up -d
```

The app will be available at **http://localhost:3000**.

PostgreSQL data is stored in the `pg_data` Docker volume and survives restarts.  
The schema is created automatically on first start from `docker/init.sql`.

### Stopping

```bash
docker compose down          # keep data
docker compose down -v       # also remove the postgres volume
```

---

## Local development (without Docker)

### Prerequisites

- Node.js LTS
- pnpm v10.11.0+
- A Supabase project (for realtime subscriptions)
- Together AI API key (for OCR)
- Trigger.dev account (optional — only needed for background OCR jobs)

### Setup

```bash
git clone https://github.com/trevorpeitzman/snapplit-with-venmo.git
cd snapplit-with-venmo
pnpm install

cp .env.example .env
# Edit .env with your credentials

pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

`pnpm dev` starts both the Next.js dev server and the Trigger.dev worker.

---

## Venmo integration

Venmo settlement is a **best-effort UX handoff** — not an official API integration.

1. The host enters their Venmo handle in the bill's header field.
2. Once items are assigned and totals are calculated, a **Settle Up** section appears in the Summary panel.
3. Each person's card shows:
   - Amount owed
   - **Open Venmo** — opens a pre-filled Venmo universal link (behavior varies by app version)
   - **Copy amount** / **Copy note** — clipboard fallbacks
   - **Share request** — Web Share API with copy fallback
   - **Mark paid** — local status toggle

> Venmo prefill behavior may change over time. The app never blocks settlement on Venmo link success — copy/share fallbacks are always visible.

---

## Available scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start Next.js + Trigger.dev worker |
| `pnpm build` | Production build |
| `pnpm start` | Start production server |
| `pnpm lint` | ESLint |
| `pnpm test` | Jest unit tests |
| `pnpm trigger:dev` | Trigger.dev worker only |

---

## Deploying behind a reverse proxy

The app listens on port 3000 and respects standard forwarded-headers (`X-Forwarded-Proto`, etc.).  
Set `NEXT_PUBLIC_BASE_URL` in your `.env` to the public HTTPS URL for correct share links.

Example Caddy config:

```caddyfile
snapplit.example.com {
  reverse_proxy app:3000
}
```

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting a Pull Request.

## License

MIT — see [LICENSE](LICENSE).
