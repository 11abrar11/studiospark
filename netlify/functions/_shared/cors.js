function parseAllowedOrigins(reqUrl) {
  const allowed = new Set();

  if (reqUrl) {
    try {
      allowed.add(new URL(reqUrl).origin);
    } catch {
      // Ignore invalid request URL
    }
  }

  for (const envKey of ['URL', 'DEPLOY_PRIME_URL', 'DEPLOY_URL']) {
    const value = process.env[envKey];
    if (value) {
      try {
        allowed.add(new URL(value).origin);
      } catch {
        // Ignore invalid URL
      }
    }
  }

  const configured = process.env.ALLOWED_ORIGINS || '';
  for (const item of configured.split(',')) {
    const trimmed = item.trim();
    if (trimmed) {
      try {
        allowed.add(new URL(trimmed).origin);
      } catch {
        // Ignore invalid origin
      }
    }
  }

  return allowed;
}

function isLocalhostOrigin(origin) {
  try {
    const parsed = new URL(origin);
    return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

export function isAllowedOrigin(origin, reqUrl) {
  if (!origin) {
    return true;
  }

  const isDev =
    process.env.APP_ENV === 'development' ||
    process.env.NETLIFY_DEV === 'true' ||
    (reqUrl && isLocalhostOrigin(reqUrl));

  if (isDev && isLocalhostOrigin(origin)) {
    return true;
  }

  const allowed = parseAllowedOrigins(reqUrl);
  return allowed.has(origin);
}

export function getCorsHeaders(origin) {
  const headers = {
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Turnstile-Token',
  };

  if (origin) {
    headers['Access-Control-Allow-Origin'] = origin;
  }

  return headers;
}

export function handlePreflight(request) {
  const origin = request.headers.get('origin');
  if (!isAllowedOrigin(origin, request.url)) {
    return new Response(null, { status: 403, headers: { Vary: 'Origin' } });
  }
  return new Response(null, {
    status: 204,
    headers: getCorsHeaders(origin),
  });
}
