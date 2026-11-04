# Snapplit

Just snap, split, and relax! Snapplit turns any receipt photo into an instant bill-splitting party. Watch expenses update in real-time as everyone picks their items - no more awkward money talks or calculator confusion. Whether it's a casual dinner or a group vacation, Snapplit makes dividing expenses as smooth as your social life should be. Simply take a photo of your receipt, and let our smart OCR do the heavy lifting while you focus on the fun.

![Landing Page](/public/screenshot_1.png)
![Split Page](/public/screenshot_2.png)


## Features

- Modern UI built with Next.js and Tailwind CSS
- Real-time updates and notifications
- OCR capabilities for receipt scanning
- Runs as a fully static site (e.g. GitHub Pages) with Supabase as the only backend

## Tech Stack

- **Framework**: Next.js 15.3.2 (static export)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database & Realtime**: Supabase (schema managed with Drizzle Kit)
- **Receipt parsing**: Supabase Edge Function calling Together AI
- **Hosting**: GitHub Pages (any static host works)

## How it works

The browser talks to Supabase directly with the public anon key for everything
except receipt parsing. Parsing needs a secret Together AI key, so it runs in the
`parse-receipt` Supabase Edge Function (`supabase/functions/parse-receipt`). The
function returns the parsed receipt and the browser saves the bill.

Because the site is static, bills live at `/split/?id=<uuid>` instead of
`/split/<uuid>`.

## Prerequisites

- Node.js (Latest LTS version recommended)
- pnpm (v10.11.0 or later)
- Supabase account and the [Supabase CLI](https://supabase.com/docs/guides/cli)
- Together AI API key

## Getting Started

1. Clone the repository:
```bash
git clone https://github.com/TrevorPeitzman/snapplit-with-venmo.git
cd snapplit-with-venmo
```

2. Install dependencies:
```bash
pnpm install
```

3. Create the database tables (only needed once). `DATABASE_URL` is your Supabase
Postgres connection string; it is used only by this command, never by the app:
```bash
DATABASE_URL=your_database_url npx drizzle-kit push
```
Make sure Realtime is enabled for the `line_items`, `participants` and
`participant_items` tables, and that your row level security policies let the
anon role read and write the tables the app uses.

4. Deploy the receipt-parsing Edge Function and give it your Together AI key:
```bash
supabase link --project-ref your_project_ref
supabase secrets set TOGETHER_API_KEY=your_together_api_key
supabase functions deploy parse-receipt
```
Optionally set `TOGETHER_MODEL` to use a different Together vision model. If your
project uses the newer `sb_publishable_...` keys instead of the JWT anon key,
deploy with `--no-verify-jwt`.

5. Create a `.env.local` file in the root directory:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

6. Run the development server:
```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the application.

To run the Edge Function locally instead, put `TOGETHER_API_KEY=...` in
`supabase/.env` and run `pnpm functions:serve` (requires `supabase start`).

## Deploying to GitHub Pages

1. In the repository settings, under **Pages**, set **Source** to **GitHub Actions**.
2. Under **Settings > Secrets and variables > Actions > Variables**, add
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Push to `main` (or run the **Deploy to GitHub Pages** workflow manually).

The workflow in `.github/workflows/deploy-pages.yml` builds the static site into
`out/` with the right base path and publishes it.

## Available Scripts

- `pnpm dev` - Start development server
- `pnpm build` - Build the static site into `out/`
- `pnpm start` - Serve the built `out/` folder locally
- `pnpm lint` - Run ESLint
- `pnpm test` - Run unit tests
- `pnpm functions:serve` - Run the `parse-receipt` Edge Function locally

## Live Demo

Visit the live application at [snapplit.com](https://snapplit.com)


## Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) before submitting a Pull Request.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
