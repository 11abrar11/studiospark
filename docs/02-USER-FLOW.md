\# StudioSpark — User Flow Specification



\*\*Version:\*\* 1.0  

\*\*Status:\*\* Initial specification



\---



\## 1. Primary User Journey



The primary journey is:



Home → Create Project → Creative Brief → Generate Release Package → Review Content → Select Thumbnail Concept → Generate Artwork → Edit Thumbnail → Export → Save Project.



The user must be able to complete this journey without understanding the underlying AI models or APIs.



\---



\## 2. Entry Point: Home



\### User sees



\- StudioSpark branding.

\- A concise product introduction.

\- Primary CTA: Create a Release.

\- Secondary CTA: Explore Sample.

\- Recently opened projects.

\- Access to My Projects.



\### User actions



\*\*Option A: Create a Release\*\*



Navigate to project creation.



\*\*Option B: Explore Sample\*\*



Open a pre-populated sample workspace.



\*\*Option C: Open Previous Project\*\*



Navigate directly to the saved project.



\### System behaviour



\- Load saved project metadata.

\- Retrieve available project thumbnails from IndexedDB.

\- Display recently modified projects.

\- If storage is empty, show an inviting empty state.



\---



\## 3. Project Creation



\### Step 1: Choose Project Type



Options:



\- Song / Music Release.

\- Music Video.

\- Short Film.



The selection determines the creative brief fields and contextual guidance.



\### Step 2: Enter Project Information



Required:



\- Project name.



Optional:



\- Genre.

\- Story or concept.

\- Mood.

\- Target audience.

\- Language.

\- Artist or creator.

\- Additional instructions.



\### Step 3: Validate



The application checks:



\- Required fields.

\- Maximum input lengths.

\- Valid project type.

\- Empty or invalid submissions.



\### Step 4: Continue



The user clicks Generate Release Package.



The project is created locally before AI generation begins so that the user's input is not lost if generation fails.



\---



\## 4. Release Package Generation



\### System workflow



1\. Frontend submits the creative brief.

2\. Netlify Function validates the request.

3\. Function loads the text model system prompt.

4\. Function calls the Gemini API.

5\. Response is parsed.

6\. Response is validated against the output schema.

7\. Validated output is returned to the frontend.

8\. Frontend stores the generated package in application state.

9\. Project data is persisted locally.



\### User experience



Display an engaging generation state.



Suggested progress messages:



\- Understanding your creative direction.

\- Developing release concepts.

\- Writing your YouTube copy.

\- Preparing thumbnail directions.

\- Finalising your release package.



Progress messages are illustrative interface states, not claims about actual internal model steps.



\### Failure handling



If generation fails:



\- Preserve the original brief.

\- Show a clear error.

\- Provide Retry.

\- Provide access to the sample project.



Do not clear user input.



\---



\## 5. Review Release Package



The user enters the release workspace.



\### Section A: YouTube Titles



Display five options.



User actions:



\- Select a preferred title.

\- Edit a title.

\- Copy a title.

\- Regenerate title options.



The selected title becomes the preferred release title.



\### Section B: Description



Display the generated description in an editable text area.



User actions:



\- Edit.

\- Copy.

\- Regenerate.



\### Section C: Hashtags



Display individual hashtags.



User actions:



\- Edit.

\- Remove.

\- Add.

\- Copy all.



\### Section D: Keywords



Display searchable keywords/tags.



User actions:



\- Edit.

\- Remove.

\- Add.

\- Copy all.



\### Section E: Pinned Comment



Display an editable pinned comment.



User actions:



\- Edit.

\- Copy.

\- Regenerate.



\### Section F: Thumbnail Concepts



Display three distinct visual directions.



Each card contains:



\- Concept name.

\- Visual direction.

\- Mood.

\- Colour palette.

\- Composition.

\- Suggested overlay text.



User action:



Select a concept and continue to thumbnail generation.



\---



\## 6. Thumbnail Generation



\### Step 1: Select Concept



The selected concept is passed to the image-generation workflow.



\### Step 2: Generate Artwork



Frontend sends:



\- Original creative brief.

\- Selected thumbnail concept.

\- Image-generation settings.



The Netlify Function:



1\. Validates the request.

2\. Loads the image-generation system instructions.

3\. Constructs the provider-specific prompt.

4\. Calls Cloudflare Workers AI.

5\. Receives generated artwork.

6\. Returns the image to the frontend.



\### Step 3: Display Artwork



The application displays the generated image in the thumbnail editor.



\### Step 4: Retry or Continue



User can:



\- Generate another image.

\- Return to concept selection.

\- Continue to thumbnail editing.



If image generation fails, the user can retry or use the supplied sample thumbnail.



\---



\## 7. Thumbnail Editor



\### Initial editor state



\- Generated artwork loaded.

\- 16:9 canvas.

\- Suggested headline populated from the selected concept.

\- Typography positioned in the designated negative space.



\### User actions



\- Edit headline.

\- Change font.

\- Change font size.

\- Change text colour.

\- Adjust text alignment.

\- Move text.

\- Change text outline or shadow.

\- Preview the thumbnail.



\### Export



The user clicks Export PNG.



The application renders the composition at 1280 × 720 and downloads the PNG.



The application also stores the artwork and editor settings locally.



\---



\## 8. Final Release Workspace



The user can review the complete release package.



It includes:



\- Selected title.

\- Description.

\- Hashtags.

\- Keywords.

\- Pinned comment.

\- Final thumbnail.



\### Export options



\- Copy individual sections.

\- Copy complete description.

\- Export Markdown.

\- Export plain text.

\- Download thumbnail PNG.



\### Save



The application saves the updated project locally.



\---



\## 9. Project Library



\### Project listing



Each project card displays:



\- Project name.

\- Project type.

\- Thumbnail preview, if available.

\- Last modified date.



\### Available actions



\- Open.

\- Rename.

\- Delete.



\### Delete confirmation



The application asks the user to confirm deletion.



Deleting a project must also remove its associated IndexedDB image assets.



\---



\## 10. Returning User Journey



Home → My Projects → Select Project → Reopen Workspace → Edit Content or Thumbnail → Save → Export.



Project data should be restored from browser storage.



If an image asset is missing, display a placeholder and allow the user to regenerate or upload a replacement if that capability is implemented.



\---



\## 11. Sample Project Journey



Home → Explore Sample → Sample Workspace.



The sample must include:



\- A complete creative brief.

\- Five example titles.

\- Description.

\- Hashtags.

\- Keywords.

\- Three thumbnail concepts.

\- Pinned comment.

\- Sample thumbnail artwork.



Users should be able to interact with the sample and understand the editing and export experience.



Sample exploration must not consume AI API credits.



If users choose to create their own project from the sample, create a separate project rather than overwriting the sample.



\---



\## 12. Important Edge Cases



\### Text API unavailable



Preserve the brief, display an error, offer retry and sample mode.



\### Image API unavailable



Preserve the release package, display an error, allow retry and sample artwork.



\### Invalid AI response



Attempt safe parsing and schema validation. Do not display malformed output as a successful result.



\### Browser refresh



Restore the last saved project state.



\### Storage unavailable or full



Display a warning and offer export so users can preserve their work.



\### Image too large



Handle the asset without putting it in localStorage. If storage limits prevent saving, allow download.



\### User leaves during generation



Do not claim that the generation will continue in the background. Explain that the current request may be interrupted.



\### User deletes a project



Remove the project's local metadata and associated image records.



\---



\## 13. Primary User Flow Summary



1\. Open StudioSpark.

2\. Create a release.

3\. Select project type.

4\. Enter creative brief.

5\. Generate release package.

6\. Review and edit generated content.

7\. Select thumbnail concept.

8\. Generate image.

9\. Edit thumbnail.

10\. Export thumbnail.

11\. Export release content.

12\. Save project locally.



\---



\## 14. UX Principles



\- Never make the user write technical prompts.

\- Preserve user input throughout the workflow.

\- Make AI actions explicit.

\- Show meaningful loading and error states.

\- Keep editing intuitive.

\- Do not force users to generate an image to export text.

\- Allow users to skip thumbnail generation.

\- Keep sample mode available.

\- Avoid unnecessary confirmation screens.

\- Maintain a clear sense of progress throughout the journey.

