
studiospark/
│
├── docs/
│   ├── 01-PRD.md
│   ├── 02-USER-FLOW.md
│   ├── 03-UI-UX-SPECIFICATION.md
│   ├── 04-TRD.md
│   ├── 05-ARCHITECTURE.md
│   ├── 06-SECURITY-AND-PRIVACY.md
│   ├── 07-IMPLEMENTATION-PLAN.md
│   ├── 08-TEST-PLAN.md
│   └── 09-AI-PROMPTS.md
│
├── netlify/
│   └── functions/
│       ├── _shared/
│       │   ├── cors.js
│       │   ├── errors.js
│       │   ├── prompts.js
│       │   ├── schemas.js
│       │   └── providers/
│       │       ├── gemini.js
│       │       └── cloudflare.js
│       │
│       ├── generate-package.js
│       ├── regenerate-section.js
│       ├── generate-thumbnail.js
│       └── health.js
│
├── public/
│   ├── favicon.svg
│   └── assets/
│
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   └── routes.tsx
│   │
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   └── feedback/
│   │
│   ├── features/
│   │   ├── home/
│   │   ├── projects/
│   │   ├── brief/
│   │   ├── release/
│   │   └── thumbnail-studio/
│   │
│   ├── hooks/
│   │
│   ├── lib/
│   │   ├── api/
│   │   ├── storage/
│   │   └── validation/
│   │
│   ├── styles/
│   │   ├── tokens.css
│   │   ├── global.css
│   │   └── animations.css
│   │
│   ├── types/
│   │
│   └── main.tsx
│
├── tests/
│   ├── unit/
│   ├── components/
│   └── e2e/
│
├── .env.example
├── .gitignore
├── index.html
├── netlify.toml
├── package.json
├── package-lock.json
├── tsconfig.json
├── vite.config.ts
└── README.md
