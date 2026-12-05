# StudioSpark

**Your creative studio. Powered by AI.**

StudioSpark is an AI-powered creative release assistant that transforms a short creative brief into a complete YouTube release package, finished 1280 × 720 thumbnail artwork, and a single-click ZIP release bundle.

It is designed for independent musicians, music-video creators, filmmakers, and creative studios who want to prepare release-ready YouTube copy, visual concepts, and thumbnails in one unified browser workspace.

## Core capabilities

- Create a structured creative brief for a **Song / Music Release**, **Music Video**, or **Short Film**.
- Generate **5 YouTube title options**, **1 YouTube description**, **10 hashtags**, **15 search keywords**, **3 distinct thumbnail concepts**, and **1 pinned comment**.
- Edit every generated section inline, copy individual sections or the full package, and export as Markdown (`.md`) or plain text (`.txt`).
- Regenerate any single section independently without overwriting your edits to other sections.
- Generate 16:9 thumbnail background artwork via Cloudflare Workers AI (FLUX.1 Schnell), upload your own background artwork, or load bundled sample artwork.
- Compose custom typography on a 1280 × 720 studio canvas with a preview-only dark-floor reflection and export a clean 1280 × 720 PNG.
- Bundle all edited release copy, selected title, thumbnail concepts, original artwork, final 1280 × 720 PNG, `thumbnail-settings.json`, and `project-data.json` into a client-side `StudioSpark-<Project-Name>.zip` archive via **Export Complete Project**.
- Save, search, rename, reopen, and delete projects locally in browser storage (`localStorage` + `IndexedDB`).
- Explore the complete interactive **Sample Studio** (`City of Echoes`) offline with zero API credits.

## System Architecture

StudioSpark uses a **serverless, API-driven web architecture**:

- **Managed cloud services** handle static frontend distribution (Netlify Hosting), request-triggered API execution (Netlify Functions), and AI inference (Google Gemini API and Cloudflare Workers AI).
- **The user's browser** executes the React application, persists projects locally (`localStorage` + `IndexedDB`), renders 1280 × 720 thumbnails on HTML5 Canvas, and packages complete ZIP downloads using JSZip.

### 1. High-Level System Architecture

```mermaid
flowchart TB
    subgraph USER["USER ENVIRONMENT"]
        U["Creator"]
    end

    subgraph BROWSER["USER'S BROWSER RUNTIME"]
        FE["StudioSpark Frontend<br/>React + TypeScript SPA"]
        LS[("localStorage<br/>Project Metadata & Copy")]
        IDB[("IndexedDB<br/>Original & Final Image Blobs")]
        EDIT["Thumbnail Editor<br/>1280x720 HTML5 Canvas"]
        ZIP["ZIP Package Export<br/>JSZip Archive Builder"]
    end

    subgraph NETLIFY["NETLIFY CLOUD"]
        HOST["Netlify Hosting<br/>Static Asset CDN"]
        FN["Netlify Functions<br/>/api/generate-package<br/>/api/regenerate-section<br/>/api/generate-thumbnail<br/>/api/health"]
    end

    subgraph EXTERNAL["EXTERNAL AI INFRASTRUCTURE"]
        GEM["Google Gemini API<br/>Text & Structured JSON"]
        CF["Cloudflare Workers AI<br/>FLUX.1 Schnell Inference"]
    end

    U -->|"Interacts with UI"| FE
    HOST -->|"HTTPS Static Bundle"| FE
    FE -->|"HTTPS /api/* JSON Requests"| FN
    FN -->|"HTTPS Prompt + Schema"| GEM
    FN -->|"HTTPS Image Prompt"| CF
    GEM -->|"Structured JSON Response"| FN
    CF -->|"Base64 Image Bytes"| FN
    FN -->|"Validated JSON or Binary Image"| FE

    FE <-->|"Read / Write Projects"| LS
    FE <-->|"Read / Write Blobs"| IDB
    FE -->|"Compose Typography & PNG"| EDIT
    FE -->|"Bundle Copy + PNGs + JSON"| ZIP
    EDIT -->|"Save Final 1280x720 PNG"| IDB
    LS -.->|"Asset IDs & Settings"| ZIP
    IDB -.->|"Artwork & PNG Blobs"| ZIP
    ZIP -->|"Download .zip File"| U

    classDef userEnv fill:#f3f4f6,stroke:#4b5563,color:#111827
    classDef external fill:#e8f2ff,stroke:#4285f4,color:#17365d
    classDef serverless fill:#e9f7ef,stroke:#239b56,color:#145a32
    classDef browser fill:#f4ecf7,stroke:#8e44ad,color:#512e5f

    class U userEnv
    class GEM,CF external
    class HOST,FN serverless
    class FE,LS,IDB,EDIT,ZIP browser
```

### 2. Runtime Request Flow

```mermaid
sequenceDiagram
    autonumber
    actor Creator
    participant Browser as StudioSpark Browser
    participant Storage as Browser Storage
    participant Netlify as Netlify Functions
    participant Gemini as Google Gemini API
    participant Cloudflare as Cloudflare Workers AI

    Creator->>Browser: Enter creative brief and click Generate
    Browser->>Storage: Persist draft brief in localStorage
    Browser->>Netlify: POST /api/generate-package
    Netlify->>Netlify: Check origin, JSON limits, Zod request schema
    Netlify->>Gemini: Send server-side system prompt & structured schema
    Gemini-->>Netlify: Return generated JSON release package
    Netlify->>Netlify: Normalize and validate output with Zod
    Netlify-->>Browser: Return 5 titles, description, tags, keywords, 3 concepts, comment
    Browser->>Storage: Save release package in localStorage

    opt Single-Section Regeneration
        Creator->>Browser: Click Regenerate on one section
        Browser->>Netlify: POST /api/regenerate-section
        Netlify->>Gemini: Send section prompt + brief context
        Gemini-->>Netlify: Return updated section JSON
        Netlify-->>Browser: Return validated section update
        Browser->>Storage: Update only that section in localStorage
    end

    Creator->>Browser: Select thumbnail concept and click Generate Artwork
    Browser->>Netlify: POST /api/generate-thumbnail
    Netlify->>Netlify: Validate request & build safe image prompt
    Netlify->>Cloudflare: Request image inference (FLUX.1 Schnell)
    Cloudflare-->>Netlify: Return Base64-encoded image payload
    Netlify->>Netlify: Decode Base64, verify PNG/JPEG/WebP signature & size
    Netlify-->>Browser: Return binary image stream with metadata headers
    Browser->>Storage: Store artwork Blob in IndexedDB (StudioSparkDB)

    Creator->>Browser: Edit copy, fonts, colors, alignment, and text position
    Browser->>Browser: Render live 1280x720 Canvas + preview reflection
    Browser->>Storage: Persist edits in localStorage & IndexedDB

    Creator->>Browser: Click Export Complete Project
    Browser->>Storage: Collect latest release copy and image Blobs
    Browser->>Browser: Render clean 1280x720 PNG and package ZIP via JSZip
    Browser-->>Creator: Download StudioSpark-Project-Name.zip
```

### 3. Infrastructure Responsibility Breakdown

```mermaid
flowchart LR
    subgraph MANAGED["MANAGED CLOUD SERVICES"]
        N["Netlify<br/>Static Hosting + On-Demand Functions"]
        G["Google<br/>Gemini Text Inference API"]
        C["Cloudflare<br/>Workers AI Image Inference"]
    end

    subgraph LOCAL["USER'S BROWSER"]
        P["Application Interface<br/>React 19 SPA"]
        S["Project Storage<br/>localStorage + IndexedDB"]
        T["Thumbnail Editing<br/>1280x720 Canvas"]
        E["ZIP Export<br/>Client-Side JSZip"]
    end

    P <-->|"HTTPS Static Assets & /api/* Calls"| N
    N <-->|"Text & Section API"| G
    N <-->|"Image Generation API"| C
    P <--> S
    P --> T
    T --> S
    P --> E
    S -.->|"Project Data & Blobs"| E
```

### 4. Architecture Explanation

- **No dedicated application server:** Netlify hosts the compiled static frontend bundle (`dist/`) on its CDN and runs backend API handlers on demand through Netlify Functions (`netlify/functions/`).
- **No dedicated GPU:** All LLM text synthesis and diffusion image inference are executed by managed external services—Google Gemini API and Cloudflare Workers AI—rather than GPU instances provisioned for StudioSpark.
- **No self-hosted AI models:** Model inference is consumed over HTTPS APIs using server-side credentials stored exclusively in `.env` (local) or Netlify Environment Variables (production).
- **No always-running backend:** Netlify Functions execute per request when `/api/generate-package`, `/api/regenerate-section`, `/api/generate-thumbnail`, or `/api/health` is invoked (locally bridged during `npm run dev` via Vite middleware or `npx netlify-cli dev`).
- **No separate image-processing server:** Background sizing, live preview, dark-floor preview reflection, typography positioning, and 1280 × 720 PNG encoding run directly on HTML5 `<canvas>` in the browser.
- **No separate export server:** Complete project bundling (copy `.txt` files, `thumbnail-settings.json`, `project-data.json`, `README.txt`, original artwork PNG, and rendered `1280 × 720` PNG) is performed locally via JSZip with automatic object-URL cleanup.
- **Browser-based persistence:** Structured briefs, edited copy, and workspace preferences are persisted in `localStorage`, while binary artwork and final rendered thumbnails are persisted as Blobs in `IndexedDB` (`StudioSparkDB`).

#### Important Architectural Clarification

StudioSpark should **not** be described as completely server-free.

It uses a **serverless architecture** that delegates infrastructure provisioning and scaling to managed cloud providers:
- **Netlify** operates the serverless execution runtime for `netlify/functions/` and the CDN delivering static assets.
- **Google** and **Cloudflare** operate the underlying compute and GPU clusters powering their AI APIs.

The StudioSpark operator does not provision, patch, or maintain dedicated virtual machines, containers, cloud databases, or GPU servers.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling | CSS custom properties & modular studio CSS |
| Icons & Motion | Lucide React, Motion (`motion/react`) |
| Export & Bundling | HTML5 Canvas PNG export + JSZip (`StudioSpark-*.zip`) |
| Validation | Zod (shared strict contracts on frontend & backend) |
| Text AI | Google Gemini API (`@google/genai`, configurable `GEMINI_MODEL`) |
| Image AI | Cloudflare Workers AI (`@cf/black-forest-labs/flux-1-schnell`) |
| Serverless API | Netlify Functions v2 (`netlify/functions/`) |
| Local Storage | `localStorage` (metadata/text) + `IndexedDB` (`StudioSparkDB` image Blobs) |

## Requirements

- Node.js LTS & npm
- A Google Gemini API key (`GEMINI_API_KEY`)
- A Cloudflare account ID & Workers AI API token (`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`)
- Netlify CLI (`npx netlify-cli dev`) optional; `npm run dev` also includes a local `/api/*` middleware bridge matching Netlify Functions v2 for local testing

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

### 3. Run locally

```bash
npm run dev
```

Or run under the full Netlify CLI emulator:

```bash
npx netlify-cli dev
```

### 4. Run checks and production build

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
| `TURNSTILE_SECRET_KEY` | Optional | Cloudflare Turnstile secret for optional bot verification |
| `APP_ENV` | Optional | `development` or `production` |
| `ALLOWED_ORIGINS` | Optional | Comma-separated extra allowed origins |

## API routes (Netlify Functions)

Routed via `netlify.toml` from `/api/*` to `/.netlify/functions/:splat`:

- `POST /api/generate-package` — Validates brief, enforces optional Turnstile verification, calls Gemini structured JSON output, and validates against Zod schema.
- `POST /api/regenerate-section` — Regenerates one selected section (`titles`, `description`, `hashtags`, `keywords`, `thumbnailConcepts`, `pinnedComment`) without overwriting other edits.
- `POST /api/generate-thumbnail` — Calls Cloudflare Workers AI, validates decoded image signature/dimensions/4 MB limit, and returns binary image bytes.
- `GET /api/health` — Returns minimal operational status without exposing secrets.

## Netlify Deployment

1. Push the repository to GitHub (confirm `.env` is excluded by `.gitignore`).
2. Import the repository in Netlify (`netlify.toml` auto-populates):
   - Build command: `npm run build`
   - Publish directory: `dist`
   - Functions directory: `netlify/functions`
3. Add the server-side environment variables listed above in **Site configuration → Environment variables**.
4. Deploy and verify `/api/health`, live release generation, section regeneration, thumbnail artwork generation, local persistence, 1280 × 720 PNG export, and complete project ZIP export.

## Documentation

Complete product and engineering specifications live in `docs/`:
- `docs/01-PRD.md` through `docs/09-AI-PROMPTS.md`
- `docs/Final project structure.md`
