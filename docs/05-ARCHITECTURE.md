\# StudioSpark — System Architecture



\*\*Version:\*\* 1.0



\## 1. Architecture Overview



StudioSpark follows a serverless, API-driven architecture.



The frontend is hosted on Netlify.



Netlify Functions provide secure backend endpoints.



Google Gemini provides text generation.



Cloudflare Workers AI provides image generation.



The browser provides local persistence and thumbnail composition.



\## 2. High-Level Architecture



```mermaid

flowchart TB

&#x20;   U\["User"]

&#x20;   B\["Browser - StudioSpark"]

&#x20;   

&#x20;   subgraph FRONTEND\["Frontend - React + TypeScript"]

&#x20;       UI\["Dark Creative Studio UI"]

&#x20;       BRIEF\["Creative Brief Builder"]

&#x20;       RELEASE\["Release Workspace"]

&#x20;       EDITOR\["Thumbnail Editor"]

&#x20;       CANVAS\["Canvas Renderer"]

&#x20;   end



&#x20;   subgraph LOCAL\["Browser-Local Storage"]

&#x20;       LS\[("localStorage<br/>Projects and text")]

&#x20;       IDB\[("IndexedDB<br/>Images and Blobs")]

&#x20;   end



&#x20;   subgraph NETLIFY\["Netlify Infrastructure"]

&#x20;       CDN\["Static Frontend Hosting"]

&#x20;       F1\["generate-package"]

&#x20;       F2\["regenerate-section"]

&#x20;       F3\["generate-thumbnail"]

&#x20;       F4\["health"]

&#x20;       PROMPTS\["Server-Side Prompt Files"]

&#x20;       VALIDATE\["Request and Response Validation"]

&#x20;   end



&#x20;   subgraph AI\["External AI Providers"]

&#x20;       GEMINI\["Google Gemini API<br/>Text Generation"]

&#x20;       CLOUDFLARE\["Cloudflare Workers AI<br/>FLUX.1 Schnell"]

&#x20;   end



&#x20;   U --> B

&#x20;   B --> UI

&#x20;   UI --> BRIEF

&#x20;   UI --> RELEASE

&#x20;   UI --> EDITOR

&#x20;   EDITOR --> CANVAS



&#x20;   BRIEF <--> LS

&#x20;   RELEASE <--> LS

&#x20;   EDITOR <--> IDB

&#x20;   LS -. "Asset IDs" .-> IDB



&#x20;   B --> CDN

&#x20;   B --> F1

&#x20;   B --> F2

&#x20;   B --> F3

&#x20;   B --> F4



&#x20;   F1 --> VALIDATE

&#x20;   F2 --> VALIDATE

&#x20;   F3 --> VALIDATE



&#x20;   VALIDATE --> PROMPTS

&#x20;   F1 --> GEMINI

&#x20;   F2 --> GEMINI

&#x20;   F3 --> CLOUDFLARE



&#x20;   GEMINI --> F1

&#x20;   GEMINI --> F2

&#x20;   CLOUDFLARE --> F3



&#x20;   F1 --> B

&#x20;   F2 --> B

&#x20;   F3 --> B

&#x20;   F4 --> B

```



\## 3. Text Generation Flow



```mermaid

sequenceDiagram

&#x20;   actor User

&#x20;   participant UI as StudioSpark Frontend

&#x20;   participant LS as localStorage

&#x20;   participant NF as Netlify Function

&#x20;   participant G as Gemini API



&#x20;   User->>UI: Submit creative brief

&#x20;   UI->>LS: Save project and brief

&#x20;   UI->>NF: POST /api/generate-package

&#x20;   NF->>NF: Validate request

&#x20;   NF->>NF: Load text system prompt

&#x20;   NF->>G: Send generation request

&#x20;   G-->>NF: Structured JSON response

&#x20;   NF->>NF: Validate output schema

&#x20;   NF-->>UI: Return release package

&#x20;   UI->>LS: Save generated content

&#x20;   UI-->>User: Display editable workspace

```



\## 4. Thumbnail Generation Flow



```mermaid

sequenceDiagram

&#x20;   actor User

&#x20;   participant UI as StudioSpark Frontend

&#x20;   participant NF as Netlify Function

&#x20;   participant CF as Cloudflare Workers AI

&#x20;   participant IDB as IndexedDB



&#x20;   User->>UI: Select thumbnail concept

&#x20;   User->>UI: Click Generate Artwork

&#x20;   UI->>NF: POST /api/generate-thumbnail

&#x20;   NF->>NF: Validate request

&#x20;   NF->>NF: Load image system prompt

&#x20;   NF->>CF: Send image generation prompt

&#x20;   CF-->>NF: Return Base64 image

&#x20;   NF->>NF: Decode and validate image

&#x20;   NF-->>UI: Return binary image

&#x20;   UI->>IDB: Save image Blob

&#x20;   UI->>UI: Load artwork into editor

&#x20;   UI-->>User: Display artwork and reflection

```



\## 5. Thumbnail Export Flow



```mermaid

flowchart TD

&#x20;   A\["User edits thumbnail"]

&#x20;   B\["Canvas preview updates"]

&#x20;   C\["User clicks Export"]

&#x20;   D\["Create 1280 x 720 export canvas"]

&#x20;   E\["Draw artwork"]

&#x20;   F\["Draw text and supported elements"]

&#x20;   G\["Export PNG Blob"]

&#x20;   H\["Save final asset to IndexedDB"]

&#x20;   I\["Trigger browser download"]

&#x20;   J\["Animate in-app download indicator"]

&#x20;   K\["Show success notification"]



&#x20;   A --> B --> C --> D --> E --> F --> G

&#x20;   G --> H

&#x20;   G --> I

&#x20;   I --> J --> K

```



\## 6. Data Flow



\### Project creation



Creative Brief → Frontend Validation → localStorage.



\### Text generation



Creative Brief → Netlify Function → Gemini → Zod Validation → Frontend → localStorage.



\### Image generation



Selected Concept → Netlify Function → Cloudflare → Binary Image → Frontend → IndexedDB.



\### Thumbnail export



Artwork + Typography → Canvas Renderer → PNG Blob → IndexedDB + Browser Download.



\## 7. Trust Boundaries



\### Browser



Untrusted environment.



Never place private API keys or provider credentials here.



\### Netlify Functions



Trusted server-side integration layer.



Validate all incoming requests and all provider responses.



\### External AI providers



Third-party services.



Treat all returned content as untrusted until validated.



\### Browser storage



User-controlled local storage.



Do not treat locally stored project data as trusted input when it is submitted to backend functions.



\## 8. Infrastructure Summary



| Component | Responsibility |

|---|---|

| Netlify CDN | Serve frontend |

| Netlify Functions | Secure backend operations |

| Gemini | Text inference |

| Cloudflare Workers AI | Image inference |

| localStorage | Text and project persistence |

| IndexedDB | Binary asset persistence |

| Canvas | Thumbnail rendering |



\## 9. Deployment Architecture



The frontend and serverless functions are deployed from the same GitHub repository.



The AI providers remain external.



No dedicated server, database server or GPU server is maintained by StudioSpark.



\## 10. Future Extension Points



If the product evolves, the architecture can later support:



\- Cloud project synchronisation.

\- User accounts.

\- PostgreSQL.

\- Cloud object storage.

\- Additional image providers.

\- Background generation jobs.

\- Team collaboration.



These are not part of Version 1.

