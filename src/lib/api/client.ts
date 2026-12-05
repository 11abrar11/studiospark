import type {
  ApiErrorResponse,
  GeneratePackageRequest,
  GeneratePackageResponse,
  GenerateThumbnailRequest,
  HealthResponse,
  RegenerateSectionRequest,
  RegenerateSectionResponse,
} from '../../types/api';

export class ApiClientError extends Error {
  readonly code: string;
  readonly retryable: boolean;
  readonly requestId?: string;
  readonly status: number;

  constructor({
    code,
    message,
    retryable,
    requestId,
    status,
  }: {
    code: string;
    message: string;
    retryable: boolean;
    requestId?: string;
    status: number;
  }) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.retryable = retryable;
    this.requestId = requestId;
    this.status = status;
  }
}

async function parseErrorResponse(response: Response): Promise<ApiClientError> {
  try {
    const json = (await response.json()) as Partial<ApiErrorResponse>;
    if (json?.error?.message) {
      return new ApiClientError({
        code: json.error.code || 'INTERNAL_ERROR',
        message: json.error.message,
        retryable: Boolean(json.error.retryable),
        requestId: json.requestId,
        status: response.status,
      });
    }
  } catch {
    // Response body is not JSON
  }

  return new ApiClientError({
    code: 'PROVIDER_UNAVAILABLE',
    message:
      response.status === 404
        ? 'Backend function is unreachable. Run "npx netlify dev" when testing API routes locally.'
        : 'The AI service could not complete this request right now. Please try again.',
    retryable: true,
    status: response.status,
  });
}

async function postJson<TRequest, TResponse>(
  url: string,
  payload: TRequest,
  signal?: AbortSignal
): Promise<TResponse> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiClientError({
        code: 'GENERATION_TIMEOUT',
        message: 'The request was cancelled or timed out.',
        retryable: true,
        status: 408,
      });
    }
    throw new ApiClientError({
      code: 'PROVIDER_UNAVAILABLE',
      message: 'Network error while reaching the StudioSpark backend.',
      retryable: true,
      status: 0,
    });
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as TResponse;
}

export function generateReleasePackage(
  payload: GeneratePackageRequest,
  signal?: AbortSignal
): Promise<GeneratePackageResponse> {
  return postJson<GeneratePackageRequest, GeneratePackageResponse>(
    '/api/generate-package',
    payload,
    signal
  );
}

export function regenerateReleaseSection(
  payload: RegenerateSectionRequest,
  signal?: AbortSignal
): Promise<RegenerateSectionResponse> {
  return postJson<RegenerateSectionRequest, RegenerateSectionResponse>(
    '/api/regenerate-section',
    payload,
    signal
  );
}

export async function generateThumbnailArtwork(
  payload: GenerateThumbnailRequest,
  signal?: AbortSignal
): Promise<{ blob: Blob; requestId?: string; mimeType: string }> {
  let response: Response;
  try {
    response = await fetch('/api/generate-thumbnail', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiClientError({
        code: 'GENERATION_TIMEOUT',
        message: 'Thumbnail generation timed out or was cancelled.',
        retryable: true,
        status: 408,
      });
    }
    throw new ApiClientError({
      code: 'PROVIDER_UNAVAILABLE',
      message: 'Network error while reaching the thumbnail service.',
      retryable: true,
      status: 0,
    });
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  const contentType = response.headers.get('Content-Type') || '';
  if (!contentType.startsWith('image/')) {
    throw new ApiClientError({
      code: 'INVALID_AI_RESPONSE',
      message: 'The image service returned an unexpected response format.',
      retryable: true,
      requestId: response.headers.get('X-Request-Id') ?? undefined,
      status: response.status,
    });
  }

  const blob = await response.blob();
  if (blob.size === 0) {
    throw new ApiClientError({
      code: 'INVALID_AI_RESPONSE',
      message: 'The generated image was empty.',
      retryable: true,
      requestId: response.headers.get('X-Request-Id') ?? undefined,
      status: response.status,
    });
  }

  return {
    blob,
    requestId: response.headers.get('X-Request-Id') ?? undefined,
    mimeType: contentType.split(';')[0] || blob.type || 'image/jpeg',
  };
}

export async function checkApiHealth(): Promise<HealthResponse> {
  const response = await fetch('/api/health');
  if (!response.ok) {
    throw await parseErrorResponse(response);
  }
  return (await response.json()) as HealthResponse;
}
