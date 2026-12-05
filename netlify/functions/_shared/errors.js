import crypto from 'node:crypto';
import { getCorsHeaders } from './cors.js';

export const ERROR_CODES = {
  INVALID_REQUEST: 'INVALID_REQUEST',
  INVALID_PROJECT_TYPE: 'INVALID_PROJECT_TYPE',
  INVALID_SECTION: 'INVALID_SECTION',
  INVALID_AI_RESPONSE: 'INVALID_AI_RESPONSE',
  PROVIDER_UNAVAILABLE: 'PROVIDER_UNAVAILABLE',
  PROVIDER_RATE_LIMITED: 'PROVIDER_RATE_LIMITED',
  PROVIDER_QUOTA_EXCEEDED: 'PROVIDER_QUOTA_EXCEEDED',
  GENERATION_TIMEOUT: 'GENERATION_TIMEOUT',
  IMAGE_TOO_LARGE: 'IMAGE_TOO_LARGE',
  METHOD_NOT_ALLOWED: 'METHOD_NOT_ALLOWED',
  FORBIDDEN_ORIGIN: 'FORBIDDEN_ORIGIN',
  BOT_VERIFICATION_FAILED: 'BOT_VERIFICATION_FAILED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
};

export function createRequestId() {
  return `req_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
}

export class AppError extends Error {
  constructor({ code, message, status = 500, retryable = false, headers = {} }) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
    this.retryable = retryable;
    this.headers = headers;
  }
}

export function jsonResponse(payload, { status = 200, requestId, origin, headers = {} } = {}) {
  const corsHeaders = getCorsHeaders(origin);
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...(requestId ? { 'X-Request-Id': requestId } : {}),
      ...corsHeaders,
      ...headers,
    },
  });
}

export function errorResponse(err, { requestId, origin } = {}) {
  const isAppError = err instanceof AppError;
  const code = isAppError ? err.code : ERROR_CODES.INTERNAL_ERROR;
  const status = isAppError ? err.status : 500;
  const retryable = isAppError ? err.retryable : true;
  const message = isAppError
    ? err.message
    : 'An unexpected error occurred while processing your request.';
  const extraHeaders = isAppError ? err.headers : {};

  return jsonResponse(
    {
      success: false,
      error: {
        code,
        message,
        retryable,
      },
      requestId,
    },
    { status, requestId, origin, headers: extraHeaders }
  );
}
