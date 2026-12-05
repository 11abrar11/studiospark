# StudioSpark

**Your creative studio. Powered by AI.**

StudioSpark is an AI-powered creative release assistant that transforms a short creative brief into a complete YouTube release package and 1280 × 720 thumbnail artwork.

It is designed for independent musicians, music-video creators, filmmakers, and creative studios who want to prepare release-ready YouTube copy, visual concepts, and thumbnails in one unified workspace.

## Core capabilities

- Create a structured creative brief for a **Song / Music Release**, **Music Video**, or **Short Film**.
- Generate **5 YouTube title options**, **1 YouTube description**, **10 hashtags**, **15 search keywords**, **3 distinct thumbnail concepts**, and **1 pinned comment**.
- Edit every generated section inline, copy individual sections or the full package, and export as Markdown (`.md`) or plain text (`.txt`).
- Regenerate any single section independently without overwriting your edits to other sections.
- Generate 16:9 thumbnail background artwork via Cloudflare Workers AI (FLUX.1 Schnell) or upload/use bundled sample artwork.
- Compose custom typography on a 1280 × 720 studio canvas with a preview-only dark-floor reflection and export a clean 1280 × 720 PNG.
- Save, search, rename, reopen, and delete projects locally in browser storage (`localStorage` + `IndexedDB`).
- Explore the complete interactive **Sample Studio** (`City of Echoes`) offline with zero API credits.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | CSS custom properties & modular studio CSS |
| Icons & Motion | Lucide React, Motion (`motion/react`) |
| Validation | Zod (shared strict contracts on frontend & backend) |
| Text AI | Google Gemini API (`@google/genai`, configurable `GEMINI_MODEL`) |
| Image AI | Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell`) |
| Backend | Netlify Functions v2 (`netlify/functions/`) |
| Local Storage | `localStorage` (metadata/text) + `IndexedDB` (image Blobs) |

## Requirements

- Node.js LTS (tested on Node v25.9.0) & npm
- A Google Gemini API key (`GEMINI_API_KEY`)
- A Cloudflare account ID & Workers AI API token (`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`)
- Netlify CLI (`npx netlify-cli dev`) for testing serverless functions locally

> Sample mode and local editing/export work completely without AI API keys.

## Getting started locally

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Fill in your server-side credentials inside `.env` (never commit `.env` and never prefix secrets with `VITE_`).

### 3. Run locally with Netlify Dev (frontend + serverless functions)

```bash
npx netlify-cli dev
```

Or run the frontend dev server alone (for UI & sample mode without backend functions):

```bash
npm run dev
```

### 4. Run tests and production build

```bash
npm run typecheck
npm test
npm run build
```

## Environment variables

Configured server-side only (in `.env` locally, and in Netlify Site Environment Variables in production):

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Yes (live text AI) | Google Gemini API key |
| `GEMINI_MODEL` | Yes | Model ID (e.g. `gemini-3.5-flash-lite`) |
| `CLOUDFLARE_ACCOUNT_ID` | Yes (live image AI) | Cloudflare Account ID |
| `CLOUDFLARE_API_TOKEN` | Yes (live image AI) | Scoped Cloudflare Workers AI token |
| `CLOUDFLARE_IMAGE_MODEL` | Yes | Model ID (e.g. `@cf/black-forest-labs/flux-1-schnell`) |
| `TURNSTILE_SECRET_KEY` | Optional | Cloudflare Turnstile secret for endpoint bot verification |
| `APP_ENV` | Optional | `development` or `production` |
| `ALLOWED_ORIGINS` | Optional | Comma-separated extra allowed origins |

## API routes (Netlify Functions)

Routed via `netlify.toml` from `/api/*` to `/.netlify/functions/:splat`:

- `POST /api/generate-package` — Validates brief, calls Gemini structured JSON output, validates against Zod schema.
- `POST /api/regenerate-section` — Regenerates one section (`titles`, `description`, `hashtags`, `keywords`, `thumbnailConcepts`, `pinnedComment`).
- `POST /api/generate-thumbnail` — Calls Cloudflare Workers AI, validates decoded image signature/dimensions/4 MB limit, returns binary image.
- `GET /api/health` — Returns minimal operational status without exposing secrets.

## Netlify Deployment

1. Push the repository to GitHub (confirm `.env` is excluded by `.gitignore`).
2. Import the repository in Netlify:
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
3. Add the server-side environment variables listed above in **Site configuration → Environment variables**.
4. Deploy and verify `/api/health`, live release generation, section regeneration, thumbnail artwork generation, local persistence, and 1280 × 720 PNG export.

## Documentation

Complete product and engineering specifications live in `docs/`:
- `docs/01-PRD.md` through `docs/09-AI-PROMPTS.md`
- `docs/Final project structure.md`
