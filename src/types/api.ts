import type {
  CreativeBrief,
  ProjectType,
  RegenerableSection,
  ReleasePackage,
  ThumbnailConcept,
  TitleOption,
} from './project';

export type ApiErrorCode =
  | 'INVALID_REQUEST'
  | 'INVALID_PROJECT_TYPE'
  | 'INVALID_SECTION'
  | 'INVALID_AI_RESPONSE'
  | 'PROVIDER_UNAVAILABLE'
  | 'PROVIDER_RATE_LIMITED'
  | 'PROVIDER_QUOTA_EXCEEDED'
  | 'GENERATION_TIMEOUT'
  | 'IMAGE_TOO_LARGE'
  | 'STORAGE_UNAVAILABLE'
  | 'STORAGE_QUOTA_EXCEEDED'
  | 'METHOD_NOT_ALLOWED'
  | 'FORBIDDEN_ORIGIN'
  | 'BOT_VERIFICATION_FAILED'
  | 'INTERNAL_ERROR';

export interface ApiErrorDetail {
  code: ApiErrorCode;
  message: string;
  retryable: boolean;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorDetail;
  requestId?: string;
}

export interface GeneratePackageRequest {
  projectId: string;
  brief: CreativeBrief;
  turnstileToken?: string;
}

export interface GeneratePackageResponse {
  success: true;
  data: ReleasePackage;
  requestId: string;
}

export interface RegenerateSectionRequest {
  projectId: string;
  section: RegenerableSection;
  brief: CreativeBrief;
  currentPackage?: Omit<ReleasePackage, 'generatedAt'>;
  currentValue?: unknown;
  instructions?: string;
  turnstileToken?: string;
}

export type RegeneratedSectionPayload =
  | { section: 'titles'; data: TitleOption[] }
  | { section: 'description'; data: string }
  | { section: 'hashtags'; data: string[] }
  | { section: 'keywords'; data: string[] }
  | { section: 'thumbnailConcepts'; data: ThumbnailConcept[] }
  | { section: 'pinnedComment'; data: string };

export type RegenerateSectionResponse = RegeneratedSectionPayload & {
  success: true;
  requestId: string;
};

export interface GenerateThumbnailRequest {
  projectId: string;
  projectType: ProjectType;
  conceptId: string;
  brief: CreativeBrief;
  concept: ThumbnailConcept;
  settings?: {
    aspectRatio: '16:9';
  };
  turnstileToken?: string;
}

export interface HealthResponse {
  success: true;
  status: string;
  requestId: string;
}
