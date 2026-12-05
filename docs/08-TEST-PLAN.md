# StudioSpark – Test Plan

## 1. Purpose

This document defines how StudioSpark will be verified before deployment and assessment submission.

Testing must establish that the application works as a complete workflow, handles failures safely, and protects provider credentials.

## 2. Testing layers

| Layer | Purpose |
|---|---|
| Unit | Test individual functions, schemas, and utilities |
| Component | Test important UI behaviour |
| Integration | Test frontend-to-function and function-to-provider flows |
| End-to-end | Test complete user journeys |
| Manual visual | Verify layout, responsiveness, and interactions |
| Security | Verify secrets, validation, and abuse protections |
| Deployment | Verify the public production application |

## 3. Unit tests

### Creative brief validation

Test:

- Missing project name.
- Missing project type.
- Valid song brief.
- Valid music-video brief.
- Valid short-film brief.
- Empty optional fields.
- Maximum input lengths.
- Unexpected project types.
- Unexpected data types.

Expected result: valid data passes; invalid data is rejected with understandable validation errors.

### Release package validation

Test:

- Exactly five title options.
- Description is a string.
- Hashtags use the expected format.
- Keywords use the expected format.
- Exactly three thumbnail concepts.
- Pinned comment is present.
- Required concept properties are present.
- Empty or malformed AI output is rejected.

### Storage utilities

Test:

- Save project.
- Read project.
- Update project.
- Delete project.
- Read nonexistent project.
- Handle malformed stored data.
- Handle unavailable localStorage.
- Handle IndexedDB failures.
- Handle quota errors.

### Image utilities

Test:

- Valid image response decoding.
- Invalid Base64 response.
- Invalid MIME type.
- Empty image response.
- Oversized image.
- Asset persistence and retrieval.

## 4. Component tests

Verify:

- Home-screen navigation.
- Project creation.
- Brief form validation.
- Project-type selection.
- Loading indicators.
- Error notifications.
- Editable release sections.
- Copy actions.
- Section regeneration controls.
- Thumbnail concept selection.
- Thumbnail editor controls.
- Download interaction.
- Project deletion confirmation.

Important behaviour: editing one release section must not unexpectedly modify another section.

## 5. API integration tests

### `POST /api/generate-package`

Test:

1. Valid brief.
2. Missing required fields.
3. Invalid project type.
4. Empty request body.
5. Malformed JSON.
6. Unsupported HTTP method.
7. Oversized request.
8. Missing Gemini credentials.
9. Gemini rate limit.
10. Gemini unavailable.
11. Gemini timeout.
12. Invalid provider response.
13. Successful structured response.

Expected success: a validated release package.

Expected failure: a standard error response with a safe message and request ID.

### `POST /api/regenerate-section`

Test:

1. Valid title regeneration.
2. Valid description regeneration.
3. Valid hashtag regeneration.
4. Valid keyword regeneration.
5. Valid pinned-comment regeneration.
6. Invalid section name.
7. Missing project context.
8. Invalid existing package.
9. Provider failure.
10. Invalid regenerated output.

Expected behaviour: only the requested section is returned and replaced. All other sections remain unchanged.

### `POST /api/generate-thumbnail`

Test:

1. Valid concept.
2. Missing concept.
3. Invalid concept structure.
4. Missing Cloudflare credentials.
5. Provider timeout.
6. Provider rate limit.
7. Provider quota exceeded.
8. Invalid image response.
9. Oversized image.
10. Successful image generation.

Expected success: valid image data that the frontend can save as an asset.

Expected failure: an understandable error that does not affect the existing release package.

### `GET /api/health`

Test:

- Valid health response.
- No provider credentials in response.
- No unnecessary infrastructure details.
- Unsupported methods handled correctly.

## 6. End-to-end user journeys

### Journey A – Explore sample

1. Open the application.
2. Select Explore Sample.
3. Open the sample release package.
4. Inspect generated sections.
5. Edit a title.
6. Copy the description.
7. Export the package.

Expected result: the sample experience works without AI credentials.

### Journey B – Generate a release package

1. Open StudioSpark.
2. Select Create a Release.
3. Enter a project name.
4. Select a project type.
5. Complete the brief.
6. Submit the brief.
7. Wait for generation.
8. Review all generated sections.
9. Edit the content.
10. Save the project.
11. Refresh the browser.
12. Reopen the project.

Expected result: the generated package is available and the edited content is preserved.

### Journey C – Regenerate a section

1. Open an existing project.
2. Select one section.
3. Request regeneration.
4. Review the replacement.
5. Confirm the other sections remain unchanged.
6. Save the project.

Expected result: only the selected section changes.

### Journey D – Generate and edit a thumbnail

1. Open a project.
2. Select one thumbnail concept.
3. Request image generation.
4. Wait for the image.
5. Open the thumbnail editor.
6. Add or edit text.
7. Adjust typography and positioning.
8. Inspect the reflection.
9. Export the thumbnail.
10. Reopen the project.

Expected result: the artwork and editing settings are retained; the exported PNG excludes the decorative reflection.

### Journey E – Recover from image-generation failure

1. Generate a valid release package.
2. Request thumbnail artwork.
3. Simulate a provider error or quota failure.
4. Review the error.
5. Retry or continue editing the release package.

Expected result: the release package remains usable and is not lost.

## 7. Visual and responsive tests

Test the following viewport categories:

- Desktop: wide workspace.
- Laptop: standard desktop workspace.
- Tablet: compressed side panels.
- Mobile: stacked layout and accessible controls.

Verify:

- No horizontal overflow.
- No overlapping controls.
- Readable typography.
- Correct contrast.
- Consistent spacing.
- Functional navigation.
- Usable thumbnail editor controls.
- Correct canvas proportions.
- Reflection does not interfere with the editor.
- Exported artwork is not affected by decorative UI.

## 8. Accessibility tests

Verify:

- Keyboard navigation.
- Visible focus indicators.
- Labels for form controls.
- Buttons have understandable names.
- Dialogs can be operated by keyboard.
- Error messages are perceivable.
- Colour is not the only way to communicate state.
- Reduced-motion preferences are respected.
- Appropriate text contrast is maintained.

## 9. Security tests

Verify:

- No API keys in frontend bundles.
- No API keys in browser network responses.
- No API keys in localStorage or IndexedDB.
- No secrets committed to Git.
- Request body validation exists.
- HTTP method validation exists.
- AI output is validated before rendering.
- Untrusted content is rendered as text.
- No unsafe HTML injection.
- Image MIME type and size are checked.
- Arbitrary URL fetching is not exposed.
- Public endpoints have appropriate abuse controls.
- Rate-limit and quota errors are handled.
- Logs do not contain credentials or unnecessary personal content.

CORS and origin checks must not be treated as authentication.

## 10. Browser storage tests

Verify:

- Project metadata persists after reload.
- Image assets persist after reload.
- Project reopening resolves asset IDs.
- Deleted projects do not leave unwanted associated assets.
- Missing image assets produce a recoverable state.
- Storage quota errors are displayed.
- The application remains usable when storage is unavailable.

Test at least one Chromium-based browser. Perform additional browser checks where time and access allow.

## 11. Deployment tests

After deployment:

- Open the public URL in a fresh browser session.
- Confirm the application loads.
- Confirm static assets load.
- Confirm Netlify Functions respond.
- Generate a text package.
- Regenerate one section.
- Generate thumbnail artwork.
- Save and reopen a project.
- Export the package.
- Export a thumbnail.
- Check mobile layout.
- Inspect browser console errors.
- Inspect network requests for leaked credentials.
- Confirm provider errors are understandable.

## 12. Acceptance checklist

- [ ] Application loads successfully.
- [ ] Sample project works without credentials.
- [ ] Brief validation works.
- [ ] Text generation works.
- [ ] All expected package sections appear.
- [ ] Section regeneration works independently.
- [ ] Editing and copying work.
- [ ] Package export works.
- [ ] Thumbnail generation works.
- [ ] Thumbnail editing works.
- [ ] PNG export works.
- [ ] Reflection is excluded from PNG.
- [ ] Projects persist locally.
- [ ] Image assets persist in IndexedDB.
- [ ] Error states are recoverable.
- [ ] Responsive layout works.
- [ ] Keyboard accessibility is acceptable.
- [ ] Secrets remain server-side.
- [ ] Production build succeeds.
- [ ] Live deployment is verified.

## 13. Test completion criteria

A feature is not considered tested merely because its screen renders.

The test must exercise its actual behaviour and verify the resulting state.

A provider integration is not considered verified until a real request has been made successfully in the intended environment.

Record any untested or partially tested functionality honestly in the final assessment handover.