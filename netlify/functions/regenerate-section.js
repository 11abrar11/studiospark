import { handlePreflight, isAllowedOrigin } from './_shared/cors.js';
import { AppError, ERROR_CODES, createRequestId, errorResponse, jsonResponse } from './_shared/errors.js';
import { readValidatedJsonBody, verifyTurnstileIfConfigured } from './_shared/security.js';
import { mapValidationError, regenerateSectionRequestSchema } from './_shared/schemas.js';
import { regenerateSectionWithGemini } from './_shared/providers/gemini.js';

export function createRegenerateSectionHandler(deps = {}) {
  const regenerateFn = deps.regenerateSection || regenerateSectionWithGemini;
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
      const parsed = regenerateSectionRequestSchema.safeParse(body);
      if (!parsed.success) {
        throw mapValidationError(body, parsed.error, { checkSection: true });
      }

      await verifyTurnstileIfConfigured(request, parsed.data, turnstileFetch);

      const data = await regenerateFn(parsed.data);

      console.info(
        JSON.stringify({
          requestId,
          fn: 'regenerate-section',
          section: parsed.data.section,
          status: 200,
          durationMs: Date.now() - startedAt,
        })
      );

      return jsonResponse(
        {
          success: true,
          section: parsed.data.section,
          data,
          requestId,
        },
        { status: 200, requestId, origin }
      );
    } catch (err) {
      const status = err instanceof AppError ? err.status : 500;
      const errorCode = err instanceof AppError ? err.code : ERROR_CODES.INTERNAL_ERROR;
      console.error(
        JSON.stringify({
          requestId,
          fn: 'regenerate-section',
          status,
          errorCode,
          durationMs: Date.now() - startedAt,
        })
      );
      return errorResponse(err, { requestId, origin });
    }
  };
}

export default createRegenerateSectionHandler();
