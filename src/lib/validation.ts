/**
 * Shared server-side input sanitization, validation, and API response helpers.
 */

export function sanitizeText(value: unknown, maxLength = 500): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeStringArray(value: unknown, maxItems = 25, maxItemLength = 300): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => sanitizeText(String(item), maxItemLength))
      .filter(Boolean)
      .slice(0, maxItems);
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n/)
      .map((line) => sanitizeText(line, maxItemLength))
      .filter(Boolean)
      .slice(0, maxItems);
  }
  return [];
}

export function isValidEmail(email: string): boolean {
  if (!email || email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function isValidZipCode(zip: string): boolean {
  if (!zip) return true;
  return /^\d{5}(-\d{4})?$/.test(zip.trim());
}

export function verifyArithmeticSecurityToken(token: string, answer: string): boolean {
  if (!token || !answer) return false;
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf8');
    const [n1Str, op, n2Str] = decoded.split(':');
    const n1 = parseInt(n1Str, 10);
    const n2 = parseInt(n2Str, 10);
    if (Number.isNaN(n1) || Number.isNaN(n2)) return false;
    const expected = op === '+' ? n1 + n2 : op === '-' ? n1 - n2 : NaN;
    const provided = parseInt(answer.trim(), 10);
    return !Number.isNaN(provided) && provided === expected;
  } catch {
    return false;
  }
}

export function generateJobSlug(title: string, city?: string, state?: string): string {
  const base = [title, city, state]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
  const suffix = Date.now().toString(36).slice(-4);
  return `${base || 'usamont-role'}-${suffix}`;
}

export function jsonResponse(
  payload: { success: boolean; message: string; referenceCode?: string; data?: any; error?: string; [key: string]: any },
  status = 200
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store'
    }
  });
}

// Lightweight in-memory duplicate/burst protection for public form endpoints
const recentSubmissionHashes = new Map<string, number>();

export function isDuplicateSubmission(key: string, windowMs = 15000): boolean {
  const now = Date.now();
  for (const [k, ts] of recentSubmissionHashes.entries()) {
    if (now - ts > windowMs) {
      recentSubmissionHashes.delete(k);
    }
  }
  const existing = recentSubmissionHashes.get(key);
  if (existing && now - existing < windowMs) {
    return true;
  }
  recentSubmissionHashes.set(key, now);
  return false;
}

// Login brute-force lockout protection (max 5 failed attempts per 15-minute window)
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 5;
const failedLoginAttempts = new Map<string, { count: number; resetAt: number }>();

export function isLoginRateLimited(key: string): { limited: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  for (const [k, entry] of failedLoginAttempts.entries()) {
    if (now >= entry.resetAt) {
      failedLoginAttempts.delete(k);
    }
  }
  const record = failedLoginAttempts.get(key);
  if (!record || now >= record.resetAt) {
    return { limited: false, retryAfterSeconds: 0 };
  }
  if (record.count >= LOGIN_MAX_ATTEMPTS) {
    return { limited: true, retryAfterSeconds: Math.max(1, Math.ceil((record.resetAt - now) / 1000)) };
  }
  return { limited: false, retryAfterSeconds: 0 };
}

export function recordFailedLoginAttempt(key: string): void {
  const now = Date.now();
  const existing = failedLoginAttempts.get(key);
  if (!existing || now >= existing.resetAt) {
    failedLoginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    existing.count += 1;
  }
}

export function clearFailedLoginAttempts(key: string): void {
  failedLoginAttempts.delete(key);
}
