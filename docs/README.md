# StudioSpark

**Your creative studio. Powered by AI.**

StudioSpark is an AI-powered creative release assistant that transforms a short creative brief into a complete YouTube release package and thumbnail artwork.

It is designed for independent creators, musicians, filmmakers, and creative studios that want to prepare professional release materials without switching between multiple tools.

## Core capabilities

- Create a structured creative brief for a song, music video, or short film.
- Generate five YouTube title options.
- Generate a YouTube description.
- Generate hashtags and searchable keywords.
- Generate three distinct thumbnail concepts.
- Generate thumbnail artwork using an AI image-generation provider.
- Edit thumbnail text and visual elements in a 16:9 editor.
- Generate a pinned comment.
- Regenerate individual release-package sections.
- Edit generated content before using it.
- Copy individual sections.
- Export the completed package.
- Save and reopen projects in the same browser.
- Explore a sample project without requiring AI credentials.

## Product boundaries

StudioSpark prepares release materials. It does not publish, upload, schedule, or manage videos on YouTube.

The initial release does not include:

- YouTube account integration.
- Video editing or production.
- Competitor research.
- Live analytics.
- Team collaboration.
- User accounts.
- Cloud project synchronisation.
- A cloud database.

Projects are stored locally in the user's browser. They are not automatically available on another device or browser.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | CSS variables and organised CSS |
| UI icons | Lucide React |
| Animation | Motion / Framer Motion |
| Validation | Zod |
| Text generation | Google Gemini API |
| Image generation | Cloudflare Workers AI – FLUX.1 Schnell |
| Backend | Netlify Functions |
| Project metadata | Browser localStorage |
| Image assets | IndexedDB |
| Hosting | Netlify |

No dedicated server, GPU instance, or cloud database is required.

## Architecture overview

The browser hosts the StudioSpark interface and stores projects locally.

When a user requests AI generation, the frontend sends a request to a Netlify Function. The function validates the request and calls the relevant AI provider using server-side credentials.

- Text generation and section regeneration use Gemini.
- Thumbnail artwork generation uses Cloudflare Workers AI.
- Generated images are stored in IndexedDB.
- Project metadata and editable content are stored in localStorage.

Provider credentials must never be placed in frontend code.

## Requirements

- Node.js LTS.
- npm.
- Git.
- A Google Gemini API key.
- A Cloudflare account with Workers AI access and an API token.
- Netlify CLI for local testing of serverless functions.

AI credentials are required for live generation. The sample project should remain accessible without them.

## Getting started

### 1. Clone the repository

```bash
git clone <your-repository-url>
cd studiospark
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env`.

```bash
cp .env.example .env
```

Add your own provider credentials to `.env`.

Never commit `.env` or share its contents.

### 4. Run the application with Netlify Dev

```bash
npx netlify dev
```

This runs the Vite frontend together with the Netlify Functions.

Use this command when testing AI endpoints locally.

Running only `npm run dev` starts the frontend development server; it does not provide the complete Netlify Functions environment.

### 5. Build the frontend

```bash
npm run build
```

### 6. Preview the production build

```bash
npm run preview
```

The preview command serves the built frontend. Use Netlify Dev when testing serverless functions locally.

## Environment configuration

The application uses server-side environment variables for provider credentials.

Required variables:

- `GEMINI_API_KEY`
- `GEMINI_MODEL`
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_IMAGE_MODEL`

Optional variables:

- `TURNSTILE_SECRET_KEY`
- `APP_ENV`

See `.env.example` for the configuration template.

In production, configure these values through the Netlify site's environment-variable settings.

Do not prefix provider secrets with `VITE_`. Vite exposes variables with that prefix to frontend code.

## Application functions

| Function | Responsibility |
|---|---|
| `generate-package` | Generate the initial YouTube release package |
| `regenerate-section` | Regenerate one selected section |
| `generate-thumbnail` | Generate thumbnail artwork |
| `health` | Return minimal application health information |

The frontend should communicate with these functions through a central API client rather than calling provider APIs directly.

## Local data and privacy

StudioSpark does not require user accounts.

Project metadata and text content are stored in localStorage. Image assets are stored in IndexedDB.

This means:

- Projects remain available in the same browser profile after restarting the browser, subject to browser storage policies.
- Projects are not synchronised between devices.
- Clearing browser site data may delete saved projects and assets.
- Browser storage is not an encrypted backup.
- AI generation sends the relevant brief or generation context to the external provider responsible for that operation.

Users should not submit confidential or sensitive material unless they understand the external provider's data-handling policies.

## AI provider behaviour

Text generation and image generation are independent operations.

A failure in image generation must not invalidate a successfully generated release package.

The application must display understandable error messages when a provider is unavailable, rate-limited, out of quota, or returns invalid output.

The application must not pretend that an AI operation succeeded when it did not.

## Deployment

1. Push the completed repository to GitHub.
2. Import the repository into Netlify.
3. Configure the production environment variables.
4. Confirm the build command is `npm run build`.
5. Confirm the publish directory is `dist`.
6. Confirm the Netlify Functions directory is `netlify/functions`.
7. Deploy.
8. Test the live application, including text generation, section regeneration, image generation, local storage, and thumbnail export.

The deployment is not considered complete until the live URL has been tested.

## Testing

The project should be tested for:

- Brief validation.
- Text-generation success and failure.
- Section regeneration.
- Image-generation success and failure.
- JSON response validation.
- Local project persistence.
- IndexedDB image persistence.
- Thumbnail editing and export.
- Responsive layouts.
- Keyboard accessibility.
- Server-side secret protection.
- Production deployment behaviour.

See `docs/08-TEST-PLAN.md`.

## Important limitations

- AI output is a creative starting point, not a guarantee of factual accuracy, search ranking, or audience performance.
- Generated images may require further editing.
- Browser storage availability and quota vary between browsers.
- Provider free allowances and service limits can change.
- Public serverless endpoints require abuse protection and usage monitoring.

## Project documentation

| Document | Purpose |
|---|---|
| `docs/01-PRD.md` | Product requirements |
| `docs/02-USER-FLOW.md` | User journeys and interaction flows |
| `docs/03-UI-UX-SPECIFICATION.md` | Visual and interaction specification |
| `docs/04-TRD.md` | Technical requirements |
| `docs/05-ARCHITECTURE.md` | System architecture |
| `docs/06-SECURITY-AND-PRIVACY.md` | Security and privacy |
| `docs/07-IMPLEMENTATION-PLAN.md` | Development sequence |
| `docs/08-TEST-PLAN.md` | Verification strategy |
| `docs/09-AI-PROMPTS.md` | AI prompts and output contracts |

## Project principle

Build a complete, usable release workflow rather than a collection of disconnected AI demonstrations.

Every feature should have a clear user purpose, a defined success state, and a recoverable failure state.