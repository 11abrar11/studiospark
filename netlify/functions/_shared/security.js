import { AppError, ERROR_CODES } from './errors.js';

const MAX_JSON_BODY_BYTES = 32 * 1024; // 32 KB limit per TRD & Security spec

export async function readValidatedJsonBody(request, maxBytes = MAX_JSON_BODY_BYTES) {
  const contentType = request.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new AppError({
      code: ERROR_CODES.INVALID_REQUEST,
      message: 'Requests must use Content-Type: application/json.',
      status: 415,
      retryable: false,
    });
  }

  const contentLength = request.headers.get('content-length');
  if (contentLength && Number(contentLength) > maxBytes) {
    throw new AppError({
      code: ERROR_CODES.INVALID_REQUEST,
      message: 'Request payload exceeds the maximum allowed size.',
      status: 413,
      retryable: false,
    });
  }

  let rawText;
  try {
    rawText = await request.text();
  } catch {
    throw new AppError({
      code: ERROR_CODES.INVALID_REQUEST,
      message: 'Could not read request body.',
      status: 400,
      retryable: false,
    });
  }

  if (!rawText || !rawText.trim()) {
    throw new AppError({
      code: ERROR_CODES.INVALID_REQUEST,
      message: 'Request body must not be empty.',
      status: 400,
      retryable: false,
    });
  }

  const byteLength = Buffer.byteLength(rawText, 'utf8');
  if (byteLength > maxBytes) {
    throw new AppError({
      code: ERROR_CODES.INVALID_REQUEST,
      message: 'Request payload exceeds the maximum allowed size.',
      status: 413,
      retryable: false,
    });
  }

  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Expected JSON object');
    }
    return parsed;
  } catch {
    throw new AppError({
      code: ERROR_CODES.INVALID_REQUEST,
      message: 'Request body contains malformed JSON.',
      status: 400,
      retryable: false,
    });
  }
}

export async function verifyTurnstileIfConfigured(request, body, fetchFn = fetch) {
  const secretKey = (process.env.TURNSTILE_SECRET_KEY || '').trim();
  if (!secretKey) {
    return;
  }

  const token =
    (typeof body?.turnstileToken === 'string' && body.turnstileToken.trim()) ||
    (request.headers.get('x-turnstile-token') || '').trim();

  if (!token) {
    throw new AppError({
      code: ERROR_CODES.BOT_VERIFICATION_FAILED,
      message: 'Bot verification challenge is required before generating.',
      status: 403,
      retryable: true,
    });
  }

  try {
    const formData = new URLSearchParams();
    formData.set('secret', secretKey);
    formData.set('response', token);

    const remoteIp =
      request.headers.get('x-nf-client-connection-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
    if (remoteIp) {
      formData.set('remoteip', remoteIp);
    }

    const res = await fetchFn('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      throw new AppError({
        code: ERROR_CODES.BOT_VERIFICATION_FAILED,
        message: 'Could not verify challenge token. Please try again.',
        status: 403,
        retryable: true,
      });
    }

    const data = await res.json();
    if (!data?.success) {
      throw new AppError({
        code: ERROR_CODES.BOT_VERIFICATION_FAILED,
        message: 'Challenge verification failed. Please retry.',
        status: 403,
        retryable: true,
      });
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError({
      code: ERROR_CODES.BOT_VERIFICATION_FAILED,
      message: 'Challenge verification service is unavailable.',
      status: 503,
      retryable: true,
    });
  }
}
