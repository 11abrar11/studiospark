import { AppError, ERROR_CODES } from '../errors.js';
import { buildImageGenerationPrompt } from '../prompts.js';

const DEFAULT_CLOUDFLARE_IMAGE_MODEL = '@cf/black-forest-labs/flux-1-schnell';
const CLOUDFLARE_TIMEOUT_MS = 45000;
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB limit per TRD

function parsePngDimensions(buffer) {
  if (buffer.length < 24) return null;
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] !== 0x89 ||
    buffer[1] !== 0x50 ||
    buffer[2] !== 0x4e ||
    buffer[3] !== 0x47 ||
    buffer[4] !== 0x0d ||
    buffer[5] !== 0x0a ||
    buffer[6] !== 0x1a ||
    buffer[7] !== 0x0a
  ) {
    return null;
  }
  const view = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  return { mimeType: 'image/png', width, height };
}

function parseJpegDimensions(buffer) {
  if (buffer.length < 4) return null;
  // JPEG SOI: FF D8 FF
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[2] !== 0xff) {
    return null;
  }

  let offset = 2;
  while (offset + 4 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    // Standalone markers without length
    if (marker === 0xd8 || marker === 0xd9 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      offset += 2;
      continue;
    }
    if (marker === 0xda) {
      // Start of scan reached without SOF; valid JPEG, dimensions unknown
      return { mimeType: 'image/jpeg', width: 1024, height: 1024 };
    }

    const segmentLength = (buffer[offset + 2] << 8) | buffer[offset + 3];
    if (segmentLength < 2) break;

    // SOF0..SOF3, SOF5..SOF7, SOF9..SOF11, SOF13..SOF15
    const isSof =
      (marker >= 0xc0 && marker <= 0xc3) ||
      (marker >= 0xc5 && marker <= 0xc7) ||
      (marker >= 0xc9 && marker <= 0xcb) ||
      (marker >= 0xcd && marker <= 0xcf);

    if (isSof && offset + 9 <= buffer.length) {
      const height = (buffer[offset + 5] << 8) | buffer[offset + 6];
      const width = (buffer[offset + 7] << 8) | buffer[offset + 8];
      return { mimeType: 'image/jpeg', width, height };
    }

    offset += 2 + segmentLength;
  }

  return { mimeType: 'image/jpeg', width: 1024, height: 1024 };
}

function parseWebpDimensions(buffer) {
  if (buffer.length < 30) return null;
  const riff = String.fromCharCode(buffer[0], buffer[1], buffer[2], buffer[3]);
  const webp = String.fromCharCode(buffer[8], buffer[9], buffer[10], buffer[11]);
  if (riff !== 'RIFF' || webp !== 'WEBP') return null;
  return { mimeType: 'image/webp', width: 1024, height: 1024 };
}

export function parseImageMetadata(buffer) {
  if (!buffer || buffer.length < 12) return null;
  return (
    parseJpegDimensions(buffer) ||
    parsePngDimensions(buffer) ||
    parseWebpDimensions(buffer)
  );
}

function getCloudflareConfig() {
  const accountId = (process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();
  const apiToken = (process.env.CLOUDFLARE_API_TOKEN || '').trim();
  const model = (process.env.CLOUDFLARE_IMAGE_MODEL || DEFAULT_CLOUDFLARE_IMAGE_MODEL).trim();

  if (
    !accountId ||
    !apiToken ||
    accountId === 'replace_with_your_cloudflare_account_id' ||
    apiToken === 'replace_with_your_cloudflare_api_token'
  ) {
    throw new AppError({
      code: ERROR_CODES.PROVIDER_UNAVAILABLE,
      message: 'The thumbnail artwork service is not configured on this server.',
      status: 503,
      retryable: false,
    });
  }

  return { accountId, apiToken, model };
}

function decodeBase64Strict(base64String) {
  const cleaned = String(base64String || '')
    .replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '')
    .replace(/\s+/g, '');

  if (!cleaned || cleaned.length % 4 === 1 || !/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned)) {
    throw new AppError({
      code: ERROR_CODES.INVALID_AI_RESPONSE,
      message: 'The image provider returned malformed image encoding.',
      status: 502,
      retryable: true,
    });
  }

  return new Uint8Array(Buffer.from(cleaned, 'base64'));
}

export async function generateThumbnailWithCloudflare(input, options = {}) {
  const { accountId, apiToken, model } = getCloudflareConfig();
  const fetchFn = options.fetchFn || fetch;
  const prompt = buildImageGenerationPrompt({
    projectType: input.projectType,
    concept: input.concept,
  }).slice(0, 2048);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLOUDFLARE_TIMEOUT_MS);
  if (typeof timer.unref === 'function') timer.unref();

  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
    accountId
  )}/ai/run/${model}`;

  let response;
  try {
    response = await fetchFn(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        steps: 4,
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new AppError({
        code: ERROR_CODES.GENERATION_TIMEOUT,
        message: 'Image generation timed out. Please retry.',
        status: 504,
        retryable: true,
      });
    }
    throw new AppError({
      code: ERROR_CODES.PROVIDER_UNAVAILABLE,
      message: 'Could not reach the thumbnail artwork service. Please try again.',
      status: 503,
      retryable: true,
    });
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 429) {
    throw new AppError({
      code: ERROR_CODES.PROVIDER_RATE_LIMITED,
      message: 'Image generation is temporarily rate-limited. Please wait a moment and retry.',
      status: 429,
      retryable: true,
    });
  }

  if (response.status === 402 || response.status === 403) {
    throw new AppError({
      code: ERROR_CODES.PROVIDER_QUOTA_EXCEEDED,
      message: 'Image generation quota or authorization limit was reached.',
      status: 429,
      retryable: false,
    });
  }

  if (!response.ok) {
    throw new AppError({
      code: ERROR_CODES.PROVIDER_UNAVAILABLE,
      message: 'The thumbnail artwork service is temporarily unavailable.',
      status: 503,
      retryable: true,
    });
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  let binary;

  if (contentType.startsWith('image/')) {
    binary = new Uint8Array(await response.arrayBuffer());
  } else {
    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new AppError({
        code: ERROR_CODES.INVALID_AI_RESPONSE,
        message: 'Image provider returned an unreadable response.',
        status: 502,
        retryable: true,
      });
    }

    if (payload?.success === false) {
      const errorText = JSON.stringify(payload.errors || '').toLowerCase();
      if (errorText.includes('quota') || errorText.includes('limit')) {
        throw new AppError({
          code: ERROR_CODES.PROVIDER_QUOTA_EXCEEDED,
          message: 'Image generation quota has been reached.',
          status: 429,
          retryable: false,
        });
      }
      throw new AppError({
        code: ERROR_CODES.PROVIDER_UNAVAILABLE,
        message: 'Image generation failed on the provider. Please retry.',
        status: 503,
        retryable: true,
      });
    }

    const base64Image = payload?.result?.image ?? payload?.image;
    if (!base64Image || typeof base64Image !== 'string') {
      throw new AppError({
        code: ERROR_CODES.INVALID_AI_RESPONSE,
        message: 'Image provider response did not contain artwork data.',
        status: 502,
        retryable: true,
      });
    }
    binary = decodeBase64Strict(base64Image);
  }

  if (!binary || binary.byteLength === 0) {
    throw new AppError({
      code: ERROR_CODES.INVALID_AI_RESPONSE,
      message: 'Image provider returned an empty image.',
      status: 502,
      retryable: true,
    });
  }

  if (binary.byteLength > MAX_IMAGE_BYTES) {
    throw new AppError({
      code: ERROR_CODES.IMAGE_TOO_LARGE,
      message: 'Generated image exceeded the 4 MB size limit.',
      status: 413,
      retryable: true,
    });
  }

  const meta = parseImageMetadata(binary);
  if (!meta || meta.width <= 0 || meta.height <= 0 || meta.width > 8192 || meta.height > 8192) {
    throw new AppError({
      code: ERROR_CODES.INVALID_AI_RESPONSE,
      message: 'Generated image failed format and dimension validation.',
      status: 502,
      retryable: true,
    });
  }

  return {
    buffer: binary,
    mimeType: meta.mimeType,
    width: meta.width,
    height: meta.height,
  };
}
