# StudioSpark — System Architecture

**Version:** 1.1

## 1. Architecture Overview

StudioSpark uses a **serverless, API-driven web architecture** split across three clear trust and execution boundaries:

1. **User's Browser Runtime**: Hosts the React + TypeScript SPA, manages local persistence (`localStorage` and `IndexedDB`), composites 1280 × 720 thumbnails on HTML5 Canvas, and bundles complete release exports (`StudioSpark-*.zip`) directly via JSZip.
2. **Netlify Cloud Infrastructure**: Delivers the compiled static application (`dist/`) from Netlify Hosting (CDN) and executes four stateless Netlify Functions v2 endpoints on demand (`generate-package`, `regenerate-section`, `generate-thumbnail`, `health`).
3. **External AI Infrastructure**: Google Gemini API provides structured release-package text generation, and Cloudflare Workers AI provides thumbnail background image inference.

## 2. High-Level System Architecture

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

## 3. Runtime Request Flow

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
    Netlify->>Netlify: Validate origin, JSON payload limit, Zod schema
    Netlify->>Gemini: Send server-side prompt + JSON schema
    Gemini-->>Netlify: Return generated release package JSON
    Netlify->>Netlify: Normalize and validate response schema
    Netlify-->>Browser: Return 5 titles, description, tags, keywords, 3 concepts, comment
    Browser->>Storage: Save release package in localStorage

    opt Single-Section Regeneration
        Creator->>Browser: Click Regenerate on one section
        Browser->>Netlify: POST /api/regenerate-section
        Netlify->>Gemini: Send section prompt + brief context
        Gemini-->>Netlify: Return updated section JSON
        Netlify-->>Browser: Return validated section payload
        Browser->>Storage: Replace only target section in localStorage
    end

    Creator->>Browser: Select thumbnail concept and click Generate Artwork
    Browser->>Netlify: POST /api/generate-thumbnail
    Netlify->>Netlify: Validate request & build image generation prompt
    Netlify->>Cloudflare: Send image inference request (FLUX.1 Schnell)
    Cloudflare-->>Netlify: Return Base64-encoded image
    Netlify->>Netlify: Decode Base64, validate image header & 4 MB cap
    Netlify-->>Browser: Return binary image stream + metadata headers
    Browser->>Storage: Store artwork Blob in IndexedDB (StudioSparkDB)

    Creator->>Browser: Edit copy, typography, alignment, and position
    Browser->>Browser: Render live 1280x720 Canvas + preview reflection
    Browser->>Storage: Save edits in localStorage & IndexedDB

    Creator->>Browser: Click Export Complete Project
    Browser->>Storage: Load latest project record & image Blobs
    Browser->>Browser: Render clean 1280x720 PNG & build ZIP via JSZip
    Browser-->>Creator: Download StudioSpark-Project-Name.zip
```

## 4. Infrastructure Responsibility Breakdown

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

## 5. Architecture Explanation

- **No dedicated application server:** Netlify hosts the built frontend (`dist/`) and invokes `netlify/functions/` handlers on demand over HTTPS via `/api/*` redirects configured in `netlify.toml`.
- **No dedicated GPU:** Generative text and image workloads are executed on managed inference platforms operated by Google Gemini and Cloudflare Workers AI.
- **No self-hosted AI models:** AI models are consumed strictly over HTTPS APIs (`@google/genai` and Cloudflare Workers AI REST API) with credentials isolated on the server side.
- **No always-running backend:** Functions are stateless and ephemeral (`generate-package`, `regenerate-section`, `generate-thumbnail`, `health`). During local development, `vite.config.ts` provides a dev middleware bridge to execute the exact `netlify/functions/*.js` handlers without exposing server env vars to client bundles.
- **No separate image-processing server:** Scaling, cover cropping, typography composition, contrast shadows/outlines, preview-only reflection, and `1280 × 720` PNG export execute client-side on HTML5 Canvas (`src/features/thumbnail-studio/canvasRenderer.ts`).
- **No separate export server:** Complete project bundling (`README.txt`, `project-data.json`, `Release-Package/*.txt`, `Thumbnail/thumbnail-settings.json`, `original-generated-artwork.png`, `final-thumbnail.png`) executes directly in the browser via JSZip (`src/lib/export/projectZipExport.ts`).
- **Browser-based persistence:** `localStorage` stores project metadata, creative briefs, release packages, and preferences (`studiospark:projects`, `studiospark:preferences`), while `IndexedDB` (`StudioSparkDB`) stores image blobs (`assets`, `editorCache`).

### Important Architectural Clarification

Do **not** describe StudioSpark as completely server-free.

StudioSpark uses a **serverless architecture** that delegates server operations to managed cloud infrastructure:
- **Netlify** provisions and runs the serverless execution environment for API endpoints and serves the static application over HTTPS.
- **Google** and **Cloudflare** operate the compute and GPU clusters behind Gemini and Workers AI inference.

What changes is operational ownership: the application team does not provision, configure, or maintain dedicated web servers, databases, image workers, or GPU instances.

## 6. Implemented Module & Endpoint Mapping

| Component | Location | Responsibility |
|---|---|---|
| API Client | `src/lib/api/client.ts` | Calls same-origin `/api/*` routes and normalizes errors |
| Structured Storage | `src/lib/storage/localStorageRepo.ts` | Persists projects & preferences in `localStorage` |
| Binary Storage | `src/lib/storage/indexedDbRepo.ts` | Persists original & exported image Blobs in `IndexedDB` |
| Thumbnail Renderer | `src/features/thumbnail-studio/canvasRenderer.ts` | Renders `1280 × 720` canvas composition and PNG export |
| Complete ZIP Exporter | `src/lib/export/projectZipExport.ts` | Bundles release copy, artwork, settings, and metadata via JSZip |
| Package Generation | `netlify/functions/generate-package.js` | Validates brief, calls Gemini, validates output with Zod |
| Section Regeneration | `netlify/functions/regenerate-section.js` | Regenerates one release section independently |
| Artwork Generation | `netlify/functions/generate-thumbnail.js` | Calls Cloudflare Workers AI and validates image header/size |
| Health Probe | `netlify/functions/health.js` | Returns minimal operational status with zero secret exposure |
| Security Helpers | `netlify/functions/_shared/` | Origin checks, JSON body limits, Zod schemas, optional Turnstile verification |

## 7. Trust Boundaries

- **User's Browser (Untrusted):** Contains React UI, `localStorage`, and `IndexedDB`. Never stores API keys or provider credentials; `VITE_*` secrets are prohibited.
- **Netlify Functions (Trusted Integration Layer):** Holds server-side credentials, enforces `isAllowedOrigin`, payload size/MIME checks (`32 KB` JSON limit), optional `TURNSTILE_SECRET_KEY` check, prompt construction, and strict Zod output validation.
- **External AI Providers (Untrusted Third-Party Output):** All Gemini JSON and Cloudflare Workers AI image payloads are validated on the server before reaching the browser.

## 8. Future Extension Points

Out of scope for Version 1, though isolated cleanly by storage repositories and API interfaces:

- User authentication and cloud project synchronization
- Managed relational database and object storage for cross-device assets
- Additional AI text/image providers behind `netlify/functions/_shared/providers/`
