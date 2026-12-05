import { handlePreflight, isAllowedOrigin } from './_shared/cors.js';
import { AppError, ERROR_CODES, createRequestId, errorResponse, jsonResponse } from './_shared/errors.js';

export default async function handler(request) {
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

  if (request.method !== 'GET') {
    return errorResponse(
      new AppError({
        code: ERROR_CODES.METHOD_NOT_ALLOWED,
        message: 'Only GET requests are allowed for this endpoint.',
        status: 405,
        headers: { Allow: 'GET, OPTIONS' },
      }),
      { requestId, origin }
    );
  }

  return jsonResponse(
    {
      success: true,
      status: 'operational',
      requestId,
    },
    { status: 200, requestId, origin }
  );
}
