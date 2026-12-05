# StudioSpark – Implementation Plan

## 1. Objective

Implement the approved StudioSpark product as a working, deployable web application.

The implementation must follow the PRD, user flows, UI/UX specification, TRD, architecture, and security documentation.

The objective is a working end-to-end workflow, not a frontend mockup.

## 2. Implementation principles

1. Build a complete vertical slice before polishing isolated components.
2. Keep frontend and provider responsibilities separate.
3. Validate all external inputs and AI outputs.
4. Keep provider credentials server-side.
5. Keep text and image generation independent.
6. Persist project data locally.
7. Provide meaningful loading, empty, success, and error states.
8. Avoid unnecessary infrastructure.
9. Do not introduce accounts, cloud databases, or unrelated features.
10. Verify each phase before moving to the next.

## 3. Phase 0 – Repository and application foundation

### Tasks

- Initialise the React, TypeScript, and Vite application.
- Configure package scripts.
- Configure Netlify Functions.
- Add the application entry point.
- Add global CSS variables and typography.
- Add environment-variable examples.
- Configure Git ignore rules.
- Install the agreed dependencies.

### Expected output

A running application shell with the agreed visual theme and working Netlify Dev environment.

### Verification

- Dependencies install successfully.
- Frontend starts.
- Netlify Dev starts.
- Production build succeeds.
- No provider credentials are committed.

## 4. Phase 1 – Design system and navigation

### Tasks

- Implement the dark charcoal design system.
- Implement electric-lime accents.
- Implement typography and spacing tokens.
- Implement responsive navigation.
- Implement shared buttons, inputs, cards, dialogs, notifications, and loading states.
- Implement the immersive home screen.
- Add Create a Release and Explore Sample entry points.

### Expected output

A visually consistent application shell matching the approved UI/UX specification.

### Verification

- Navigation works.
- Layout responds to viewport changes.
- Keyboard focus is visible.
- Reduced-motion preferences are respected.

## 5. Phase 2 – Brief builder and project model

### Tasks

- Implement project types:
  - Song / music release.
  - Music video.
  - Short film.
- Implement structured creative brief fields.
- Validate required and optional fields.
- Create TypeScript data models.
- Implement project creation and editing.
- Implement sample project data.

### Expected output

A user can create a project and complete a structured creative brief.

### Verification

- Required fields prevent invalid submission.
- Optional fields can remain empty.
- Project type is preserved.
- Sample project opens without provider credentials.

## 6. Phase 3 – Local persistence

### Tasks

- Implement localStorage project repository.
- Implement storage versioning.
- Implement IndexedDB asset repository.
- Store project metadata separately from image binaries.
- Connect generated asset IDs to projects.
- Implement project reopening and deletion.
- Handle unavailable storage and quota errors.

### Expected output

Projects and generated assets can be saved and reopened in the same browser.

### Verification

- Reloading the application preserves projects.
- Reopening a project restores its content.
- Image assets load from IndexedDB.
- Deleting a project removes its associated assets.
- Storage errors do not crash the application.

## 7. Phase 4 – Gemini text generation

### Tasks

- Implement the server-side Gemini provider adapter.
- Implement `generate-package`.
- Implement prompt construction.
- Validate incoming creative briefs.
- Request structured JSON output.
- Parse and validate the provider response with Zod.
- Implement timeout and provider-error handling.
- Connect the frontend to the function.
- Display generated content in the release workspace.

### Expected output

A valid creative brief produces a structured release package.

### Verification

- Valid brief returns the expected package.
- Invalid brief is rejected.
- Invalid AI output is rejected or handled safely.
- Provider failures produce a recoverable error.
- No API key appears in browser code or network responses.

## 8. Phase 5 – Release workspace and regeneration

### Tasks

- Display five title options.
- Display the YouTube description.
- Display hashtags.
- Display keywords.
- Display three thumbnail concepts.
- Display the pinned comment.
- Implement inline editing.
- Implement copy actions.
- Implement section-specific regeneration.
- Preserve unrelated sections when regenerating one section.
- Implement package export.

### Expected output

The user can review, edit, copy, regenerate, and export the release package.

### Verification

- Every section is editable.
- Regenerating one section does not overwrite other sections.
- Copy actions provide feedback.
- Export contains the latest edited content.
- Regeneration failures preserve the previous valid content.

## 9. Phase 6 – Image generation

### Tasks

- Implement the server-side Cloudflare provider adapter.
- Implement `generate-thumbnail`.
- Construct the image prompt from the selected thumbnail concept.
- Call the configured Workers AI model.
- Decode and validate the returned image.
- Enforce image-size limits.
- Return the image in the agreed response format.
- Convert the response into a browser Blob.
- Save the Blob in IndexedDB.
- Connect the generated artwork to the relevant project.

### Expected output

A selected thumbnail concept can produce actual image artwork.

### Verification

- Successful generation produces a valid image.
- The image can be saved and reopened.
- Provider failure does not damage the release package.
- Oversized or invalid image responses are handled safely.
- Provider quota failures are shown clearly.

## 10. Phase 7 – Thumbnail editor

### Tasks

- Implement a 1280 × 720 editing canvas.
- Display generated artwork.
- Implement editable primary and secondary text.
- Implement typography controls.
- Implement positioning and alignment controls.
- Implement colour and text styling.
- Implement layer selection and ordering where supported by the editor design.
- Implement a live preview.
- Implement the decorative reflection below the main canvas.
- Exclude the reflection from exported artwork.
- Implement PNG export.
- Implement the in-app download animation.

### Expected output

A user can turn generated artwork into a finished YouTube thumbnail.

### Verification

- Canvas uses the correct aspect ratio.
- Text remains editable.
- Preview matches the exported image.
- Reflection is visible in the editor but absent from the exported PNG.
- Download works in supported browsers.
- Object URLs are cleaned up.

## 11. Phase 8 – Error handling, accessibility, and polish

### Tasks

- Review every loading state.
- Review every empty state.
- Review every error state.
- Add retry actions where appropriate.
- Add responsive layouts.
- Add keyboard navigation.
- Add accessible labels.
- Add reduced-motion handling.
- Review overflow, truncation, and long text.
- Review storage and provider failure messages.

### Expected output

A coherent application that remains usable when operations fail.

## 12. Phase 9 – Production readiness and deployment

### Tasks

- Run automated tests.
- Run the production build.
- Review dependency warnings.
- Review environment variables.
- Review Netlify configuration.
- Deploy to Netlify.
- Test the public URL.
- Test serverless functions.
- Test image generation.
- Test browser persistence.
- Confirm no secrets are exposed.
- Update README with the final deployment instructions.

### Expected output

A publicly accessible and verified StudioSpark demo.

## 13. Priority order

If time becomes constrained, preserve the end-to-end workflow in this order:

1. Application shell and brief builder.
2. Gemini package generation.
3. Release workspace and editing.
4. Local persistence.
5. Thumbnail concept selection and image generation.
6. Thumbnail editor and export.
7. Visual polish and advanced animation.

Do not spend excessive time on decorative animations before the core workflow works.

## 14. Definition of done

StudioSpark is complete when:

- A user can open the application without an account.
- A user can create a project and enter a brief.
- The application can generate a valid release package.
- The user can edit and regenerate individual sections.
- The user can generate thumbnail artwork.
- The user can edit and export a thumbnail.
- Projects can be saved and reopened locally.
- The sample project works without AI credentials.
- Errors are handled without corrupting existing work.
- The production build succeeds.
- The deployed public application has been tested.
- Provider secrets remain server-side.

A successful local development run alone does not satisfy the definition of done.