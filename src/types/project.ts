export type ProjectType = 'song' | 'music_video' | 'short_film';

export type RegenerableSection =
  | 'titles'
  | 'description'
  | 'hashtags'
  | 'keywords'
  | 'thumbnailConcepts'
  | 'pinnedComment';

export interface CreativeBrief {
  projectName: string;
  projectType: ProjectType;
  genre?: string;
  story?: string;
  mood?: string[];
  targetAudience?: string;
  language?: string;
  creatorName?: string;
  additionalInstructions?: string;
}

export interface TitleOption {
  id: string;
  text: string;
}

export interface ThumbnailConcept {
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
  textPlacement: string;
  imagePrompt: string;
}

export interface ReleasePackage {
  titles: TitleOption[];
  selectedTitleId?: string;
  description: string;
  hashtags: string[];
  keywords: string[];
  thumbnailConcepts: ThumbnailConcept[];
  pinnedComment: string;
  generatedAt: string;
}

export type TextAlignment = 'left' | 'center' | 'right';

export interface ThumbnailTextElement {
  id: string;
  label: string;
  text: string;
  x: number;
  y: number;
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  color: string;
  alignment: TextAlignment;
  letterSpacing: number;
  shadowEnabled: boolean;
  outlineEnabled: boolean;
}

export interface ThumbnailEditorSettings {
  width: 1280;
  height: 720;
  textElements: ThumbnailTextElement[];
}

export interface ThumbnailProject {
  selectedConceptId: string;
  originalAssetId: string;
  finalAssetId?: string;
  editorSettings: ThumbnailEditorSettings;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  projectType: ProjectType;
  brief: CreativeBrief;
  releasePackage?: ReleasePackage;
  thumbnail?: ThumbnailProject;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
  schemaVersion: number;
}

export interface StoredAsset {
  id: string;
  projectId: string;
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
  createdAt: string;
}

export interface AppPreferences {
  reducedMotionOverride: 'system' | 'reduce' | 'motion';
  defaultProjectType: ProjectType;
  defaultLanguage: string;
}
