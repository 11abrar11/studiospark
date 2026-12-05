import { getCorsHeaders, handlePreflight, isAllowedOrigin } from './_shared/cors.js';
import { AppError, ERROR_CODES, createRequestId, errorResponse } from './_shared/errors.js';
import { readValidatedJsonBody, verifyTurnstileIfConfigured } from './_shared/security.js';
import { generateThumbnailRequestSchema, mapValidationError } from './_shared/schemas.js';
import { generateThumbnailWithCloudflare } from './_shared/providers/cloudflare.js';

export function createGenerateThumbnailHandler(deps = {}) {
  const generateFn = deps.generateThumbnail || generateThumbnailWithCloudflare;
  const turnstileFetch = deps.turnstileFetch;

  return async function handler(request) {
    const startedAt = Date.now();
    const requestId = createRequestId();
    const origin = request.headers.get('origin');

    if (request.method === 'OPTIONS') {
      return handlePreflight(request);
    }

    if (!isAllowedOrigin(origin, request.url)) {
      return errorResponse(
        new AppError({
          code: ERROR_CODES.FORBIDDEN_ORIGIN,
          message: 'Origin is not allowed.',
          status: 403,
        }),
        { requestId, origin: undefined }
      );
    }

    if (request.method !== 'POST') {
      return errorResponse(
        new AppError({
          code: ERROR_CODES.METHOD_NOT_ALLOWED,
          message: 'Only POST requests are allowed for this endpoint.',
          status: 405,
          headers: { Allow: 'POST, OPTIONS' },
        }),
        { requestId, origin }
      );
    }

    try {
      const body = await readValidatedJsonBody(request);
      const parsed = generateThumbnailRequestSchema.safeParse(body);
      if (!parsed.success) {
        throw mapValidationError(body, parsed.error);
      }

      await verifyTurnstileIfConfigured(request, parsed.data, turnstileFetch);

      const image = await generateFn(parsed.data);

      console.info(
        JSON.stringify({
          requestId,
          fn: 'generate-thumbnail',
          status: 200,
          mimeType: image.mimeType,
          sizeBytes: image.buffer.byteLength,
          durationMs: Date.now() - startedAt,
        })
      );

      return new Response(image.buffer, {
        status: 200,
        headers: {
          'Content-Type': image.mimeType,
          'Content-Length': String(image.buffer.byteLength),
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'X-Request-Id': requestId,
          'X-Image-Width': String(image.width),
          'X-Image-Height': String(image.height),
          ...getCorsHeaders(origin),
        },
      });
    } catch (err) {
      const status = err instanceof AppError ? err.status : 500;
      const errorCode = err instanceof AppError ? err.code : ERROR_CODES.INTERNAL_ERROR;
      console.error(
        JSON.stringify({
          requestId,
          fn: 'generate-thumbnail',
          status,
          errorCode,
          durationMs: Date.now() - startedAt,
        })
      );
      return errorResponse(err, { requestId, origin });
    }
  };
}

export default createGenerateThumbnailHandler();
