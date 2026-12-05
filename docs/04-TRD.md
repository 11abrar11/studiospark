# StudioSpark — Technical Requirements Document

**Version:** 1.0  
**Status:** Initial engineering specification  
**Related Documents:** PRD, User Flow, UI/UX Specification

---

# 1. Technical Overview

## 1.1 Purpose

This document defines the technical implementation of StudioSpark, including its frontend, backend functions, AI integrations, storage, data models, API contracts, error handling and deployment requirements.

## 1.2 Architectural Philosophy

StudioSpark will use a serverless architecture with browser-local persistence.

The application will not host its own AI models or maintain a continuously running backend server.

External AI providers will perform model inference.

The browser will handle editing, local persistence and thumbnail composition.

Netlify Functions will act as the secure integration layer between the frontend and external AI providers.

## 1.3 Technical Objectives

- Minimal infrastructure.
- No dedicated VPS.
- No GPU rental.
- No external database.
- Secure API credential management.
- Independent AI generation endpoints.
- Reliable local project persistence.
- Modular and maintainable frontend.
- Responsive user experience.
- Easy deployment and debugging.

---

# 2. Technology Stack

## Frontend

**React**

Used for the component-based user interface.

**TypeScript**

Used for type safety and maintainable application logic.

**Vite**

Used for local development and production builds.

**CSS**

Use CSS variables and organised component styles for the design system.

**Motion**

Use Framer Motion or its current Motion package for page transitions and micro-interactions.

**Zod**

Used for validating application data and API responses.

## Backend

**Netlify Functions**

Used for server-side API integration.

Functions must:

- Validate requests.
- Load system prompts.
- Call external AI providers.
- Validate AI responses.
- Handle provider failures.
- Return consistent API responses.

## AI Providers

### Text generation

Provider: Google Gemini API.

Model ID must be configurable through an environment variable.

Environment variable:

GEMINI_MODEL

The application should use structured JSON output where supported by the selected Gemini model.

### Image generation

Provider: Cloudflare Workers AI.

Initial model:

@cf/black-forest-labs/flux-1-schnell

Environment variables:

CLOUDFLARE_ACCOUNT_ID

CLOUDFLARE_API_TOKEN

CLOUDFLARE_IMAGE_MODEL

The model ID must not be hardcoded throughout the application.

## Storage

### localStorage

Stores:

- Project metadata.
- Creative briefs.
- Generated release content.
- Selected title.
- Thumbnail concepts.
- Thumbnail editor settings.
- Project timestamps.
- Application preferences.

### IndexedDB

Stores:

- Generated thumbnail artwork.
- Uploaded replacement artwork, if supported.
- Image binary objects.
- Image metadata.

IndexedDB assets must be referenced from project records using stable asset IDs.

## Hosting

Netlify.

The frontend and backend functions must be deployed together.

---

# 3. High-Level Architecture

The architecture has three primary execution environments:

1. Browser.
2. Netlify Functions.
3. External AI providers.

The browser is responsible for presentation and local data.

Netlify is responsible for secure request orchestration.

Google and Cloudflare are responsible for model inference.

---

# 4. Frontend Architecture

## 4.1 Application Responsibilities

The frontend handles:

- Navigation.
- Project creation.
- Creative brief collection.
- Form validation.
- API requests.
- Generation progress states.
- Release package editing.
- Thumbnail concept selection.
- Thumbnail editing.
- Canvas composition.
- Downloading.
- Local storage.
- Project library.
- Error and success notifications.

The frontend must never contain private provider API credentials.

## 4.2 Component Structure

Suggested component organisation:

### Layout

- AppShell
- Sidebar
- TopBar
- MainWorkspace
- NotificationContainer
- DownloadIndicator

### Home

- HomePage
- HeroSection
- RecentProjects
- EmptyProjectsState
- SampleProjectEntry

### Project Creation

- CreateProjectPage
- ProjectTypeSelector
- CreativeBriefForm
- BriefField
- AdditionalInstructions

### Generation

- GenerationScreen
- GenerationProgress
- GenerationError

### Release Workspace

- ReleaseWorkspace
- TitleSection
- DescriptionSection
- HashtagSection
- KeywordSection
- PinnedCommentSection
- ThumbnailConceptSection
- EditableTextSection

### Thumbnail Studio

- ThumbnailStudio
- ThumbnailCanvas
- ReflectionLayer
- ArtworkLayer
- TextLayer
- TypographyControls
- LayerPanel
- CanvasToolbar
- ExportButton

### Project Library

- ProjectLibrary
- ProjectCard
- ProjectActions
- DeleteProjectDialog

### Shared

- Button
- Input
- Textarea
- Modal
- Tooltip
- Toast
- LoadingIndicator
- EmptyState
- ErrorState
- IconButton

Components must be reusable and must not contain unnecessary provider-specific business logic.

---

# 5. Backend Architecture

## 5.1 Netlify Functions

Create independent serverless functions.

### Function 1: generate-package

Purpose:

Generate the complete creative release package.

Responsibilities:

1. Receive creative brief.
2. Validate request.
3. Load text system prompt.
4. Build the model request.
5. Call Gemini.
6. Parse response.
7. Validate JSON schema.
8. Return structured release package.

### Function 2: regenerate-section

Purpose:

Regenerate a specific section of an existing release package.

Supported sections:

- Titles.
- Description.
- Hashtags.
- Keywords.
- Pinned comment.
- Thumbnail concepts.

Responsibilities:

1. Receive original brief.
2. Receive section name.
3. Receive existing package context.
4. Receive optional regeneration instructions.
5. Validate the request.
6. Call Gemini using the appropriate generation instructions.
7. Validate the returned section.
8. Return the replacement section.

Other sections must remain untouched.

### Function 3: generate-thumbnail

Purpose:

Generate artwork using the selected thumbnail concept.

Responsibilities:

1. Receive creative brief.
2. Receive selected concept.
3. Validate fields.
4. Load image system prompt.
5. Construct image-generation prompt.
6. Call Cloudflare Workers AI.
7. Receive Base64 image response.
8. Decode the image.
9. Validate image type and size.
10. Return binary image data.
11. Include appropriate response headers.

The image-generation function must not return unnecessary Base64 data inside a large JSON object if a binary response can be returned safely.

### Function 4: health

Purpose:

Return a minimal application/backend status.

It must not expose:

- API keys.
- Environment variables.
- Provider account details.
- Internal stack traces.

It must not call paid AI APIs simply to report application health.

---

# 6. API Contracts

All application API endpoints must be same-origin routes.

Suggested routes:

POST /api/generate-package

POST /api/regenerate-section

POST /api/generate-thumbnail

GET /api/health

Netlify redirects will route these paths to their corresponding functions.

All JSON endpoints must use:

Content-Type: application/json

## 6.1 Generate Package

### Request

{
  "projectId": "project_123",
  "brief": {
    "projectName": "Midnight Echoes",
    "projectType": "music_video",
    "genre": "Alternative",
    "story": "A story about loneliness and finding hope",
    "mood": ["cinematic", "emotional"],
    "targetAudience": "Young adults",
    "language": "English",
    "creatorName": "Example Artist",
    "additionalInstructions": ""
  }
}

### Response

{
  "success": true,
  "data": {
    "titles": [
      {
        "id": "title_1",
        "text": "Example title",
        "selected": false
      }
    ],
    "description": "Generated YouTube description",
    "hashtags": [
      "#MusicVideo"
    ],
    "keywords": [
      "cinematic music video"
    ],
    "thumbnailConcepts": [
      {
        "id": "concept_1",
        "name": "Midnight Isolation",
        "visualDirection": "A solitary figure...",
        "subject": "A lone person",
        "environment": "An atmospheric city",
        "lighting": "Low-key cinematic lighting",
        "colorPalette": ["#101820", "#D8A45A"],
        "composition": "Subject positioned on the right",
        "emotionalTone": "Melancholic",
        "textOverlaySuggestion": "MIDNIGHT ECHOES"
      }
    ],
    "pinnedComment": "Generated pinned comment"
  },
  "requestId": "req_123"
}

The example demonstrates the response structure. Production output must contain five titles, ten hashtags, fifteen keywords and three concepts.

## 6.2 Regenerate Section

### Request

{
  "projectId": "project_123",
  "section": "titles",
  "brief": {
    "projectName": "Midnight Echoes",
    "projectType": "music_video"
  },
  "currentValue": [],
  "instructions": "Make the titles more mysterious and cinematic."
}

### Response

{
  "success": true,
  "section": "titles",
  "data": [
    {
      "id": "title_1",
      "text": "Example regenerated title",
      "selected": false
    }
  ],
  "requestId": "req_124"
}

The response must contain only the requested section.

## 6.3 Generate Thumbnail

### Request

{
  "projectId": "project_123",
  "conceptId": "concept_1",
  "brief": {
    "projectName": "Midnight Echoes",
    "projectType": "music_video"
  },
  "concept": {
    "name": "Midnight Isolation",
    "visualDirection": "A solitary figure...",
    "subject": "A lone person",
    "environment": "An atmospheric city",
    "lighting": "Low-key cinematic lighting",
    "colorPalette": ["#101820", "#D8A45A"],
    "composition": "Subject positioned on the right",
    "emotionalTone": "Melancholic"
  },
  "settings": {
    "aspectRatio": "16:9"
  }
}

### Response

Binary image response.

Content-Type: image/jpeg

The frontend converts the response into a Blob and saves it in IndexedDB.

The response must include an appropriate request identifier header.

The backend must validate the returned image size before sending it.

## 6.4 Health

### Response

{
  "success": true,
  "status": "operational"
}

The endpoint must not expose private configuration.

---

# 7. AI Integration Requirements

## 7.1 Text Model

The text model receives:

- System prompt.
- Creative brief.
- Requested operation.
- Relevant current package context.

The text model must return structured JSON.

The backend must validate the response before returning it.

Do not assume that requesting JSON guarantees valid application data.

Use a shared Zod schema for validation.

## 7.2 Image Model

The image model receives:

- Image system instructions.
- Selected visual concept.
- Project context.
- Output constraints.

The backend must construct a clean image prompt from structured fields.

The image model should receive a prompt that emphasises:

- Cinematic composition.
- Strong focal subject.
- Visual hierarchy.
- Appropriate lighting.
- Suitable negative space.
- No generated typography.
- 16:9 composition.

The application must not expect FLUX to generate readable text.

Typography is composed separately.

## 7.3 Prompt Management

Store prompts separately from application components.

Suggested location:

server/prompts/text-system-prompt.md

server/prompts/image-system-prompt.md

server/prompts/regenerate-section-prompt.md

Prompts must be versioned and maintainable.

---

# 8. Data Models

## 8.1 Project Model

TypeScript interface:

interface Project {
  id: string;
  name: string;
  projectType: "song" | "music_video" | "short_film";
  brief: CreativeBrief;
  releasePackage?: ReleasePackage;
  thumbnail?: ThumbnailProject;
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
}

## 8.2 Creative Brief

interface CreativeBrief {
  projectName: string;
  projectType: "song" | "music_video" | "short_film";
  genre?: string;
  story?: string;
  mood?: string[];
  targetAudience?: string;
  language?: string;
  creatorName?: string;
  additionalInstructions?: string;
}

## 8.3 Release Package

interface ReleasePackage {
  titles: TitleOption[];
  selectedTitleId?: string;
  description: string;
  hashtags: string[];
  keywords: string[];
  thumbnailConcepts: ThumbnailConcept[];
  pinnedComment: string;
  generatedAt: string;
}

## 8.4 Title Option

interface TitleOption {
  id: string;
  text: string;
}

## 8.5 Thumbnail Concept

interface ThumbnailConcept {
  id: string;
  name: string;
  visualDirection: string;
  subject: string;
  environment: string;
  lighting: string;
  colorPalette: string[];
  composition: string;
  emotionalTone: string;
  textOverlaySuggestion: string;
}

## 8.6 Thumbnail Project

interface ThumbnailProject {
  selectedConceptId: string;
  originalAssetId: string;
  finalAssetId?: string;
  editorSettings: ThumbnailEditorSettings;
  updatedAt: string;
}

## 8.7 Thumbnail Editor Settings

interface ThumbnailEditorSettings {
  width: 1280;
  height: 720;
  textElements: ThumbnailTextElement[];
}

interface ThumbnailTextElement {
  id: string;
  text: string;
  x: number;
  y: number;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  alignment: "left" | "center" | "right";
  letterSpacing: number;
  shadowEnabled: boolean;
  outlineEnabled: boolean;
}

Coordinates should use a consistent coordinate system relative to the 1280 × 720 canvas.

---

# 9. Local Storage Design

## 9.1 localStorage

Use a namespaced key:

studiospark:projects

Additional keys may include:

studiospark:preferences

studiospark:storage-version

Project records should contain text and metadata only.

Do not store generated image Base64 strings in localStorage.

## 9.2 IndexedDB

Database name:

StudioSparkDB

Initial version:

1

Object stores:

### assets

Key:

id

Fields:

- id.
- projectId.
- blob.
- mimeType.
- width.
- height.
- sizeBytes.
- createdAt.

### Optional editor cache

Key:

projectId

Fields:

- projectId.
- editorSettings.
- updatedAt.

The primary source of project metadata remains localStorage.

The primary source of image binary data remains IndexedDB.

## 9.3 Asset Relationship

A project record stores asset IDs, not image data.

When reopening a project:

1. Read project metadata from localStorage.
2. Read the referenced asset from IndexedDB.
3. Create a temporary object URL.
4. Display the image.
5. Revoke the object URL when it is no longer needed.

## 9.4 Storage Management

- Handle QuotaExceededError.
- Detect unavailable storage.
- Display storage warnings.
- Support project deletion.
- Delete associated IndexedDB assets when a project is deleted.
- Avoid deleting images still referenced by another project.
- Request persistent browser storage where appropriate.
- Provide export options for important user work.

---

# 10. Thumbnail Rendering Architecture

The editor should use a layered rendering approach.

### Visual layers

1. Artwork background.
2. Primary text.
3. Secondary text.
4. Optional decorative elements.

### Preview

Render the composition using HTML Canvas or a layered canvas implementation.

### Reflection

The reflection must be a presentation-only visual layer.

It should:

- Mirror the preview vertically.
- Appear immediately below the original image.
- Fade progressively.
- Blend into the dark editor background.

The reflection must not be included in the export rendering.

### Export

The export process must:

1. Create an export canvas at 1280 × 720.
2. Draw the artwork.
3. Draw text elements.
4. Draw supported decorative elements.
5. Export as PNG.
6. Trigger browser download.
7. Save the final asset in IndexedDB when appropriate.

The editor preview and exported image must use the same composition settings.

---

# 11. Download Animation Architecture

The download animation is an application-level interaction.

The browser's native download interface cannot be controlled by StudioSpark.

Implementation:

1. Detect the export action.
2. Create the final PNG Blob.
3. Create a temporary object URL.
4. Trigger the browser download.
5. Animate an in-app thumbnail/file representation along a curved path.
6. Animate the application's download indicator.
7. Show success feedback.
8. Revoke the temporary object URL after it is no longer needed.

Use CSS transforms or Motion path animation.

Recommended duration: 500–800ms.

Respect reduced-motion preferences.

---

# 12. Error Handling

All API endpoints must return a consistent error structure.

Example:

{
  "success": false,
  "error": {
    "code": "PROVIDER_UNAVAILABLE",
    "message": "The generation service is temporarily unavailable.",
    "retryable": true
  },
  "requestId": "req_123"
}

Expected error categories:

- INVALID_REQUEST.
- INVALID_PROJECT_TYPE.
- INVALID_SECTION.
- INVALID_AI_RESPONSE.
- PROVIDER_UNAVAILABLE.
- PROVIDER_RATE_LIMITED.
- PROVIDER_QUOTA_EXCEEDED.
- GENERATION_TIMEOUT.
- IMAGE_TOO_LARGE.
- STORAGE_UNAVAILABLE.
- STORAGE_QUOTA_EXCEEDED.
- INTERNAL_ERROR.

The frontend must display human-readable errors.

Raw provider errors and stack traces must never be exposed to users.

Existing project data must be preserved when an operation fails.

---

# 13. Request and Response Limits

### Creative brief

Enforce reasonable maximum lengths for each field.

### AI responses

Set maximum output token limits appropriate to the expected response.

### Image requests

- One image per generation request.
- 16:9 output.
- Maximum image payload target: 4 MB.
- Reject unexpected MIME types.
- Do not accept arbitrary image URLs from users.

### Function execution

Design all synchronous operations to finish within Netlify's documented 60-second execution limit.

Image generation must be measured under real conditions.

Do not assume every provider request will complete within the limit.

---

# 14. Environment Variables

Required deployment environment variables:

GEMINI_API_KEY

GEMINI_MODEL

CLOUDFLARE_ACCOUNT_ID

CLOUDFLARE_API_TOKEN

CLOUDFLARE_IMAGE_MODEL

Optional:

TURNSTILE_SECRET_KEY

APP_ENV

All secrets must be configured in Netlify's environment-variable settings.

The frontend must never receive these values.

---

# 15. Build and Deployment

## Development

Local frontend:

npm run dev

Netlify local development:

netlify dev

Production build:

npm run build

## Deployment

1. Push source code to GitHub.
2. Connect the repository to Netlify.
3. Configure build command.
4. Configure publish directory.
5. Configure function directory.
6. Add server-side environment variables.
7. Deploy.
8. Test production functions.
9. Verify AI integrations.
10. Verify browser storage.
11. Verify exports.

---

# 16. Testing Requirements

### Frontend

- Navigation.
- Project creation.
- Brief validation.
- Editing.
- Selection.
- Regeneration.
- Responsive layouts.

### AI integrations

- Successful generation.
- Invalid response.
- Provider timeout.
- Provider quota exhaustion.
- Rate limiting.
- Retry behaviour.

### Storage

- Save.
- Restore.
- Update.
- Delete.
- Missing asset.
- Storage quota exceeded.

### Thumbnail editor

- Image loading.
- Text rendering.
- Text positioning.
- Reflection.
- Reflection exclusion during export.
- PNG dimensions.
- PNG download.
- Download animation.

### Deployment

- Public URL access.
- Function availability.
- Environment variable protection.
- No frontend API key exposure.

---

# 17. Out-of-Scope Technical Features

- Database migrations.
- User authentication.
- Cloud synchronisation.
- Multi-tenant architecture.
- Background job queues.
- Video processing infrastructure.
- Self-hosted models.
- GPU provisioning.
- Kubernetes.
- Redis.
- Dedicated backend servers.

---

# 18. Definition of Done

The application is technically ready when:

- All required frontend routes work.
- All required backend functions work.
- Both AI integrations work.
- AI output validation works.
- Local project persistence works.
- IndexedDB asset retrieval works.
- Thumbnail composition works.
- PNG export works.
- Reflection is excluded from export.
- Download feedback works.
- Security checks pass.
- Production deployment is verified.
- README instructions are reproducible.